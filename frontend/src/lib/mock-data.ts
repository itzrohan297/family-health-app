export interface Vitals {
  bloodPressure?: string
  heartRate?: number
  bloodSugar?: number
}

export interface FamilyMember {
  id: string
  name: string
  username?: string
  relationship: 'Self' | 'Spouse' | 'Parent' | 'Child' | 'Sibling' | 'Grandparent' | 'Other'
  age: number
  gender: 'Male' | 'Female' | 'Other'
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-'
  dateOfBirth?: string
  avatarUrl?: string
  vitals?: Vitals
  lastCheckupDate?: string
  conditions?: string[]
  allergies?: string[]
  emergencyContact?: string
  recordsCount?: number
}

export interface MedicalReport {
  id: string
  title: string
  category: 'Blood Test' | 'X-Ray / Imaging' | 'Prescription' | 'ECG / Cardiology' | 'Lab Result' | 'General'
  memberId: string
  memberName: string
  date: string
  doctorName?: string
  hospitalName?: string
  status: 'Normal' | 'Attention Required' | 'Critical' | 'Pending AI Review'
  aiSummary: string
  fileUrl?: string
}

export interface HealthStat {
  title: string
  value: string | number
  change?: string
  isPositive?: boolean
  icon: string
  subtitle?: string
}

export const INITIAL_FAMILY_MEMBERS: FamilyMember[] = [
  {
    id: 'mem-1',
    name: 'Rajesh Sharma',
    relationship: 'Self',
    age: 42,
    gender: 'Male',
    bloodGroup: 'O+',
    vitals: {
      bloodPressure: '120/80',
      heartRate: 72,
      bloodSugar: 98,
    },
    lastCheckupDate: '15 Aug 2026',
    conditions: ['Mild Hypertension'],
    allergies: ['Penicillin'],
    emergencyContact: '+91 98765 43210',
  },
  {
    id: 'mem-2',
    name: 'Priya Sharma',
    relationship: 'Spouse',
    age: 39,
    gender: 'Female',
    bloodGroup: 'B+',
    vitals: {
      bloodPressure: '118/76',
      heartRate: 68,
      bloodSugar: 92,
    },
    lastCheckupDate: '02 Sep 2026',
    conditions: [],
    allergies: ['Dust Mites'],
    emergencyContact: '+91 98765 43210',
  },
  {
    id: 'mem-3',
    name: 'Aarav Sharma',
    relationship: 'Child',
    age: 12,
    gender: 'Male',
    bloodGroup: 'O+',
    vitals: {
      heartRate: 80,
    },
    lastCheckupDate: '20 Jul 2026',
    conditions: [],
    allergies: [],
    emergencyContact: '+91 98765 43210',
  },
  {
    id: 'mem-4',
    name: 'Savitri Sharma',
    relationship: 'Grandparent',
    age: 68,
    gender: 'Female',
    bloodGroup: 'A+',
    vitals: {
      bloodPressure: '135/88',
      heartRate: 75,
      bloodSugar: 142,
    },
    lastCheckupDate: '10 Sep 2026',
    conditions: ['Type 2 Diabetes', 'Arthritis'],
    allergies: ['Sulfa Drugs'],
    emergencyContact: '+91 98765 43210',
  },
]

export const INITIAL_MEDICAL_REPORTS: MedicalReport[] = [
  {
    id: 'rep-101',
    title: 'Comprehensive Metabolic Panel & Lipid Profile',
    category: 'Blood Test',
    memberId: 'mem-1',
    memberName: 'Rajesh Sharma',
    date: '15 Sep 2026',
    doctorName: 'Dr. Anita Roy',
    hospitalName: 'Apollo Care Diagnostics',
    status: 'Normal',
    aiSummary: 'All lipid levels, liver enzymes, and renal function markers are within healthy reference ranges. Cholesterol ratio is optimal.',
  },
  {
    id: 'rep-102',
    title: 'Fasting Blood Glucose & HbA1c Report',
    category: 'Lab Result',
    memberId: 'mem-4',
    memberName: 'Savitri Sharma',
    date: '10 Sep 2026',
    doctorName: 'Dr. V. K. Gupta',
    hospitalName: 'Max Healthcare',
    status: 'Attention Required',
    aiSummary: 'HbA1c level is 7.2% (slightly elevated above target 6.5%). Fasting glucose is 142 mg/dL. Medication adjustment recommended.',
  },
  {
    id: 'rep-103',
    title: 'Chest X-Ray PA View',
    category: 'X-Ray / Imaging',
    memberId: 'mem-2',
    memberName: 'Priya Sharma',
    date: '02 Sep 2026',
    doctorName: 'Dr. S. K. Mehta',
    hospitalName: 'Fortis Hospital',
    status: 'Normal',
    aiSummary: 'Lungs are clear with no infiltrates, effusion, or cardiomegaly detected. Normal thoracic skeleton and soft tissues.',
  },
  {
    id: 'rep-104',
    title: 'Monthly Diabetes & Joint Medication Rx',
    category: 'Prescription',
    memberId: 'mem-4',
    memberName: 'Savitri Sharma',
    date: '10 Sep 2026',
    doctorName: 'Dr. V. K. Gupta',
    hospitalName: 'Max Healthcare',
    status: 'Normal',
    aiSummary: 'Prescribed Metformin 500mg (twice daily after meals) and Glucosamine sulfate for joint stiffness.',
  },
  {
    id: 'rep-105',
    title: '12-Lead Electrocardiogram (ECG)',
    category: 'ECG / Cardiology',
    memberId: 'mem-1',
    memberName: 'Rajesh Sharma',
    date: '15 Aug 2026',
    doctorName: 'Dr. Anita Roy',
    hospitalName: 'Heart Care Institute',
    status: 'Normal',
    aiSummary: 'Normal sinus rhythm at 72 bpm. PR and QT intervals are within standard parameters with no ischemic ST changes.',
  },
]

export const INITIAL_REPORTS = INITIAL_MEDICAL_REPORTS
