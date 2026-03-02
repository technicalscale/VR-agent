import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Layout({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!user) return
    fetchUnread()
    const channel = supabase
      .channel('notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => {
        fetchUnread()
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user])

  async function fetchUnread() {
    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .or(`user_id.eq.${user.id},user_id.is.null`)
      .eq('read', false)
    setUnreadCount(count || 0)
  }

  const hideNav = ['/assessment', '/privacy'].some(p => location.pathname.startsWith(p))

  return (
    <div className="app-container">
      <main className="main-content" style={{ paddingBottom: hideNav ? 0 : 70 }}>
        {children}
      </main>
      {!hideNav && (
        <nav className="bottom-nav">
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
            <span className="nav-icon">🏠</span>
            <span className="nav-label">Αρχική</span>
          </NavLink>
          <NavLink to="/salaries" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">💰</span>
            <span className="nav-label">Μισθοί</span>
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">👤</span>
            <span className="nav-label">Προφίλ</span>
          </NavLink>
          <NavLink to="/notifications" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">🔔</span>
            <span className="nav-label">Ειδοποιήσεις</span>
            {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
          </NavLink>
        </nav>
      )}
    </div>
  )
}
