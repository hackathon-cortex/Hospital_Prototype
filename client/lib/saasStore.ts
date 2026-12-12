"use client";

import { useEffect, useState } from "react";

export type Branch = {
  id: string;
  name: string;
  code: string;
  city: string;
  bedsTotal: number;
  bedsOccupied: number;
  status: "Active" | "Maintenance";
};

export type DepartmentRef = {
  id: string;
  name: string;
  code: string;
  head: string;
  floor: string;
  activeDoctors: number;
  todayVisits: number;
  revenue: number;
};

export type DoctorAvailability = "Available" | "In Consultation" | "On Break" | "Off Duty";

export type DoctorScheduleSlot = {
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  start: string;
  end: string;
  active: boolean;
};

export type DemoDoctor = {
  id: string;
  code: string;
  name: string;
  speciality: string;
  departmentId: string;
  departmentName: string;
  branchId: string;
  email: string;
  phone: string;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  room: string;
  availability: DoctorAvailability;
  timings: string;
  schedule: DoctorScheduleSlot[];
};

export type PatientMedicalHistoryItem = {
  id: string;
  condition: string;
  diagnosedYear: string;
  notes?: string;
};

export type PatientDocumentItem = {
  id: string;
  title: string;
  type: "Lab Report" | "Imaging" | "Referral" | "Discharge Summary" | "Consent Form";
  fileName: string;
  sizeKb: number;
  uploadedAt: string;
};

export type PatientConsentItem = {
  id: string;
  type: string;
  accepted: boolean;
  updatedAt: string;
};

export type DemoPatient = {
  id: string;
  patientCode: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: "Male" | "Female" | "Other";
  phone: string;
  email: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  bloodType: string;
  allergies: string[];
  medicalHistory: PatientMedicalHistoryItem[];
  documents: PatientDocumentItem[];
  consents: PatientConsentItem[];
  branchId: string;
  createdAt: string;
};

export type AppointmentStatus =
  | "Scheduled"
  | "Confirmed"
  | "Checked-in"
  | "Waiting"
  | "In consultation"
  | "Completed"
  | "Cancelled";

export type AppointmentType = "OPD Consultation" | "Follow-up" | "Routine Checkup" | "Emergency";

export type DemoAppointment = {
  id: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  branchId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  appointmentType: AppointmentType;
  reason: string;
  status: AppointmentStatus;
  tokenNumber?: string;
  notes?: string;
  createdAt: string;
};

export type VitalSignsRecord = {
  bpSystolic: string;
  bpDiastolic: string;
  heartRate: string;
  temperature: string;
  spo2: string;
  respiratoryRate: string;
  weightKg: string;
  heightCm: string;
};

export type PrescriptionLine = {
  id: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
};

export type DemoConsultation = {
  id: string;
  appointmentId?: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  branchId: string;
  tokenNumber?: string;
  date: string;
  status: "In consultation" | "Completed";
  vitals: VitalSignsRecord;
  chiefComplaint: string;
  clinicalNotes: string;
  diagnosis: string;
  prescriptions: PrescriptionLine[];
  labOrders: string[];
  followUpDate?: string;
  followUpNotes?: string;
  startedAt: string;
  completedAt?: string;
};

export type DemoLabReport = {
  id: string;
  patientId: string;
  testName: string;
  category: string;
  result: string;
  referenceRange: string;
  flag: "Normal" | "High" | "Low";
  orderedBy: string;
  date: string;
  status: "Completed" | "Pending" | "Processing";
};

export type DemoInvoice = {
  id: string;
  invoiceNumber: string;
  patientId: string;
  description: string;
  total: number;
  paid: number;
  status: "Paid" | "Pending" | "Partial";
  date: string;
};

export type DemoAdmission = {
  id: string;
  patientId: string;
  doctorId: string;
  ward: string;
  bed: string;
  admittedAt: string;
  diagnosis: string;
  status: "Admitted" | "ICU" | "Observation" | "Discharged";
};

export type DemoNotification = {
  id: string;
  title: string;
  message: string;
  type: "critical" | "warning" | "info" | "success";
  createdAt: string;
  read: boolean;
  href?: string;
};

export type DemoAuditEvent = {
  id: string;
  actor: string;
  action: string;
  entity: string;
  detail: string;
  timestamp: string;
};

export interface SaasState {
  currentBranchId: string;
  branches: Branch[];
  departments: DepartmentRef[];
  doctors: DemoDoctor[];
  patients: DemoPatient[];
  appointments: DemoAppointment[];
  consultations: DemoConsultation[];
  labReports: DemoLabReport[];
  invoices: DemoInvoice[];
  admissions: DemoAdmission[];
  notifications: DemoNotification[];
  auditLogs: DemoAuditEvent[];
  tokenSeq: number;
  patientSeq: number;
}

const STORAGE_KEY = "hp_saas_store_v1";

function isoDateOffset(daysOffset: number): string {
  const d = new Date();

  d.setDate(d.getDate() + daysOffset);

  return d.toISOString().slice(0, 10);
}

