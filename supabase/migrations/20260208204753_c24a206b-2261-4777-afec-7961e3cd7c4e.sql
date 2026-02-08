-- Allow system admins to view all profiles
CREATE POLICY "System admins can view all profiles"
ON public.profiles
FOR SELECT
USING (is_system_admin(auth.uid()));