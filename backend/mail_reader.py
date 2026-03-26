from exchangelib import (
    Credentials, Account, Configuration, DELEGATE,
    EWSTimeZone, EWSDateTime
)
from exchangelib.items import FileAttachment
from exchangelib.protocol import BaseProtocol, NoVerifyHTTPAdapter
from datetime import datetime, timedelta
from collections import OrderedDict
import base64
import os

# SSL dogrulamasini devre disi birak (kurumsal ortamlar icin)
BaseProtocol.HTTP_ADAPTER_CLS = NoVerifyHTTPAdapter

IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff', '.tif'}
IMAGE_MIME_MAP = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
    '.gif': 'image/gif', '.bmp': 'image/bmp', '.webp': 'image/webp',
    '.tiff': 'image/tiff', '.tif': 'image/tiff'
}


def connect_and_fetch(user, email, password, folder_name=None, days=1, server=None, start_date=None, end_date=None):
    """
    Exchange/Outlook'a baglan ve belirtilen klasordeki mailleri cek.
    Ayni konudan birden fazla mail varsa hepsini thread olarak gruplar,
    en son tarihli mail ana kayit olur, diger mailleri thread_mails altinda tutar.

    Args:
        user: Outlook kullanici adi
        email: E-posta adresi
        password: Sifre
        folder_name: Hedef klasor adi (None ise Inbox kullanilir)
        days: Kac gunluk mail cekilsin (default: 1) - start_date/end_date yoksa kullanilir
        server: Exchange server adresi (opsiyonel)
        start_date: Baslangic tarihi (YYYY-MM-DD formatinda)
        end_date: Bitis tarihi (YYYY-MM-DD formatinda)

    Returns:
        dict: Maillerin listesi ve ozet istatistikler
    """
    try:
        credentials = Credentials(username=user, password=password)

        if server:
            config = Configuration(
                server=server,
                credentials=credentials
            )
            account = Account(
                primary_smtp_address=email,
                config=config,
                autodiscover=False,
                access_type=DELEGATE
            )
        else:
            account = Account(
                primary_smtp_address=email,
                credentials=credentials,
                autodiscover=True,
                access_type=DELEGATE
            )

        # Hedef klasoru bul
        if folder_name:
            target_folder = None
            try:
                target_folder = account.inbox / folder_name
            except Exception:
                pass

            if target_folder is None:
                try:
                    target_folder = account.root / "Top of Information Store" / folder_name
                except Exception:
                    pass

            if target_folder is None:
                try:
                    target_folder = account.msg_folder_root / folder_name
                except Exception:
                    pass

            if target_folder is None:
                for f in account.root.walk():
                    if f.name == folder_name:
                        target_folder = f
                        break

            if target_folder is None:
                return {
                    "success": False,
                    "error": f"'{folder_name}' klasoru bulunamadi."
                }
        else:
            target_folder = account.inbox

        # Tarih filtresi
        tz = EWSTimeZone.localzone()

        if start_date and end_date:
            # Tarih araligi belirtilmisse onu kullan
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            end_dt = datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1)  # end_date dahil olsun
            since_ews = EWSDateTime.from_datetime(start_dt.replace(tzinfo=tz))
            until_ews = EWSDateTime.from_datetime(end_dt.replace(tzinfo=tz))
            items = target_folder.filter(
                datetime_received__gte=since_ews,
                datetime_received__lt=until_ews
            ).order_by('-datetime_received')
        elif start_date:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            since_ews = EWSDateTime.from_datetime(start_dt.replace(tzinfo=tz))
            items = target_folder.filter(
                datetime_received__gte=since_ews
            ).order_by('-datetime_received')
        else:
            # days parametresi kullan
            now = datetime.now()
            since = now - timedelta(days=days)
            since_ews = EWSDateTime.from_datetime(since.replace(tzinfo=tz))
            items = target_folder.filter(
                datetime_received__gte=since_ews
            ).order_by('-datetime_received')

        # Mailleri cek
        all_mails = []
        total_count = 0
        unread_count = 0
        attachment_count = 0

        for item in items:
            total_count += 1
            is_read = getattr(item, 'is_read', True)
            if not is_read:
                unread_count += 1

            attachments = getattr(item, 'attachments', []) or []
            att_count = len(attachments)
            if att_count > 0:
                attachment_count += 1

            # Govde ozeti
            body_text = ""
            if item.text_body:
                body_text = item.text_body[:500]
            elif item.body:
                body_text = str(item.body)[:500]

            # Gonderen bilgisi
            sender_name = ""
            sender_email_addr = ""
            if item.sender:
                sender_name = item.sender.name or ""
                sender_email_addr = item.sender.email_address or ""

            # Resim eklerini indir
            image_attachments = []
            for attachment in attachments:
                if isinstance(attachment, FileAttachment):
                    att_name = getattr(attachment, 'name', '') or ''
                    ext = os.path.splitext(att_name.lower())[1]
                    if ext in IMAGE_EXTENSIONS:
                        try:
                            content = attachment.content
                            if content:
                                b64 = base64.b64encode(content).decode('utf-8')
                                mime = IMAGE_MIME_MAP.get(ext, 'image/jpeg')
                                image_attachments.append({
                                    "name": att_name,
                                    "mime": mime,
                                    "data": b64
                                })
                        except Exception:
                            pass  # Indirme basarisiz olursa atla

            mail_data = {
                "subject": item.subject or "(Konu yok)",
                "sender_name": sender_name,
                "sender_email": sender_email_addr,
                "date": item.datetime_received.strftime("%d.%m.%Y %H:%M") if item.datetime_received else "",
                "datetime_raw": item.datetime_received.isoformat() if item.datetime_received else "",
                "is_read": is_read,
                "attachment_count": att_count,
                "body_preview": body_text.strip(),
                "importance": str(getattr(item, 'importance', 'Normal')),
                "image_attachments": image_attachments,
            }
            all_mails.append(mail_data)

        # --- Ayni konudan gelen mailleri thread olarak grupla ---
        # all_mails zaten DESC sirali (en yeni basta), bu yuzden her grup icinde
        # ilk eleman en son gelen maildir.
        subject_map = OrderedDict()
        for mail in all_mails:
            subject_key = normalize_subject(mail["subject"])
            if subject_key not in subject_map:
                subject_map[subject_key] = []
            subject_map[subject_key].append(mail)

        unique_mails = []
        for subject_key, thread in subject_map.items():
            # En son gelen mail ana kayit olur
            latest = thread[0]
            latest["thread_mails"] = thread       # tum thread mailleri (desc sirali)
            latest["thread_count"] = len(thread)
            unique_mails.append(latest)

        return {
            "success": True,
            "folder": target_folder.name,
            "total": total_count,
            "unique_total": len(unique_mails),
            "unread": unread_count,
            "with_attachments": attachment_count,
            "mails": unique_mails,
            "duplicate_removed": total_count - len(unique_mails),
        }

    except Exception as e:
        error_msg = str(e)
        if "autodiscover" in error_msg.lower():
            error_msg += " — Lutfen Exchange server adresini manuel olarak belirtin."
        return {
            "success": False,
            "error": f"Baglanti hatasi: {error_msg}"
        }


def normalize_subject(subject):
    """
    Mail konusunu normalize eder. YNT:, RE:, FW:, ILT: gibi prefixleri
    kaldirir ve lower-case yapar, boylece ayni konu gruplari birlestirilebilir.
    """
    s = subject.strip().lower()
    prefixes = ["ynt:", "re:", "fw:", "fwd:", "ilt:", "ynt :", "re :", "fw :", "fwd :", "ilt :"]
    changed = True
    while changed:
        changed = False
        for prefix in prefixes:
            if s.startswith(prefix):
                s = s[len(prefix):].strip()
                changed = True
    return s
