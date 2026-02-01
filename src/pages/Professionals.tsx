import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useProfessionals, useUserRoles, UserRole } from '@/hooks/useClinicData';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { Plus, Search, Phone, Mail, Briefcase, MoreVertical, Pencil, Trash2, Loader2, Shield } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

const colorOptions = [
  '#2D9596', '#4A9B7F', '#7C93C3', '#9D76C1', '#E07A5F',
  '#3D84A8', '#48A9A6', '#574B90', '#FF6B6B', '#4ECDC4',
];

const roleLabels: Record<string, string> = {
  clinic_admin: 'Admin da Clínica',
  professional: 'Profissional',
  receptionist: 'Recepcionista',
};

export default function Professionals() {
  const { professionals, addProfessional, updateProfessional, deleteProfessional, isLoading } = useProfessionals();
  const { userRoles, updateRole } = useUserRoles();
  const { isClinicAdmin, clinicId } = useAuth();
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProfessional, setEditingProfessional] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    specialty: '',
    color: colorOptions[0],
    user_id: null as string | null,
    status: 'active',
    role: '' as UserRole['role'] | '',
  });

  const filteredProfessionals = professionals.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.specialty?.toLowerCase().includes(search.toLowerCase()) ?? false)
  );

  const getProfessionalRole = (userId: string | null) => {
    if (!userId) return null;
    return userRoles.find(r => r.user_id === userId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const professionalData = {
      name: formData.name,
      email: formData.email || null,
      phone: formData.phone || null,
      specialty: formData.specialty || null,
      color: formData.color,
      user_id: formData.user_id,
      status: formData.status,
    };

    if (editingProfessional) {
      updateProfessional({ id: editingProfessional, ...professionalData });
      
      // Update role if professional has a user_id and role was selected
      const professional = professionals.find(p => p.id === editingProfessional);
      if (professional?.user_id && formData.role) {
        updateRole({ userId: professional.user_id, role: formData.role as UserRole['role'] });
      }
    } else {
      addProfessional(professionalData);
    }
    
    setIsDialogOpen(false);
    setEditingProfessional(null);
    setFormData({ 
      name: '', 
      email: '', 
      phone: '', 
      specialty: '', 
      color: colorOptions[0], 
      user_id: null,
      status: 'active',
      role: '',
    });
  };

  const handleEdit = (professional: typeof professionals[0]) => {
    const role = getProfessionalRole(professional.user_id);
    setEditingProfessional(professional.id);
    setFormData({
      name: professional.name,
      email: professional.email || '',
      phone: professional.phone || '',
      specialty: professional.specialty || '',
      color: professional.color,
      user_id: professional.user_id,
      status: professional.status,
      role: role?.role || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    deleteProfessional(id);
  };

  if (isLoading) {
    return (
      <AppLayout title="Profissionais" subtitle="Gerencie os profissionais da clínica">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Profissionais" subtitle="Gerencie os profissionais da clínica">
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar profissional..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          
          {isClinicAdmin && (
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) {
                setEditingProfessional(null);
                setFormData({ 
                  name: '', 
                  email: '', 
                  phone: '', 
                  specialty: '', 
                  color: colorOptions[0], 
                  user_id: null,
                  status: 'active',
                  role: '',
                });
              }
            }}>
              <DialogTrigger asChild>
                <Button className="gradient-primary text-primary-foreground">
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Profissional
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {editingProfessional ? 'Editar Profissional' : 'Novo Profissional'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome completo</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">E-mail</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Telefone</Label>
                      <Input
                        id="phone"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="specialty">Especialidade</Label>
                    <Input
                      id="specialty"
                      value={formData.specialty}
                      onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                      placeholder="Ex: Psicologia Clínica"
                    />
                  </div>
                  
                  {/* Role Selection - Only show for editing when professional has a user_id */}
                  {editingProfessional && formData.user_id && (
                    <div className="space-y-2">
                      <Label htmlFor="role">Nível de Acesso</Label>
                      <Select
                        value={formData.role}
                        onValueChange={(value) => setFormData({ ...formData, role: value as UserRole['role'] })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o nível de acesso" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="clinic_admin">Admin da Clínica</SelectItem>
                          <SelectItem value="professional">Profissional</SelectItem>
                          <SelectItem value="receptionist">Recepcionista</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Cor na agenda</Label>
                    <div className="flex gap-2 flex-wrap">
                      {colorOptions.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setFormData({ ...formData, color })}
                          className={`w-8 h-8 rounded-full transition-all ${
                            formData.color === color ? 'ring-2 ring-offset-2 ring-foreground scale-110' : ''
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="flex-1">
                      Cancelar
                    </Button>
                    <Button type="submit" className="flex-1 gradient-primary text-primary-foreground">
                      {editingProfessional ? 'Salvar' : 'Cadastrar'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Professionals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProfessionals.map((professional) => {
            const role = getProfessionalRole(professional.user_id);
            return (
              <Card key={professional.id} className="glass-card hover:shadow-lg transition-all">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white"
                        style={{ backgroundColor: professional.color }}
                      >
                        <span className="text-lg font-semibold">
                          {professional.name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">{professional.name}</h3>
                        <p className="text-sm text-muted-foreground">{professional.specialty || 'Profissional'}</p>
                      </div>
                    </div>
                    {isClinicAdmin && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(professional)}>
                            <Pencil className="w-4 h-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(professional.id)} className="text-destructive">
                            <Trash2 className="w-4 h-4 mr-2" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                  
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="w-4 h-4" />
                      <span className="truncate">{professional.email || 'Não informado'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="w-4 h-4" />
                      <span>{professional.phone || 'Não informado'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Briefcase className="w-4 h-4" />
                      <span>{professional.specialty || 'Não informado'}</span>
                    </div>
                    {role && (
                      <div className="flex items-center gap-2 text-sm">
                        <Shield className="w-4 h-4 text-muted-foreground" />
                        <Badge variant="secondary" className="text-xs">
                          {roleLabels[role.role] || role.role}
                        </Badge>
                      </div>
                    )}
                    {professional.status === 'pending' && (
                      <Badge variant="outline" className="text-xs">
                        Pendente de vinculação
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filteredProfessionals.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Nenhum profissional encontrado</p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
