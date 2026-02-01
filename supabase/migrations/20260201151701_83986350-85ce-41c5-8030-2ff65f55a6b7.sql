-- 1. Add CNPJ column to clinics table
ALTER TABLE public.clinics ADD COLUMN IF NOT EXISTS cnpj TEXT UNIQUE;

-- 2. Add status column to professionals
ALTER TABLE public.professionals ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';

-- 3. Drop all policies that depend on app_role enum
DROP POLICY IF EXISTS "Admins can update their clinic" ON public.clinics;
DROP POLICY IF EXISTS "Users can view their own clinic" ON public.clinics;
DROP POLICY IF EXISTS "Admins can manage roles in their clinic" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view roles in their clinic" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can delete professionals" ON public.professionals;
DROP POLICY IF EXISTS "Admins can manage professionals" ON public.professionals;
DROP POLICY IF EXISTS "Admins can update professionals" ON public.professionals;
DROP POLICY IF EXISTS "Users can view professionals in their clinic" ON public.professionals;
DROP POLICY IF EXISTS "Admins can delete patients" ON public.patients;
DROP POLICY IF EXISTS "Professionals can view medical records in their clinic" ON public.medical_records;
DROP POLICY IF EXISTS "Professionals can insert medical records" ON public.medical_records;
DROP POLICY IF EXISTS "Professionals can update medical records" ON public.medical_records;

-- 4. Drop the has_role function that depends on the enum
DROP FUNCTION IF EXISTS public.has_role(uuid, app_role);

-- 5. Create new enum type with the updated values
CREATE TYPE public.app_role_new AS ENUM ('system_admin', 'clinic_admin', 'professional', 'receptionist');

-- 6. Update the user_roles table to use the new enum
ALTER TABLE public.user_roles 
  ALTER COLUMN role DROP DEFAULT,
  ALTER COLUMN role TYPE public.app_role_new USING (
    CASE 
      WHEN role::text = 'admin' THEN 'clinic_admin'::public.app_role_new
      ELSE role::text::public.app_role_new
    END
  );

-- 7. Drop old enum and rename new one
DROP TYPE public.app_role;
ALTER TYPE public.app_role_new RENAME TO app_role;

-- 8. Recreate has_role function with new enum
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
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

-- 9. Create function to check if user is system_admin
CREATE OR REPLACE FUNCTION public.is_system_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id
          AND role = 'system_admin'
    )
$$;

-- 10. Create function to check if user is clinic_admin
CREATE OR REPLACE FUNCTION public.is_clinic_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id
          AND role = 'clinic_admin'
    )
$$;

-- 11. Recreate RLS policies for clinics
CREATE POLICY "System admins can manage all clinics"
ON public.clinics FOR ALL
USING (is_system_admin(auth.uid()));

CREATE POLICY "Clinic admins can update their clinic"
ON public.clinics FOR UPDATE
USING (user_belongs_to_clinic(auth.uid(), id) AND is_clinic_admin(auth.uid()));

CREATE POLICY "Users can view their own clinic"
ON public.clinics FOR SELECT
USING (user_belongs_to_clinic(auth.uid(), id));

CREATE POLICY "Allow insert clinics"
ON public.clinics FOR INSERT
WITH CHECK (true);

-- 12. Recreate RLS policies for user_roles
CREATE POLICY "System admins can manage all roles"
ON public.user_roles FOR ALL
USING (is_system_admin(auth.uid()));

CREATE POLICY "Clinic admins can manage roles in their clinic"
ON public.user_roles FOR ALL
USING (
  clinic_id = get_user_clinic_id(auth.uid()) 
  AND is_clinic_admin(auth.uid())
  AND role != 'system_admin'
);

CREATE POLICY "Users can view roles in their clinic"
ON public.user_roles FOR SELECT
USING (clinic_id = get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can insert their own role"
ON public.user_roles FOR INSERT
WITH CHECK (user_id = auth.uid());

-- 13. Recreate RLS policies for professionals
CREATE POLICY "System admins can manage all professionals"
ON public.professionals FOR ALL
USING (is_system_admin(auth.uid()));

CREATE POLICY "Clinic admins can manage professionals"
ON public.professionals FOR ALL
USING (clinic_id = get_user_clinic_id(auth.uid()) AND is_clinic_admin(auth.uid()));

CREATE POLICY "Users can view professionals in their clinic"
ON public.professionals FOR SELECT
USING (clinic_id = get_user_clinic_id(auth.uid()));

CREATE POLICY "Users can insert their own professional"
ON public.professionals FOR INSERT
WITH CHECK (user_id = auth.uid());

-- 14. Recreate RLS policies for patients
CREATE POLICY "Clinic admins can delete patients"
ON public.patients FOR DELETE
USING (clinic_id = get_user_clinic_id(auth.uid()) AND is_clinic_admin(auth.uid()));

-- 15. Recreate RLS policies for medical_records
CREATE POLICY "Professionals can view medical records in their clinic"
ON public.medical_records FOR SELECT
USING (
  clinic_id = get_user_clinic_id(auth.uid()) 
  AND (is_clinic_admin(auth.uid()) OR has_role(auth.uid(), 'professional'))
);

CREATE POLICY "Professionals can insert medical records"
ON public.medical_records FOR INSERT
WITH CHECK (
  clinic_id = get_user_clinic_id(auth.uid()) 
  AND (is_clinic_admin(auth.uid()) OR has_role(auth.uid(), 'professional'))
);

CREATE POLICY "Professionals can update medical records"
ON public.medical_records FOR UPDATE
USING (
  clinic_id = get_user_clinic_id(auth.uid()) 
  AND (is_clinic_admin(auth.uid()) OR has_role(auth.uid(), 'professional'))
);

-- 16. Create index on CNPJ for faster lookups
CREATE INDEX IF NOT EXISTS idx_clinics_cnpj ON public.clinics(cnpj);

-- 17. Update mozart.dias.martins@gmail.com to clinic_admin
UPDATE public.user_roles 
SET role = 'clinic_admin'
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'mozart.dias.martins@gmail.com'
);