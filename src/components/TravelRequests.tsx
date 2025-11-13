import React, { useState } from 'react';
import { useKV } from '@github/spark/hooks';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { TravelRequest, TravelRequestStatus } from '@/lib/types';
import { Plus, Plane, Calendar, MapPin, DollarSign, Eye } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { safeUser } from '@/lib/utils';

export function TravelRequests() {
  const { user: rawUser } = useAuth();
  const user = safeUser(rawUser);
  const [requests, setRequests] = useKV<TravelRequest[]>('travel-requests', []);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    destination: '',
    startDate: '',
    endDate: '',
    estimatedBudget: '',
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newRequest: TravelRequest = {
      id: Date.now().toString(),
      title: formData.title,
      description: formData.description,
      destination: formData.destination,
      startDate: formData.startDate,
      endDate: formData.endDate,
      estimatedBudget: parseFloat(formData.estimatedBudget),
      status: 'PENDING',
      requesterId: user.id,
      companyId: user.companyId,
      approvers: [],
      comments: [],
      documents: [],
      createdAt: new Date().toISOString(),
    };

    setRequests(currentRequests => [...currentRequests, newRequest]);
    setFormData({
      title: '',
      description: '',
      destination: '',
      startDate: '',
      endDate: '',
      estimatedBudget: '',
    });
    setIsDialogOpen(false);
    toast.success('Solicitud de viaje creada correctamente');
  };

  const getStatusBadge = (status: TravelRequestStatus) => {
    const variants = {
      'DRAFT': { variant: 'secondary' as const, text: 'Borrador' },
      'PENDING': { variant: 'secondary' as const, text: 'Pendiente' },
      'APPROVED': { variant: 'default' as const, text: 'Aprobado' },
      'REJECTED': { variant: 'destructive' as const, text: 'Rechazado' },
      'CANCELLED': { variant: 'outline' as const, text: 'Cancelado' },
    };
    return variants[status];
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Solicitudes de Viaje</h2>
          <p className="text-muted-foreground">
            Gestiona las solicitudes de viaje de tu empresa
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Solicitud
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Nueva Solicitud de Viaje</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Título del Viaje</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => updateFormData('title', e.target.value)}
                  placeholder="Ej: Reunión con cliente en Guadalajara"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="destination">Destino</Label>
                <Input
                  id="destination"
                  value={formData.destination}
                  onChange={(e) => updateFormData('destination', e.target.value)}
                  placeholder="Ciudad, Estado"
                  required
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start-date">Fecha de Inicio</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => updateFormData('startDate', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-date">Fecha de Fin</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => updateFormData('endDate', e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="budget">Presupuesto Estimado (MXN)</Label>
                <Input
                  id="budget"
                  type="number"
                  value={formData.estimatedBudget}
                  onChange={(e) => updateFormData('estimatedBudget', e.target.value)}
                  placeholder="15000"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => updateFormData('description', e.target.value)}
                  placeholder="Propósito del viaje y actividades planeadas..."
                  required
                />
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  Crear Solicitud
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {requests.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Plane className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                No hay solicitudes de viaje
              </h3>
              <p className="text-muted-foreground text-center">
                Crea tu primera solicitud de viaje para comenzar
              </p>
            </CardContent>
          </Card>
        ) : (
          requests.map((request) => {
            const statusInfo = getStatusBadge(request.status);
            return (
              <Card key={request.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{request.title}</CardTitle>
                    <Badge variant={statusInfo.variant}>
                      {statusInfo.text}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <MapPin className="mr-2 h-4 w-4" />
                      {request.destination}
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Calendar className="mr-2 h-4 w-4" />
                      {new Date(request.startDate).toLocaleDateString()} - {new Date(request.endDate).toLocaleDateString()}
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <DollarSign className="mr-2 h-4 w-4" />
                      ${request.estimatedBudget.toLocaleString()} MXN
                    </div>
                  </div>
                  
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {request.description}
                  </p>
                  
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm">
                      <Eye className="mr-2 h-4 w-4" />
                      Ver Detalles
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}