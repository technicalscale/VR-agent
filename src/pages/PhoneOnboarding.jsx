import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'

function generateReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export default function PhoneOnboarding() {
  const { user, profile, createProfile, updateProfile, fetchProfile } = useAuth()
  const [phone, setPhone] = useState('')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validatePhone(p) {
    const cleaned = p.replace(/\s/g, '')
    return /^(\+30)?69\d{8}$/.test(cleaned)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!validatePhone(phone)) {
      setError('Παρακαλώ εισάγετε έγκυρο ελληνικό κινητό (69XXXXXXXX)')
      return
    }
    if (!consent) {
      setError('Πρέπει να συμφωνήσετε με την Πολιτική Απορρήτου')
      return
    }

    setSubmitting(true)

    const cleanPhone = phone.replace(/\s/g, '')

    if (!profile) {
      // Create new profile
      const { error: err } = await createProfile({
        id: user.id,
        email: user.email,
        name: user.user_metadata?.full_name || user.email,
        phone: cleanPhone,
        consent_given: true,
        consent_date: new Date().toISOString(),
        referral_code: generateReferralCode(),
      })
      if (err) {
        setError('Σφάλμα κατά τη δημιουργία προφίλ. Δοκιμάστε ξανά.')
        setSubmitting(false)
        return
      }

      // Handle referral
      const refCode = sessionStorage.getItem('referral_code')
      if (refCode) {
        const { data: referrer } = await supabase
          .from('users')
          .select('id')
          .eq('referral_code', refCode)
          .single()
        if (referrer) {
          await supabase.from('referrals').insert({
            referrer_user_id: referrer.id,
            referred_user_id: user.id,
          })
        }
        sessionStorage.removeItem('referral_code')
      }
    } else {
      // Update existing profile with phone
      await updateProfile({
        phone: cleanPhone,
        consent_given: true,
        consent_date: new Date().toISOString(),
      })
    }

    await fetchProfile(user.id)
    setSubmitting(false)
  }

  return (
    <div className="onboarding-page">
      <div className="onboarding-card">
        <div className="logo-text" style={{ marginBottom: 24, textAlign: 'center' }}>
          <span className="logo-fiber">Fiber</span>
          <span className="logo-jobs">Jobs</span>
          <span className="logo-gr">.gr</span>
        </div>

        <h2>Καλώς ήρθες!</h2>
        <p className="onboarding-subtitle">
          Χρειαζόμαστε τον αριθμό κινητού σου για να μπορούμε να σε ενημερώνουμε για ευκαιρίες.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="phone">Κινητό Τηλέφωνο</label>
            <input
              id="phone"
              type="tel"
              placeholder="69XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="form-input"
              autoComplete="tel"
            />
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              Συμφωνώ με την{' '}
              <Link to="/privacy" target="_blank">Πολιτική Απορρήτου</Link>{' '}
              και την επεξεργασία των δεδομένων μου για σκοπούς εύρεσης ευκαιριών εργασίας
            </span>
          </label>

          {error && <p className="form-error">{error}</p>}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? 'Αποθήκευση...' : 'Συνέχεια'}
          </button>
        </form>
      </div>
    </div>
  )
}
