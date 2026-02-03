-- Lookup clinic by CNPJ without exposing clinics list during signup
CREATE OR REPLACE FUNCTION public.get_clinic_id_by_cnpj(_cnpj text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT id
  FROM public.clinics
  WHERE regexp_replace(coalesce(cnpj,''), '[^0-9]', '', 'g') = regexp_replace(coalesce(_cnpj,''), '[^0-9]', '', 'g')
  LIMIT 1;
$$;

-- Allow calling the function from the client (including before clinic association)
GRANT EXECUTE ON FUNCTION public.get_clinic_id_by_cnpj(text) TO anon;
GRANT EXECUTE ON FUNCTION public.get_clinic_id_by_cnpj(text) TO authenticated;