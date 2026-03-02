import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'

const TYPE_ICONS = {
  new_article: '📰',
  new_poll: '📊',
  opportunity: '💼',
  system: '🔔',
}

export default function Notifications() {
  const { user, assessmentCompleted } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchNotifications()
  }, [user])

  async function fetchNotifications() {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .or(`user_id.eq.${user.id},user_id.is.null`)
      .order('created_at', { ascending: false })
    setNotifications(data || [])
    setLoading(false)
  }

  async function handleTap(notif) {
    if (!notif.read) {
      await supabase.from('notifications').update({ read: true }).eq('id', notif.id)
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n))
    }
    if (notif.link) navigate(notif.link)
  }

  function timeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 60) return `${mins} λεπτά πριν`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours} ώρες πριν`
    const days = Math.floor(hours / 24)
    return `${days} ημέρες πριν`
  }

  if (loading) {
    return (
      <div className="page-content">
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
    )
  }

  return (
    <div className="page-content">
      <h1 className="page-title">🔔 Ειδοποιήσεις</h1>

      {notifications.length === 0 ? (
        <div className="empty-state">
          <p className="empty-icon">🔔</p>
          <p>Δεν έχεις ειδοποιήσεις.</p>
          {!assessmentCompleted && (
            <p className="empty-hint">
              Συμπλήρωσε την Αξιολόγηση για ειδοποιήσεις ευκαιριών!
            </p>
          )}
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map(notif => (
            <div
              key={notif.id}
              className={`notification-item ${!notif.read ? 'unread' : ''}`}
              onClick={() => handleTap(notif)}
            >
              <span className="notif-icon">{TYPE_ICONS[notif.type] || '🔔'}</span>
              <div className="notif-content">
                <p className="notif-title">{notif.title}</p>
                <p className="notif-message">{notif.message}</p>
                <span className="notif-time">{timeAgo(notif.created_at)}</span>
              </div>
              {!notif.read && <span className="notif-dot" />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
