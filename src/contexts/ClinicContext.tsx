import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Clinic, Professional, Patient, Appointment, MedicalRecord } from '@/types';

interface ClinicContextType {
  currentClinic: Clinic | null;
  professionals: Professional[];
  patients: Patient[];
  appointments: Appointment[];
  medicalRecords: MedicalRecord[];
  setCurrentClinic: (clinic: Clinic | null) => void;
  addProfessional: (professional: Omit<Professional, 'id' | 'createdAt'>) => void;
  updateProfessional: (id: string, professional: Partial<Professional>) => void;
  deleteProfessional: (id: string) => void;
  addPatient: (patient: Omit<Patient, 'id' | 'createdAt'>) => void;
  updatePatient: (id: string, patient: Partial<Patient>) => void;
  deletePatient: (id: string) => void;
  addAppointment: (appointment: Omit<Appointment, 'id' | 'createdAt'>) => void;
  updateAppointment: (id: string, appointment: Partial<Appointment>) => void;
  deleteAppointment: (id: string) => void;
  addMedicalRecord: (record: Omit<MedicalRecord, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateMedicalRecord: (id: string, record: Partial<MedicalRecord>) => void;
  deleteMedicalRecord: (id: string) => void;
  getMedicalRecordByPatient: (patientId: string) => MedicalRecord | undefined;
}

const ClinicContext = createContext<ClinicContextType | undefined>(undefined);

const generateId = () => Math.random().toString(36).substr(2, 9);

// Dados de exemplo
const mockClinic: Clinic = {
  id: '1',
  name: 'Clínica Mente Saudável',
  email: 'contato@mentesaudavel.com',
  phone: '(11) 99999-9999',
  address: 'Rua das Flores, 123 - São Paulo, SP',
  createdAt: new Date(),
};

const mockProfessionals: Professional[] = [
  {
    id: '1',
    clinicId: '1',
    name: 'Dra. Ana Silva',
    email: 'ana@mentesaudavel.com',
    phone: '(11) 98888-8888',
    specialty: 'Psicologia Clínica',
    color: '#2D9596',
    createdAt: new Date(),
  },
  {
    id: '2',
    clinicId: '1',
    name: 'Dr. Carlos Santos',
    email: 'carlos@mentesaudavel.com',
    phone: '(11) 97777-7777',
    specialty: 'Terapia Cognitivo-Comportamental',
    color: '#4A9B7F',
    createdAt: new Date(),
  },
];

const mockPatients: Patient[] = [
  {
    id: '1',
    clinicId: '1',
    name: 'Maria Oliveira',
    email: 'maria@email.com',
    phone: '(11) 96666-6666',
    cpf: '123.456.789-00',
    birthDate: '1990-05-15',
    notes: 'Primeira consulta realizada',
    createdAt: new Date(),
  },
  {
    id: '2',
    clinicId: '1',
    name: 'João Pereira',
    email: 'joao@email.com',
    phone: '(11) 95555-5555',
    cpf: '987.654.321-00',
    birthDate: '1985-08-22',
    notes: '',
    createdAt: new Date(),
  },
];

const mockAppointments: Appointment[] = [
  {
    id: '1',
    clinicId: '1',
    patientId: '1',
    professionalId: '1',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '10:00',
    status: 'confirmed',
    notes: '',
    createdAt: new Date(),
  },
  {
    id: '2',
    clinicId: '1',
    patientId: '2',
    professionalId: '2',
    date: new Date().toISOString().split('T')[0],
    startTime: '14:00',
    endTime: '15:00',
    status: 'scheduled',
    notes: '',
    createdAt: new Date(),
  },
];

const mockMedicalRecords: MedicalRecord[] = [];

export function ClinicProvider({ children }: { children: ReactNode }) {
  const [currentClinic, setCurrentClinic] = useState<Clinic | null>(mockClinic);
  const [professionals, setProfessionals] = useState<Professional[]>(mockProfessionals);
  const [patients, setPatients] = useState<Patient[]>(mockPatients);
  const [appointments, setAppointments] = useState<Appointment[]>(mockAppointments);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>(mockMedicalRecords);

  const addProfessional = (professional: Omit<Professional, 'id' | 'createdAt'>) => {
    setProfessionals([...professionals, { ...professional, id: generateId(), createdAt: new Date() }]);
  };

  const updateProfessional = (id: string, data: Partial<Professional>) => {
    setProfessionals(professionals.map(p => p.id === id ? { ...p, ...data } : p));
  };

  const deleteProfessional = (id: string) => {
    setProfessionals(professionals.filter(p => p.id !== id));
  };

  const addPatient = (patient: Omit<Patient, 'id' | 'createdAt'>) => {
    setPatients([...patients, { ...patient, id: generateId(), createdAt: new Date() }]);
  };

  const updatePatient = (id: string, data: Partial<Patient>) => {
    setPatients(patients.map(p => p.id === id ? { ...p, ...data } : p));
  };

  const deletePatient = (id: string) => {
    setPatients(patients.filter(p => p.id !== id));
  };

  const addAppointment = (appointment: Omit<Appointment, 'id' | 'createdAt'>) => {
    setAppointments([...appointments, { ...appointment, id: generateId(), createdAt: new Date() }]);
  };

  const updateAppointment = (id: string, data: Partial<Appointment>) => {
    setAppointments(appointments.map(a => a.id === id ? { ...a, ...data } : a));
  };

  const deleteAppointment = (id: string) => {
    setAppointments(appointments.filter(a => a.id !== id));
  };

  const addMedicalRecord = (record: Omit<MedicalRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date();
    setMedicalRecords([...medicalRecords, { ...record, id: generateId(), createdAt: now, updatedAt: now }]);
  };

  const updateMedicalRecord = (id: string, data: Partial<MedicalRecord>) => {
    setMedicalRecords(medicalRecords.map(r => r.id === id ? { ...r, ...data, updatedAt: new Date() } : r));
  };

  const deleteMedicalRecord = (id: string) => {
    setMedicalRecords(medicalRecords.filter(r => r.id !== id));
  };

  const getMedicalRecordByPatient = (patientId: string) => {
    return medicalRecords.find(r => r.patientId === patientId);
  };

  return (
    <ClinicContext.Provider
      value={{
        currentClinic,
        professionals,
        patients,
        appointments,
        medicalRecords,
        setCurrentClinic,
        addProfessional,
        updateProfessional,
        deleteProfessional,
        addPatient,
        updatePatient,
        deletePatient,
        addAppointment,
        updateAppointment,
        deleteAppointment,
        addMedicalRecord,
        updateMedicalRecord,
        deleteMedicalRecord,
        getMedicalRecordByPatient,
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
}

export function useClinic() {
  const context = useContext(ClinicContext);
  if (context === undefined) {
    throw new Error('useClinic must be used within a ClinicProvider');
  }
  return context;
}
