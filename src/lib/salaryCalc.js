/**
 * Calculate estimated salary range based on assessment data.
 * Returns { low, high } in euros/month.
 */
export function calculateSalary(assessment) {
  // Base by experience
  const expBases = {
    '0-1': [900, 1100],
    '2-3': [1100, 1400],
    '4-6': [1400, 1800],
    '7-10': [1800, 2200],
    '10+': [2200, 2800],
  }

  let [low, high] = expBases[assessment.years_experience] || [1100, 1400]

  // Role modifier
  const roleModifiers = {
    'Επικεφαλής Συνεργείου': 200,
    'Supervisor-Τεχνικός Υπεύθυνος': 400,
    'Τεχνικός Διευθυντής': 600,
  }
  const roleMod = roleModifiers[assessment.role] || 0
  low += roleMod
  high += roleMod

  // Company size modifier
  if (assessment.company_size === 'Μεγάλη (100+ άτομα)') {
    low -= 150
    high -= 100
  } else if (assessment.company_size === 'Μικρή (<20 άτομα)') {
    low += 100
    high += 200
  }

  // Specializations modifier
  const specCount = (assessment.specializations || []).length
  if (specCount >= 4) {
    low += 150
    high += 200
  } else if (specCount >= 2) {
    low += 50
    high += 100
  }

  // Certifications modifier (real certs, not "Καμία" or "Εσωτερική εκπαίδευση")
  const realCerts = (assessment.certifications || []).filter(
    c => c !== 'Καμία' && c !== 'Εσωτερική εκπαίδευση'
  )
  if (realCerts.length > 0) {
    low += 100
    high += 150
  }

  return { low: Math.max(low, 800), high: Math.max(high, low + 100) }
}

/**
 * Check if user is underpaid based on current salary vs estimated range.
 */
export function isUnderpaid(currentSalary, estimatedLow) {
  const salaryMidpoints = {
    '<€1.000': 900,
    '€1.000-1.300': 1150,
    '€1.300-1.600': 1450,
    '€1.600-2.000': 1800,
    '€2.000-2.500': 2250,
    '€2.500+': 2750,
  }
  const mid = salaryMidpoints[currentSalary]
  if (!mid) return false
  return mid < estimatedLow
}

/**
 * Check if user works at a big company.
 */
export function isBigCompany(companySize) {
  return companySize === 'Μεγάλη (100+ άτομα)'
}
