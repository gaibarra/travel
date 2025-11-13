import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useKV } from '@github/spark/hooks';
import { emailNotificationService, EmailSchedule, NotificationRecipient } from '@/utils/email-notification-service';
import { CalendarWeek, Clock, Mail, Plus, Trash, Users, Settings, Play, Pause } from '@phosphor-icons/react';
import { toast } from 'sonner';

interface WeeklyReportConfig {
  id: string;
  name: string;
  isEnabled: boolean;
  schedule: {
    dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
    hour: number;
    minute: number;
  };
  recipients: NotificationRecipient[];
  reportTypes: string[];
  customMessage?: string;
  lastSent?: Date;
  nextScheduled?: Date;
}

const DAYS_OF_WEEK = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' }
];

const REPORT_TYPES = [
  { id: 'performance', label: 'Rendimiento del Sistema' },
  { id: 'expenses', label: 'Resumen de Gastos' },
  { id: 'travel', label: 'Solicitudes de Viaje' },
  { id: 'health', label: 'Estado del Sistema' },
  { id: 'errors', label: 'Reporte de Errores' }
];

export function AutomatedWeeklyReports() {
  const [configs, setConfigs] = useKV<WeeklyReportConfig[]>('weekly-report-configs', []);
  const [isLoading, setIsLoading] = useState(false);
  const [editingConfig, setEditingConfig] = useState<WeeklyReportConfig | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [emailStats, setEmailStats] = useState<any>(null);

  useEffect(() => {
    loadEmailStats();
  }, []);

  const loadEmailStats = async () => {
    try {
      const stats = await emailNotificationService.getEmailStats();
      setEmailStats(stats);
    } catch (error) {
      console.error('Error loading email stats:', error);
    }
  };

  const createNewConfig = () => {
    const newConfig: WeeklyReportConfig = {
      id: `weekly-${Date.now()}`,
      name: 'Nuevo Reporte Semanal',
      isEnabled: false,
      schedule: {
        dayOfWeek: 1, // Monday
        hour: 9,
        minute: 0
      },
      recipients: [],
      reportTypes: ['performance', 'expenses']
    };
    setEditingConfig(newConfig);
    setShowForm(true);
  };

  const editConfig = (config: WeeklyReportConfig) => {
    setEditingConfig({ ...config });
    setShowForm(true);
  };

  const saveConfig = async () => {
    if (!editingConfig) return;

    setIsLoading(true);
    try {
      // Calculate next scheduled time
      const nextScheduled = calculateNextScheduledTime(editingConfig.schedule);
      editingConfig.nextScheduled = nextScheduled;

      // Update configs list
      const existingIndex = configs.findIndex(c => c.id === editingConfig.id);
      if (existingIndex >= 0) {
        const updatedConfigs = [...configs];
        updatedConfigs[existingIndex] = editingConfig;
        setConfigs(updatedConfigs);
      } else {
        setConfigs([...configs, editingConfig]);
      }

      // Create email schedule for the service
      if (editingConfig.isEnabled && editingConfig.recipients.length > 0) {
        const emailSchedule: EmailSchedule = {
          id: editingConfig.id,
          name: editingConfig.name,
          templateId: 'weekly-performance-report',
          recipients: editingConfig.recipients,
          schedule: {
            frequency: 'weekly',
            dayOfWeek: editingConfig.schedule.dayOfWeek,
            hour: editingConfig.schedule.hour
          },
          isActive: editingConfig.isEnabled,
          nextScheduled: nextScheduled
        };

        await emailNotificationService.saveSchedule(emailSchedule);
      }

      toast.success('Configuración de reporte guardada');
      setShowForm(false);
      setEditingConfig(null);
      await loadEmailStats();
    } catch (error) {
      console.error('Error saving config:', error);
      toast.error('Error al guardar configuración');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteConfig = async (configId: string) => {
    setIsLoading(true);
    try {
      const updatedConfigs = configs.filter(c => c.id !== configId);
      setConfigs(updatedConfigs);
      
      // Remove from email service
      await emailNotificationService.deleteSchedule(configId);
      
      toast.success('Configuración eliminada');
      await loadEmailStats();
    } catch (error) {
      console.error('Error deleting config:', error);
      toast.error('Error al eliminar configuración');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleConfig = async (configId: string, enabled: boolean) => {
    setIsLoading(true);
    try {
      const updatedConfigs = configs.map(c => 
        c.id === configId ? { ...c, isEnabled: enabled } : c
      );
      setConfigs(updatedConfigs);

      const config = updatedConfigs.find(c => c.id === configId);
      if (config && config.recipients.length > 0) {
        const emailSchedule: EmailSchedule = {
          id: config.id,
          name: config.name,
          templateId: 'weekly-performance-report',
          recipients: config.recipients,
          schedule: {
            frequency: 'weekly',
            dayOfWeek: config.schedule.dayOfWeek,
            hour: config.schedule.hour
          },
          isActive: enabled,
          nextScheduled: enabled ? calculateNextScheduledTime(config.schedule) : undefined
        };

        await emailNotificationService.saveSchedule(emailSchedule);
      }

      toast.success(enabled ? 'Reporte activado' : 'Reporte desactivado');
      await loadEmailStats();
    } catch (error) {
      console.error('Error toggling config:', error);
      toast.error('Error al cambiar estado');
    } finally {
      setIsLoading(false);
    }
  };

  const testSendReport = async (configId: string) => {
    setIsLoading(true);
    try {
      const config = configs.find(c => c.id === configId);
      if (!config || config.recipients.length === 0) {
        toast.error('No hay destinatarios configurados');
        return;
      }

      // Send test email to first recipient
      const success = await emailNotificationService.testEmailSending(
        config.recipients[0].email,
        'weekly-performance-report'
      );

      if (success) {
        toast.success('Email de prueba enviado');
      } else {
        toast.error('Error al enviar email de prueba');
      }
    } catch (error) {
      console.error('Error sending test email:', error);
      toast.error('Error al enviar email de prueba');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateNextScheduledTime = (schedule: WeeklyReportConfig['schedule']): Date => {
    const now = new Date();
    const next = new Date();
    
    const daysUntilNext = (schedule.dayOfWeek - now.getDay() + 7) % 7;
    next.setDate(now.getDate() + (daysUntilNext === 0 ? 7 : daysUntilNext));
    next.setHours(schedule.hour, schedule.minute, 0, 0);
    
    // If the time has already passed today, schedule for next week
    if (next <= now) {
      next.setDate(next.getDate() + 7);
    }
    
    return next;
  };

  const addRecipient = () => {
    if (!editingConfig) return;
    
    const newRecipient: NotificationRecipient = {
      email: '',
      name: '',
      role: 'employee',
      companyId: 'default',
      preferences: {
        frequency: 'weekly',
        reportTypes: ['performance'],
        language: 'es'
      }
    };
    
    setEditingConfig({
      ...editingConfig,
      recipients: [...editingConfig.recipients, newRecipient]
    });
  };

  const updateRecipient = (index: number, updates: Partial<NotificationRecipient>) => {
    if (!editingConfig) return;
    
    const updatedRecipients = [...editingConfig.recipients];
    updatedRecipients[index] = { ...updatedRecipients[index], ...updates };
    
    setEditingConfig({
      ...editingConfig,
      recipients: updatedRecipients
    });
  };

  const removeRecipient = (index: number) => {
    if (!editingConfig) return;
    
    const updatedRecipients = editingConfig.recipients.filter((_, i) => i !== index);
    setEditingConfig({
      ...editingConfig,
      recipients: updatedRecipients
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Reportes Semanales Automatizados</h2>
          <p className="text-muted-foreground">
            Configura el envío automático de reportes de rendimiento por email
          </p>
        </div>
        <Button onClick={createNewConfig} disabled={isLoading}>
          <Plus className="w-4 h-4 mr-2" />
          Nuevo Reporte
        </Button>
      </div>

      {/* Statistics Cards */}
      {emailStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Mail className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{emailStats.totalSent}</p>
                  <p className="text-sm text-muted-foreground">Emails Enviados</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <CalendarWeek className="w-5 h-5 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{emailStats.lastWeekSent}</p>
                  <p className="text-sm text-muted-foreground">Esta Semana</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Settings className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{emailStats.activeSchedules}</p>
                  <p className="text-sm text-muted-foreground">Programaciones Activas</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-orange-500" />
                <div>
                  <p className="text-2xl font-bold">{emailStats.successRate.toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">Tasa de Éxito</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Configuration List */}
      <div className="grid gap-4">
        {configs.map((config) => (
          <Card key={config.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <CalendarWeek className="w-5 h-5" />
                    <span>{config.name}</span>
                    <Badge variant={config.isEnabled ? "default" : "secondary"}>
                      {config.isEnabled ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    {DAYS_OF_WEEK.find(d => d.value === config.schedule.dayOfWeek)?.label} a las{' '}
                    {String(config.schedule.hour).padStart(2, '0')}:
                    {String(config.schedule.minute).padStart(2, '0')}
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={config.isEnabled}
                    onCheckedChange={(checked) => toggleConfig(config.id, checked)}
                    disabled={isLoading}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => testSendReport(config.id)}
                    disabled={isLoading || !config.isEnabled}
                  >
                    <Play className="w-4 h-4 mr-1" />
                    Probar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => editConfig(config)}
                    disabled={isLoading}
                  >
                    <Settings className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteConfig(config.id)}
                    disabled={isLoading}
                  >
                    <Trash className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">{config.recipients.length} destinatarios</span>
                </div>
                
                {config.nextScheduled && (
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      Próximo envío: {new Date(config.nextScheduled).toLocaleString('es-MX')}
                    </span>
                  </div>
                )}
                
                {config.lastSent && (
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      Último envío: {new Date(config.lastSent).toLocaleString('es-MX')}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {configs.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <CalendarWeek className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay reportes configurados</h3>
            <p className="text-muted-foreground mb-4">
              Crea tu primer reporte semanal automatizado para comenzar
            </p>
            <Button onClick={createNewConfig}>
              <Plus className="w-4 h-4 mr-2" />
              Crear Primer Reporte
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Configuration Form Modal */}
      {showForm && editingConfig && (
        <Card className="fixed inset-4 md:inset-8 z-50 overflow-auto bg-background border shadow-lg">
          <CardHeader>
            <CardTitle>Configurar Reporte Semanal</CardTitle>
            <CardDescription>
              Configura los detalles del reporte automático
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Basic Configuration */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nombre del Reporte</Label>
                <Input
                  id="name"
                  value={editingConfig.name}
                  onChange={(e) => setEditingConfig({ ...editingConfig, name: e.target.value })}
                  placeholder="Reporte Semanal de Rendimiento"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="dayOfWeek">Día de la Semana</Label>
                  <Select
                    value={editingConfig.schedule.dayOfWeek.toString()}
                    onValueChange={(value) => setEditingConfig({
                      ...editingConfig,
                      schedule: { ...editingConfig.schedule, dayOfWeek: parseInt(value) }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map((day) => (
                        <SelectItem key={day.value} value={day.value.toString()}>
                          {day.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="hour">Hora</Label>
                  <Select
                    value={editingConfig.schedule.hour.toString()}
                    onValueChange={(value) => setEditingConfig({
                      ...editingConfig,
                      schedule: { ...editingConfig.schedule, hour: parseInt(value) }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 24 }, (_, i) => (
                        <SelectItem key={i} value={i.toString()}>
                          {String(i).padStart(2, '0')}:00
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="minute">Minutos</Label>
                  <Select
                    value={editingConfig.schedule.minute.toString()}
                    onValueChange={(value) => setEditingConfig({
                      ...editingConfig,
                      schedule: { ...editingConfig.schedule, minute: parseInt(value) }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[0, 15, 30, 45].map((minute) => (
                        <SelectItem key={minute} value={minute.toString()}>
                          :{String(minute).padStart(2, '0')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Separator />

            {/* Recipients */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Destinatarios</Label>
                <Button type="button" variant="outline" size="sm" onClick={addRecipient}>
                  <Plus className="w-4 h-4 mr-2" />
                  Agregar Destinatario
                </Button>
              </div>

              {editingConfig.recipients.map((recipient, index) => (
                <Card key={index} className="p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Email</Label>
                      <Input
                        value={recipient.email}
                        onChange={(e) => updateRecipient(index, { email: e.target.value })}
                        placeholder="usuario@empresa.com"
                        type="email"
                      />
                    </div>
                    <div>
                      <Label>Nombre</Label>
                      <Input
                        value={recipient.name}
                        onChange={(e) => updateRecipient(index, { name: e.target.value })}
                        placeholder="Nombre del usuario"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end mt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeRecipient(index)}
                    >
                      <Trash className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>

            <Separator />

            {/* Custom Message */}
            <div>
              <Label htmlFor="customMessage">Mensaje Personalizado (Opcional)</Label>
              <Textarea
                id="customMessage"
                value={editingConfig.customMessage || ''}
                onChange={(e) => setEditingConfig({ ...editingConfig, customMessage: e.target.value })}
                placeholder="Mensaje adicional para incluir en el reporte..."
                rows={3}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingConfig(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={saveConfig}
                disabled={isLoading || !editingConfig.name || editingConfig.recipients.length === 0}
              >
                {isLoading ? 'Guardando...' : 'Guardar Configuración'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}