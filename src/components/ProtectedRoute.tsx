import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
  requireClinicAdmin?: boolean;
  requireProfessional?: boolean;
  requireSystemAdmin?: boolean;
}

export function ProtectedRoute({ 
  children, 
  requireAdmin = false, // Legacy prop - maps to clinic_admin
  requireClinicAdmin = false, 
  requireProfessional = false,
  requireSystemAdmin = false,
}: ProtectedRouteProps) {
  const { user, isLoading, isClinicAdmin, isProfessional, isSystemAdmin, isPending } = useAuth();

  // Legacy support: requireAdmin maps to requireClinicAdmin
  const needsClinicAdmin = requireAdmin || requireClinicAdmin;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If user is pending (no role assigned), show pending message
  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary p-4">
        <div className="text-center space-y-4 max-w-md">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-muted flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
          <h2 className="text-xl font-semibold">Aguardando Vinculação</h2>
          <p className="text-muted-foreground">
            Sua conta foi criada, mas você ainda não foi vinculado a uma clínica ou não possui um nível de acesso definido. 
            Entre em contato com o administrador da sua clínica.
          </p>
        </div>
      </div>
    );
  }

  if (requireSystemAdmin && !isSystemAdmin) {
    return <Navigate to="/" replace />;
  }

  if (needsClinicAdmin && !isClinicAdmin && !isSystemAdmin) {
    return <Navigate to="/" replace />;
  }

  if (requireProfessional && !isProfessional && !isSystemAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
