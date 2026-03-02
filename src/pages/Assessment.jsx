import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { calculateSalary, isUnderpaid, isBigCompany } from '../lib/salaryCalc'

const REGIONS = [
  'Αθήνα Κέντρο', 'Βόρεια Προάστια', 'Νότια Προάστια', 'Δυτική Αττική',
  'Ανατολική Αττική', 'Πειραιάς', 'Θεσσαλονίκη', 'Πάτρα', 'Ηράκλειο',
  'Λάρισα', 'Βόλος', 'Ιωάννινα', 'Καβάλα', 'Κομοτηνή', 'Αλεξανδρούπολη',
  'Χαλκίδα', 'Τρίπολη', 'Καλαμάτα', 'Κέρκυρα', 'Ρόδος', 'Άλλη περιοχή',
]

const SPECIALIZATIONS = [
  'Fusion Splicing', 'FTTH Εγκαταστάσεις', 'Μετρήσεις OTDR', 'Εναέρια Δίκτυα',
  'Υπόγεια Δίκτυα/Εκσκαφές', 'Κατανεμητές/ODF', 'Σχεδιασμός Δικτύου', 'Project Management',
]

const CERTIFICATIONS = [
  'FOA', 'BICSI', 'Κατασκευαστή (Corning/CommScope)', 'Εσωτερική εκπαίδευση', 'Καμία', 'Άλλη',
]

const EQUIPMENT = [
  'Fusion Splicer', 'OTDR', 'Cable Blowing Machine', 'Optical Power Meter',
  'Visual Fault Locator', 'Trencher', 'Bucket Truck',
]

const TOTAL_STEPS = 6

