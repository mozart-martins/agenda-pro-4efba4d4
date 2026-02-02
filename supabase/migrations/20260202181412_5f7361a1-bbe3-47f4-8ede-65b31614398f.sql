-- Make clinic_id nullable in profiles and professionals tables
ALTER TABLE public.profiles ALTER COLUMN clinic_id DROP NOT NULL;
ALTER TABLE public.professionals ALTER COLUMN clinic_id DROP NOT NULL;

-- Update RLS policies for profiles to handle users without clinic
DROP POLICY IF EXISTS "Users can view profiles in their clinic" ON public.profiles;
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can view profiles in their clinic"
ON public.profiles FOR SELECT
USING (clinic_id IS NOT NULL AND clinic_id = get_user_clinic_id(auth.uid()));

-- Update RLS policies for professionals to handle users without clinic
DROP POLICY IF EXISTS "Users can view professionals in their clinic" ON public.professionals;
CREATE POLICY "Users can view their own professional record"
ON public.professionals FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can view professionals in their clinic"
ON public.professionals FOR SELECT
USING (clinic_id IS NOT NULL AND clinic_id = get_user_clinic_id(auth.uid()));

-- Update user_roles policies
DROP POLICY IF EXISTS "Users can view roles in their clinic" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can view roles in their clinic"
ON public.user_roles FOR SELECT
USING (clinic_id = get_user_clinic_id(auth.uid()));

-- Remove the self-insert policy for user_roles (no auto role assignment)
DROP POLICY IF EXISTS "Users can insert their own role" ON public.user_roles;