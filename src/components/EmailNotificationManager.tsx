import React, { useState, useEffect } from 'react';
import { useKV } from '@github/spark/hooks';
import { emailNotificationService, EmailSchedule, EmailTemplate, NotificationRecipient, EmailNotificationLog } from '@/utils/email-notification-service';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertCircle, Mail, Calendar, Settings, Users, BarChart3, Send, Plus, Edit, Trash, TestTube } from '@phosphor-icons/react';
import { toast } from 'sonner';

interface EmailStats {
  totalSent: number;
  successRate: number;
  lastWeekSent: number;
  activeSchedules: number;
}

export function EmailNotificationManager() {
  const [templates, setTemplates] = useKV<EmailTemplate[]>('email-templates', []);
  const [schedules, setSchedules] = useKV<EmailSchedule[]>('email-schedules', []);
  const [logs, setLogs] = useKV<EmailNotificationLog[]>('email-logs', []);
  const [stats, setStats] = useState<EmailStats>({ totalSent: 0, successRate: 0, lastWeekSent: 0, activeSchedules: 0 });
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState<EmailSchedule | null>(null);
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');

  useEffect(() => {
    initializeService();
  }, []);

  useEffect(() => {
    if (isInitialized) {
      loadStats();
    }
  }, [isInitialized, logs]);

  const initializeService = async () => {
    try {
      setIsLoading(true);
      await emailNotificationService.initialize();
      
      // Load initial data
      const [templatesData, schedulesData, logsData] = await Promise.all([
        emailNotificationService.getTemplates(),
        emailNotificationService.getSchedules(),
        emailNotificationService.getLogs()
      ]);
      
      setTemplates(templatesData);
      setSchedules(schedulesData);
      setLogs(logsData);
      setIsInitialized(true);
      
      toast.success('Servicio de notificaciones inicializado');
    } catch (error) {
      console.error('Failed to initialize email service:', error);
      toast.error('Error al inicializar el servicio de notificaciones');
    } finally {
      setIsLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const statsData = await emailNotificationService.getEmailStats();
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleSaveTemplate = async (template: EmailTemplate) => {
    try {
      await emailNotificationService.saveTemplate(template);
      const updatedTemplates = await emailNotificationService.getTemplates();
      setTemplates(updatedTemplates);
      setIsTemplateDialogOpen(false);
      setSelectedTemplate(null);
      toast.success('Plantilla guardada exitosamente');
    } catch (error) {
      console.error('Failed to save template:', error);
      toast.error('Error al guardar la plantilla');
    }
  };

  const handleSaveSchedule = async (schedule: EmailSchedule) => {
    try {
      await emailNotificationService.saveSchedule(schedule);
      const updatedSchedules = await emailNotificationService.getSchedules();
      setSchedules(updatedSchedules);
      setIsScheduleDialogOpen(false);
      setSelectedSchedule(null);
      toast.success('Programación guardada exitosamente');
    } catch (error) {
      console.error('Failed to save schedule:', error);
      toast.error('Error al guardar la programación');
    }
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta programación?')) return;
    
    try {
      await emailNotificationService.deleteSchedule(scheduleId);
      const updatedSchedules = await emailNotificationService.getSchedules();
      setSchedules(updatedSchedules);
      toast.success('Programación eliminada');
    } catch (error) {
      console.error('Failed to delete schedule:', error);
      toast.error('Error al eliminar la programación');
    }
  };

  const handleTestEmail = async (templateId: string) => {
    if (!testEmail) {
      toast.error('Por favor ingresa un email para la prueba');
      return;
    }

    try {
      setIsLoading(true);
      const success = await emailNotificationService.testEmailSending(testEmail, templateId);
      
      if (success) {
        toast.success(`Email de prueba enviado a ${testEmail}`);
        // Refresh logs
        const updatedLogs = await emailNotificationService.getLogs();
        setLogs(updatedLogs);
      } else {
        toast.error('Fallo al enviar email de prueba');
      }
    } catch (error) {
      console.error('Test email failed:', error);
      toast.error('Error al enviar email de prueba');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isInitialized && isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Inicializando servicio de notificaciones...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Notificaciones por Email</h2>
          <p className="text-muted-foreground">Gestiona reportes automatizados y notificaciones</p>
        </div>
        <Button onClick={initializeService} disabled={isLoading}>
          <Settings className="w-4 h-4 mr-2" />
          Reinicializar
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Mail className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Total Enviados</p>
                <p className="text-2xl font-bold">{stats.totalSent}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm font-medium">Tasa de Éxito</p>
                <p className="text-2xl font-bold">{stats.successRate.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Esta Semana</p>
                <p className="text-2xl font-bold">{stats.lastWeekSent}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Programaciones Activas</p>
                <p className="text-2xl font-bold">{stats.activeSchedules}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="schedules" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="schedules">Programaciones</TabsTrigger>
          <TabsTrigger value="templates">Plantillas</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
          <TabsTrigger value="test">Pruebas</TabsTrigger>
        </TabsList>

        <TabsContent value="schedules" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Programaciones de Email</h3>
            <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => setSelectedSchedule(null)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Programación
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {selectedSchedule ? 'Editar Programación' : 'Nueva Programación'}
                  </DialogTitle>
                </DialogHeader>
                <ScheduleForm
                  schedule={selectedSchedule}
                  templates={templates}
                  onSave={handleSaveSchedule}
                  onCancel={() => setIsScheduleDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {schedules.map((schedule) => (
              <Card key={schedule.id}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-semibold">{schedule.name}</h4>
                        <Badge variant={schedule.isActive ? 'default' : 'secondary'}>
                          {schedule.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Plantilla: {templates.find(t => t.id === schedule.templateId)?.name || 'No encontrada'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Frecuencia: {schedule.schedule.frequency === 'weekly' ? 'Semanal' : 'Mensual'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Próximo envío: {schedule.nextScheduled ? new Date(schedule.nextScheduled).toLocaleString('es-MX') : 'No programado'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Destinatarios: {schedule.recipients.length}
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedSchedule(schedule);
                          setIsScheduleDialogOpen(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteSchedule(schedule.id)}
                      >
                        <Trash className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {schedules.length === 0 && (
              <Card>
                <CardContent className="p-6 text-center">
                  <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No hay programaciones configuradas</p>
                  <p className="text-sm text-muted-foreground">Crea una nueva programación para comenzar</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Plantillas de Email</h3>
            <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => setSelectedTemplate(null)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Plantilla
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl">
                <DialogHeader>
                  <DialogTitle>
                    {selectedTemplate ? 'Editar Plantilla' : 'Nueva Plantilla'}
                  </DialogTitle>
                </DialogHeader>
                <TemplateForm
                  template={selectedTemplate}
                  onSave={handleSaveTemplate}
                  onCancel={() => setIsTemplateDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {templates.map((template) => (
              <Card key={template.id}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <h4 className="font-semibold">{template.name}</h4>
                      <p className="text-sm text-muted-foreground">{template.subject}</p>
                      <div className="flex flex-wrap gap-1">
                        {template.variables.map((variable) => (
                          <Badge key={variable} variant="outline" className="text-xs">
                            {variable}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedTemplate(template);
                        setIsTemplateDialogOpen(true);
                      }}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <h3 className="text-lg font-semibold">Historial de Envíos</h3>
          
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {logs.slice(0, 50).map((log) => (
              <Card key={log.id}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-center">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <Badge variant={log.status === 'sent' ? 'default' : 'destructive'}>
                          {log.status === 'sent' ? 'Enviado' : 'Error'}
                        </Badge>
                        <span className="text-sm font-medium">{log.recipient}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{log.subject}</p>
                      {log.error && (
                        <p className="text-sm text-red-600">{log.error}</p>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(log.sentAt).toLocaleString('es-MX')}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {logs.length === 0 && (
              <Card>
                <CardContent className="p-6 text-center">
                  <Mail className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No hay logs de envío</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="test" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <TestTube className="w-5 h-5" />
                <span>Prueba de Envío de Email</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="test-email">Email de Prueba</Label>
                <Input
                  id="test-email"
                  type="email"
                  placeholder="test@ejemplo.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                />
              </div>

              <div className="space-y-3">
                <Label>Selecciona una Plantilla para Probar</Label>
                {templates.map((template) => (
                  <div key={template.id} className="flex justify-between items-center p-3 border rounded">
                    <div>
                      <h4 className="font-medium">{template.name}</h4>
                      <p className="text-sm text-muted-foreground">{template.subject}</p>
                    </div>
                    <Button
                      onClick={() => handleTestEmail(template.id)}
                      disabled={isLoading || !testEmail}
                      size="sm"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Enviar Prueba
                    </Button>
                  </div>
                ))}
              </div>

              {templates.length === 0 && (
                <div className="text-center p-6">
                  <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No hay plantillas disponibles para probar</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Template Form Component
function TemplateForm({ 
  template, 
  onSave, 
  onCancel 
}: { 
  template: EmailTemplate | null; 
  onSave: (template: EmailTemplate) => void; 
  onCancel: () => void; 
}) {
  const [formData, setFormData] = useState<EmailTemplate>({
    id: template?.id || `template-${Date.now()}`,
    name: template?.name || '',
    subject: template?.subject || '',
    htmlContent: template?.htmlContent || '',
    textContent: template?.textContent || '',
    variables: template?.variables || []
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.subject) {
      toast.error('Por favor completa todos los campos requeridos');
      return;
    }
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="template-name">Nombre de la Plantilla *</Label>
        <Input
          id="template-name"
          value={formData.name}
          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
          placeholder="Reporte Semanal de Ventas"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="template-subject">Asunto del Email *</Label>
        <Input
          id="template-subject"
          value={formData.subject}
          onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
          placeholder="Reporte Semanal - {{week}}"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="template-html">Contenido HTML</Label>
        <Textarea
          id="template-html"
          value={formData.htmlContent}
          onChange={(e) => setFormData(prev => ({ ...prev, htmlContent: e.target.value }))}
          placeholder="<h1>{{title}}</h1><p>{{content}}</p>"
          rows={8}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="template-text">Contenido de Texto</Label>
        <Textarea
          id="template-text"
          value={formData.textContent}
          onChange={(e) => setFormData(prev => ({ ...prev, textContent: e.target.value }))}
          placeholder="Versión en texto plano del email"
          rows={6}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="template-variables">Variables (separadas por coma)</Label>
        <Input
          id="template-variables"
          value={formData.variables.join(', ')}
          onChange={(e) => setFormData(prev => ({ 
            ...prev, 
            variables: e.target.value.split(',').map(v => v.trim()).filter(v => v)
          }))}
          placeholder="week, totalSales, topProduct"
        />
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">
          Guardar Plantilla
        </Button>
      </div>
    </form>
  );
}

// Schedule Form Component
function ScheduleForm({ 
  schedule, 
  templates, 
  onSave, 
  onCancel 
}: { 
  schedule: EmailSchedule | null; 
  templates: EmailTemplate[];
  onSave: (schedule: EmailSchedule) => void; 
  onCancel: () => void; 
}) {
  const [formData, setFormData] = useState<EmailSchedule>({
    id: schedule?.id || `schedule-${Date.now()}`,
    name: schedule?.name || '',
    templateId: schedule?.templateId || '',
    recipients: schedule?.recipients || [],
    schedule: schedule?.schedule || {
      frequency: 'weekly',
      dayOfWeek: 1,
      hour: 9
    },
    isActive: schedule?.isActive ?? true
  });

  const [newRecipient, setNewRecipient] = useState<NotificationRecipient>({
    email: '',
    name: '',
    role: '',
    companyId: '',
    preferences: {
      frequency: 'weekly',
      reportTypes: [],
      language: 'es'
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.templateId || formData.recipients.length === 0) {
      toast.error('Por favor completa todos los campos requeridos');
      return;
    }
    onSave(formData);
  };

  const addRecipient = () => {
    if (!newRecipient.email || !newRecipient.name) {
      toast.error('Email y nombre son requeridos');
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      recipients: [...prev.recipients, { ...newRecipient }]
    }));
    
    setNewRecipient({
      email: '',
      name: '',
      role: '',
      companyId: '',
      preferences: {
        frequency: 'weekly',
        reportTypes: [],
        language: 'es'
      }
    });
  };

  const removeRecipient = (index: number) => {
    setFormData(prev => ({
      ...prev,
      recipients: prev.recipients.filter((_, i) => i !== index)
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="schedule-name">Nombre de la Programación *</Label>
        <Input
          id="schedule-name"
          value={formData.name}
          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
          placeholder="Reporte Semanal - Gerencia"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="schedule-template">Plantilla *</Label>
        <Select
          value={formData.templateId}
          onValueChange={(value) => setFormData(prev => ({ ...prev, templateId: value }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecciona una plantilla" />
          </SelectTrigger>
          <SelectContent>
            {templates.map((template) => (
              <SelectItem key={template.id} value={template.id}>
                {template.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label>Frecuencia</Label>
          <Select
            value={formData.schedule.frequency}
            onValueChange={(value: 'weekly' | 'monthly') => 
              setFormData(prev => ({ ...prev, schedule: { ...prev.schedule, frequency: value } }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Semanal</SelectItem>
              <SelectItem value="monthly">Mensual</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {formData.schedule.frequency === 'weekly' && (
          <div className="space-y-2">
            <Label>Día de la Semana</Label>
            <Select
              value={formData.schedule.dayOfWeek?.toString() || '1'}
              onValueChange={(value) => 
                setFormData(prev => ({ 
                  ...prev, 
                  schedule: { ...prev.schedule, dayOfWeek: parseInt(value) } 
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Domingo</SelectItem>
                <SelectItem value="1">Lunes</SelectItem>
                <SelectItem value="2">Martes</SelectItem>
                <SelectItem value="3">Miércoles</SelectItem>
                <SelectItem value="4">Jueves</SelectItem>
                <SelectItem value="5">Viernes</SelectItem>
                <SelectItem value="6">Sábado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {formData.schedule.frequency === 'monthly' && (
          <div className="space-y-2">
            <Label>Día del Mes</Label>
            <Input
              type="number"
              min="1"
              max="31"
              value={formData.schedule.dayOfMonth || 1}
              onChange={(e) => 
                setFormData(prev => ({ 
                  ...prev, 
                  schedule: { ...prev.schedule, dayOfMonth: parseInt(e.target.value) } 
                }))
              }
            />
          </div>
        )}

        <div className="space-y-2">
          <Label>Hora (24h)</Label>
          <Input
            type="number"
            min="0"
            max="23"
            value={formData.schedule.hour}
            onChange={(e) => 
              setFormData(prev => ({ 
                ...prev, 
                schedule: { ...prev.schedule, hour: parseInt(e.target.value) } 
              }))
            }
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Label>Destinatarios *</Label>
          <div className="flex items-center space-x-2">
            <Label htmlFor="schedule-active">Activo</Label>
            <Switch
              id="schedule-active"
              checked={formData.isActive}
              onCheckedChange={(checked) => 
                setFormData(prev => ({ ...prev, isActive: checked }))
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <Input
            placeholder="Email"
            value={newRecipient.email}
            onChange={(e) => setNewRecipient(prev => ({ ...prev, email: e.target.value }))}
          />
          <Input
            placeholder="Nombre"
            value={newRecipient.name}
            onChange={(e) => setNewRecipient(prev => ({ ...prev, name: e.target.value }))}
          />
          <Button type="button" onClick={addRecipient}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar
          </Button>
        </div>

        <div className="space-y-2">
          {formData.recipients.map((recipient, index) => (
            <div key={index} className="flex justify-between items-center p-2 border rounded">
              <div>
                <span className="font-medium">{recipient.name}</span>
                <span className="text-muted-foreground ml-2">({recipient.email})</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => removeRecipient(index)}
              >
                <Trash className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">
          Guardar Programación
        </Button>
      </div>
    </form>
  );
}