import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Clock, Building2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
  requireClinicAdmin?: boolean;
  requireProfessional?: boolean;
  requireSystemAdmin?: boolean;
}

export function ProtectedRoute({ 
  children, 
  requireAdmin = false,
  requireClinicAdmin = false, 
  requireProfessional = false,
  requireSystemAdmin = false,
}: ProtectedRouteProps) {
  const { user, isLoading, isClinicAdmin, isProfessional, isSystemAdmin, roles, signOut } = useAuth();

  const needsClinicAdmin = requireAdmin || requireClinicAdmin;
  const hasNoRoles = roles.length === 0;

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

  // User has no role assigned - show activation pending screen
  // Having clinic_id alone does NOT grant access - roles must be defined
  if (hasNoRoles) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <Clock className="w-8 h-8 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
            <CardTitle className="text-2xl">Aguardando Ativação</CardTitle>
            <CardDescription>
              Sua conta foi criada com sucesso
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-muted/50 rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Building2 className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">Status:</span>
                <span className="font-medium text-amber-600 dark:text-amber-400">Pendente</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Você ainda não foi vinculado a uma clínica. Entre em contato com o administrador 
                da sua clínica para que ele realize a ativação da sua conta.
              </p>
            </div>
            
            <div className="text-center">
              <Button variant="outline" onClick={signOut} className="w-full">
                Sair
              </Button>
            </div>
          </CardContent>
        </Card>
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
