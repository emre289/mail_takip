import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, Mail, Menu, X, Settings, Lock, Cpu } from 'lucide-react'

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const location = useLocation()

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ background: '#0a0a0f' }}>
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-52' : 'w-14'} flex-shrink-0 flex flex-col transition-all duration-300`}
             style={{ background: '#0d0d14', borderRight: '1px solid #1a1a24' }}>
        {/* Logo */}
        <div className="flex items-center justify-between px-3" style={{ height: '56px', borderBottom: '1px solid #1a1a24' }}>
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <Cpu size={20} className="text-[#FFC72C]" />
              <div>
                <div className="text-[11px] font-bold tracking-[0.2em] text-white">I.C.T.</div>
                <div className="text-[8px] tracking-[0.15em] uppercase" style={{ color: '#52525b' }}>AGENT PLATFORM</div>
              </div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 hover:text-white transition-colors"
            style={{ color: '#52525b' }}
          >
            {sidebarOpen ? <X size={14} /> : <Menu size={14} />}
          </button>
        </div>

        {/* Tools label */}
        {sidebarOpen && (
          <div className="px-4 pt-4 pb-2">
            <span className="text-[9px] font-bold tracking-[0.2em] uppercase" style={{ color: '#3a3a4a' }}>TOOLS</span>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 pb-2" style={{ paddingTop: sidebarOpen ? '0' : '12px' }}>
          {/* Overview link */}
          <Link
            to="/"
            className={`flex items-center gap-2.5 px-3 py-2 mb-0.5 transition-colors ${location.pathname === '/'
              ? 'text-white'
              : 'hover:text-white'
              }`}
            style={{
              color: location.pathname === '/' ? '#fff' : '#71717a',
              background: location.pathname === '/' ? '#1a1a24' : 'transparent',
              borderRadius: '3px',
              fontSize: '11px',
              fontWeight: 500,
              letterSpacing: '0.05em',
            }}
          >
            <LayoutDashboard size={15} />
            {sidebarOpen && <span className="uppercase tracking-wider">Overview</span>}
          </Link>

          {/* Mail link */}
          <Link
            to="/mail"
            className={`flex items-center gap-2.5 px-3 py-2 mb-0.5 transition-colors ${location.pathname === '/mail'
              ? 'text-white'
              : 'hover:text-white'
              }`}
            style={{
              color: location.pathname === '/mail' ? '#fff' : '#71717a',
              background: location.pathname === '/mail' ? '#1a1a24' : 'transparent',
              borderRadius: '3px',
              fontSize: '11px',
              fontWeight: 500,
              letterSpacing: '0.05em',
            }}
          >
            <Mail size={15} style={{ color: location.pathname === '/mail' ? '#6366F1' : '#52525b' }} />
            {sidebarOpen && <span className="uppercase tracking-wider">Mail</span>}
          </Link>

          {/* Spacer */}
          <div className="flex-1" />
        </nav>

        {/* Admin Settings at bottom */}
        <div className="px-2 pb-3" style={{ borderTop: '1px solid #1a1a24', paddingTop: '8px' }}>
          <div className="flex items-center gap-2.5 px-3 py-2" style={{ color: '#3a3a4a', fontSize: '11px', letterSpacing: '0.05em' }}>
            <Settings size={15} />
            {sidebarOpen && (
              <>
                <span className="uppercase tracking-wider">Admin</span>
                <Lock size={11} className="ml-auto" />
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ background: '#0a0a0f' }}>
        {/* Header */}
        <header style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '56px',
          borderBottom: '1px solid #1a1a24',
          paddingLeft: '24px',
          paddingRight: '24px',
          background: '#0a0a0f',
        }}>
          <div className="flex items-center gap-2">
            <span style={{ color: '#3a3a4a', fontSize: '14px' }}>[ ]</span>
            <h1 className="text-sm font-bold text-white uppercase tracking-[0.1em]">
              {location.pathname === '/mail' ? 'Mail Analytics' : 'Overview'}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[10px]" style={{ color: '#52525b' }}>
              Last updated {new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto" style={{ background: '#0a0a0f', padding: '20px 24px' }}>
          {children}
        </main>
      </div>
    </div>
  )
}