const DEFAULT_SCHEDULE: DoctorScheduleSlot[] = [
  { day: "Mon", start: "09:00", end: "17:00", active: true },
  { day: "Tue", start: "09:00", end: "17:00", active: true },
  { day: "Wed", start: "09:00", end: "17:00", active: true },
  { day: "Thu", start: "09:00", end: "17:00", active: true },
  { day: "Fri", start: "09:00", end: "16:00", active: true },
  { day: "Sat", start: "09:30", end: "13:30", active: true },
  { day: "Sun", start: "00:00", end: "00:00", active: false },
];

function createSeedState(): SaasState {
  const today = isoDateOffset(0);
  const yesterday = isoDateOffset(-1);
  const twoDaysAgo = isoDateOffset(-2);
  const tomorrow = isoDateOffset(1);
  const plus2 = isoDateOffset(2);

  return {
    currentBranchId: "br-main",
    branches: [
      { id: "br-main", name: "Central Medical Campus", code: "CMC-01", city: "Bengaluru", bedsTotal: 180, bedsOccupied: 138, status: "Active" },
      { id: "br-north", name: "North Wing Specialty", code: "NWS-02", city: "Bengaluru", bedsTotal: 95, bedsOccupied: 64, status: "Active" },
      { id: "br-west", name: "Westside Outpatient Center", code: "WOC-03", city: "Pune", bedsTotal: 45, bedsOccupied: 28, status: "Active" },
    ],
    departments: [
      { id: "dept-card", name: "Cardiology", code: "CARD", head: "Dr. Elena Vance", floor: "3rd Floor · Wing A", activeDoctors: 3, todayVisits: 18, revenue: 46500 },
      { id: "dept-med", name: "General Medicine", code: "GMED", head: "Dr. Rajesh Kulkarni", floor: "1st Floor · Wing A", activeDoctors: 4, todayVisits: 31, revenue: 34200 },
      { id: "dept-ortho", name: "Orthopedics", code: "ORTH", head: "Dr. Marcus Sterling", floor: "2nd Floor · Wing B", activeDoctors: 2, todayVisits: 14, revenue: 28800 },
      { id: "dept-ped", name: "Pediatrics", code: "PEDI", head: "Dr. Ananya Deshmukh", floor: "2nd Floor · Wing A", activeDoctors: 2, todayVisits: 19, revenue: 22400 },
      { id: "dept-neuro", name: "Neurology", code: "NEUR", head: "Dr. Vikram Sethi", floor: "4th Floor · Wing B", activeDoctors: 2, todayVisits: 11, revenue: 31500 },
      { id: "dept-derm", name: "Dermatology", code: "DERM", head: "Dr. Priya Menon", floor: "1st Floor · Wing C", activeDoctors: 1, todayVisits: 12, revenue: 16800 },
    ],
    doctors: [
      {
        id: "doc-1", code: "DOC-101", name: "Dr. Elena Vance", speciality: "Interventional Cardiology",
        departmentId: "dept-card", departmentName: "Cardiology", branchId: "br-main",
        email: "elena.vance@medcare.demo", phone: "+91 98450 11201", qualification: "MD, DM (Cardiology)",
        experienceYears: 14, consultationFee: 1200, room: "OPD-301", availability: "Available",
        timings: "09:00 AM – 05:00 PM", schedule: DEFAULT_SCHEDULE,
      },
      {
        id: "doc-2", code: "DOC-102", name: "Dr. Rajesh Kulkarni", speciality: "Internal Medicine",
        departmentId: "dept-med", departmentName: "General Medicine", branchId: "br-main",
        email: "rajesh.kulkarni@medcare.demo", phone: "+91 98450 11202", qualification: "MBBS, MD (General Medicine)",
        experienceYears: 11, consultationFee: 700, room: "OPD-104", availability: "In Consultation",
        timings: "09:00 AM – 05:00 PM", schedule: DEFAULT_SCHEDULE,
      },
      {
        id: "doc-3", code: "DOC-103", name: "Dr. Marcus Sterling", speciality: "Joint & Spine Surgery",
        departmentId: "dept-ortho", departmentName: "Orthopedics", branchId: "br-main",
        email: "marcus.sterling@medcare.demo", phone: "+91 98450 11203", qualification: "MS (Orthopedics)",
        experienceYears: 16, consultationFee: 1000, room: "OPD-206", availability: "Available",
        timings: "10:00 AM – 04:00 PM", schedule: DEFAULT_SCHEDULE,
      },
      {
        id: "doc-4", code: "DOC-104", name: "Dr. Ananya Deshmukh", speciality: "Neonatology & Pediatrics",
        departmentId: "dept-ped", departmentName: "Pediatrics", branchId: "br-main",
        email: "ananya.deshmukh@medcare.demo", phone: "+91 98450 11204", qualification: "MD (Pediatrics)",
        experienceYears: 9, consultationFee: 800, room: "OPD-202", availability: "Available",
        timings: "09:00 AM – 04:30 PM", schedule: DEFAULT_SCHEDULE,
      },
      {
        id: "doc-5", code: "DOC-105", name: "Dr. Vikram Sethi", speciality: "Clinical Neurology",
        departmentId: "dept-neuro", departmentName: "Neurology", branchId: "br-main",
        email: "vikram.sethi@medcare.demo", phone: "+91 98450 11205", qualification: "MD, DM (Neurology)",
        experienceYears: 13, consultationFee: 1300, room: "OPD-402", availability: "On Break",
        timings: "10:00 AM – 06:00 PM", schedule: DEFAULT_SCHEDULE,
      },
      {
        id: "doc-6", code: "DOC-106", name: "Dr. Priya Menon", speciality: "Clinical Dermatology",
        departmentId: "dept-derm", departmentName: "Dermatology", branchId: "br-north",
        email: "priya.menon@medcare.demo", phone: "+91 98450 11206", qualification: "MD (Dermatology)",
        experienceYears: 8, consultationFee: 750, room: "OPD-112", availability: "Available",
        timings: "09:30 AM – 03:30 PM", schedule: DEFAULT_SCHEDULE,
      },
    ],
    patients: [
      {
        id: "pat-1", patientCode: "PAT-1001", firstName: "Aarav", lastName: "Sharma",
        dateOfBirth: "1986-05-14", gender: "Male", phone: "+91 98111 22301", email: "aarav.sharma@demo.local",
        address: "42 Indiranagar 2nd Stage, Bengaluru", emergencyContactName: "Neha Sharma", emergencyContactPhone: "+91 98111 22399",
        bloodType: "O+", allergies: ["Penicillin (Severe)", "Sulfa drugs"],
        medicalHistory: [
          { id: "mh-1", condition: "Essential Hypertension", diagnosedYear: "2020", notes: "Well-controlled on ACE inhibitor" },
          { id: "mh-2", condition: "Hyperlipidemia", diagnosedYear: "2022", notes: "Dietary management + Rosuvastatin" },
        ],
        documents: [
          { id: "docu-1", title: "Resting 12-Lead ECG", type: "Lab Report", fileName: "ecg_sharma_2026.pdf", sizeKb: 380, uploadedAt: twoDaysAgo },
          { id: "docu-2", title: "General Care Consent", type: "Consent Form", fileName: "consent_pat1001.pdf", sizeKb: 145, uploadedAt: twoDaysAgo },
        ],
        consents: [
          { id: "c-1", type: "Outpatient Treatment Consent", accepted: true, updatedAt: twoDaysAgo },
          { id: "c-2", type: "Digital Records & Portal Sharing", accepted: true, updatedAt: twoDaysAgo },
        ],
        branchId: "br-main", createdAt: twoDaysAgo,
      },
      {
        id: "pat-2", patientCode: "PAT-1002", firstName: "Meera", lastName: "Nair",
        dateOfBirth: "1992-11-08", gender: "Female", phone: "+91 98111 22302", email: "meera.nair@demo.local",
        address: "18 Koramangala 4th Block, Bengaluru", emergencyContactName: "Arjun Nair", emergencyContactPhone: "+91 98111 22398",
        bloodType: "A+", allergies: ["Ibuprofen"],
        medicalHistory: [
          { id: "mh-3", condition: "Seasonal Asthma", diagnosedYear: "2017", notes: "Uses budesonide inhaler PRN" },
        ],
        documents: [
          { id: "docu-3", title: "Spirometry Baseline", type: "Lab Report", fileName: "pft_nair.pdf", sizeKb: 290, uploadedAt: yesterday },
        ],
        consents: [
          { id: "c-3", type: "Outpatient Treatment Consent", accepted: true, updatedAt: yesterday },
        ],
        branchId: "br-main", createdAt: yesterday,
      },
      {
        id: "pat-3", patientCode: "PAT-1003", firstName: "Rohan", lastName: "Desai",
        dateOfBirth: "1974-03-22", gender: "Male", phone: "+91 98111 22303", email: "rohan.desai@demo.local",
        address: "712 Jayanagar 3rd Block, Bengaluru", emergencyContactName: "Kavita Desai", emergencyContactPhone: "+91 98111 22397",
        bloodType: "B+", allergies: [],
        medicalHistory: [
          { id: "mh-4", condition: "Type 2 Diabetes Mellitus", diagnosedYear: "2018", notes: "HbA1c monitored quarterly" },
        ],
        documents: [],
        consents: [{ id: "c-4", type: "Outpatient Treatment Consent", accepted: true, updatedAt: yesterday }],
        branchId: "br-main", createdAt: yesterday,
      },
      {
        id: "pat-4", patientCode: "PAT-1004", firstName: "Anjali", lastName: "Verma",
        dateOfBirth: "1998-08-19", gender: "Female", phone: "+91 98111 22304", email: "anjali.verma@demo.local",
        address: "9 Whitefield Main Rd, Bengaluru", emergencyContactName: "Suresh Verma", emergencyContactPhone: "+91 98111 22396",
        bloodType: "AB+", allergies: ["Latex"],
        medicalHistory: [],
        documents: [],
        consents: [{ id: "c-5", type: "Outpatient Treatment Consent", accepted: true, updatedAt: today }],
        branchId: "br-main", createdAt: today,
      },
      {
        id: "pat-5", patientCode: "PAT-1005", firstName: "Karthik", lastName: "Subramanian",
        dateOfBirth: "1965-01-30", gender: "Male", phone: "+91 98111 22305", email: "karthik.s@demo.local",
        address: "25 Malleswaram 8th Cross, Bengaluru", emergencyContactName: "Lakshmi S.", emergencyContactPhone: "+91 98111 22395",
        bloodType: "O-", allergies: ["Aspirin"],
        medicalHistory: [
          { id: "mh-5", condition: "Lumbar Disc Prolapse (L4-L5)", diagnosedYear: "2021", notes: "Physiotherapy ongoing" },
        ],
        documents: [
          { id: "docu-4", title: "Lumbar Spine MRI", type: "Imaging", fileName: "mri_lumbar_1005.pdf", sizeKb: 1840, uploadedAt: twoDaysAgo },
        ],
        consents: [{ id: "c-6", type: "Outpatient Treatment Consent", accepted: true, updatedAt: twoDaysAgo }],
        branchId: "br-main", createdAt: twoDaysAgo,
      },
      {
        id: "pat-6", patientCode: "PAT-1006", firstName: "Diya", lastName: "Kapoor",
        dateOfBirth: "2018-07-11", gender: "Female", phone: "+91 98111 22306", email: "kapoor.family@demo.local",
        address: "112 Sadashivanagar, Bengaluru", emergencyContactName: "Ritu Kapoor", emergencyContactPhone: "+91 98111 22394",
        bloodType: "A-", allergies: [],
        medicalHistory: [],
        documents: [],
        consents: [{ id: "c-7", type: "Outpatient Treatment Consent", accepted: true, updatedAt: today }],
        branchId: "br-main", createdAt: today,
      },
    ],
    appointments: [
      {
        id: "appt-1", patientId: "pat-1", doctorId: "doc-1", departmentId: "dept-card", branchId: "br-main",
        date: today, time: "09:30", appointmentType: "Follow-up", reason: "BP & lipid profile review",
        status: "In consultation", tokenNumber: "TKN-101", createdAt: yesterday,
      },
      {
        id: "appt-2", patientId: "pat-2", doctorId: "doc-2", departmentId: "dept-med", branchId: "br-main",
        date: today, time: "10:00", appointmentType: "OPD Consultation", reason: "Persistent cough & mild fever (3 days)",
        status: "Waiting", tokenNumber: "TKN-102", createdAt: yesterday,
      },
      {
        id: "appt-3", patientId: "pat-3", doctorId: "doc-2", departmentId: "dept-med", branchId: "br-main",
        date: today, time: "10:30", appointmentType: "Routine Checkup", reason: "Quarterly HbA1c & diabetes check",
        status: "Checked-in", tokenNumber: "TKN-103", createdAt: today,
      },
      {
        id: "appt-4", patientId: "pat-5", doctorId: "doc-3", departmentId: "dept-ortho", branchId: "br-main",
        date: today, time: "11:00", appointmentType: "Follow-up", reason: "Lower back pain reassessment",
        status: "Confirmed", createdAt: yesterday,
      },
      {
        id: "appt-5", patientId: "pat-6", doctorId: "doc-4", departmentId: "dept-ped", branchId: "br-main",
        date: today, time: "11:30", appointmentType: "Routine Checkup", reason: "Pediatric immunization review",
        status: "Scheduled", createdAt: today,
      },
      {
        id: "appt-6", patientId: "pat-4", doctorId: "doc-5", departmentId: "dept-neuro", branchId: "br-main",
        date: today, time: "14:00", appointmentType: "OPD Consultation", reason: "Recurring migraine episodes",
        status: "Scheduled", createdAt: today,
      },
      {
        id: "appt-7", patientId: "pat-1", doctorId: "doc-1", departmentId: "dept-card", branchId: "br-main",
        date: yesterday, time: "10:00", appointmentType: "OPD Consultation", reason: "Chest tightness evaluation",
        status: "Completed", tokenNumber: "TKN-094", createdAt: twoDaysAgo,
      },
      {
        id: "appt-8", patientId: "pat-2", doctorId: "doc-4", departmentId: "dept-ped", branchId: "br-main",
        date: tomorrow, time: "10:00", appointmentType: "Follow-up", reason: "Follow-up respiratory review",
        status: "Confirmed", createdAt: today,
      },
      {
        id: "appt-9", patientId: "pat-3", doctorId: "doc-1", departmentId: "dept-card", branchId: "br-main",
        date: plus2, time: "15:00", appointmentType: "OPD Consultation", reason: "Cardiac risk screening",
        status: "Scheduled", createdAt: today,
      },
    ],
    consultations: [
      {
        id: "con-1", appointmentId: "appt-1", patientId: "pat-1", doctorId: "doc-1", departmentId: "dept-card",
        branchId: "br-main", tokenNumber: "TKN-101", date: today, status: "In consultation",
        vitals: { bpSystolic: "136", bpDiastolic: "86", heartRate: "76", temperature: "36.8", spo2: "98", respiratoryRate: "16", weightKg: "78", heightCm: "174" },
        chiefComplaint: "Follow-up for blood pressure control and morning dizziness.",
        clinicalNotes: "Demo clinical note: Patient reports adherence to antihypertensive therapy. Mild orthostatic lightheadedness twice this week.",
        diagnosis: "Essential Hypertension — Stage 1 (Stable)",
        prescriptions: [
          { id: "rx-1", medication: "Telmisartan 40mg", dosage: "1 Tablet", frequency: "Once daily (Morning)", duration: "30 days", instructions: "Monitor home BP twice weekly" },
          { id: "rx-2", medication: "Rosuvastatin 10mg", dosage: "1 Tablet", frequency: "Once daily (Night)", duration: "30 days", instructions: "Take after dinner" },
        ],
        labOrders: ["Lipid Profile", "Serum Electrolytes"],
        followUpDate: plus2,
        followUpNotes: "Review Lipid Profile and 7-day home BP log.",
        startedAt: new Date().toISOString(),
      },
      {
        id: "con-2", appointmentId: "appt-7", patientId: "pat-1", doctorId: "doc-1", departmentId: "dept-card",
        branchId: "br-main", tokenNumber: "TKN-094", date: yesterday, status: "Completed",
        vitals: { bpSystolic: "142", bpDiastolic: "90", heartRate: "82", temperature: "36.9", spo2: "98", respiratoryRate: "18", weightKg: "78", heightCm: "174" },
        chiefComplaint: "Mild exertional tightness resolved at rest.",
        clinicalNotes: "Demo clinical note: 12-lead ECG normal sinus rhythm, no ST changes.",
        diagnosis: "Essential Hypertension with Non-cardiac Chest Strain",
        prescriptions: [
          { id: "rx-3", medication: "Pantoprazole 40mg", dosage: "1 Capsule", frequency: "Once daily before breakfast", duration: "14 days" },
        ],
        labOrders: ["12-Lead ECG", "Troponin-I"],
        followUpDate: today,
        startedAt: yesterday,
        completedAt: yesterday,
      },
    ],
    labReports: [
      { id: "lab-1", patientId: "pat-1", testName: "Total Cholesterol", category: "Lipid Profile", result: "218 mg/dL", referenceRange: "< 200 mg/dL", flag: "High", orderedBy: "Dr. Elena Vance", date: twoDaysAgo, status: "Completed" },
      { id: "lab-2", patientId: "pat-1", testName: "Hemoglobin", category: "CBC", result: "14.4 g/dL", referenceRange: "13.5 – 17.5 g/dL", flag: "Normal", orderedBy: "Dr. Elena Vance", date: twoDaysAgo, status: "Completed" },
      { id: "lab-3", patientId: "pat-3", testName: "HbA1c", category: "Diabetes Panel", result: "7.4 %", referenceRange: "< 5.7 %", flag: "High", orderedBy: "Dr. Rajesh Kulkarni", date: yesterday, status: "Completed" },
      { id: "lab-4", patientId: "pat-2", testName: "CBC Panel", category: "Hematology", result: "Pending", referenceRange: "Standard", flag: "Normal", orderedBy: "Dr. Rajesh Kulkarni", date: today, status: "Processing" },
    ],
    invoices: [
      { id: "inv-1", invoiceNumber: "INV-2026-041", patientId: "pat-1", description: "Cardiology Consultation + 12-Lead ECG", total: 2450, paid: 2450, status: "Paid", date: yesterday },
      { id: "inv-2", invoiceNumber: "INV-2026-042", patientId: "pat-2", description: "General Medicine OPD + Spirometry", total: 1650, paid: 1000, status: "Partial", date: today },
      { id: "inv-3", invoiceNumber: "INV-2026-043", patientId: "pat-3", description: "Diabetes Panel (HbA1c) + Consultation", total: 1400, paid: 0, status: "Pending", date: today },
    ],
    admissions: [
      { id: "adm-1", patientId: "pat-5", doctorId: "doc-3", ward: "Orthopedic Ward B", bed: "B-204", admittedAt: twoDaysAgo, diagnosis: "L4-L5 Disc Decompression Observation", status: "Admitted" },
      { id: "adm-2", patientId: "pat-3", doctorId: "doc-2", ward: "Medical ICU", bed: "ICU-03", admittedAt: yesterday, diagnosis: "Glycemic Stabilization", status: "ICU" },
    ],
    notifications: [
      { id: "n-1", title: "Critical Lab Flag · PAT-1003", message: "HbA1c 7.4% flagged high for Rohan Desai.", type: "warning", createdAt: new Date(Date.now() - 18 * 60000).toISOString(), read: false, href: "/dashboard/patients/pat-3" },
      { id: "n-2", title: "OPD Token TKN-102 Waiting", message: "Meera Nair checked in for Dr. Rajesh Kulkarni.", type: "info", createdAt: new Date(Date.now() - 9 * 60000).toISOString(), read: false, href: "/dashboard/opd" },
      { id: "n-3", title: "ICU Bed Occupancy Alert", message: "Medical ICU utilization reached 82% at Central Campus.", type: "critical", createdAt: new Date(Date.now() - 45 * 60000).toISOString(), read: true, href: "/dashboard/icu" },
    ],
    auditLogs: [
      { id: "aud-1", actor: "admin", action: "BRANCH_SWITCH", entity: "Branch", detail: "Active workspace set to Central Medical Campus", timestamp: new Date(Date.now() - 35 * 60000).toISOString() },
      { id: "aud-2", actor: "Dr. Elena Vance", action: "OPD_START", entity: "Consultation", detail: "Started consultation for Aarav Sharma (TKN-101)", timestamp: new Date(Date.now() - 15 * 60000).toISOString() },
      { id: "aud-3", actor: "Front Desk", action: "TOKEN_ISSUED", entity: "Appointment", detail: "Checked in Meera Nair with token TKN-102", timestamp: new Date(Date.now() - 9 * 60000).toISOString() },
    ],
    tokenSeq: 103,
    patientSeq: 1006,
  };
}

