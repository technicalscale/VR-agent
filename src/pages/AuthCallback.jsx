import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function AuthCallback() {
  const navigate = useNavigate()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        // Check referral code from URL
        const params = new URLSearchParams(window.location.search)
        const ref = params.get('ref')
        if (ref) {
          sessionStorage.setItem('referral_code', ref)
        }
        navigate('/', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    })
  }, [navigate])

  return (
    <div className="loading-screen">
      <div className="loading-spinner" />
      <p>Σύνδεση...</p>
    </div>
  )
}
