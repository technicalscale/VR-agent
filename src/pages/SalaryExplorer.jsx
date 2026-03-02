import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { isUnderpaid, isBigCompany } from '../lib/salaryCalc'

const salaryData = [
  { role: 'Τεχνίτης', exp: '0-2 χρόνια', big: '€900 - €1.100', small: '€1.100 - €1.400' },
  { role: 'Τεχνίτης', exp: '3-5 χρόνια', big: '€1.100 - €1.400', small: '€1.400 - €1.800' },
  { role: 'Επικεφαλής', exp: '5+ χρόνια', big: '€1.400 - €1.800', small: '€1.800 - €2.200' },
  { role: 'Supervisor', exp: '7+ χρόνια', big: '€1.800 - €2.200', small: '€2.200 - €2.800' },
  { role: 'Τεχ. Διευθυντής', exp: '10+ χρόνια', big: '€2.200 - €2.800', small: '€2.800 - €3.500' },
]

export default function SalaryExplorer() {
  const { user, assessmentCompleted } = useAuth()
  const navigate = useNavigate()
  const [assessment, setAssessment] = useState(null)

  useEffect(() => {
    if (assessmentCompleted) {
      supabase
        .from('assessments')
        .select('*')
        .eq('user_id', user.id)
        .single()
        .then(({ data }) => setAssessment(data))
    }
  }, [assessmentCompleted, user])

  const underpaid = assessment && isUnderpaid(assessment.current_salary, assessment.estimated_salary_low)
  const bigCompany = assessment && isBigCompany(assessment.company_size)

  return (
    <div className="page-content">
      <h1 className="page-title">💰 Μισθοί Τεχνικών Οπτικών Ινών</h1>

      <div className="salary-table-wrapper" style={{ position: 'relative' }}>
        <table className={`salary-table ${!assessmentCompleted ? 'blurred-values' : ''}`}>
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
                <td className={!assessmentCompleted ? 'blur-amount' : ''}>{row.big}</td>
                <td className={!assessmentCompleted ? 'blur-amount' : ''}>{row.small}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!assessmentCompleted && (
          <div className="salary-overlay">
            <div className="lock-card">
              <span className="lock-icon">🔒</span>
              <p>Συμπλήρωσε την Αξιολόγησή σου για να δεις τους μισθούς και να μάθεις πόσο πρέπει να πληρώνεσαι</p>
              <button className="btn btn-primary" onClick={() => navigate('/assessment')}>
                Ξεκίνα την Αξιολόγηση →
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="salary-note">
        <em>Σημείωση: Οι μικρότερες εταιρείες πληρώνουν σημαντικά καλύτερα από τις μεγάλες.</em>
      </p>

      {assessmentCompleted && assessment && (
        <div className="salary-personal">
          <h2>Η Εκτίμησή σου</h2>
          <div className="salary-estimate-card">
            <p className="estimate-label">Βάσει του προφίλ σου, η εκτιμώμενη αγοραστική σου αξία είναι:</p>
            <p className="estimate-value">
              €{assessment.estimated_salary_low?.toLocaleString('el-GR')} - €{assessment.estimated_salary_high?.toLocaleString('el-GR')} /μήνα
            </p>
          </div>

          {underpaid && (
            <div className="salary-warning">
              ⚠️ Πληρώνεσαι κάτω από τον μέσο όρο
            </div>
          )}

          {bigCompany && (
            <div className="salary-tip">
              💡 Τεχνικοί σε μικρότερες εταιρείες κερδίζουν 20-30% περισσότερα
            </div>
          )}
        </div>
      )}
    </div>
  )
}
