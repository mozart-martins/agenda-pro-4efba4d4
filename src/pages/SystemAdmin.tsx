import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAllClinics } from '@/hooks/useClinicData';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, Building2, Users, Loader2, FileText, UserCog, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface Profile {
  id: string;
  user_id: string;
  clinic_id: string;
  full_name: string;
  email: string | null;
}

interface UserWithRole {
  profile: Profile;
  role: string | null;
  roleClinicId: string | null;
}

export default function SystemAdmin() {
  const { clinics, isLoading, addClinic } = useAllClinics();
  const queryClient = useQueryClient();
  const [isClinicDialogOpen, setIsClinicDialogOpen] = useState(false);
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [clinicFormData, setClinicFormData] = useState({
    name: '',
    cnpj: '',
    email: '',
    phone: '',
    address: '',
  });

  // Fetch professionals for the selected clinic (for setting clinic admin)
  const { data: clinicProfessionals, isLoading: professionalsLoading } = useQuery({
    queryKey: ['clinicProfessionals', selectedClinicId],
    queryFn: async () => {
      if (!selectedClinicId) return [];
      
      // Fetch professionals that belong to the selected clinic
      const { data: professionals, error: professionalsError } = await supabase
        .from('professionals')
        .select('*')
        .eq('clinic_id', selectedClinicId)
        .eq('active', true)
        .order('name');
      
      if (professionalsError) throw professionalsError;

      // Fetch roles for these professionals
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*')
        .eq('clinic_id', selectedClinicId);
      
      if (rolesError) throw rolesError;

      return (professionals || []).map(professional => ({
        professional,
        role: roles?.find(r => r.user_id === professional.user_id)?.role || null,
      }));
    },
    enabled: !!selectedClinicId,
  });

  // Fetch all profiles with their roles (for the users table view)
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['allUsers'],
    queryFn: async () => {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name');
      
      if (profilesError) throw profilesError;

      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*');
      
      if (rolesError) throw rolesError;

      return (profiles as Profile[]).map(profile => {
        const userRole = roles.find(r => r.user_id === profile.user_id);
        return {
          profile,
          role: userRole?.role || null,
          roleClinicId: userRole?.clinic_id || null,
        };
      });
    },
  });

  // Get clinic admin by checking user_roles.clinic_id instead of profile.clinic_id
  const getClinicAdmin = (clinicId: string) => {
    return usersData?.find(u => u.role === 'clinic_admin' && u.roleClinicId === clinicId) || null;
  };

  const setClinicAdminMutation = useMutation({
    mutationFn: async ({ userId, clinicId, professionalClinicId }: { userId: string; clinicId: string; professionalClinicId: string }) => {
      // VALIDATION: Ensure the professional belongs to the target clinic
      if (professionalClinicId !== clinicId) {
        throw new Error('Profissional não pertence a esta clínica');
      }

      // First, check if user already has a role for this clinic
      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', userId)
        .eq('clinic_id', clinicId)
        .single();

      if (existingRole) {
        // Update existing role
        const { error } = await supabase
          .from('user_roles')
          .update({ role: 'clinic_admin' })
          .eq('id', existingRole.id);
        if (error) throw error;
      } else {
        // Insert new role
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, clinic_id: clinicId, role: 'clinic_admin' });
        if (error) throw error;
      }

      // Update professional status to "active" when role is assigned
      const { error: statusError } = await supabase
        .from('professionals')
        .update({ status: 'active' })
        .eq('user_id', userId)
        .eq('clinic_id', clinicId);
      if (statusError) throw statusError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['clinicProfessionals', selectedClinicId] });
      toast.success('Administrador da clínica definido com sucesso!');
      setIsUserDialogOpen(false);
    },
    onError: (error) => {
      console.error('Error setting clinic admin:', error);
      toast.error('Erro ao definir administrador');
    },
  });

  const removeClinicAdminMutation = useMutation({
    mutationFn: async ({ userId, clinicId }: { userId: string; clinicId: string }) => {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('clinic_id', clinicId)
        .eq('role', 'clinic_admin');
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['clinicProfessionals', selectedClinicId] });
      toast.success('Administrador removido com sucesso!');
    },
    onError: (error) => {
      console.error('Error removing clinic admin:', error);
      toast.error('Erro ao remover administrador');
    },
  });

  const formatCnpj = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 14) {
      return numbers
        .replace(/^(\d{2})(\d)/, '$1.$2')
        .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
        .replace(/\.(\d{3})(\d)/, '.$1/$2')
        .replace(/(\d{4})(\d)/, '$1-$2');
    }
    return value;
  };

  const handleCnpjChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCnpj(e.target.value);
    setClinicFormData({ ...clinicFormData, cnpj: formatted });
  };

  const createClinicMutation = useMutation({
    mutationFn: async () => {
      const { data: newClinic, error: clinicError } = await supabase
        .from('clinics')
        .insert({
          name: clinicFormData.name,
          cnpj: clinicFormData.cnpj.replace(/\D/g, ''),
          email: clinicFormData.email || null,
          phone: clinicFormData.phone || null,
          address: clinicFormData.address || null,
        })
        .select()
        .single();

      if (clinicError) throw clinicError;
      return newClinic;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allClinics'] });
      toast.success('Clínica criada com sucesso!');
      setIsClinicDialogOpen(false);
      setClinicFormData({ name: '', cnpj: '', email: '', phone: '', address: '' });
    },
    onError: (error) => {
      console.error('Error creating clinic:', error);
      toast.error('Erro ao criar clínica. Verifique os dados e tente novamente.');
    },
  });

  const handleCreateClinic = (e: React.FormEvent) => {
    e.preventDefault();
    const cnpjNumbers = clinicFormData.cnpj.replace(/\D/g, '');
    if (cnpjNumbers.length !== 14) {
      toast.error('CNPJ deve ter 14 dígitos');
      return;
    }
    createClinicMutation.mutate();
  };

  const handleSelectClinicAdmin = (professional: { user_id: string | null; clinic_id: string | null }) => {
    if (!selectedClinicId || !professional.user_id || !professional.clinic_id) return;
    
    setClinicAdminMutation.mutate({ 
      userId: professional.user_id, 
      clinicId: selectedClinicId,
      professionalClinicId: professional.clinic_id,
    });
  };

  const getClinicName = (clinicId: string) => {
    return clinics.find(c => c.id === clinicId)?.name || 'Sem clínica';
  };

  const getUsersForClinic = (clinicId: string) => {
    return usersData?.filter(u => u.profile.clinic_id === clinicId) || [];
  };

  if (isLoading) {
    return (
      <AppLayout title="Clínicas" subtitle="Gerenciamento de clínicas da plataforma">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Clínicas" subtitle="Gerenciamento de clínicas da plataforma">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total de Clínicas</p>
                  <p className="text-2xl font-bold">{clinics.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-secondary/50 flex items-center justify-center">
                  <Users className="w-6 h-6 text-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total de Usuários</p>
                  <p className="text-2xl font-bold">{usersData?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/50 flex items-center justify-center">
                  <UserCog className="w-6 h-6 text-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Usuários Pendentes</p>
                  <p className="text-2xl font-bold">{usersData?.filter(u => !u.role).length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Clinics Section */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Clínicas
            </CardTitle>
            <Dialog open={isClinicDialogOpen} onOpenChange={setIsClinicDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-primary text-primary-foreground">
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Clínica
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Cadastrar Nova Clínica</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateClinic} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="clinicName">Nome da Clínica *</Label>
                    <Input
                      id="clinicName"
                      value={clinicFormData.name}
                      onChange={(e) => setClinicFormData({ ...clinicFormData, name: e.target.value })}
                      placeholder="Nome da clínica"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clinicCnpj">CNPJ *</Label>
                    <div className="relative">
                      <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="clinicCnpj"
                        placeholder="00.000.000/0000-00"
                        value={clinicFormData.cnpj}
                        onChange={handleCnpjChange}
                        className="pl-10"
                        maxLength={18}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="clinicEmail">E-mail</Label>
                      <Input
                        id="clinicEmail"
                        type="email"
                        value={clinicFormData.email}
                        onChange={(e) => setClinicFormData({ ...clinicFormData, email: e.target.value })}
                        placeholder="contato@clinica.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clinicPhone">Telefone</Label>
                      <Input
                        id="clinicPhone"
                        value={clinicFormData.phone}
                        onChange={(e) => setClinicFormData({ ...clinicFormData, phone: e.target.value })}
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clinicAddress">Endereço</Label>
                    <Input
                      id="clinicAddress"
                      value={clinicFormData.address}
                      onChange={(e) => setClinicFormData({ ...clinicFormData, address: e.target.value })}
                      placeholder="Endereço completo"
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        setIsClinicDialogOpen(false);
                        setClinicFormData({ name: '', cnpj: '', email: '', phone: '', address: '' });
                      }} 
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                    <Button 
                      type="submit" 
                      className="flex-1 gradient-primary text-primary-foreground"
                      disabled={createClinicMutation.isPending}
                    >
                      {createClinicMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Criando...
                        </>
                      ) : (
                        'Criar Clínica'
                      )}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>CNPJ</TableHead>
                  <TableHead>Usuários</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                  {clinics.map((clinic) => {
                    const clinicUsers = getUsersForClinic(clinic.id);
                    const clinicAdmin = getClinicAdmin(clinic.id);
                  return (
                    <TableRow key={clinic.id}>
                      <TableCell className="font-medium">{clinic.name}</TableCell>
                      <TableCell>{clinic.cnpj || '-'}</TableCell>
                      <TableCell>{clinicUsers.length}</TableCell>
                      <TableCell>
                        {clinicAdmin ? (
                          <div className="flex items-center gap-2">
                            <Badge variant="default">{clinicAdmin.profile.full_name}</Badge>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-destructive hover:text-destructive"
                              onClick={() => {
                                if (window.confirm(`Remover ${clinicAdmin.profile.full_name} como administrador de ${clinic.name}?`)) {
                                  removeClinicAdminMutation.mutate({ userId: clinicAdmin.profile.user_id, clinicId: clinic.id });
                                }
                              }}
                              disabled={removeClinicAdminMutation.isPending}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <Badge variant="outline">Sem admin</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Dialog open={isUserDialogOpen && selectedClinicId === clinic.id} onOpenChange={(open) => {
                          setIsUserDialogOpen(open);
                          if (open) setSelectedClinicId(clinic.id);
                        }}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              Definir Admin
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Definir Administrador - {clinic.name}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <p className="text-sm text-muted-foreground">
                                Selecione um profissional desta clínica para ser o administrador:
                              </p>
                              {professionalsLoading ? (
                                <div className="flex justify-center py-4">
                                  <Loader2 className="w-6 h-6 animate-spin" />
                                </div>
                              ) : clinicProfessionals && clinicProfessionals.length > 0 ? (
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                  {clinicProfessionals
                                    .filter(item => item.professional.user_id) // Only show professionals with user_id
                                    .map((item) => (
                                      <div
                                        key={item.professional.id}
                                        className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent cursor-pointer"
                                        onClick={() => handleSelectClinicAdmin(item.professional)}
                                      >
                                        <div>
                                          <p className="font-medium">{item.professional.name}</p>
                                          <p className="text-sm text-muted-foreground">{item.professional.email}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          {item.role && (
                                            <Badge variant="secondary">
                                              {item.role === 'clinic_admin' ? 'Admin' : 
                                               item.role === 'professional' ? 'Profissional' : 
                                               item.role === 'receptionist' ? 'Recepcionista' : item.role}
                                            </Badge>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                </div>
                              ) : (
                                <div className="text-center py-4 text-muted-foreground">
                                  <p>Nenhum profissional com conta vinculada encontrado nesta clínica.</p>
                                  <p className="text-sm mt-1">Profissionais precisam ter uma conta de usuário para serem definidos como admin.</p>
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {clinics.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma clínica cadastrada
              </div>
            )}
          </CardContent>
        </Card>

        {/* Users Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Usuários do Sistema
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Clínica</TableHead>
                  <TableHead>Permissão</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usersData?.map((userData) => (
                  <TableRow key={userData.profile.id}>
                    <TableCell className="font-medium">{userData.profile.full_name}</TableCell>
                    <TableCell>{userData.profile.email}</TableCell>
                    <TableCell>{getClinicName(userData.profile.clinic_id)}</TableCell>
                    <TableCell>
                      {userData.role ? (
                        <Badge variant={userData.role === 'system_admin' ? 'destructive' : 'default'}>
                          {userData.role === 'system_admin' ? 'System Admin' : 
                           userData.role === 'clinic_admin' ? 'Admin Clínica' :
                           userData.role === 'professional' ? 'Profissional' : 'Recepcionista'}
                        </Badge>
                      ) : (
                        <Badge variant="outline">Pendente</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {(!usersData || usersData.length === 0) && (
              <div className="text-center py-8 text-muted-foreground">
                Nenhum usuário cadastrado
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
