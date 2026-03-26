import json
import os
import shutil
from pathlib import Path
import requests as http_requests
import urllib3
from datetime import datetime
from flask import Flask, jsonify, request, Response, stream_with_context
from flask_cors import CORS
from mail_reader import connect_and_fetch

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

app = Flask(__name__)
CORS(app)

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def load_env_file(env_path):
    """Loads simple KEY=VALUE pairs from a local .env file without overriding real env vars."""
    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip("'").strip('"')
        if key and key not in os.environ:
            os.environ[key] = value


load_env_file(Path(__file__).with_name(".env"))

# Corpix AI ayarlari
CORPIX_API_URL = os.getenv("CORPIX_API_URL", "https://corpix.global-bilgi.entp/api/v1/chat/completions")
CORPIX_API_KEY = os.getenv("CORPIX_API_KEY", "")
CORPIX_MODEL = os.getenv("CORPIX_MODEL", "sol-sd")

# OUTPUT_FILE yolu
OUTPUT_FILE = os.getenv("OUTPUT_FILE", str(PROJECT_ROOT / "deneme.txt"))

# Resim ekleri icin gecici klasor
MAIL_EKLERI_DIR = Path(__file__).resolve().parent / "mail_ekleri"


def get_corpix_headers():
    if not CORPIX_API_KEY:
        raise RuntimeError("CORPIX_API_KEY tanimli degil. backend/.env veya ortam degiskeni olarak ekleyin.")
    return {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {CORPIX_API_KEY}"
    }


# =============================================================================
# CORPIX AI - MAIL ANALIZ
# =============================================================================
def analyze_mail_with_corpix(subject, body_text, thread_mails=None):
    """
    Bir mail zincirini (thread) Corpix AI ile analiz eder.
    thread_mails listesi varsa tum thread mailleri LLM'e gonderilir.
    """
    system_instruction = """
    Sen uzman bir teknik destek asistanisin. Gelen e-posta zincirini analiz et.
    Yanitini SADECE asagidaki JSON formatinda ver:
    {
      "Subject": "Mailin Konusu",
      "Image_Analysis": "Gorsel Yok",
      "Subject_Ozet": "Ozet ve Aksiyon Maddesi"
    }
    """

    # Tum thread maillerini birlestirerek LLM'e gonder
    if thread_mails and len(thread_mails) > 1:
        thread_text = f"KONU: {subject}\n\nMAIL ZINCIRI ({len(thread_mails)} mail, en yeniden en eskiye):\n\n"
        for idx, tm in enumerate(thread_mails, 1):
            thread_text += f"--- MAIL {idx} ({tm.get('date', '')}) ---\n"
            thread_text += f"Gonderen: {tm.get('sender_name', '')} <{tm.get('sender_email', '')}>\n"
            thread_text += f"Konu: {tm.get('subject', '')}\n"
            thread_text += f"Icerik:\n{tm.get('body_preview', '')}\n\n"
        user_text = thread_text
    else:
        user_text = f"KONU: {subject}\n\nICERIK:\n{body_text}"

    user_content = [{"type": "text", "text": user_text}]

    # Thread icindeki tum resim eklerini ekle
    if thread_mails:
        for tm in thread_mails:
            for img in tm.get("image_attachments", []):
                user_content.append({
                    "type": "image_url",
                    "image_url": {
                        "url": f"data:{img['mime']};base64,{img['data']}"
                    }
                })

    payload = {
        "model": CORPIX_MODEL,
        "messages": [
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": user_content}
        ],
        "temperature": 0.2,
    }

    try:
        headers = get_corpix_headers()
        session = http_requests.Session()
        session.trust_env = False
        response = session.post(CORPIX_API_URL, headers=headers, json=payload, verify=False, timeout=60)

        if response.status_code != 200:
            return {"Subject": subject, "Image_Analysis": "Gorsel Yok", "Subject_Ozet": f"Hata: {response.text}"}

        ai_content = response.json()['choices'][0]['message']['content']
        ai_content = ai_content.replace("```json", "").replace("```", "").strip()

        try:
            return json.loads(ai_content)
        except json.JSONDecodeError:
            return {"Subject": subject, "Image_Analysis": "Gorsel Yok", "Subject_Ozet": ai_content}

    except Exception as e:
        return {"Subject": subject, "Image_Analysis": "Gorsel Yok", "Subject_Ozet": f"Baglanti Hatasi: {str(e)}"}


