import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Inbox, MailOpen, Paperclip, Clock, Users, AlertTriangle, ArrowRight, Shield } from 'lucide-react'

export default function Dashboard() {
  const navigate = useNavigate()

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', paddingTop: '40px' }}>
      {/* Hero Section */}
      <div style={{
        textAlign: 'center',
        marginBottom: '48px',
      }}>
        <div style={{
          width: '72px', height: '72px', borderRadius: '16px',
          background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px auto',
          boxShadow: '0 12px 40px rgba(99,102,241,0.3)',
        }}>
          <Mail size={32} style={{ color: 'white' }} />
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'white', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>
          Mail Analytics
        </h1>
        <p style={{ fontSize: '14px', color: '#71717a', margin: 0 }}>
          Outlook maillerinizi analiz edin, KPI'larla takip edin
        </p>
      </div>

      {/* Mail Card */}
      <div
        onClick={() => navigate('/mail')}
        style={{
          background: '#111118',
          border: '1px solid #1e1e2a',
          borderRadius: '8px',
          padding: '32px',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          position: 'relative',
          overflow: 'hidden',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = '#6366F1'
          e.currentTarget.style.boxShadow = '0 8px 32px rgba(99,102,241,0.15)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.borderColor = '#1e1e2a'
          e.currentTarget.style.boxShadow = 'none'
        }}
      >
        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{
              width: '56px', height: '56px', borderRadius: '12px',
              background: 'rgba(99,102,241,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Inbox size={24} style={{ color: '#6366F1' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: 'white', margin: '0 0 4px 0' }}>
                Mail Baglan ve Analiz Et
              </h2>
              <p style={{ fontSize: '13px', color: '#71717a', margin: 0 }}>
                Outlook hesabiniza baglanin, tarih araligi secin, mailleri analiz edin
              </p>
            </div>
          </div>
          <ArrowRight size={24} style={{ color: '#6366F1' }} />
        </div>

        {/* Feature highlights */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginTop: '28px', position: 'relative', zIndex: 1 }}>
          {[
            { icon: Shield, label: 'Guvenli Baglanti', color: '#10B981' },
            { icon: Clock, label: 'Tarih Araligi', color: '#F59E0B' },
            { icon: Users, label: 'Gonderen Analizi', color: '#3B82F6' },
            { icon: AlertTriangle, label: 'Aksiyon Takibi', color: '#EF4444' },
          ].map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <item.icon size={14} style={{ color: item.color }} />
              <span style={{ fontSize: '11px', color: '#71717a' }}>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Info Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginTop: '24px' }}>
        <div style={{ background: '#111118', borderRadius: '6px', border: '1px solid #1e1e2a', padding: '20px', textAlign: 'center' }}>
          <Inbox size={20} style={{ color: '#6366F1', marginBottom: '8px' }} />
          <div style={{ fontSize: '12px', fontWeight: '600', color: '#94A3B8', marginBottom: '4px' }}>Toplam Mail</div>
          <div style={{ fontSize: '11px', color: '#52525b' }}>Tum mailleri goruntuler</div>
        </div>
        <div style={{ background: '#111118', borderRadius: '6px', border: '1px solid #1e1e2a', padding: '20px', textAlign: 'center' }}>
          <MailOpen size={20} style={{ color: '#F59E0B', marginBottom: '8px' }} />
          <div style={{ fontSize: '12px', fontWeight: '600', color: '#94A3B8', marginBottom: '4px' }}>Tekil Konular</div>
          <div style={{ fontSize: '11px', color: '#52525b' }}>Ayni konudan en son mail</div>
        </div>
        <div style={{ background: '#111118', borderRadius: '6px', border: '1px solid #1e1e2a', padding: '20px', textAlign: 'center' }}>
          <Paperclip size={20} style={{ color: '#10B981', marginBottom: '8px' }} />
          <div style={{ fontSize: '12px', fontWeight: '600', color: '#94A3B8', marginBottom: '4px' }}>Gonderen Analizi</div>
          <div style={{ fontSize: '11px', color: '#52525b' }}>En aktif gonderenler</div>
        </div>
      </div>
    </div>
  )
}
