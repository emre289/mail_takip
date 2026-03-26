import { useState, useMemo } from 'react'
import { Mail, Lock, User, FolderOpen, Inbox, Paperclip, Eye, EyeOff, AlertCircle, Loader2, Search, Shield, Zap, MailOpen, RefreshCw, Calendar, X, Users, BarChart3, Filter, ChevronDown, ChevronUp, FileText, CheckCircle } from 'lucide-react'
import { connectMail } from '../api'

export default function MailView() {
    // Form state
    const [showConnectPopup, setShowConnectPopup] = useState(true)
    const [credentials, setCredentials] = useState({
        user: '',
        email: '',
        password: '',
        folder: '',
    })
    const [useDateRange, setUseDateRange] = useState(false)
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    // Mail data state
    const [mailData, setMailData] = useState(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedMail, setSelectedMail] = useState(null)
    const [filterType, setFilterType] = useState('all')

    const handleConnect = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        setMailData(null)

        try {
            const payload = {
                ...credentials,
                days: 1,
            }
            if (useDateRange && startDate) {
                payload.start_date = startDate
                payload.end_date = endDate || startDate
            }
            const result = await connectMail(payload)
            if (result.success) {
                setMailData(result)
                setShowConnectPopup(false)
            } else {
                setError(result.error || 'Baglanti kurulamadi.')
            }
        } catch (err) {
            setError('Sunucuya baglanamadi. Backend calisiyor mu?')
        } finally {
            setLoading(false)
        }
    }

    // --- Filtered Mails ---
    const filteredMails = useMemo(() => {
        if (!mailData?.mails) return []
        return mailData.mails.filter(m => {
            const matchesSearch = !searchTerm ||
                m.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                m.sender_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (m.ai_analysis?.ozet_aksiyon || '').toLowerCase().includes(searchTerm.toLowerCase())

            const matchesFilter = filterType === 'all' ||
                (filterType === 'unread' && !m.is_read) ||
                (filterType === 'attachments' && m.attachment_count > 0)

            return matchesSearch && matchesFilter
        })
    }, [mailData, searchTerm, filterType])

    // --- KPI Calculations ---
    const kpiData = useMemo(() => {
        if (!mailData?.mails) return null
        const mails = mailData.mails
        const senderMap = {}
        let unread = 0
        let withAttachments = 0
        let analyzed = 0

        mails.forEach(m => {
            const sender = m.sender_name || m.sender_email || 'Bilinmiyor'
            senderMap[sender] = (senderMap[sender] || 0) + 1
            if (!m.is_read) unread++
            if (m.attachment_count > 0) withAttachments++
            if (m.ai_analysis?.ozet_aksiyon) analyzed++
        })

        const topSenders = Object.entries(senderMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, count]) => ({ name, count, pct: Math.round((count / mails.length) * 100) }))

        return {
            total: mailData.total,
            unique: mailData.unique_total || mails.length,
            duplicateRemoved: mailData.duplicate_removed || 0,
            unread,
            withAttachments,
            analyzed,
            topSenders,
        }
    }, [mailData])

    // ---------- CONNECTION POPUP ----------
    if (showConnectPopup || !mailData) {
        return (
            <div style={{ position: 'relative' }}>
                {mailData && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100 }}
                         onClick={() => setShowConnectPopup(false)} />
                )}

                <div style={{
                    position: mailData ? 'fixed' : 'relative',
                    top: mailData ? '50%' : 'auto',
                    left: mailData ? '50%' : 'auto',
                    transform: mailData ? 'translate(-50%, -50%)' : 'none',
                    zIndex: mailData ? 101 : 'auto',
                    maxWidth: '560px',
                    margin: mailData ? '0' : '0 auto',
                    paddingTop: mailData ? '0' : '20px',
                    width: mailData ? '560px' : '100%',
                }}>
                    <div style={{ background: '#111118', borderRadius: '8px', border: '1px solid #1e1e2a', padding: '28px', position: 'relative', overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #6366F1, #8B5CF6, #FFC72C)' }} />

                        {mailData && (
                            <button onClick={() => setShowConnectPopup(false)} style={{ position: 'absolute', top: '12px', right: '12px', background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                                <X size={18} style={{ color: '#64748B' }} />
                            </button>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '3px', background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Shield size={18} style={{ color: '#6366F1' }} />
                            </div>
                            <div>
                                <h2 style={{ fontSize: '16px', fontWeight: '600', color: 'white', margin: 0 }}>Mail Baglantisi</h2>
                                <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0 0' }}>Outlook bilgilerinizi girin</p>
                            </div>
                        </div>

                        <form onSubmit={handleConnect}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                {/* Kullanici Adi */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#94A3B8', marginBottom: '6px' }}>Kullanici Adi</label>
                                    <div style={{ position: 'relative' }}>
                                        <User size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                                        <input type="text" placeholder="or: EXT02D54222" value={credentials.user}
                                            onChange={e => setCredentials(p => ({ ...p, user: e.target.value }))}
                                            className="w-full text-sm text-white placeholder-[#475569]"
                                            style={{ paddingLeft: '40px', paddingRight: '16px', paddingTop: '10px', paddingBottom: '10px', background: '#0a0a0f', border: '1px solid #1e1e2a', borderRadius: '3px', outline: 'none' }}
                                            required />
                                    </div>
                                </div>

                                {/* E-posta */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#94A3B8', marginBottom: '6px' }}>E-posta Adresi</label>
                                    <div style={{ position: 'relative' }}>
                                        <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                                        <input type="email" placeholder="or: ad.soyad@sirket.com.tr" value={credentials.email}
                                            onChange={e => setCredentials(p => ({ ...p, email: e.target.value }))}
                                            className="w-full text-sm text-white placeholder-[#475569]"
                                            style={{ paddingLeft: '40px', paddingRight: '16px', paddingTop: '10px', paddingBottom: '10px', background: '#0a0a0f', border: '1px solid #1e1e2a', borderRadius: '3px', outline: 'none' }}
                                            required />
                                    </div>
                                </div>

                                {/* Sifre */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#94A3B8', marginBottom: '6px' }}>Sifre</label>
                                    <div style={{ position: 'relative' }}>
                                        <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                                        <input type={showPassword ? 'text' : 'password'} placeholder="********" value={credentials.password}
                                            onChange={e => setCredentials(p => ({ ...p, password: e.target.value }))}
                                            className="w-full text-sm text-white placeholder-[#475569]"
                                            style={{ paddingLeft: '40px', paddingRight: '40px', paddingTop: '10px', paddingBottom: '10px', background: '#0a0a0f', border: '1px solid #1e1e2a', borderRadius: '3px', outline: 'none' }}
                                            required />
                                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}>
                                            {showPassword ? <EyeOff size={16} style={{ color: '#64748B' }} /> : <Eye size={16} style={{ color: '#64748B' }} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Hedef Klasor */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#94A3B8', marginBottom: '6px' }}>
                                        Hedef Klasor <span style={{ color: '#64748B' }}>(bos = Inbox)</span>
                                    </label>
                                    <div style={{ position: 'relative' }}>
                                        <FolderOpen size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                                        <input type="text" placeholder="or: Is Surecleri" value={credentials.folder}
                                            onChange={e => setCredentials(p => ({ ...p, folder: e.target.value }))}
                                            className="w-full text-sm text-white placeholder-[#475569]"
                                            style={{ paddingLeft: '40px', paddingRight: '16px', paddingTop: '10px', paddingBottom: '10px', background: '#0a0a0f', border: '1px solid #1e1e2a', borderRadius: '3px', outline: 'none' }} />
                                    </div>
                                </div>

                                {/* Date Range */}
                                <div style={{ background: '#0a0a0f', borderRadius: '4px', border: '1px solid #1e1e2a', padding: '14px' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                                        <input type="checkbox" checked={useDateRange} onChange={e => setUseDateRange(e.target.checked)}
                                            style={{ accentColor: '#6366F1', width: '16px', height: '16px' }} />
                                        <Calendar size={16} style={{ color: useDateRange ? '#6366F1' : '#64748B' }} />
                                        <span style={{ fontSize: '13px', fontWeight: '500', color: useDateRange ? '#E2E8F0' : '#94A3B8' }}>Tarih araligi belirle</span>
                                    </label>
                                    {useDateRange && (
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '11px', color: '#94A3B8', marginBottom: '4px' }}>Baslangic</label>
                                                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                                                    className="w-full text-sm text-white"
                                                    style={{ padding: '8px 10px', background: '#111118', border: '1px solid #1e1e2a', borderRadius: '3px', outline: 'none', colorScheme: 'dark' }}
                                                    required={useDateRange} />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '11px', color: '#94A3B8', marginBottom: '4px' }}>Bitis</label>
                                                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                                                    className="w-full text-sm text-white"
                                                    style={{ padding: '8px 10px', background: '#111118', border: '1px solid #1e1e2a', borderRadius: '3px', outline: 'none', colorScheme: 'dark' }} />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {error && (
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '3px' }}>
                                        <AlertCircle size={16} style={{ color: '#F87171', marginTop: '1px', flexShrink: 0 }} />
                                        <p style={{ fontSize: '13px', color: '#F87171', margin: 0 }}>{error}</p>
                                    </div>
                                )}

                                <button type="submit" disabled={loading}
                                    style={{
                                        width: '100%', padding: '12px', border: 'none', borderRadius: '3px',
                                        background: loading ? '#475569' : 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                                        color: 'white', fontWeight: '600', fontSize: '14px', cursor: loading ? 'not-allowed' : 'pointer',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                        boxShadow: loading ? 'none' : '0 4px 16px rgba(99,102,241,0.3)',
                                    }}>
                                    {loading ? (
                                        <><Loader2 size={18} className="animate-spin" /> Mailler analiz ediliyor...</>
                                    ) : (
                                        <><Zap size={18} /> Baglan ve Mailleri Getir</>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        )
    }

    // ---------- MAIL DASHBOARD VIEW ----------
    return (
        <div style={{ paddingLeft: '0', paddingRight: '0' }}>
            {/* Top Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Mail size={18} style={{ color: 'white' }} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '18px', fontWeight: '700', color: 'white', margin: 0 }}>Mail Analiz Dashboard</h1>
                        <p style={{ fontSize: '11px', color: '#71717a', margin: '2px 0 0 0' }}>
                            {mailData.folder} | {kpiData.unique} tekil konu ({kpiData.duplicateRemoved} duplike cikarildi) | Corpix AI ile analiz edildi
                        </p>
                    </div>
                </div>
                <button onClick={() => setShowConnectPopup(true)}
                    style={{ padding: '8px 16px', borderRadius: '6px', background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#A5B4FC', fontSize: '12px', fontWeight: '500' }}>
                    <RefreshCw size={14} /> Yeniden Baglan
                </button>
            </div>

            {/* KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', marginBottom: '24px' }}>
                <KPIBox icon={Inbox} label="Toplam Mail" value={kpiData.total} color="#6366F1" />
                <KPIBox icon={Filter} label="Tekil Konu" value={kpiData.unique} color="#8B5CF6" />
                <KPIBox icon={MailOpen} label="Okunmamis" value={kpiData.unread} color="#F59E0B" />
                <KPIBox icon={Paperclip} label="Ekli Mail" value={kpiData.withAttachments} color="#10B981" />
                <KPIBox icon={CheckCircle} label="Analiz Edilen" value={kpiData.analyzed} color="#3B82F6" />
            </div>

            {/* Two Column: Top Senders + Info */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px', marginBottom: '24px' }}>
                {/* Top Senders */}
                <div style={{ background: '#111118', border: '1px solid #1e1e2a', borderRadius: '6px', padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                        <Users size={14} style={{ color: '#8B5CF6' }} />
                        <h3 style={{ fontSize: '11px', fontWeight: '700', color: 'white', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>En Aktif Gonderenler</h3>
                    </div>
                    {kpiData.topSenders.map((sender, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                            <div style={{ width: '28px', height: '28px', borderRadius: '4px', flexShrink: 0, background: `rgba(99,102,241,${0.3 - i * 0.04})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: '700', color: 'white' }}>
                                {i + 1}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: '12px', color: '#E2E8F0', fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sender.name}</div>
                                <div style={{ fontSize: '10px', color: '#64748B' }}>{sender.count} mail ({sender.pct}%)</div>
                            </div>
                            <div style={{ width: '60px', height: '4px', borderRadius: '2px', background: '#1e1e2a', overflow: 'hidden' }}>
                                <div style={{ width: `${sender.pct}%`, height: '100%', background: '#6366F1', borderRadius: '2px' }} />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Info Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {kpiData.duplicateRemoved > 0 && (
                        <div style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '6px', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <Filter size={18} style={{ color: '#8B5CF6' }} />
                            <div>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#C4B5FD' }}>{kpiData.duplicateRemoved} duplike mail cikarildi</div>
                                <div style={{ fontSize: '11px', color: '#7C7C8A', marginTop: '2px' }}>Ayni konudan birden fazla mail bulundu. Tam zincir Corpix'e gonderildi ve analiz detayinda gosteriliyor.</div>
                            </div>
                        </div>
                    )}
                    <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '6px', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <CheckCircle size={18} style={{ color: '#22C55E' }} />
                        <div>
                            <div style={{ fontSize: '13px', fontWeight: '600', color: '#86EFAC' }}>Corpix AI Analiz Tamamlandi</div>
                            <div style={{ fontSize: '11px', color: '#7C7C8A', marginTop: '2px' }}>
                                {kpiData.analyzed} mail basariyla analiz edildi. Sonuclar deneme.txt dosyasina yazildi.
                            </div>
                        </div>
                    </div>
                    <div style={{ background: '#111118', border: '1px solid #1e1e2a', borderRadius: '6px', padding: '20px', flex: 1 }}>
                        <h3 style={{ fontSize: '11px', fontWeight: '700', color: 'white', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 16px 0' }}>Ozet Istatistikler</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                            <StatItem label="Toplam Cekilen" value={kpiData.total} />
                            <StatItem label="Tekil Konu" value={kpiData.unique} />
                            <StatItem label="Duplike Cikarilan" value={kpiData.duplicateRemoved} />
                            <StatItem label="Okunmamis" value={kpiData.unread} />
                            <StatItem label="Ek Iceren" value={kpiData.withAttachments} />
                            <StatItem label="AI Analiz" value={kpiData.analyzed} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Search & Filter */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                    <input type="text" placeholder="Konu, gonderen veya analiz icinde ara..."
                        value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                        className="w-full text-sm text-white placeholder-[#475569]"
                        style={{ paddingLeft: '40px', paddingRight: '16px', paddingTop: '10px', paddingBottom: '10px', background: '#111118', border: '1px solid #1e1e2a', borderRadius: '3px', outline: 'none' }} />
                </div>
                <div style={{ display: 'flex', gap: '4px', background: '#111118', borderRadius: '3px', border: '1px solid #1e1e2a', padding: '4px' }}>
                    {[
                        { key: 'all', label: 'Tumu', icon: Inbox },
                        { key: 'unread', label: 'Okunmamis', icon: MailOpen },
                        { key: 'attachments', label: 'Ekli', icon: Paperclip },
                    ].map(f => (
                        <button key={f.key} onClick={() => setFilterType(f.key)}
                            style={{
                                padding: '6px 12px', borderRadius: '4px', border: 'none', cursor: 'pointer',
                                background: filterType === f.key ? 'rgba(99,102,241,0.2)' : 'transparent',
                                color: filterType === f.key ? '#A5B4FC' : '#64748B',
                                fontSize: '12px', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '4px',
                            }}>
                            <f.icon size={13} /> {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Mail Analysis List */}
            <div style={{ background: '#111118', borderRadius: '6px', border: '1px solid #1e1e2a', overflow: 'hidden' }}>
                <div style={{ padding: '10px 18px', borderBottom: '1px solid #1e1e2a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '11px', fontWeight: '600', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {filteredMails.length} analiz gosteriliyor
                    </span>
                    <span style={{ fontSize: '10px', color: '#52525b' }}>Corpix AI Analiz | Tekil Konu | Tam Zincir</span>
                </div>

                {filteredMails.length === 0 ? (
                    <div style={{ padding: '48px 16px', textAlign: 'center' }}>
                        <Mail size={40} style={{ color: '#1e1e2a', marginBottom: '12px' }} />
                        <p style={{ fontSize: '14px', color: '#64748B' }}>
                            {searchTerm ? 'Arama sonucu bulunamadi.' : 'Bu klasorde mail bulunamadi.'}
                        </p>
                    </div>
                ) : (
                    filteredMails.map((mail, i) => {
                        const isSelected = selectedMail === i
                        const ai = mail.ai_analysis || {}

                        return (
                            <div key={i}
                                onClick={() => setSelectedMail(isSelected ? null : i)}
                                style={{
                                    padding: '16px 18px', cursor: 'pointer',
                                    borderBottom: i < filteredMails.length - 1 ? '1px solid rgba(30,30,42,0.8)' : 'none',
                                    background: isSelected ? 'rgba(99,102,241,0.06)' : 'transparent',
                                    transition: 'background 0.15s ease'
                                }}
                                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(51,65,85,0.1)' }}
                                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = isSelected ? 'rgba(99,102,241,0.06)' : 'transparent' }}
                            >
                                {/* Mail Header */}
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                                    <div style={{
                                        width: '36px', height: '36px', borderRadius: '4px', flexShrink: 0,
                                        background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '13px', fontWeight: '700', color: 'white', marginTop: '2px'
                                    }}>
                                        {(mail.sender_name || mail.sender_email || '?').charAt(0).toUpperCase()}
                                    </div>

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                            <span style={{ fontSize: '13px', fontWeight: '600', color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {mail.subject}
                                            </span>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, marginLeft: '12px' }}>
                                                {mail.thread_count > 1 && (
                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '10px', color: '#A5B4FC', background: 'rgba(99,102,241,0.15)', padding: '2px 6px', borderRadius: '3px', whiteSpace: 'nowrap' }}>
                                                        {mail.thread_count} mail
                                                    </span>
                                                )}
                                                {mail.attachment_count > 0 && (
                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '10px', color: '#94A3B8' }}>
                                                        <Paperclip size={11} /> {mail.attachment_count}
                                                    </span>
                                                )}
                                                <span style={{ fontSize: '10px', color: '#64748B', whiteSpace: 'nowrap' }}>{mail.date}</span>
                                            </div>
                                        </div>

                                        {/* AI Ozet - her zaman goster */}
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', marginTop: '4px' }}>
                                            <FileText size={12} style={{ color: '#22C55E', marginTop: '2px', flexShrink: 0 }} />
                                            <p style={{ fontSize: '12px', color: '#94A3B8', margin: 0, lineHeight: '1.5', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: isSelected ? 10 : 2, WebkitBoxOrient: 'vertical' }}>
                                                {ai.ozet_aksiyon || 'Analiz bekleniyor...'}
                                            </p>
                                        </div>
                                    </div>

                                    <div style={{ flexShrink: 0, marginTop: '8px' }}>
                                        {isSelected ? <ChevronUp size={14} style={{ color: '#6366F1' }} /> : <ChevronDown size={14} style={{ color: '#3a3a4a' }} />}
                                    </div>
                                </div>

                                {/* Expanded Detail */}
                                {isSelected && (
                                    <div style={{ marginTop: '14px', marginLeft: '50px' }}>
                                        {/* Gonderen */}
                                        <div style={{ fontSize: '11px', color: '#64748B', marginBottom: '10px' }}>
                                            Gonderen: {mail.sender_name} &lt;{mail.sender_email}&gt;
                                        </div>

                                        {/* Gorsel Analiz */}
                                        {ai.image_analysis && ai.image_analysis !== 'Gorsel Yok' && (
                                            <div style={{ padding: '12px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '4px', marginBottom: '10px' }}>
                                                <div style={{ fontSize: '10px', fontWeight: '600', color: '#60A5FA', textTransform: 'uppercase', marginBottom: '6px' }}>Gorsel Analiz</div>
                                                <p style={{ fontSize: '12px', color: '#94A3B8', margin: 0, lineHeight: '1.5' }}>{ai.image_analysis}</p>
                                            </div>
                                        )}

                                        {/* Ozet & Aksiyon */}
                                        <div style={{ padding: '12px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '4px', marginBottom: '10px' }}>
                                            <div style={{ fontSize: '10px', fontWeight: '600', color: '#86EFAC', textTransform: 'uppercase', marginBottom: '6px' }}>Ozet & Aksiyon</div>
                                            <p style={{ fontSize: '12px', color: '#E2E8F0', margin: 0, lineHeight: '1.6' }}>{ai.ozet_aksiyon || 'Analiz yapilamadi'}</p>
                                        </div>

                                        {/* Mail Zinciri - tum thread mailleri */}
                                        {mail.thread_mails && mail.thread_mails.length > 0 ? (
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: '600', color: '#71717a', textTransform: 'uppercase', marginBottom: '8px' }}>
                                                    Mail Zinciri ({mail.thread_mails.length} mail)
                                                </div>
                                                {mail.thread_mails.map((tm, ti) => (
                                                    <div key={ti} style={{
                                                        padding: '10px 12px',
                                                        background: ti === 0 ? 'rgba(99,102,241,0.05)' : '#0a0a0f',
                                                        border: `1px solid ${ti === 0 ? 'rgba(99,102,241,0.2)' : '#1e1e2a'}`,
                                                        borderRadius: '4px',
                                                        marginBottom: '6px'
                                                    }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                                                            <span style={{ fontSize: '11px', color: ti === 0 ? '#A5B4FC' : '#94A3B8', fontWeight: '600' }}>
                                                                {tm.sender_name || tm.sender_email}
                                                                {ti === 0 && <span style={{ marginLeft: '6px', fontSize: '9px', color: '#6366F1', background: 'rgba(99,102,241,0.15)', padding: '1px 5px', borderRadius: '2px' }}>EN SON</span>}
                                                            </span>
                                                            <span style={{ fontSize: '10px', color: '#64748B', whiteSpace: 'nowrap', marginLeft: '8px' }}>{tm.date}</span>
                                                        </div>
                                                        <div style={{ fontSize: '10px', color: '#52525b', marginBottom: '5px', fontStyle: 'italic' }}>{tm.subject}</div>
                                                        {tm.body_preview && (
                                                            <p style={{ fontSize: '11px', color: '#71717a', margin: 0, lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                                                                {tm.body_preview}
                                                            </p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : mail.body_preview ? (
                                            <div style={{ padding: '12px', background: '#0a0a0f', borderRadius: '4px', border: '1px solid #1e1e2a' }}>
                                                <div style={{ fontSize: '10px', fontWeight: '600', color: '#71717a', textTransform: 'uppercase', marginBottom: '6px' }}>Mail Icerigi</div>
                                                <p style={{ fontSize: '11px', color: '#71717a', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-wrap' }}>{mail.body_preview}</p>
                                            </div>
                                        ) : null}
                                    </div>
                                )}
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    )
}

// --- Helper Components ---
function KPIBox({ icon: Icon, label, value, color }) {
    return (
        <div style={{ background: '#111118', border: '1px solid #1e1e2a', borderRadius: '6px', padding: '16px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-15px', right: '-15px', width: '50px', height: '50px', borderRadius: '50%', background: `${color}10` }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '10px', fontWeight: '600', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
                <div style={{ width: '28px', height: '28px', borderRadius: '4px', background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={13} style={{ color }} />
                </div>
            </div>
            <div style={{ fontSize: '22px', fontWeight: '800', color: 'white' }}>{value}</div>
        </div>
    )
}

function StatItem({ label, value }) {
    return (
        <div>
            <div style={{ fontSize: '10px', color: '#71717a', marginBottom: '4px' }}>{label}</div>
            <div style={{ fontSize: '18px', fontWeight: '700', color: 'white' }}>{value}</div>
        </div>
    )
}
