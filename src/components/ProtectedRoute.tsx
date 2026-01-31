import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  requireProfessional?: boolean;
}

export function ProtectedRoute({ children, requireAdmin, requireProfessional }: ProtectedRouteProps) {
  const { user, isLoading, isAdmin, isProfessional } = useAuth();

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

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (requireProfessional && !isProfessional) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
