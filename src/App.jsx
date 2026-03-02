import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import HomeFeed from './pages/HomeFeed'
import SalaryExplorer from './pages/SalaryExplorer'
import Profile from './pages/Profile'
import Notifications from './pages/Notifications'
import Assessment from './pages/Assessment'
import ArticlePage from './pages/ArticlePage'
import Privacy from './pages/Privacy'
import AuthCallback from './pages/AuthCallback'
import PhoneOnboarding from './pages/PhoneOnboarding'

function AppRoutes() {
  const { user, profile, loading, needsPhone, needsOnboarding } = useAuth()

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p>Φόρτωση...</p>
      </div>
    )
  }

  // Not logged in — show landing
  if (!user) {
    return (
      <Routes>
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    )
  }

  // Logged in but needs phone/consent
  if (needsOnboarding || needsPhone) {
    return (
      <Routes>
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="*" element={<PhoneOnboarding />} />
      </Routes>
    )
  }

  // Fully logged in
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomeFeed />} />
        <Route path="/salaries" element={<SalaryExplorer />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/assessment" element={<Assessment />} />
        <Route path="/article/:id" element={<ArticlePage />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
