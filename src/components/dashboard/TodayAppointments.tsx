import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, User } from 'lucide-react';
import { usePatients, useProfessionals, useAppointments } from '@/hooks/useClinicData';

const statusColors = {
  scheduled: 'bg-warning/10 text-warning border-warning/20',
  confirmed: 'bg-success/10 text-success border-success/20',
  completed: 'bg-muted text-muted-foreground border-muted',
  cancelled: 'bg-destructive/10 text-destructive border-destructive/20',
};

const statusLabels = {
  scheduled: 'Agendado',
  confirmed: 'Confirmado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

export function TodayAppointments() {
  const { appointments } = useAppointments();
  const { patients } = usePatients();
  const { professionals } = useProfessionals();
  
  const today = new Date().toISOString().split('T')[0];
  const todayAppointments = appointments
    .filter(a => a.date === today)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  return (
    <Card className="glass-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          Consultas de Hoje
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {todayAppointments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>Nenhuma consulta agendada para hoje</p>
          </div>
        ) : (
          todayAppointments.map((appointment) => {
            const patient = patients.find(p => p.id === appointment.patient_id);
            const professional = professionals.find(p => p.id === appointment.professional_id);
            
            return (
              <div
                key={appointment.id}
                className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
              >
                <div
                  className="w-1 h-12 rounded-full"
                  style={{ backgroundColor: professional?.color || '#2D9596' }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground truncate">
                      {patient?.name || 'Paciente não encontrado'}
                    </span>
                    <Badge variant="outline" className={statusColors[appointment.status]}>
                      {statusLabels[appointment.status]}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {appointment.start_time} - {appointment.end_time}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {professional?.name || 'Profissional não encontrado'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
