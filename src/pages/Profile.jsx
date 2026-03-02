import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export default function Profile() {
  const { user, profile, signOut, assessmentCompleted } = useAuth()
  const navigate = useNavigate()
  const [assessment, setAssessment] = useState(null)
  const [referralCount, setReferralCount] = useState(0)
  const [copied, setCopied] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  useEffect(() => {
    if (assessmentCompleted && user) {
      supabase.from('assessments').select('*').eq('user_id', user.id).single()
        .then(({ data }) => setAssessment(data))
    }
    if (user) {
      supabase.from('referrals').select('*', { count: 'exact', head: true })
        .eq('referrer_user_id', user.id)
        .then(({ count }) => setReferralCount(count || 0))
    }
  }, [user, assessmentCompleted])

  async function handleDelete() {
    // Delete user data
    await supabase.from('poll_votes').delete().eq('user_id', user.id)
    await supabase.from('notifications').delete().eq('user_id', user.id)
    await supabase.from('assessments').delete().eq('user_id', user.id)
    await supabase.from('referrals').delete().eq('referrer_user_id', user.id)
    await supabase.from('referrals').delete().eq('referred_user_id', user.id)
    await supabase.from('users').delete().eq('id', user.id)
    await signOut()
  }

  function copyReferralLink() {
    const link = `${window.location.origin}?ref=${profile?.referral_code}`
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const referralLink = `${window.location.origin}?ref=${profile?.referral_code}`

  return (
    <div className="page-content">
      <h1 className="page-title">👤 Προφίλ</h1>

      {/* Basic Info */}
      <div className="profile-header-card">
        <div className="profile-avatar">
          {user?.user_metadata?.avatar_url ? (
            <img src={user.user_metadata.avatar_url} alt="" className="avatar-img" />
          ) : (
            <div className="avatar-placeholder">{profile?.name?.[0] || '?'}</div>
          )}
        </div>
        <div className="profile-info">
          <h2>{profile?.name}</h2>
          <p className="profile-email">{profile?.email}</p>
          <p className="profile-phone">{profile?.phone}</p>
          {assessmentCompleted ? (
            <span className="badge badge-success">Προφίλ 100% ✓</span>
          ) : (
            <span className="badge badge-warning">Προφίλ {profile?.profile_completion_pct || 10}%</span>
          )}
        </div>
      </div>

      {/* Assessment not done */}
      {!assessmentCompleted && (
        <div className="profile-assessment-cta">
          <div className="progress-ring-wrapper">
            <svg className="progress-ring" viewBox="0 0 100 100">
              <circle className="progress-ring-bg" cx="50" cy="50" r="45" />
              <circle
                className="progress-ring-fill"
                cx="50" cy="50" r="45"
                strokeDasharray={`${(profile?.profile_completion_pct || 10) * 2.83} 283`}
              />
            </svg>
            <span className="progress-ring-text">{profile?.profile_completion_pct || 10}%</span>
          </div>
          <h3>Το προφίλ σου είναι {profile?.profile_completion_pct || 10}% ολοκληρωμένο</h3>
          <ul className="profile-reasons">
            <li>✓ Μάθε πόσο πρέπει να πληρώνεσαι</li>
            <li>✓ Ειδοποιήσου για ευκαιρίες</li>
            <li>✓ Δες τι πληρώνουν οι εργοδότες</li>
          </ul>
          <button className="btn btn-primary btn-full" onClick={() => navigate('/assessment')}>
            Ξεκίνα την Αξιολόγηση (5 λεπτά)
          </button>
        </div>
      )}

      {/* Assessment done - show details */}
      {assessmentCompleted && assessment && (
        <div className="profile-details">
          <div className="detail-card">
            <span className="detail-label">Ρόλος</span>
            <span className="detail-value">{assessment.role}</span>
          </div>
          <div className="detail-card">
            <span className="detail-label">Εμπειρία</span>
            <span className="detail-value">{assessment.years_experience} χρόνια</span>
          </div>
          <div className="detail-card">
            <span className="detail-label">Εξειδικεύσεις</span>
            <div className="tags">
              {(assessment.specializations || []).map((s, i) => (
                <span key={i} className="tag">{s}</span>
              ))}
            </div>
          </div>
          <div className="detail-card">
            <span className="detail-label">Περιοχή</span>
            <span className="detail-value">{assessment.region}</span>
          </div>
          <div className="detail-card">
            <span className="detail-label">Εκτιμώμενος Μισθός</span>
            <span className="detail-value estimate">
              €{assessment.estimated_salary_low?.toLocaleString('el-GR')} - €{assessment.estimated_salary_high?.toLocaleString('el-GR')} /μήνα
            </span>
          </div>

          <div className="notifications-active">
            📍 Ειδοποιήσεις ενεργές για: <strong>{assessment.region}</strong> ✓
          </div>

          <button className="btn btn-secondary btn-full" onClick={() => navigate('/assessment')}>
            Επεξεργασία Προφίλ
          </button>
        </div>
      )}

      {/* Referral */}
      <div className="referral-section">
        <h3>Πρόσκαλε Συνάδελφο</h3>
        <div className="referral-link-box">
          <input type="text" readOnly value={referralLink} className="referral-input" />
          <button className="btn btn-secondary btn-sm" onClick={copyReferralLink}>
            {copied ? 'Αντιγράφηκε!' : 'Αντιγραφή'}
          </button>
        </div>
        <p className="referral-count">Έχεις προσκαλέσει {referralCount} συναδέλφους</p>
      </div>

      {/* Actions */}
      <div className="profile-actions">
        <button className="btn btn-secondary btn-full" onClick={signOut}>
          Αποσύνδεση
        </button>
        <button className="delete-account-link" onClick={() => setShowDeleteModal(true)}>
          Διαγραφή Λογαριασμού
        </button>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <h3>Διαγραφή Λογαριασμού</h3>
            <p>Είσαι σίγουρος; Όλα τα δεδομένα σου θα διαγραφούν οριστικά.</p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>
                Ακύρωση
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Διαγραφή
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
