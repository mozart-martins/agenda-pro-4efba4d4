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
import { Plus, Building2, Users, Loader2, FileText, UserCog } from 'lucide-react';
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
}

export default function SystemAdmin() {
  const { clinics, isLoading, addClinic } = useAllClinics();
  const queryClient = useQueryClient();
  const [isClinicDialogOpen, setIsClinicDialogOpen] = useState(false);
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [selectedAdminId, setSelectedAdminId] = useState<string | null>(null);
  const [clinicFormData, setClinicFormData] = useState({
    name: '',
    cnpj: '',
    email: '',
    phone: '',
    address: '',
  });

  // Fetch all profiles with their roles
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

      return (profiles as Profile[]).map(profile => ({
        profile,
        role: roles.find(r => r.user_id === profile.user_id)?.role || null,
      })) as UserWithRole[];
    },
  });

  const setClinicAdminMutation = useMutation({
    mutationFn: async ({ userId, clinicId }: { userId: string; clinicId: string }) => {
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

      // Update user's profile to this clinic
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ clinic_id: clinicId })
        .eq('user_id', userId);
      if (profileError) throw profileError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      toast.success('Administrador da clínica definido com sucesso!');
      setIsUserDialogOpen(false);
    },
    onError: (error) => {
      console.error('Error setting clinic admin:', error);
      toast.error('Erro ao definir administrador');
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

  const createClinicWithAdminMutation = useMutation({
    mutationFn: async () => {
      // 1. Create the clinic
      const { data: newClinic, error: clinicError } = await supabase
        .from('clinics')
        .insert({
          name: clinicFormData.name,
          cnpj: clinicFormData.cnpj.replace(/\D/g, ''), // Store normalized CNPJ
          email: clinicFormData.email || null,
          phone: clinicFormData.phone || null,
          address: clinicFormData.address || null,
        })
        .select()
        .single();

      if (clinicError) throw clinicError;

      // 2. If an admin was selected, associate them to the clinic
      if (selectedAdminId && newClinic) {
        // Update the user's profile to point to this clinic
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ clinic_id: newClinic.id })
          .eq('user_id', selectedAdminId);
        
        if (profileError) throw profileError;

        // Check if user already has a role for any clinic
        const { data: existingRole } = await supabase
          .from('user_roles')
          .select('id')
          .eq('user_id', selectedAdminId)
          .single();

        if (existingRole) {
          // Update existing role
          const { error: roleError } = await supabase
            .from('user_roles')
            .update({ role: 'clinic_admin', clinic_id: newClinic.id })
            .eq('id', existingRole.id);
          if (roleError) throw roleError;
        } else {
          // Insert new role
          const { error: roleError } = await supabase
            .from('user_roles')
            .insert({ 
              user_id: selectedAdminId, 
              clinic_id: newClinic.id, 
              role: 'clinic_admin' 
            });
          if (roleError) throw roleError;
        }

        // Also create/update professional record for the admin
        const adminProfile = usersData?.find(u => u.profile.user_id === selectedAdminId)?.profile;
        if (adminProfile) {
          const { data: existingProfessional } = await supabase
            .from('professionals')
            .select('id')
            .eq('user_id', selectedAdminId)
            .single();

          if (existingProfessional) {
            await supabase
              .from('professionals')
              .update({ 
                clinic_id: newClinic.id, 
                status: 'active' 
              })
              .eq('id', existingProfessional.id);
          } else {
            await supabase
              .from('professionals')
              .insert({
                user_id: selectedAdminId,
                clinic_id: newClinic.id,
                name: adminProfile.full_name,
                email: adminProfile.email,
                status: 'active',
              });
          }
        }
      }

      return newClinic;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allClinics'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      toast.success('Clínica criada com sucesso!');
      setIsClinicDialogOpen(false);
      setClinicFormData({ name: '', cnpj: '', email: '', phone: '', address: '' });
      setSelectedAdminId(null);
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
    if (!selectedAdminId) {
      toast.error('Selecione um administrador para a clínica');
      return;
    }
    createClinicWithAdminMutation.mutate();
  };

  const handleSelectClinicAdmin = (userId: string) => {
    if (!selectedClinicId) return;
    setClinicAdminMutation.mutate({ userId, clinicId: selectedClinicId });
  };

  const getClinicName = (clinicId: string) => {
    return clinics.find(c => c.id === clinicId)?.name || 'Sem clínica';
  };

  const getUsersForClinic = (clinicId: string) => {
    return usersData?.filter(u => u.profile.clinic_id === clinicId) || [];
  };

  if (isLoading) {
    return (
      <AppLayout title="Gestão do Sistema" subtitle="Administração geral da plataforma">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Gestão do Sistema" subtitle="Administração geral da plataforma">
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
                  
                  {/* Admin Selection */}
                  <div className="space-y-2">
                    <Label>Administrador da Clínica *</Label>
                    <p className="text-sm text-muted-foreground">
                      Selecione o usuário que será o administrador desta clínica:
                    </p>
                    {usersLoading ? (
                      <div className="flex justify-center py-4">
                        <Loader2 className="w-6 h-6 animate-spin" />
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-2">
                        {usersData?.filter(u => !u.role || u.role !== 'system_admin').map((userData) => (
                          <div
                            key={userData.profile.id}
                            className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                              selectedAdminId === userData.profile.user_id 
                                ? 'bg-primary/10 border-primary' 
                                : 'hover:bg-accent'
                            }`}
                            onClick={() => setSelectedAdminId(userData.profile.user_id)}
                          >
                            <div>
                              <p className="font-medium">{userData.profile.full_name}</p>
                              <p className="text-sm text-muted-foreground">{userData.profile.email}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              {userData.role && (
                                <Badge variant="secondary">{userData.role}</Badge>
                              )}
                              {userData.profile.clinic_id && (
                                <Badge variant="outline">Já vinculado</Badge>
                              )}
                            </div>
                          </div>
                        ))}
                        {(!usersData || usersData.filter(u => !u.role || u.role !== 'system_admin').length === 0) && (
                          <p className="text-center text-sm text-muted-foreground py-4">
                            Nenhum usuário disponível para seleção
                          </p>
                        )}
                      </div>
                    )}
                    {selectedAdminId && (
                      <p className="text-sm text-primary">
                        ✓ Administrador selecionado: {usersData?.find(u => u.profile.user_id === selectedAdminId)?.profile.full_name}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        setIsClinicDialogOpen(false);
                        setClinicFormData({ name: '', cnpj: '', email: '', phone: '', address: '' });
                        setSelectedAdminId(null);
                      }} 
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                    <Button 
                      type="submit" 
                      className="flex-1 gradient-primary text-primary-foreground"
                      disabled={createClinicWithAdminMutation.isPending}
                    >
                      {createClinicWithAdminMutation.isPending ? (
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
                  const clinicAdmin = clinicUsers.find(u => u.role === 'clinic_admin');
                  return (
                    <TableRow key={clinic.id}>
                      <TableCell className="font-medium">{clinic.name}</TableCell>
                      <TableCell>{clinic.cnpj || '-'}</TableCell>
                      <TableCell>{clinicUsers.length}</TableCell>
                      <TableCell>
                        {clinicAdmin ? (
                          <Badge variant="default">{clinicAdmin.profile.full_name}</Badge>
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
                                Selecione um usuário para ser o administrador desta clínica:
                              </p>
                              {usersLoading ? (
                                <div className="flex justify-center py-4">
                                  <Loader2 className="w-6 h-6 animate-spin" />
                                </div>
                              ) : (
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                  {usersData?.map((userData) => (
                                    <div
                                      key={userData.profile.id}
                                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent cursor-pointer"
                                      onClick={() => handleSelectClinicAdmin(userData.profile.user_id)}
                                    >
                                      <div>
                                        <p className="font-medium">{userData.profile.full_name}</p>
                                        <p className="text-sm text-muted-foreground">{userData.profile.email}</p>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        {userData.role && (
                                          <Badge variant="secondary">{userData.role}</Badge>
                                        )}
                                        {userData.profile.clinic_id !== clinic.id && (
                                          <Badge variant="outline">Outra clínica</Badge>
                                        )}
                                      </div>
                                    </div>
                                  ))}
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
