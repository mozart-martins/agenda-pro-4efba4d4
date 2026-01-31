import { AppLayout } from '@/components/layout/AppLayout';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { TodayAppointments } from '@/components/dashboard/TodayAppointments';
import { usePatients, useProfessionals, useAppointments } from '@/hooks/useClinicData';
import { Users, UserCog, Calendar, CheckCircle } from 'lucide-react';

export default function Dashboard() {
  const { patients } = usePatients();
  const { professionals } = useProfessionals();
  const { appointments } = useAppointments();
  
  const today = new Date().toISOString().split('T')[0];
  const todayAppointments = appointments.filter(a => a.date === today);
  const completedToday = todayAppointments.filter(a => a.status === 'completed').length;

  return (
    <AppLayout title="Dashboard" subtitle="Visão geral da sua clínica">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total de Pacientes"
            value={patients.length}
            subtitle="Pacientes cadastrados"
            icon={<Users className="w-6 h-6 text-primary-foreground" />}
            trend={{ value: 12, isPositive: true }}
          />
          <StatsCard
            title="Profissionais"
            value={professionals.length}
            subtitle="Ativos na clínica"
            icon={<UserCog className="w-6 h-6 text-primary-foreground" />}
          />
          <StatsCard
            title="Consultas Hoje"
            value={todayAppointments.length}
            subtitle="Agendadas para hoje"
            icon={<Calendar className="w-6 h-6 text-primary-foreground" />}
          />
          <StatsCard
            title="Concluídas Hoje"
            value={completedToday}
            subtitle="Consultas realizadas"
            icon={<CheckCircle className="w-6 h-6 text-primary-foreground" />}
          />
        </div>

        {/* Today's Appointments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TodayAppointments />
          
          {/* Quick Actions Card */}
          <div className="glass-card rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Ações Rápidas</h3>
            <div className="grid grid-cols-2 gap-3">
              <a
                href="/agenda"
                className="p-4 rounded-xl bg-primary/10 hover:bg-primary/20 transition-colors text-center"
              >
                <Calendar className="w-8 h-8 mx-auto mb-2 text-primary" />
                <span className="text-sm font-medium">Nova Consulta</span>
              </a>
              <a
                href="/pacientes"
                className="p-4 rounded-xl bg-accent/10 hover:bg-accent/20 transition-colors text-center"
              >
                <Users className="w-8 h-8 mx-auto mb-2 text-accent" />
                <span className="text-sm font-medium">Novo Paciente</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
