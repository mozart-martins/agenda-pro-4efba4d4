-- Create function to update professional status when role is assigned
CREATE OR REPLACE FUNCTION public.update_professional_status_on_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.professionals
  SET status = 'active'
  WHERE user_id = NEW.user_id
    AND clinic_id = NEW.clinic_id;
  RETURN NEW;
END;
$$;

-- Create trigger to fire on INSERT or UPDATE of user_roles
CREATE TRIGGER trigger_update_professional_status_on_role
AFTER INSERT OR UPDATE ON public.user_roles
FOR EACH ROW
EXECUTE FUNCTION public.update_professional_status_on_role();