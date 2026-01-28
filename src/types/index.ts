export interface Clinic {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  createdAt: Date;
}

export interface Professional {
  id: string;
  clinicId: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  color: string;
  createdAt: Date;
}

export interface Patient {
  id: string;
  clinicId: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthDate: string;
  notes: string;
  createdAt: Date;
}

export interface Appointment {
  id: string;
  clinicId: string;
  patientId: string;
  professionalId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  notes: string;
  createdAt: Date;
}

export interface MedicalRecord {
  id: string;
  clinicId: string;
  patientId: string;
  patientData: string;
  initialComplaint: string;
  demandEvaluation: string;
  sessionNotes: string;
  createdAt: Date;
  updatedAt: Date;
}
