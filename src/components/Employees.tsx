import React, { useState } from 'react';
import { useKV } from '@github/spark/hooks';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { User, UserRole } from '@/lib/types';
import { Plus, Users, Mail, Phone, MapPin, Building } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { safeUser, getUserInitials } from '@/lib/utils';

export function Employees() {
  const { user: rawUser } = useAuth();
  const user = safeUser(rawUser);
  const [employees, setEmployees] = useKV<User[]>('company-employees', []);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '',
  });

  if (!user) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  const roles: { value: UserRole; label: string; description: string }[] = [
    { value: 'COMPANY_ADMIN', label: 'Administrador', description: 'Acceso completo a la empresa' },
    { value: 'ACCOUNTANT', label: 'Contador', description: 'Gestión de gastos y finanzas' },
    { value: 'MANAGER', label: 'Gerente', description: 'Aprobación de solicitudes' },
    { value: 'EMPLOYEE', label: 'Empleado', description: 'Creación de solicitudes y gastos' },
    { value: 'USER', label: 'Usuario', description: 'Acceso básico de consulta' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newEmployee: User = {
      id: Date.now().toString(),
      name: formData.name,
      email: formData.email,
      role: formData.role as UserRole,
      companyId: user.companyId,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    setEmployees(currentEmployees => [...currentEmployees, newEmployee]);
    setFormData({
      name: '',
      email: '',
      role: '',
    });
    setIsDialogOpen(false);
    toast.success('Empleado agregado correctamente');
  };

  const getRoleBadgeColor = (role: UserRole) => {
    const colors = {
      'SUPER_ADMIN': 'bg-purple-100 text-purple-800',
      'COMPANY_ADMIN': 'bg-blue-100 text-blue-800',
      'ACCOUNTANT': 'bg-green-100 text-green-800',
      'MANAGER': 'bg-orange-100 text-orange-800',
      'EMPLOYEE': 'bg-gray-100 text-gray-800',
      'USER': 'bg-gray-100 text-gray-800',
    };
    return colors[role];
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleEmployeeStatus = (employeeId: string) => {
    setEmployees(currentEmployees =>
      currentEmployees.map(employee =>
        employee.id === employeeId 
          ? { ...employee, isActive: !employee.isActive }
          : employee
      )
    );
    toast.success('Estado del empleado actualizado');
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Empleados</h2>
          <p className="text-muted-foreground">
            Gestiona los empleados de tu empresa
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Agregar Empleado
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Agregar Nuevo Empleado</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre Completo</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => updateFormData('name', e.target.value)}
                  placeholder="Juan Pérez García"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Correo Electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => updateFormData('email', e.target.value)}
                  placeholder="juan.perez@empresa.com"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="role">Rol</Label>
                <Select value={formData.role} onValueChange={(value) => updateFormData('role', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un rol" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        <div className="flex flex-col">
                          <span>{role.label}</span>
                          <span className="text-xs text-muted-foreground">{role.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  Agregar Empleado
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employees.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                No hay empleados registrados
              </h3>
              <p className="text-muted-foreground text-center">
                Agrega tu primer empleado para comenzar
              </p>
            </CardContent>
          </Card>
        ) : (
          employees.map((employee) => (
            <Card key={employee.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center space-x-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback>
                      {getUserInitials(employee)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{employee && employee.name ? employee.name : 'Empleado'}</CardTitle>
                      <Badge 
                        variant={employee.isActive ? 'default' : 'secondary'}
                        className={employee.isActive ? 'bg-green-100 text-green-800' : ''}
                      >
                        {employee.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </div>
                    <Badge className={`text-xs mt-1 ${getRoleBadgeColor(employee.role)}`}>
                      {roles.find(r => r.value === employee.role)?.label || employee.role}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Mail className="mr-2 h-4 w-4" />
                    {employee.email}
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Building className="mr-2 h-4 w-4" />
                    ID: {employee.companyId}
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <MapPin className="mr-2 h-4 w-4" />
                    Registrado: {new Date(employee.createdAt).toLocaleDateString()}
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  <Button 
                    variant={employee.isActive ? 'destructive' : 'default'}
                    size="sm"
                    className="flex-1"
                    onClick={() => toggleEmployeeStatus(employee.id)}
                  >
                    {employee.isActive ? 'Desactivar' : 'Activar'}
                  </Button>
                  <Button variant="outline" size="sm">
                    Editar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="mr-2 h-5 w-5" />
            Estadísticas de Empleados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border border-border rounded-lg">
              <div className="text-2xl font-bold text-foreground">
                {employees.filter(e => e.isActive).length}
              </div>
              <div className="text-sm text-muted-foreground">Empleados Activos</div>
            </div>
            <div className="text-center p-4 border border-border rounded-lg">
              <div className="text-2xl font-bold text-foreground">
                {employees.filter(e => e.role === 'MANAGER').length}
              </div>
              <div className="text-sm text-muted-foreground">Gerentes</div>
            </div>
            <div className="text-center p-4 border border-border rounded-lg">
              <div className="text-2xl font-bold text-foreground">
                {employees.filter(e => e.role === 'EMPLOYEE').length}
              </div>
              <div className="text-sm text-muted-foreground">Empleados</div>
            </div>
            <div className="text-center p-4 border border-border rounded-lg">
              <div className="text-2xl font-bold text-foreground">
                {employees.filter(e => e.role === 'ACCOUNTANT').length}
              </div>
              <div className="text-sm text-muted-foreground">Contadores</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}