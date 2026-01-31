import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { usePatients, useMedicalRecords } from '@/hooks/useClinicData';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RichTextEditor } from '@/components/RichTextEditor';
import { ArrowLeft, Save, User, FileText, ClipboardList, Stethoscope, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function MedicalRecord() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { patients, isLoading: patientsLoading } = usePatients();
  const { medicalRecords, addMedicalRecord, updateMedicalRecord, getMedicalRecordByPatient, isLoading: recordsLoading } = useMedicalRecords();

  const patient = patients.find(p => p.id === patientId);
  const existingRecord = getMedicalRecordByPatient(patientId || '');

  const [formData, setFormData] = useState({
    patient_data: '',
    initial_complaint: '',
    demand_evaluation: '',
    session_notes: '',
  });

  const [activeTab, setActiveTab] = useState('patientData');
  const isLoading = patientsLoading || recordsLoading;

  useEffect(() => {
    if (existingRecord) {
      setFormData({
        patient_data: existingRecord.patient_data || '',
        initial_complaint: existingRecord.initial_complaint || '',
        demand_evaluation: existingRecord.demand_evaluation || '',
        session_notes: existingRecord.session_notes || '',
      });
    } else if (patient) {
      // Pré-preencher dados do paciente
      const birthDate = patient.birth_date 
        ? format(new Date(patient.birth_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
        : 'Não informada';
      
      setFormData({
        patient_data: `
          <h2>Dados do Paciente</h2>
          <p><strong>Nome:</strong> ${patient.name}</p>
          <p><strong>Email:</strong> ${patient.email || 'Não informado'}</p>
          <p><strong>Telefone:</strong> ${patient.phone || 'Não informado'}</p>
          <p><strong>Data de Nascimento:</strong> ${birthDate}</p>
          <p><strong>Observações:</strong> ${patient.notes || 'Nenhuma'}</p>
        `,
        initial_complaint: `
          <h2>Queixa Inicial</h2>
          <p>Descreva aqui a queixa inicial do paciente...</p>
        `,
        demand_evaluation: `
          <h2>Avaliação da Demanda</h2>
          <p>Descreva aqui a avaliação da demanda do paciente...</p>
        `,
        session_notes: `
          <h2>Registro de Atendimento</h2>
          <p>Registre aqui as anotações de cada sessão...</p>
        `,
      });
    }
  }, [existingRecord, patient]);

  const handleSave = () => {
    if (!patientId) return;

    if (existingRecord) {
      updateMedicalRecord({ id: existingRecord.id, ...formData });
    } else {
      addMedicalRecord({
        patient_id: patientId,
        ...formData,
      });
    }
  };

  if (isLoading) {
    return (
      <AppLayout title="Prontuário" subtitle="Carregando...">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!patient) {
    return (
      <AppLayout title="Prontuário" subtitle="Paciente não encontrado">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Paciente não encontrado.</p>
          <Button onClick={() => navigate(-1)} className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </div>
      </AppLayout>
    );
  }

  const tabs = [
    { id: 'patientData', label: 'Dados do Paciente', icon: User },
    { id: 'initialComplaint', label: 'Queixa Inicial', icon: FileText },
    { id: 'demandEvaluation', label: 'Avaliação da Demanda', icon: Stethoscope },
    { id: 'sessionNotes', label: 'Registro de Atendimento', icon: ClipboardList },
  ];

  return (
    <AppLayout 
      title={`Prontuário - ${patient.name}`} 
      subtitle="Gerencie o prontuário do paciente"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <Button onClick={handleSave} className="gradient-primary text-primary-foreground">
            <Save className="w-4 h-4 mr-2" />
            Salvar Prontuário
          </Button>
        </div>

        {/* Patient Info Card */}
        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center">
                <span className="text-lg font-semibold text-primary-foreground">
                  {patient.name.charAt(0)}
                </span>
              </div>
              <div>
                <h3 className="font-semibold">{patient.name}</h3>
                <p className="text-sm text-muted-foreground">{patient.email || ''} {patient.email && patient.phone ? '•' : ''} {patient.phone || ''}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 h-auto gap-2 bg-transparent">
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="flex items-center gap-2 data-[state=active]:gradient-primary data-[state=active]:text-primary-foreground py-3"
              >
                <tab.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="mt-6">
            <TabsContent value="patientData">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Dados do Paciente
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RichTextEditor
                    content={formData.patient_data}
                    onChange={(content) => setFormData({ ...formData, patient_data: content })}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="initialComplaint">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Queixa Inicial
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RichTextEditor
                    content={formData.initial_complaint}
                    onChange={(content) => setFormData({ ...formData, initial_complaint: content })}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="demandEvaluation">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Stethoscope className="w-5 h-5" />
                    Avaliação da Demanda
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RichTextEditor
                    content={formData.demand_evaluation}
                    onChange={(content) => setFormData({ ...formData, demand_evaluation: content })}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="sessionNotes">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardList className="w-5 h-5" />
                    Registro de Atendimento
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RichTextEditor
                    content={formData.session_notes}
                    onChange={(content) => setFormData({ ...formData, session_notes: content })}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </AppLayout>
  );
}