export default function Assessment() {
  const { user, updateProfile, fetchProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0) // 0 = intro
  const [data, setData] = useState({
    age: '', region: '', has_license: '', vehicle: '', can_relocate: '',
    employment_status: '', company_name: '', company_size: '', role: '', years_experience: '',
    specializations: [], certifications: [], equipment: [],
    splices_per_day: '', splice_success_rate: '', ftth_per_day: '', team_size: '',
    current_salary: '', satisfaction: '', desired_salary: '',
    availability: '', priorities: [],
  })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadExisting()
  }, [user])

  async function loadExisting() {
    const { data: existing } = await supabase
      .from('assessments')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (existing) {
      setData(prev => ({
        ...prev,
        age: existing.age || '',
        region: existing.region || '',
        has_license: existing.has_license === true ? 'Ναι' : existing.has_license === false ? 'Όχι' : '',
        vehicle: existing.vehicle || '',
        can_relocate: existing.can_relocate || '',
        employment_status: existing.employment_status || '',
        company_name: existing.company_name || '',
        company_size: existing.company_size || '',
        role: existing.role || '',
        years_experience: existing.years_experience || '',
        specializations: existing.specializations || [],
        certifications: existing.certifications || [],
        equipment: existing.equipment || [],
        splices_per_day: existing.splices_per_day || '',
        splice_success_rate: existing.splice_success_rate || '',
        ftth_per_day: existing.ftth_per_day || '',
        team_size: existing.team_size || '',
        current_salary: existing.current_salary || '',
        satisfaction: existing.satisfaction || '',
        desired_salary: existing.desired_salary || '',
        availability: existing.availability || '',
        priorities: existing.priorities || [],
      }))
      if (existing.current_step > 1) {
        setStep(existing.current_step)
      }
    }
    setLoading(false)
  }

  function update(field, value) {
    setData(prev => ({ ...prev, [field]: value }))
  }

  function toggleArray(field, value) {
    setData(prev => {
      const arr = prev[field]
      if (arr.includes(value)) {
        return { ...prev, [field]: arr.filter(v => v !== value) }
      }
      return { ...prev, [field]: [...arr, value] }
    })
  }

  function togglePriority(value) {
    setData(prev => {
      const arr = prev.priorities
      if (arr.includes(value)) {
        return { ...prev, priorities: arr.filter(v => v !== value) }
      }
      if (arr.length >= 2) return prev
      return { ...prev, priorities: [...arr, value] }
    })
  }

  async function saveStep(nextStep) {
    const assessmentData = {
      user_id: user.id,
      age: data.age || null,
      region: data.region || null,
      has_license: data.has_license === 'Ναι' ? true : data.has_license === 'Όχι' ? false : null,
      vehicle: data.vehicle || null,
      can_relocate: data.can_relocate || null,
      employment_status: data.employment_status || null,
      company_name: data.company_name || null,
      company_size: data.company_size || null,
      role: data.role || null,
      years_experience: data.years_experience || null,
      specializations: data.specializations,
      certifications: data.certifications,
      equipment: data.equipment,
      splices_per_day: data.splices_per_day || null,
      splice_success_rate: data.splice_success_rate || null,
      ftth_per_day: data.ftth_per_day || null,
      team_size: data.team_size || null,
      current_salary: data.current_salary || null,
      satisfaction: data.satisfaction || null,
      desired_salary: data.desired_salary ? parseInt(data.desired_salary) : null,
      availability: data.availability || null,
      priorities: data.priorities,
      current_step: nextStep,
      updated_at: new Date().toISOString(),
    }

    const { data: existing } = await supabase
      .from('assessments')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (existing) {
      await supabase.from('assessments').update(assessmentData).eq('user_id', user.id)
    } else {
      await supabase.from('assessments').insert(assessmentData)
    }

    // Update profile completion
    const pct = Math.min(10 + nextStep * 15, 100)
    await updateProfile({ profile_completion_pct: pct })
  }

  async function goNext() {
    const next = step + 1
    await saveStep(next)
    setStep(next)
  }

  async function goBack() {
    if (step > 1) setStep(step - 1)
  }

  async function complete() {
    const salary = calculateSalary(data)
    const assessmentData = {
      estimated_salary_low: salary.low,
      estimated_salary_high: salary.high,
      current_step: TOTAL_STEPS + 1,
      updated_at: new Date().toISOString(),
    }

    await supabase.from('assessments').update(assessmentData).eq('user_id', user.id)
    await updateProfile({
      assessment_completed: true,
      profile_completion_pct: 100,
    })

    setResult({
      low: salary.low,
      high: salary.high,
      underpaid: isUnderpaid(data.current_salary, salary.low),
      bigCompany: isBigCompany(data.company_size),
      region: data.region,
    })
    setStep(TOTAL_STEPS + 1)
    await fetchProfile(user.id)
  }

  if (loading) {
    return <div className="page-content"><div className="loading-spinner" /></div>
  }

  // Results screen
  if (step === TOTAL_STEPS + 1 && result) {
    return (
      <div className="assessment-page">
        <div className="assessment-result">
          <div className="result-check">✓</div>
          <h2>Η Αξιολόγησή σου ολοκληρώθηκε</h2>

          <div className="result-salary-card">
            <p className="result-label">Εκτιμώμενη αγοραστική σου αξία:</p>
            <p className="result-value">
              €{result.low.toLocaleString('el-GR')} - €{result.high.toLocaleString('el-GR')} /μήνα
            </p>
          </div>

          {result.underpaid && (
            <div className="result-warning">
              ⚠️ Πληρώνεσαι κάτω από τον μέσο όρο
            </div>
          )}

          {result.bigCompany && (
            <div className="result-tip">
              💡 Τεχνικοί σε μικρότερες εταιρείες κερδίζουν 20-30% περισσότερα
            </div>
          )}

          <div className="result-info">
            <p>Τα έργα FTTH ολοκληρώνονται σε 1-2 χρόνια. Θα σε ειδοποιήσουμε για ευκαιρίες.</p>
            <p className="result-region">📍 Ειδοποιήσεις ενεργές για: <strong>{result.region}</strong></p>
          </div>

          <button className="btn btn-primary btn-full" onClick={() => navigate('/')}>
            Πίσω στην Αρχική
          </button>
        </div>
      </div>
    )
  }

  // Intro screen
  if (step === 0) {
    return (
      <div className="assessment-page">
        <div className="assessment-intro">
          <h1>Αξιολόγηση Τεχνικού Οπτικών Ινών</h1>
          <p>Συμπλήρωσε για να:</p>
          <ul>
            <li>✓ Μάθεις πόσο πρέπει να πληρώνεσαι</li>
            <li>✓ Ειδοποιηθείς για ευκαιρίες κοντά σου</li>
            <li>✓ Δεις τι πληρώνουν οι εργοδότες</li>
          </ul>
          <p className="intro-time">⏱ 5 λεπτά</p>
          <button className="btn btn-primary btn-lg btn-full" onClick={() => setStep(1)}>
            Ξεκίνα →
          </button>
          <button className="btn btn-text" onClick={() => navigate(-1)}>
            ← Πίσω
          </button>
        </div>
      </div>
    )
  }

  const canNext = (() => {
    switch (step) {
      case 1: return data.age && data.region && data.has_license && data.vehicle && data.can_relocate
      case 2: {
        const employed = data.employment_status === 'Εργάζομαι σε εταιρεία οπτικών ινών'
        if (!data.employment_status || !data.role || !data.years_experience) return false
        if (employed && !data.company_size) return false
        return true
      }
      case 3: return data.specializations.length > 0
      case 4: return data.splices_per_day && data.ftth_per_day && data.team_size
      case 5: return data.current_salary && data.satisfaction
      case 6: return data.availability && data.priorities.length > 0
      default: return false
    }
  })()

  return (
    <div className="assessment-page">
      {/* Progress Bar */}
      <div className="assessment-progress">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${(step / TOTAL_STEPS) * 100}%` }} />
        </div>
        <span className="progress-text">Βήμα {step} από {TOTAL_STEPS}</span>
      </div>

      <div className="assessment-step">
        {/* Step 1: Personal */}
        {step === 1 && (
          <>
            <h2>Προσωπικά Στοιχεία</h2>

            <div className="question-group">
              <label className="question-label">Ηλικία</label>
              <div className="radio-cards">
                {['18-25', '26-35', '36-45', '46+'].map(v => (
                  <button key={v} className={`radio-card ${data.age === v ? 'selected' : ''}`}
                    onClick={() => update('age', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Περιοχή</label>
              <select className="form-select" value={data.region} onChange={e => update('region', e.target.value)}>
                <option value="">Επίλεξε περιοχή</option>
                {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div className="question-group">
              <label className="question-label">Δίπλωμα οδήγησης</label>
              <div className="radio-cards">
                {['Ναι', 'Όχι'].map(v => (
                  <button key={v} className={`radio-card ${data.has_license === v ? 'selected' : ''}`}
                    onClick={() => update('has_license', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Μεταφορικό μέσο</label>
              <div className="radio-cards">
                {['Αυτοκίνητο', 'Μηχανή', 'Δεν έχω'].map(v => (
                  <button key={v} className={`radio-card ${data.vehicle === v ? 'selected' : ''}`}
                    onClick={() => update('vehicle', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Διαθεσιμότητα μετακίνησης</label>
              <div className="radio-cards">
                {['Ναι μόνιμα', 'Ναι μικρά διαστήματα', 'Όχι'].map(v => (
                  <button key={v} className={`radio-card ${data.can_relocate === v ? 'selected' : ''}`}
                    onClick={() => update('can_relocate', v)}>{v}</button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Step 2: Work */}
        {step === 2 && (
          <>
            <h2>Εργασία</h2>

            <div className="question-group">
              <label className="question-label">Κατάσταση εργασίας</label>
              <div className="radio-cards">
                {['Εργάζομαι σε εταιρεία οπτικών ινών', 'Συναφή κλάδο', 'Άνεργος', 'Freelancer'].map(v => (
                  <button key={v} className={`radio-card ${data.employment_status === v ? 'selected' : ''}`}
                    onClick={() => update('employment_status', v)}>{v}</button>
                ))}
              </div>
            </div>

            {data.employment_status === 'Εργάζομαι σε εταιρεία οπτικών ινών' && (
              <>
                <div className="question-group">
                  <label className="question-label">Εταιρεία</label>
                  <input type="text" className="form-input" placeholder="Όνομα εταιρείας"
                    value={data.company_name} onChange={e => update('company_name', e.target.value)} />
                </div>
                <div className="question-group">
                  <label className="question-label">Μέγεθος εταιρείας</label>
                  <div className="radio-cards">
                    {['Μεγάλη (100+ άτομα)', 'Μεσαία (20-100 άτομα)', 'Μικρή (<20 άτομα)'].map(v => (
                      <button key={v} className={`radio-card ${data.company_size === v ? 'selected' : ''}`}
                        onClick={() => update('company_size', v)}>{v}</button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="question-group">
              <label className="question-label">Ρόλος</label>
              <div className="radio-cards">
                {['Τεχνίτης-Μέλος Συνεργείου', 'Επικεφαλής Συνεργείου', 'Supervisor-Τεχνικός Υπεύθυνος', 'Τεχνικός Διευθυντής', 'Άλλο'].map(v => (
                  <button key={v} className={`radio-card ${data.role === v ? 'selected' : ''}`}
                    onClick={() => update('role', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Χρόνια εμπειρίας</label>
              <div className="radio-cards">
                {['0-1', '2-3', '4-6', '7-10', '10+'].map(v => (
                  <button key={v} className={`radio-card ${data.years_experience === v ? 'selected' : ''}`}
                    onClick={() => update('years_experience', v)}>{v}</button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Step 3: Skills */}
        {step === 3 && (
          <>
            <h2>Δεξιότητες</h2>

            <div className="question-group">
              <label className="question-label">Εξειδίκευση (επίλεξε όσα ισχύουν)</label>
              <div className="chip-grid">
                {SPECIALIZATIONS.map(s => (
                  <button key={s} className={`chip ${data.specializations.includes(s) ? 'selected' : ''}`}
                    onClick={() => toggleArray('specializations', s)}>
                    {data.specializations.includes(s) && '✓ '}{s}
                  </button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Πιστοποιήσεις</label>
              <div className="chip-grid">
                {CERTIFICATIONS.map(c => (
                  <button key={c} className={`chip ${data.certifications.includes(c) ? 'selected' : ''}`}
                    onClick={() => toggleArray('certifications', c)}>
                    {data.certifications.includes(c) && '✓ '}{c}
                  </button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Εξοπλισμός που χειρίζεσαι</label>
              <div className="chip-grid">
                {EQUIPMENT.map(eq => (
                  <button key={eq} className={`chip ${data.equipment.includes(eq) ? 'selected' : ''}`}
                    onClick={() => toggleArray('equipment', eq)}>
                    {data.equipment.includes(eq) && '✓ '}{eq}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Step 4: Performance */}
        {step === 4 && (
          <>
            <h2>Απόδοση</h2>

            <div className="question-group">
              <label className="question-label">Splices/ημέρα</label>
              <div className="radio-cards">
                {['<20', '20-40', '40-60', '60-80', '80+', 'Δεν κάνω splicing'].map(v => (
                  <button key={v} className={`radio-card ${data.splices_per_day === v ? 'selected' : ''}`}
                    onClick={() => update('splices_per_day', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Success rate</label>
              <div className="radio-cards">
                {['<90%', '90-95%', '95-98%', '98%+', 'Δεν ξέρω'].map(v => (
                  <button key={v} className={`radio-card ${data.splice_success_rate === v ? 'selected' : ''}`}
                    onClick={() => update('splice_success_rate', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">FTTH εγκαταστάσεις/ημέρα</label>
              <div className="radio-cards">
                {['1-2', '3-4', '5-6', '7+', 'Δεν κάνω FTTH'].map(v => (
                  <button key={v} className={`radio-card ${data.ftth_per_day === v ? 'selected' : ''}`}
                    onClick={() => update('ftth_per_day', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Μέγεθος ομάδας</label>
              <div className="radio-cards">
                {['Μόνος', 'Ζευγάρι', 'Συνεργείο 3-4', 'Συνεργείο 5+'].map(v => (
                  <button key={v} className={`radio-card ${data.team_size === v ? 'selected' : ''}`}
                    onClick={() => update('team_size', v)}>{v}</button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Step 5: Salary */}
        {step === 5 && (
          <>
            <h2>Μισθός</h2>

            <div className="question-group">
              <label className="question-label">Τρέχων μικτός μισθός</label>
              <div className="radio-cards">
                {['<€1.000', '€1.000-1.300', '€1.300-1.600', '€1.600-2.000', '€2.000-2.500', '€2.500+', 'Δεν απαντώ'].map(v => (
                  <button key={v} className={`radio-card ${data.current_salary === v ? 'selected' : ''}`}
                    onClick={() => update('current_salary', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Ικανοποίηση μισθού</label>
              <div className="radio-cards">
                {['Πολύ ικανοποιημένος', 'Αρκετά', 'Ουδέτερος', 'Δυσαρεστημένος', 'Πολύ δυσαρεστημένος'].map(v => (
                  <button key={v} className={`radio-card ${data.satisfaction === v ? 'selected' : ''}`}
                    onClick={() => update('satisfaction', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Επιθυμητός μηνιαίος μισθός (€)</label>
              <input type="number" className="form-input" placeholder="π.χ. 2000"
                value={data.desired_salary} onChange={e => update('desired_salary', e.target.value)} />
            </div>
          </>
        )}

        {/* Step 6: Availability */}
        {step === 6 && (
          <>
            <h2>Διαθεσιμότητα</h2>

            <div className="question-group">
              <label className="question-label">Πότε μπορείς να ξεκινήσεις;</label>
              <div className="radio-cards">
                {['Αμέσως', '1-2 εβδομάδες', '1 μήνα', '2+ μήνες', 'Δεν ψάχνω ενεργά αλλά θα άκουγα πρόταση'].map(v => (
                  <button key={v} className={`radio-card ${data.availability === v ? 'selected' : ''}`}
                    onClick={() => update('availability', v)}>{v}</button>
                ))}
              </div>
            </div>

            <div className="question-group">
              <label className="question-label">Προτεραιότητες (επίλεξε μέχρι 2)</label>
              <div className="chip-grid">
                {['Υψηλός μισθός', 'Σταθερότητα', 'Κοντά στο σπίτι', 'Καλό περιβάλλον', 'Εξέλιξη', 'Ευέλικτο ωράριο'].map(v => (
                  <button key={v}
                    className={`chip ${data.priorities.includes(v) ? 'selected' : ''} ${data.priorities.length >= 2 && !data.priorities.includes(v) ? 'disabled' : ''}`}
                    onClick={() => togglePriority(v)}>
                    {data.priorities.includes(v) && '✓ '}{v}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Navigation */}
      <div className="assessment-nav">
        {step > 1 && (
          <button className="btn btn-secondary" onClick={goBack}>← Πίσω</button>
        )}
        {step < TOTAL_STEPS ? (
          <button className="btn btn-primary" onClick={goNext} disabled={!canNext}>
            Επόμενο →
          </button>
        ) : (
          <button className="btn btn-primary" onClick={complete} disabled={!canNext}>
            Ολοκλήρωση ✓
          </button>
        )}
      </div>
    </div>
  )
}
