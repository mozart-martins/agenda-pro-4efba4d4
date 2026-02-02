-- Add requested_clinic_cnpj field to professionals table
-- This stores the CNPJ provided during signup for clinic_admin to match and activate
ALTER TABLE public.professionals ADD COLUMN requested_clinic_cnpj text;