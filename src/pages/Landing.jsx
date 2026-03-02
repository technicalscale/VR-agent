import { useAuth } from '../hooks/useAuth'
import { Link } from 'react-router-dom'

const salaryData = [
  { role: 'Τεχνίτης', exp: '0-2 χρόνια', big: '€900 - €1.100', small: '€1.100 - €1.400' },
  { role: 'Τεχνίτης', exp: '3-5 χρόνια', big: '€1.100 - €1.400', small: '€1.400 - €1.800' },
  { role: 'Επικεφαλής', exp: '5+ χρόνια', big: '€1.400 - €1.800', small: '€1.800 - €2.200' },
  { role: 'Supervisor', exp: '7+ χρόνια', big: '€1.800 - €2.200', small: '€2.200 - €2.800' },
  { role: 'Τεχ. Διευθυντής', exp: '10+ χρόνια', big: '€2.200 - €2.800', small: '€2.800 - €3.500' },
]

export default function Landing() {
  const { signInWithGoogle } = useAuth()

  return (
    <div className="landing-page">
      {/* Hero */}
      <section className="hero">
        <div className="logo-text">
          <span className="logo-fiber">Fiber</span>
          <span className="logo-jobs">Jobs</span>
          <span className="logo-gr">.gr</span>
        </div>
        <h1>Η #1 πλατφόρμα καριέρας για τεχνικούς οπτικών ινών στην Ελλάδα</h1>
        <p className="hero-sub">
          Μάθε πόσο πρέπει να πληρώνεσαι. Ειδοποιήσου για ευκαιρίες κοντά σου. Μείνε ενημερωμένος.
        </p>
        <button className="btn btn-primary btn-lg" onClick={signInWithGoogle}>
          Ξεκίνα Δωρεάν →
        </button>
        <p className="hero-small">⏱ Εγγραφή σε 30 δευτερόλεπτα με Google</p>
      </section>

      {/* Value Props */}
      <section className="value-props">
        <div className="value-card">
          <span className="value-icon">💰</span>
          <h3>Δες τι πληρώνουν οι εργοδότες</h3>
          <p>Μάθε πόσο πρέπει να παίρνεις βάσει εμπειρίας, εξειδίκευσης και εταιρείας.</p>
        </div>
        <div className="value-card">
          <span className="value-icon">📍</span>
          <h3>Ευκαιρίες κοντά σου</h3>
          <p>Ειδοποιήσου πρώτος όταν ανοίγουν θέσεις στην περιοχή σου.</p>
        </div>
        <div className="value-card">
          <span className="value-icon">📰</span>
          <h3>Νέα & Εκπαίδευση</h3>
          <p>Τι γίνεται στον κλάδο, τι αλλάζει, πώς εξελίσσεσαι.</p>
        </div>
      </section>

      {/* Market Warning */}
      <section className="warning-banner">
        <p>
          ⚠️ Τα μεγάλα έργα FTTH στην Ελλάδα τελειώνουν σε 1-2 χρόνια. Πολλοί τεχνικοί θα μείνουν χωρίς δουλειά. Μάθε αν οι δεξιότητές σου σε καλύπτουν.
        </p>
      </section>

      {/* Salary Preview */}
      <section className="salary-preview">
        <h2>Μισθοί Τεχνικών Οπτικών Ινών</h2>
        <div className="salary-table-wrapper">
          <table className="salary-table blurred-values">
            <thead>
              <tr>
                <th>Ρόλος</th>
                <th>Εμπειρία</th>
                <th>Μεγάλη Εταιρεία</th>
                <th>Μικρή Εταιρεία</th>
              </tr>
            </thead>
            <tbody>
              {salaryData.map((row, i) => (
                <tr key={i}>
                  <td>{row.role}</td>
                  <td>{row.exp}</td>
                  <td className="blur-amount">{row.big}</td>
                  <td className="blur-amount">{row.small}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="salary-overlay">
            <div className="lock-card">
              <span className="lock-icon">🔒</span>
              <p>Κάνε δωρεάν εγγραφή για να δεις τους μισθούς</p>
              <button className="btn btn-primary" onClick={signInWithGoogle}>
                Εγγραφή με Google
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Poll Teaser */}
      <section className="poll-teaser">
        <h2>Τι λένε οι συνάδελφοί σου;</h2>
        <div className="poll-card locked">
          <p className="poll-question">Πόσο ικανοποιημένος είσαι με τον μισθό σου;</p>
          <div className="poll-options-preview">
            <div className="poll-option-preview">Πολύ ικανοποιημένος</div>
            <div className="poll-option-preview">Αρκετά</div>
            <div className="poll-option-preview">Ουδέτερος</div>
            <div className="poll-option-preview">Δυσαρεστημένος</div>
            <div className="poll-option-preview">Πολύ δυσαρεστημένος</div>
          </div>
          <div className="poll-overlay">
            <p>Κάνε εγγραφή για να ψηφίσεις και να δεις τι λένε οι συνάδελφοί σου</p>
            <button className="btn btn-primary btn-sm" onClick={signInWithGoogle}>
              Εγγραφή →
            </button>
          </div>
        </div>
      </section>

      {/* Articles Preview */}
      <section className="articles-preview">
        <h2>Νέα του Κλάδου</h2>
        <div className="article-preview-card">
          <div className="article-preview-badge">Αγορά Εργασίας</div>
          <h3>Τι θα γίνει όταν τελειώσουν τα έργα FTTH;</h3>
          <p>Τα μεγάλα έργα FTTH που τρέχουν αυτή τη στιγμή στην Ελλάδα πλησιάζουν στο τέλος τους...</p>
        </div>
        <div className="article-preview-card blurred-card">
          <div className="article-preview-badge">Εκπαίδευση</div>
          <h3>5 πιστοποιήσεις που αυξάνουν τον μισθό σου</h3>
          <p>Ποιες πιστοποιήσεις αξίζει να αποκτήσεις...</p>
          <div className="article-overlay">
            <button className="btn btn-primary btn-sm" onClick={signInWithGoogle}>
              Κάνε εγγραφή για να διαβάσεις →
            </button>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="social-proof">
        <p className="proof-stat">Ήδη <strong>150+</strong> τεχνικοί έχουν κάνει εγγραφή</p>
        <p className="proof-salary blurred-text">Μέσος μισθός τεχνικού: €1.450/μήνα</p>
      </section>

      {/* Final CTA */}
      <section className="final-cta">
        <h2>Γράψου δωρεάν σε 30 δευτερόλεπτα</h2>
        <button className="btn btn-primary btn-lg" onClick={signInWithGoogle}>
          <svg width="20" height="20" viewBox="0 0 24 24" style={{ marginRight: 8, verticalAlign: 'middle' }}>
            <path fill="#fff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
            <path fill="#fff" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#fff" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#fff" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Εγγραφή με Google
        </button>
        <p className="cta-sub">Χωρίς δεσμεύσεις. Χωρίς spam.</p>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p>© 2026 FiberJobs.gr | <Link to="/privacy">Πολιτική Απορρήτου</Link> | Επικοινωνία</p>
      </footer>
    </div>
  )
}
