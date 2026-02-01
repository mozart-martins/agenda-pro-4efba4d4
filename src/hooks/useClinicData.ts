import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// Types
export interface Clinic {
  id: string;
  name: string;
  cnpj: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface Professional {
  id: string;
  clinic_id: string;
  user_id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  specialty: string | null;
  color: string;
  active: boolean;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  clinic_id: string;
  role: 'system_admin' | 'clinic_admin' | 'professional' | 'receptionist';
  created_at: string;
}

export interface Patient {
  id: string;
  clinic_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  cpf: string | null;
  birth_date: string | null;
  notes: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Appointment {
  id: string;
  clinic_id: string;
  patient_id: string;
  professional_id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecord {
  id: string;
  clinic_id: string;
  patient_id: string;
  patient_data: string | null;
  initial_complaint: string | null;
  demand_evaluation: string | null;
  session_notes: string | null;
  created_at: string;
  updated_at: string;
}

// Hook for Clinic
export function useClinic() {
  const { clinicId } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['clinic', clinicId],
    queryFn: async () => {
      if (!clinicId) return null;
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .eq('id', clinicId)
        .single();
      if (error) throw error;
      return data as Clinic;
    },
    enabled: !!clinicId,
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<Clinic>) => {
      if (!clinicId) throw new Error('No clinic');
      const { error } = await supabase
        .from('clinics')
        .update(updates)
        .eq('id', clinicId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinic', clinicId] });
      toast.success('Clínica atualizada com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao atualizar clínica');
    },
  });

  return {
    clinic: query.data,
    isLoading: query.isLoading,
    updateClinic: updateMutation.mutate,
  };
}

// Hook for All Clinics (system admin only)
export function useAllClinics() {
  const { isSystemAdmin } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['allClinics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .order('name');
      if (error) throw error;
      return data as Clinic[];
    },
    enabled: isSystemAdmin,
  });

  const addMutation = useMutation({
    mutationFn: async (clinic: { name: string; cnpj: string }) => {
      const { data, error } = await supabase
        .from('clinics')
        .insert(clinic)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allClinics'] });
      toast.success('Clínica criada com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao criar clínica');
    },
  });

  return {
    clinics: query.data || [],
    isLoading: query.isLoading,
    addClinic: addMutation.mutate,
  };
}

// Hook for Professionals
export function useProfessionals() {
  const { clinicId } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['professionals', clinicId],
    queryFn: async () => {
      if (!clinicId) return [];
      const { data, error } = await supabase
        .from('professionals')
        .select('*')
        .eq('clinic_id', clinicId)
        .eq('active', true)
        .order('name');
      if (error) throw error;
      return data as Professional[];
    },
    enabled: !!clinicId,
  });

  const addMutation = useMutation({
    mutationFn: async (professional: Omit<Professional, 'id' | 'clinic_id' | 'created_at' | 'updated_at' | 'active'>) => {
      if (!clinicId) throw new Error('No clinic');
      const { error } = await supabase
        .from('professionals')
        .insert({ ...professional, clinic_id: clinicId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professionals', clinicId] });
      toast.success('Profissional cadastrado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao cadastrar profissional');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Professional> & { id: string }) => {
      const { error } = await supabase
        .from('professionals')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professionals', clinicId] });
      toast.success('Profissional atualizado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao atualizar profissional');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('professionals')
        .update({ active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professionals', clinicId] });
      toast.success('Profissional removido com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao remover profissional');
    },
  });

  return {
    professionals: query.data || [],
    isLoading: query.isLoading,
    addProfessional: addMutation.mutate,
    updateProfessional: updateMutation.mutate,
    deleteProfessional: deleteMutation.mutate,
  };
}

// Hook for User Roles
export function useUserRoles() {
  const { clinicId } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['userRoles', clinicId],
    queryFn: async () => {
      if (!clinicId) return [];
      const { data, error } = await supabase
        .from('user_roles')
        .select('*')
        .eq('clinic_id', clinicId);
      if (error) throw error;
      return data as UserRole[];
    },
    enabled: !!clinicId,
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: UserRole['role'] }) => {
      if (!clinicId) throw new Error('No clinic');
      
      // Check if user already has a role
      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', userId)
        .eq('clinic_id', clinicId)
        .single();

      if (existingRole) {
        // Update existing role
        const { error } = await supabase
          .from('user_roles')
          .update({ role })
          .eq('id', existingRole.id);
        if (error) throw error;
      } else {
        // Insert new role
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, clinic_id: clinicId, role });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userRoles', clinicId] });
      toast.success('Permissão atualizada com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao atualizar permissão');
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: async (roleId: string) => {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('id', roleId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userRoles', clinicId] });
      toast.success('Permissão removida!');
    },
    onError: () => {
      toast.error('Erro ao remover permissão');
    },
  });

  return {
    userRoles: query.data || [],
    isLoading: query.isLoading,
    updateRole: updateRoleMutation.mutate,
    deleteRole: deleteRoleMutation.mutate,
  };
}