def _strip_image_data(thread_mails):
    """
    thread_mails listesinden base64 resim datasini kaldirir
    (frontend'e gereksiz buyuk veri gitmemesi icin).
    Resim varsa image_attachments listesinde sadece name ve mime kalir.
    """
    stripped = []
    for tm in thread_mails:
        tm_copy = dict(tm)
        tm_copy["image_attachments"] = [
            {"name": img["name"], "mime": img["mime"]}
            for img in tm.get("image_attachments", [])
        ]
        stripped.append(tm_copy)
    return stripped


def process_mails_with_corpix(mails):
    """Tum tekil mail zincirlerini Corpix AI ile analiz edip sonuclari dondurur."""
    # mail_ekleri klasorunu hazirla
    MAIL_EKLERI_DIR.mkdir(parents=True, exist_ok=True)

    analyzed = []
    for mail in mails:
        thread_mails = mail.get("thread_mails") or [mail]
        thread_count = mail.get("thread_count", 1)
        print(f">>> Corpix analiz: {mail['subject']} ({thread_count} mail)")

        ai_result = analyze_mail_with_corpix(
            mail["subject"],
            mail.get("body_preview", ""),
            thread_mails=thread_mails
        )

        mail["ai_analysis"] = {
            "subject": ai_result.get("Subject", mail["subject"]),
            "image_analysis": ai_result.get("Image_Analysis", "Gorsel Yok"),
            "ozet_aksiyon": ai_result.get("Subject_Ozet", "Analiz yapilamadi"),
        }

        # Base64 resim datasini sil (frontend'e gonderilmeyecek)
        mail["thread_mails"] = _strip_image_data(thread_mails)
        mail["image_attachments"] = [
            {"name": img["name"], "mime": img["mime"]}
            for img in mail.get("image_attachments", [])
        ]

        analyzed.append(mail)

    # mail_ekleri klasorunu temizle
    try:
        shutil.rmtree(MAIL_EKLERI_DIR)
    except Exception:
        pass

    return analyzed


def write_analysis_to_file(result, analyzed_mails):
    """Corpix AI analiz sonuclarini OUTPUT_FILE dosyasina yazar."""
    timestamp = datetime.now().strftime("%d.%m.%Y %H:%M")

    lines = []
    lines.append(f"Mail Analiz Raporu - {timestamp}")
    lines.append("=" * 50)
    lines.append(f"Toplam {len(analyzed_mails)} adet tekil mail zinciri analiz edildi.")
    lines.append(f"Klasor: {result.get('folder', 'Bilinmiyor')}")
    lines.append(f"Toplam Cekilen: {result.get('total', 0)} | Tekil: {result.get('unique_total', 0)} | Zincir Cekilen: {result.get('duplicate_removed', 0)}")
    lines.append("")

    for mail in analyzed_mails:
        ai = mail.get("ai_analysis", {})
        thread_count = mail.get("thread_count", 1)
        lines.append(f"MAIL ANALIZI ({thread_count} mail zinciri)")
        lines.append(f"Tarih: {mail.get('date', '')}")
        lines.append("-" * 20)
        lines.append(f"Konu: {ai.get('subject', mail.get('subject', ''))}")
        lines.append(f"Gonderen: {mail.get('sender_name', '')} <{mail.get('sender_email', '')}>")
        lines.append("")

        # Thread ozeti
        thread_mails = mail.get("thread_mails", [])
        if len(thread_mails) > 1:
            lines.append(f"Mail Zinciri ({len(thread_mails)} mail):")
            for idx, tm in enumerate(thread_mails, 1):
                lines.append(f"  [{idx}] {tm.get('date', '')} - {tm.get('sender_name', '')}: {tm.get('subject', '')}")
            lines.append("")

        lines.append(f"Gorsel Analiz:")
        lines.append(ai.get("image_analysis", "Gorsel Yok"))
        lines.append("")
        lines.append(f"Ozet & Aksiyon:")
        lines.append(ai.get("ozet_aksiyon", "Analiz yapilamadi"))
        lines.append("-" * 20)
        lines.append("")

    lines.append("=" * 50)
    lines.append(f"Mail isleme tamamlandi!")
    lines.append(f"Toplam: {result.get('total', 0)} | Tekil Analiz: {len(analyzed_mails)} | Zincir Cekilen: {result.get('duplicate_removed', 0)}")

    try:
        Path(OUTPUT_FILE).parent.mkdir(parents=True, exist_ok=True)
        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
            f.write("\n".join(lines))
        print(f"OUTPUT_FILE yazildi: {OUTPUT_FILE}")
    except Exception as e:
        print(f"OUTPUT_FILE yazma hatasi: {e}")


