import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { usePatients, useProfessionals, useAppointments } from '@/hooks/useClinicData';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Plus, ChevronLeft, ChevronRight, Clock, User, Trash2, FileText, Pencil, Loader2 } from 'lucide-react';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const timeSlots = [
  '08:00', '09:00', '10:00', '11:00', '12:00', '13:00',
  '14:00', '15:00', '16:00', '17:00', '18:00', '19:00',
];

const statusOptions = [
  { value: 'scheduled', label: 'Agendado' },
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'completed', label: 'Concluído' },
  { value: 'cancelled', label: 'Cancelado' },
];

// Função auxiliar para formatar data local como YYYY-MM-DD
const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Função auxiliar para parsear string YYYY-MM-DD para Date local
const parseLocalDate = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export default function Schedule() {
  const navigate = useNavigate();
  const { appointments, addAppointment, updateAppointment, deleteAppointment, isLoading: appointmentsLoading } = useAppointments();
  const { patients, isLoading: patientsLoading } = usePatients();
  const { professionals, isLoading: professionalsLoading } = useProfessionals();
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    patient_id: '',
    professional_id: '',
    date: formatLocalDate(new Date()),
    start_time: '09:00',
    end_time: '10:00',
    status: 'scheduled' as 'scheduled' | 'confirmed' | 'completed' | 'cancelled',
    notes: '',
  });

  const isLoading = appointmentsLoading || patientsLoading || professionalsLoading;

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getAppointmentsForDay = (date: Date) => {
    const dateStr = formatLocalDate(date);
    return appointments.filter(a => a.date === dateStr);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAppointment) {
      updateAppointment({ id: editingAppointment, ...formData });
    } else {
      addAppointment(formData);
    }
    setIsDialogOpen(false);
    setEditingAppointment(null);
    setFormData({
      patient_id: '',
      professional_id: '',
      date: formatLocalDate(new Date()),
      start_time: '09:00',
      end_time: '10:00',
      status: 'scheduled',
      notes: '',
    });
  };

  const handleEditAppointment = (appointment: typeof appointments[0]) => {
    setEditingAppointment(appointment.id);
    setFormData({
      patient_id: appointment.patient_id,
      professional_id: appointment.professional_id,
      date: appointment.date,
      start_time: appointment.start_time,
      end_time: appointment.end_time,
      status: appointment.status,
      notes: appointment.notes || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteAppointment(id);
  };

  const handleOpenMedicalRecord = (patientId: string) => {
    navigate(`/prontuario/${patientId}`);
  };

  const prevWeek = () => setCurrentDate(addDays(currentDate, -7));
  const nextWeek = () => setCurrentDate(addDays(currentDate, 7));

  if (isLoading) {
    return (
      <AppLayout title="Agenda" subtitle="Gerencie as consultas da clínica">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Agenda" subtitle="Gerencie as consultas da clínica">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={prevWeek}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="text-lg font-semibold min-w-[200px] text-center">
              {format(weekStart, "dd 'de' MMMM", { locale: ptBR })} - {format(addDays(weekStart, 6), "dd 'de' MMMM, yyyy", { locale: ptBR })}
            </h2>
            <Button variant="outline" size="icon" onClick={nextWeek}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setEditingAppointment(null);
              setFormData({
                patient_id: '',
                professional_id: '',
                date: formatLocalDate(new Date()),
                start_time: '09:00',
                end_time: '10:00',
                status: 'scheduled',
                notes: '',
              });
            }
          }}>
            <DialogTrigger asChild>
              <Button className="gradient-primary text-primary-foreground">
                <Plus className="w-4 h-4 mr-2" />
                Nova Consulta
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{editingAppointment ? 'Editar Consulta' : 'Agendar Consulta'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Paciente</Label>
                  <Select
                    value={formData.patient_id}
                    onValueChange={(value) => setFormData({ ...formData, patient_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o paciente" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Profissional</Label>
                  <Select
                    value={formData.professional_id}
                    onValueChange={(value) => setFormData({ ...formData, professional_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o profissional" />
                    </SelectTrigger>
                    <SelectContent>
                      {professionals.map((professional) => (
                        <SelectItem key={professional.id} value={professional.id}>
                          {professional.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Data</Label>
                  <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !formData.date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.date ? format(parseLocalDate(formData.date), "PPP", { locale: ptBR }) : "Selecione a data"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.date ? parseLocalDate(formData.date) : undefined}
                        onSelect={(date) => {
                          if (date) {
                            setFormData({ ...formData, date: formatLocalDate(date) });
                            setIsCalendarOpen(false);
                          }
                        }}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-2">
                     <Label>Início</Label>
                     <Select
                       value={formData.start_time}
                       onValueChange={(value) => setFormData({ ...formData, start_time: value })}
                     >
                       <SelectTrigger>
                         <SelectValue placeholder={formData.start_time} />
                       </SelectTrigger>
                       <SelectContent>
                         {timeSlots.map((time) => (
                           <SelectItem key={time} value={time}>
                             {time}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>
                   <div className="space-y-2">
                     <Label>Término</Label>
                     <Select
                       value={formData.end_time}
                       onValueChange={(value) => setFormData({ ...formData, end_time: value })}
                     >
                       <SelectTrigger>
                         <SelectValue placeholder={formData.end_time} />
                       </SelectTrigger>
                       <SelectContent>
                         {timeSlots.map((time) => (
                           <SelectItem key={time} value={time}>
                             {time}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>
                 </div>

                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: any) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="flex-1">
                    Cancelar
                  </Button>
                  <Button type="submit" className="flex-1 gradient-primary text-primary-foreground">
                    {editingAppointment ? 'Salvar' : 'Agendar'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Week View */}
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day) => {
            const dayAppointments = getAppointmentsForDay(day);
            const isToday = isSameDay(day, new Date());
            
            return (
              <div key={day.toISOString()} className="min-h-[300px]">
                <div
                  className={cn(
                    "text-center p-3 rounded-t-xl font-medium",
                    isToday ? "gradient-primary text-primary-foreground" : "bg-secondary text-foreground"
                  )}
                >
                  <div className="text-xs uppercase">
                    {format(day, 'EEE', { locale: ptBR })}
                  </div>
                  <div className="text-lg">
                    {format(day, 'd')}
                  </div>
                </div>
                
                <Card className="rounded-t-none border-t-0 min-h-[250px]">
                  <CardContent className="p-2 space-y-2">
                    {dayAppointments.length === 0 ? (
                      <div className="text-center py-4 text-xs text-muted-foreground">
                        Sem consultas
                      </div>
                    ) : (
                      dayAppointments
                        .sort((a, b) => a.start_time.localeCompare(b.start_time))
                        .map((appointment) => {
                          const patient = patients.find(p => p.id === appointment.patient_id);
                          const professional = professionals.find(p => p.id === appointment.professional_id);
                          
                          return (
                            <div
                              key={appointment.id}
                              className="p-2 rounded-lg text-xs group cursor-pointer hover:shadow-md transition-shadow"
                              style={{
                                backgroundColor: `${professional?.color}20` || '#2D959620',
                                borderLeft: `3px solid ${professional?.color || '#2D9596'}`,
                              }}
                              onClick={() => handleOpenMedicalRecord(appointment.patient_id)}
                            >
                              {/* Action buttons at top */}
                              <div className="flex justify-end gap-1 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenMedicalRecord(appointment.patient_id);
                                      }}
                                      className="p-1 hover:bg-primary/10 rounded"
                                    >
                                      <FileText className="w-3 h-3 text-primary" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>Abrir Prontuário</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEditAppointment(appointment);
                                      }}
                                      className="p-1 hover:bg-primary/10 rounded"
                                    >
                                      <Pencil className="w-3 h-3 text-primary" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>Editar Consulta</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={(e) => handleDelete(appointment.id, e)}
                                      className="p-1 hover:bg-destructive/10 rounded"
                                    >
                                      <Trash2 className="w-3 h-3 text-destructive" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>Excluir Consulta</TooltipContent>
                                </Tooltip>
                              </div>
                              {/* Appointment data at bottom */}
                              <div className="font-medium truncate">
                                {patient?.name || 'Paciente'}
                              </div>
                               <div className="flex items-center gap-1 text-muted-foreground mt-1">
                                 <Clock className="w-3 h-3" />
                                 {appointment.start_time.slice(0, 5)} - {appointment.end_time.slice(0, 5)}
                               </div>
                              <div className="flex items-center gap-1 text-muted-foreground mt-0.5">
                                <User className="w-3 h-3" />
                                <span className="truncate">{professional?.name?.split(' ')[0] || 'Prof.'}</span>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
