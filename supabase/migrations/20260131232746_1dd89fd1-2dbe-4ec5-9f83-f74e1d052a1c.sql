-- =============================================
-- SISTEMA MULTI-TENANT PARA CLÍNICAS
-- =============================================

-- 1. Criar enum para roles
CREATE TYPE public.app_role AS ENUM ('admin', 'professional', 'receptionist');

-- 2. Criar enum para status de agendamentos
CREATE TYPE public.appointment_status AS ENUM ('scheduled', 'confirmed', 'completed', 'cancelled');

-- 3. Tabela de Clínicas (Empresas)
CREATE TABLE public.clinics (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 4. Tabela de Perfis de Usuários
CREATE TABLE public.profiles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 5. Tabela de Roles de Usuários
CREATE TABLE public.user_roles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'receptionist',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, clinic_id, role)
);

-- 6. Tabela de Profissionais
CREATE TABLE public.professionals (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    specialty TEXT,
    color TEXT DEFAULT '#2D9596',
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 7. Tabela de Pacientes
CREATE TABLE public.patients (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    cpf TEXT,
    birth_date DATE,
    notes TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 8. Tabela de Agendamentos
CREATE TABLE public.appointments (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
    professional_id UUID REFERENCES public.professionals(id) ON DELETE CASCADE NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status appointment_status NOT NULL DEFAULT 'scheduled',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 9. Tabela de Prontuários Médicos
CREATE TABLE public.medical_records (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE CASCADE NOT NULL,
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
    patient_data TEXT,
    initial_complaint TEXT,
    demand_evaluation TEXT,
    session_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- =============================================
-- FUNÇÕES DE SEGURANÇA
-- =============================================

-- Função para verificar role do usuário
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id
          AND role = _role
    )
$$;

-- Função para obter clinic_id do usuário
CREATE OR REPLACE FUNCTION public.get_user_clinic_id(_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT clinic_id
    FROM public.profiles
    WHERE user_id = _user_id
    LIMIT 1
$$;

-- Função para verificar se usuário pertence à clínica
CREATE OR REPLACE FUNCTION public.user_belongs_to_clinic(_user_id UUID, _clinic_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE user_id = _user_id
          AND clinic_id = _clinic_id
    )
$$;

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- =============================================
-- TRIGGERS PARA UPDATED_AT
-- =============================================

CREATE TRIGGER update_clinics_updated_at
    BEFORE UPDATE ON public.clinics
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_professionals_updated_at
    BEFORE UPDATE ON public.professionals
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_patients_updated_at
    BEFORE UPDATE ON public.patients
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
    BEFORE UPDATE ON public.appointments
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_medical_records_updated_at
    BEFORE UPDATE ON public.medical_records
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;

-- Políticas para CLINICS
CREATE POLICY "Users can view their own clinic"
    ON public.clinics FOR SELECT
    TO authenticated
    USING (public.user_belongs_to_clinic(auth.uid(), id));

CREATE POLICY "Admins can update their clinic"
    ON public.clinics FOR UPDATE
    TO authenticated
    USING (
        public.user_belongs_to_clinic(auth.uid(), id) 
        AND public.has_role(auth.uid(), 'admin')
    );

-- Políticas para PROFILES
CREATE POLICY "Users can view profiles in their clinic"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

-- Políticas para USER_ROLES
CREATE POLICY "Users can view roles in their clinic"
    ON public.user_roles FOR SELECT
    TO authenticated
    USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Admins can manage roles in their clinic"
    ON public.user_roles FOR ALL
    TO authenticated
    USING (
        clinic_id = public.get_user_clinic_id(auth.uid()) 
        AND public.has_role(auth.uid(), 'admin')
    );

-- Políticas para PROFESSIONALS
CREATE POLICY "Users can view professionals in their clinic"
    ON public.professionals FOR SELECT
    TO authenticated
    USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Admins can manage professionals"
    ON public.professionals FOR INSERT
    TO authenticated
    WITH CHECK (
        clinic_id = public.get_user_clinic_id(auth.uid()) 
        AND public.has_role(auth.uid(), 'admin')
    );

CREATE POLICY "Admins can update professionals"
    ON public.professionals FOR UPDATE
    TO authenticated
    USING (
        clinic_id = public.get_user_clinic_id(auth.uid()) 
        AND public.has_role(auth.uid(), 'admin')
    );

CREATE POLICY "Admins can delete professionals"
    ON public.professionals FOR DELETE
    TO authenticated
    USING (
        clinic_id = public.get_user_clinic_id(auth.uid()) 
        AND public.has_role(auth.uid(), 'admin')
    );

-- Políticas para PATIENTS
CREATE POLICY "Users can view patients in their clinic"
    ON public.patients FOR SELECT
    TO authenticated
    USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can insert patients in their clinic"
    ON public.patients FOR INSERT
    TO authenticated
    WITH CHECK (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can update patients in their clinic"
    ON public.patients FOR UPDATE
    TO authenticated
    USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Admins can delete patients"
    ON public.patients FOR DELETE
    TO authenticated
    USING (
        clinic_id = public.get_user_clinic_id(auth.uid()) 
        AND public.has_role(auth.uid(), 'admin')
    );

-- Políticas para APPOINTMENTS
CREATE POLICY "Users can view appointments in their clinic"
    ON public.appointments FOR SELECT
    TO authenticated
    USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can insert appointments in their clinic"
    ON public.appointments FOR INSERT
    TO authenticated
    WITH CHECK (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can update appointments in their clinic"
    ON public.appointments FOR UPDATE
    TO authenticated
    USING (clinic_id = public.get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can delete appointments in their clinic"
    ON public.appointments FOR DELETE
    TO authenticated
    USING (clinic_id = public.get_user_clinic_id(auth.uid()));

-- Políticas para MEDICAL_RECORDS
CREATE POLICY "Professionals can view medical records in their clinic"
    ON public.medical_records FOR SELECT
    TO authenticated
    USING (
        clinic_id = public.get_user_clinic_id(auth.uid())
        AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'professional'))
    );

CREATE POLICY "Professionals can insert medical records"
    ON public.medical_records FOR INSERT
    TO authenticated
    WITH CHECK (
        clinic_id = public.get_user_clinic_id(auth.uid())
        AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'professional'))
    );

CREATE POLICY "Professionals can update medical records"
    ON public.medical_records FOR UPDATE
    TO authenticated
    USING (
        clinic_id = public.get_user_clinic_id(auth.uid())
        AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'professional'))
    );

-- =============================================
-- ÍNDICES PARA PERFORMANCE
-- =============================================

CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_profiles_clinic_id ON public.profiles(clinic_id);
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_clinic_id ON public.user_roles(clinic_id);
CREATE INDEX idx_professionals_clinic_id ON public.professionals(clinic_id);
CREATE INDEX idx_patients_clinic_id ON public.patients(clinic_id);
CREATE INDEX idx_patients_cpf ON public.patients(cpf);
CREATE INDEX idx_appointments_clinic_id ON public.appointments(clinic_id);
CREATE INDEX idx_appointments_date ON public.appointments(date);
CREATE INDEX idx_appointments_patient_id ON public.appointments(patient_id);
CREATE INDEX idx_appointments_professional_id ON public.appointments(professional_id);
CREATE INDEX idx_medical_records_patient_id ON public.medical_records(patient_id);
CREATE INDEX idx_medical_records_clinic_id ON public.medical_records(clinic_id);