# =============================================================================
# API ROUTES
# =============================================================================
@app.route("/api/mail/connect", methods=["POST"])
def mail_connect():
    body = request.get_json(force=True)
    user = body.get("user", "").strip()
    email = body.get("email", "").strip()
    password = body.get("password", "")
    folder = body.get("folder", "").strip() or None
    days = int(body.get("days", 1))
    server = body.get("server", "").strip() or None
    start_date = body.get("start_date", "").strip() or None
    end_date = body.get("end_date", "").strip() or None

    if not user or not email or not password:
        return jsonify({"success": False, "error": "Kullanici adi, e-posta ve sifre zorunludur."}), 400

    # 1. Mailleri cek (thread olarak gruplandirmis)
    result = connect_and_fetch(
        user, email, password,
        folder_name=folder, days=days, server=server,
        start_date=start_date, end_date=end_date
    )

    if not result.get("success"):
        return jsonify(result), 400

    # 2. Her mail zincirini Corpix AI ile analiz et
    if result.get("mails"):
        analyzed_mails = process_mails_with_corpix(result["mails"])
        result["mails"] = analyzed_mails

        # 3. Sonuclari OUTPUT_FILE'a yaz
        write_analysis_to_file(result, analyzed_mails)

    return jsonify(result), 200


# =============================================================================
# CHATBOT - deneme.txt context ile
# =============================================================================
def load_output_context():
    """deneme.txt dosyasini okuyup chatbot icin context olusturur."""
    try:
        if os.path.exists(OUTPUT_FILE):
            with open(OUTPUT_FILE, "r", encoding="utf-8") as f:
                content = f.read()
            if content.strip():
                return content
    except Exception as e:
        print(f"deneme.txt okuma hatasi: {e}")
    return "Henuz mail analiz verisi bulunmuyor. Lutfen once Mail sayfasindan baglanti kurarak mailleri analiz edin."


@app.route("/api/chat", methods=["POST"])
def chat():
    body = request.get_json(force=True)
    messages = body.get("messages", [])

    if not messages:
        return jsonify({"error": "Mesaj gerekli"}), 400

    data_context = load_output_context()

    system_msg = f"""Sen "Corpix" adinda, ICT Agent Platform icin bir yapay zeka asistanisin.
Asagidaki mail analiz raporuna dayanarak kullanicinin sorularini Turkce olarak yanitla.
Kisa, net ve profesyonel cevaplar ver. Veriyi analiz et, karsilastirmalar yap, onerilerde bulun.
Emoji kullanabilirsin. Markdown formati kullan.

MAIL ANALIZ RAPORU:
{data_context}"""

    corpix_messages = [{"role": "system", "content": system_msg}]
    for m in messages:
        corpix_messages.append({"role": m["role"], "content": m["content"]})

    payload = {
        "model": CORPIX_MODEL,
        "messages": corpix_messages,
        "temperature": 0.3,
        "stream": True
    }

    try:
        headers = get_corpix_headers()
        session = http_requests.Session()
        session.trust_env = False
        resp = session.post(CORPIX_API_URL, headers=headers, json=payload,
                            verify=False, timeout=120, stream=True)

        if resp.status_code != 200:
            return jsonify({"error": f"Corpix API hatasi: {resp.status_code}"}), 502

        def generate():
            for line in resp.iter_lines(decode_unicode=True):
                if not line:
                    continue
                if line.startswith("data: "):
                    data_str = line[6:]
                    if data_str.strip() == "[DONE]":
                        yield "data: [DONE]\n\n"
                        break
                    yield f"data: {data_str}\n\n"

        return Response(stream_with_context(generate()), mimetype="text/event-stream",
                        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5001, use_reloader=False)
