import { AppLayout } from '@/components/layout/AppLayout';
import { useClinic } from '@/contexts/ClinicContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Mail, Phone, MapPin } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

export default function Settings() {
  const { currentClinic, setCurrentClinic } = useClinic();
  const [formData, setFormData] = useState({
    name: currentClinic?.name || '',
    email: currentClinic?.email || '',
    phone: currentClinic?.phone || '',
    address: currentClinic?.address || '',
  });

  const handleSave = () => {
    if (currentClinic) {
      setCurrentClinic({ ...currentClinic, ...formData });
      toast.success('Configurações salvas com sucesso!');
    }
  };

  return (
    <AppLayout title="Configurações" subtitle="Gerencie as configurações da clínica">
      <div className="max-w-2xl space-y-6">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              Dados da Clínica
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome da Clínica</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  E-mail
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Telefone
                </Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address" className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Endereço
              </Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="pt-4">
              <Button onClick={handleSave} className="gradient-primary text-primary-foreground">
                Salvar Alterações
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-dashed">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground mb-4">
              Para funcionalidades avançadas como múltiplas clínicas, autenticação de usuários e 
              persistência de dados, é necessário habilitar o backend.
            </p>
            <Button variant="outline" disabled>
              Backend necessário para multi-empresa
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
