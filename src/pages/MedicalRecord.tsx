import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useClinic } from '@/contexts/ClinicContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RichTextEditor } from '@/components/RichTextEditor';
import { ArrowLeft, Save, User, FileText, ClipboardList, Stethoscope } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function MedicalRecord() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { 
    patients, 
    medicalRecords, 
    getMedicalRecordByPatient, 
    addMedicalRecord, 
    updateMedicalRecord,
    currentClinic 
  } = useClinic();

  const patient = patients.find(p => p.id === patientId);
  const existingRecord = getMedicalRecordByPatient(patientId || '');

  const [formData, setFormData] = useState({
    patientData: '',
    initialComplaint: '',
    demandEvaluation: '',
    sessionNotes: '',
  });

  const [activeTab, setActiveTab] = useState('patientData');

  useEffect(() => {
    if (existingRecord) {
      setFormData({
        patientData: existingRecord.patientData,
        initialComplaint: existingRecord.initialComplaint,
        demandEvaluation: existingRecord.demandEvaluation,
        sessionNotes: existingRecord.sessionNotes,
      });
    } else if (patient) {
      // Pré-preencher dados do paciente
      const birthDate = patient.birthDate 
        ? format(new Date(patient.birthDate), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
        : 'Não informada';
      
      setFormData({
        patientData: `
          <h2>Dados do Paciente</h2>
          <p><strong>Nome:</strong> ${patient.name}</p>
          <p><strong>Email:</strong> ${patient.email}</p>
          <p><strong>Telefone:</strong> ${patient.phone}</p>
          <p><strong>Data de Nascimento:</strong> ${birthDate}</p>
          <p><strong>Observações:</strong> ${patient.notes || 'Nenhuma'}</p>
        `,
        initialComplaint: `
          <h2>Queixa Inicial</h2>
          <p>Descreva aqui a queixa inicial do paciente...</p>
        `,
        demandEvaluation: `
          <h2>Avaliação da Demanda</h2>
          <p>Descreva aqui a avaliação da demanda do paciente...</p>
        `,
        sessionNotes: `
          <h2>Registro de Atendimento</h2>
          <p>Registre aqui as anotações de cada sessão...</p>
        `,
      });
    }
  }, [existingRecord, patient]);

  const handleSave = () => {
    if (!patientId || !currentClinic) return;

    if (existingRecord) {
      updateMedicalRecord(existingRecord.id, formData);
    } else {
      addMedicalRecord({
        clinicId: currentClinic.id,
        patientId,
        ...formData,
      });
    }
    toast.success('Prontuário salvo com sucesso!');
  };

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
                <p className="text-sm text-muted-foreground">{patient.email} • {patient.phone}</p>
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
                    content={formData.patientData}
                    onChange={(content) => setFormData({ ...formData, patientData: content })}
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
                    content={formData.initialComplaint}
                    onChange={(content) => setFormData({ ...formData, initialComplaint: content })}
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
                    content={formData.demandEvaluation}
                    onChange={(content) => setFormData({ ...formData, demandEvaluation: content })}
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
                    content={formData.sessionNotes}
                    onChange={(content) => setFormData({ ...formData, sessionNotes: content })}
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