let memoryState: SaasState = createSeedState();
let hydrated = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function hydrateOnce() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaasState>;

      if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.appointments)) {
        memoryState = { ...createSeedState(), ...parsed };
      }
    }
  } catch {
    // keep seed state if localStorage is unavailable or malformed
  }
}

function commit(updater: (prev: SaasState) => SaasState) {
  hydrateOnce();
  memoryState = updater(memoryState);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
    } catch {
      // ignore storage quota failures
    }
  }
  notify();
}

export function getSaasState(): SaasState {
  hydrateOnce();

  return memoryState;
}

export function useSaasStore(): SaasState {
  const [state, setState] = useState<SaasState>(() => memoryState);

  useEffect(() => {
    hydrateOnce();
    setState(memoryState);
    const listener = () => setState({ ...memoryState });

    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }, []);

  return state;
}

export const saasActions = {
  switchBranch(branchId: string) {
    commit((s) => ({
      ...s,
      currentBranchId: branchId,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          actor: "Workspace User",
          action: "BRANCH_SWITCH",
          entity: "Branch",
          detail: `Switched branch context to ${s.branches.find((b) => b.id === branchId)?.name ?? branchId}`,
          timestamp: new Date().toISOString(),
        },
        ...s.auditLogs,
      ].slice(0, 80),
    }));
  },

  addPatient(input: Omit<DemoPatient, "id" | "patientCode" | "createdAt" | "documents" | "consents" | "medicalHistory"> & {
    medicalHistory?: PatientMedicalHistoryItem[];
    documents?: PatientDocumentItem[];
    consents?: PatientConsentItem[];
  }): DemoPatient {
    let created!: DemoPatient;

    commit((s) => {
      const nextSeq = s.patientSeq + 1;
      const now = new Date().toISOString().slice(0, 10);

      created = {
        ...input,
        id: `pat-${Date.now()}`,
        patientCode: `PAT-${nextSeq}`,
        medicalHistory: input.medicalHistory ?? [],
        documents: input.documents ?? [],
        consents: input.consents ?? [{ id: `c-${Date.now()}`, type: "Outpatient Treatment Consent", accepted: true, updatedAt: now }],
        createdAt: now,
      };

      return {
        ...s,
        patientSeq: nextSeq,
        patients: [created, ...s.patients],
        notifications: [
          {
            id: `n-${Date.now()}`,
            title: "New Patient Registered",
            message: `${created.firstName} ${created.lastName} (${created.patientCode}) added to directory.`,
            type: "success",
            createdAt: new Date().toISOString(),
            read: false,
            href: `/dashboard/patients/${created.id}`,
          },
          ...s.notifications,
        ],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: "Staff",
            action: "PATIENT_REGISTER",
            entity: "Patient",
            detail: `Registered ${created.firstName} ${created.lastName} (${created.patientCode})`,
            timestamp: new Date().toISOString(),
          },
          ...s.auditLogs,
        ],
      };
    });

    return created;
  },

  addPatientAllergy(patientId: string, allergy: string) {
    const clean = allergy.trim();

    if (!clean) return;
    commit((s) => ({
      ...s,
      patients: s.patients.map((p) =>
        p.id === patientId && !p.allergies.includes(clean) ? { ...p, allergies: [...p.allergies, clean] } : p
      ),
    }));
  },

  addPatientHistory(patientId: string, item: Omit<PatientMedicalHistoryItem, "id">) {
    commit((s) => ({
      ...s,
      patients: s.patients.map((p) =>
        p.id === patientId
          ? { ...p, medicalHistory: [{ ...item, id: `mh-${Date.now()}` }, ...p.medicalHistory] }
          : p
      ),
    }));
  },

  addPatientDocument(patientId: string, doc: Omit<PatientDocumentItem, "id" | "uploadedAt">) {
    commit((s) => ({
      ...s,
      patients: s.patients.map((p) =>
        p.id === patientId
          ? {
              ...p,
              documents: [
                { ...doc, id: `docu-${Date.now()}`, uploadedAt: new Date().toISOString().slice(0, 10) },
                ...p.documents,
              ],
            }
          : p
      ),
    }));
  },

  togglePatientConsent(patientId: string, consentId: string) {
    commit((s) => ({
      ...s,
      patients: s.patients.map((p) =>
        p.id === patientId
          ? {
              ...p,
              consents: p.consents.map((c) =>
                c.id === consentId ? { ...c, accepted: !c.accepted, updatedAt: new Date().toISOString().slice(0, 10) } : c
              ),
            }
          : p
      ),
    }));
  },

  addDoctor(input: Omit<DemoDoctor, "id" | "code" | "schedule">): DemoDoctor {
    let created!: DemoDoctor;

    commit((s) => {
      created = {
        ...input,
        id: `doc-${Date.now()}`,
        code: `DOC-${101 + s.doctors.length}`,
        schedule: DEFAULT_SCHEDULE,
      };

      return {
        ...s,
        doctors: [...s.doctors, created],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: "Admin",
            action: "DOCTOR_CREATE",
            entity: "Doctor",
            detail: `Onboarded ${created.name} (${created.speciality})`,
            timestamp: new Date().toISOString(),
          },
          ...s.auditLogs,
        ],
      };
    });

    return created;
  },

  updateDoctorAvailability(doctorId: string, availability: DoctorAvailability) {
    commit((s) => ({
      ...s,
      doctors: s.doctors.map((d) => (d.id === doctorId ? { ...d, availability } : d)),
    }));
  },

  updateDoctorSchedule(doctorId: string, schedule: DoctorScheduleSlot[], timings?: string) {
    commit((s) => ({
      ...s,
      doctors: s.doctors.map((d) =>
        d.id === doctorId ? { ...d, schedule, timings: timings ?? d.timings } : d
      ),
    }));
  },

  bookAppointment(input: {
    patientId: string;
    doctorId: string;
    departmentId: string;
    date: string;
    time: string;
    appointmentType: AppointmentType;
    reason: string;
    notes?: string;
    checkInNow?: boolean;
  }): DemoAppointment {
    let created!: DemoAppointment;

    commit((s) => {
      const nextTokenSeq = input.checkInNow ? s.tokenSeq + 1 : s.tokenSeq;
      const tokenNumber = input.checkInNow ? `TKN-${nextTokenSeq}` : undefined;

      created = {
        id: `appt-${Date.now()}`,
        patientId: input.patientId,
        doctorId: input.doctorId,
        departmentId: input.departmentId,
        branchId: s.currentBranchId,
        date: input.date,
        time: input.time,
        appointmentType: input.appointmentType,
        reason: input.reason,
        notes: input.notes,
        status: input.checkInNow ? "Waiting" : "Scheduled",
        tokenNumber,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      const pat = s.patients.find((p) => p.id === input.patientId);
      const doc = s.doctors.find((d) => d.id === input.doctorId);

      return {
        ...s,
        tokenSeq: nextTokenSeq,
        appointments: [created, ...s.appointments],
        notifications: [
          {
            id: `n-${Date.now()}`,
            title: tokenNumber ? `Token ${tokenNumber} Generated` : "Appointment Scheduled",
            message: `${pat ? `${pat.firstName} ${pat.lastName}` : "Patient"} booked with ${doc?.name ?? "Doctor"} at ${input.time}.`,
            type: "info",
            createdAt: new Date().toISOString(),
            read: false,
            href: "/dashboard/appointments",
          },
          ...s.notifications,
        ],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: "Front Desk",
            action: tokenNumber ? "APPOINTMENT_CHECKIN" : "APPOINTMENT_BOOK",
            entity: "Appointment",
            detail: `Booked ${input.date} ${input.time}${tokenNumber ? ` (${tokenNumber})` : ""}`,
            timestamp: new Date().toISOString(),
          },
          ...s.auditLogs,
        ],
      };
    });

    return created;
  },

  updateAppointmentStatus(appointmentId: string, status: AppointmentStatus) {
    commit((s) => {
      let nextSeq = s.tokenSeq;
      const updated = s.appointments.map((a) => {
        if (a.id !== appointmentId) return a;
        let tok = a.tokenNumber;

        if ((status === "Checked-in" || status === "Waiting" || status === "In consultation") && !tok) {
          nextSeq += 1;
          tok = `TKN-${nextSeq}`;
        }

        return { ...a, status, tokenNumber: tok };
      });

      return {
        ...s,
        tokenSeq: nextSeq,
        appointments: updated,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: "Clinical Staff",
            action: "APPOINTMENT_STATUS",
            entity: "Appointment",
            detail: `Updated appointment ${appointmentId} -> ${status}`,
            timestamp: new Date().toISOString(),
          },
          ...s.auditLogs,
        ],
      };
    });
  },

  rescheduleAppointment(appointmentId: string, date: string, time: string) {
    commit((s) => ({
      ...s,
      appointments: s.appointments.map((a) =>
        a.id === appointmentId ? { ...a, date, time, status: "Scheduled" } : a
      ),
    }));
  },

  startOpdConsultation(appointmentId: string): DemoConsultation | null {
    let result: DemoConsultation | null = null;

    commit((s) => {
      const existing = s.consultations.find((c) => c.appointmentId === appointmentId);

      if (existing) {
        result = existing;

        return {
          ...s,
          appointments: s.appointments.map((a) =>
            a.id === appointmentId && a.status !== "Completed" ? { ...a, status: "In consultation" } : a
          ),
        };
      }
      const appt = s.appointments.find((a) => a.id === appointmentId);

      if (!appt) return s;
      let nextSeq = s.tokenSeq;
      let tok = appt.tokenNumber;

      if (!tok) {
        nextSeq += 1;
        tok = `TKN-${nextSeq}`;
      }
      const created: DemoConsultation = {
        id: `con-${Date.now()}`,
        appointmentId: appt.id,
        patientId: appt.patientId,
        doctorId: appt.doctorId,
        departmentId: appt.departmentId,
        branchId: appt.branchId,
        tokenNumber: tok,
        date: appt.date,
        status: "In consultation",
        vitals: {
          bpSystolic: "120",
          bpDiastolic: "80",
          heartRate: "74",
          temperature: "36.8",
          spo2: "98",
          respiratoryRate: "16",
          weightKg: "70",
          heightCm: "170",
        },
        chiefComplaint: appt.reason,
        clinicalNotes: "",
        diagnosis: "",
        prescriptions: [],
        labOrders: [],
        startedAt: new Date().toISOString(),
      };

      result = created;

      return {
        ...s,
        tokenSeq: nextSeq,
        appointments: s.appointments.map((a) =>
          a.id === appointmentId ? { ...a, status: "In consultation", tokenNumber: tok } : a
        ),
        consultations: [created, ...s.consultations],
      };
    });

    return result;
  },

  saveOpdConsultation(
    consultationId: string,
    patch: Partial<DemoConsultation>,
    complete = false
  ) {
    commit((s) => {
      const target = s.consultations.find((c) => c.id === consultationId);

      if (!target) return s;
      const nowIso = new Date().toISOString();
      const updatedCon: DemoConsultation = {
        ...target,
        ...patch,
        status: complete ? "Completed" : target.status,
        completedAt: complete ? nowIso : target.completedAt,
      };
      const pat = s.patients.find((p) => p.id === target.patientId);
      const doc = s.doctors.find((d) => d.id === target.doctorId);

      let nextInvoices = s.invoices;

      if (complete && !s.invoices.some((inv) => inv.description.includes(consultationId))) {
        const fee = doc?.consultationFee ?? 800;

        nextInvoices = [
          {
            id: `inv-${Date.now()}`,
            invoiceNumber: `INV-2026-${100 + s.invoices.length}`,
            patientId: target.patientId,
            description: `OPD Consultation · ${doc?.name ?? "Doctor"} (${consultationId})`,
            total: fee,
            paid: 0,
            status: "Pending",
            date: nowIso.slice(0, 10),
          },
          ...s.invoices,
        ];
      }

      return {
        ...s,
        consultations: s.consultations.map((c) => (c.id === consultationId ? updatedCon : c)),
        appointments: target.appointmentId && complete
          ? s.appointments.map((a) => (a.id === target.appointmentId ? { ...a, status: "Completed" } : a))
          : s.appointments,
        invoices: nextInvoices,
        notifications: complete
          ? [
              {
                id: `n-${Date.now()}`,
                title: "OPD Consultation Completed",
                message: `Prescription & summary finalized for ${pat ? `${pat.firstName} ${pat.lastName}` : "patient"}.`,
                type: "success",
                createdAt: nowIso,
                read: false,
                href: `/dashboard/patients/${target.patientId}`,
              },
              ...s.notifications,
            ]
          : s.notifications,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: doc?.name ?? "Doctor",
            action: complete ? "OPD_COMPLETE" : "OPD_SAVE",
            entity: "Consultation",
            detail: `${complete ? "Completed" : "Saved"} OPD encounter for ${pat ? `${pat.firstName} ${pat.lastName}` : target.patientId}`,
            timestamp: nowIso,
          },
          ...s.auditLogs,
        ],
      };
    });
  },

  markNotificationRead(id: string) {
    commit((s) => ({
      ...s,
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  },

  markAllNotificationsRead() {
    commit((s) => ({
      ...s,
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  updatePatient(patientId: string, patch: Partial<DemoPatient>) {
    commit((s) => ({
      ...s,
      patients: s.patients.map((p) => (p.id === patientId ? { ...p, ...patch } : p)),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          actor: "Staff",
          action: "PATIENT_UPDATE",
          entity: "Patient",
          detail: `Updated demographic profile for ${patientId}`,
          timestamp: new Date().toISOString(),
        },
        ...s.auditLogs,
      ],
    }));
  },

  removePatientAllergy(patientId: string, allergy: string) {
    commit((s) => ({
      ...s,
      patients: s.patients.map((p) =>
        p.id === patientId ? { ...p, allergies: p.allergies.filter((a) => a !== allergy) } : p
      ),
    }));
  },

  admitPatient(input: Omit<DemoAdmission, "id" | "admittedAt">) {
    commit((s) => {
      const adm: DemoAdmission = {
        ...input,
        id: `adm-${Date.now()}`,
        admittedAt: new Date().toISOString().slice(0, 10),
      };

      return {
        ...s,
        admissions: [adm, ...s.admissions],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: "Ward Desk",
            action: "IPD_ADMIT",
            entity: "Admission",
            detail: `Admitted ${input.patientId} to ${input.ward} (${input.bed})`,
            timestamp: new Date().toISOString(),
          },
          ...s.auditLogs,
        ],
      };
    });
  },

  dischargePatient(admissionId: string) {
    commit((s) => ({
      ...s,
      admissions: s.admissions.map((a) =>
        a.id === admissionId ? { ...a, status: "Discharged" } : a
      ),
    }));
  },

  payInvoice(invoiceId: string) {
    commit((s) => ({
      ...s,
      invoices: s.invoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, paid: inv.total, status: "Paid" } : inv
      ),
    }));
  },

  resetDemoData() {
    const fresh = createSeedState();

    memoryState = fresh;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {}
    }
    notify();
  },
};