// Hook for Patients
export function usePatients() {
  const { clinicId } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['patients', clinicId],
    queryFn: async () => {
      if (!clinicId) return [];
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .eq('clinic_id', clinicId)
        .eq('active', true)
        .order('name');
      if (error) throw error;
      return data as Patient[];
    },
    enabled: !!clinicId,
  });

  const addMutation = useMutation({
    mutationFn: async (patient: Omit<Patient, 'id' | 'clinic_id' | 'created_at' | 'updated_at' | 'active'>) => {
      if (!clinicId) throw new Error('No clinic');
      const { error } = await supabase
        .from('patients')
        .insert({ ...patient, clinic_id: clinicId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients', clinicId] });
      toast.success('Paciente cadastrado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao cadastrar paciente');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Patient> & { id: string }) => {
      const { error } = await supabase
        .from('patients')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients', clinicId] });
      toast.success('Paciente atualizado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao atualizar paciente');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('patients')
        .update({ active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients', clinicId] });
      toast.success('Paciente removido com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao remover paciente');
    },
  });

  return {
    patients: query.data || [],
    isLoading: query.isLoading,
    addPatient: addMutation.mutate,
    updatePatient: updateMutation.mutate,
    deletePatient: deleteMutation.mutate,
  };
}

// Hook for Appointments
export function useAppointments() {
  const { clinicId } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['appointments', clinicId],
    queryFn: async () => {
      if (!clinicId) return [];
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('clinic_id', clinicId)
        .order('date', { ascending: true })
        .order('start_time', { ascending: true });
      if (error) throw error;
      return data as Appointment[];
    },
    enabled: !!clinicId,
  });

  const addMutation = useMutation({
    mutationFn: async (appointment: Omit<Appointment, 'id' | 'clinic_id' | 'created_at' | 'updated_at'>) => {
      if (!clinicId) throw new Error('No clinic');
      const { error } = await supabase
        .from('appointments')
        .insert({ ...appointment, clinic_id: clinicId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', clinicId] });
      toast.success('Consulta agendada com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao agendar consulta');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Appointment> & { id: string }) => {
      const { error } = await supabase
        .from('appointments')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', clinicId] });
      toast.success('Consulta atualizada com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao atualizar consulta');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', clinicId] });
      toast.success('Consulta removida com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao remover consulta');
    },
  });

  return {
    appointments: query.data || [],
    isLoading: query.isLoading,
    addAppointment: addMutation.mutate,
    updateAppointment: updateMutation.mutate,
    deleteAppointment: deleteMutation.mutate,
  };
}

// Hook for Medical Records
export function useMedicalRecords() {
  const { clinicId } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['medicalRecords', clinicId],
    queryFn: async () => {
      if (!clinicId) return [];
      const { data, error } = await supabase
        .from('medical_records')
        .select('*')
        .eq('clinic_id', clinicId)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data as MedicalRecord[];
    },
    enabled: !!clinicId,
  });

  const addMutation = useMutation({
    mutationFn: async (record: Omit<MedicalRecord, 'id' | 'clinic_id' | 'created_at' | 'updated_at'>) => {
      if (!clinicId) throw new Error('No clinic');
      const { error } = await supabase
        .from('medical_records')
        .insert({ ...record, clinic_id: clinicId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicalRecords', clinicId] });
      toast.success('Prontuário salvo com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao salvar prontuário');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MedicalRecord> & { id: string }) => {
      const { error } = await supabase
        .from('medical_records')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicalRecords', clinicId] });
      toast.success('Prontuário atualizado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao atualizar prontuário');
    },
  });

  const getMedicalRecordByPatient = (patientId: string) => {
    return query.data?.find(r => r.patient_id === patientId);
  };

  return {
    medicalRecords: query.data || [],
    isLoading: query.isLoading,
    addMedicalRecord: addMutation.mutate,
    updateMedicalRecord: updateMutation.mutate,
    getMedicalRecordByPatient,
  };
}
