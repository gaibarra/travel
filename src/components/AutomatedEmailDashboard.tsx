import React, { useState, useEffect } from 'react';
import { useKV } from '@github/spark/hooks';
import { emailNotificationService } from '@/utils/email-notification-service';
import emailScheduler from '@/utils/email-scheduler-service';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Mail, 
  Send, 
  Settings, 
  Users, 
  Calendar, 
  BarChart3, 
  TrendingUp, 
  AlertTriangle,
  Play,
  Pause,
  RefreshCw,
  Plus,
  X,
  Globe,
  Zap,
  Target
} from '@phosphor-icons/react';
import { toast } from 'sonner';

interface EmailAutomationConfig {
  isGloballyEnabled: boolean;
  defaultFrequency: 'weekly' | 'monthly';
  defaultTime: string; // HH:MM format
  defaultRecipients: string[];
  autoStart: boolean;
  notifications: {
    onSuccess: boolean;
    onFailure: boolean;
    summaryReports: boolean;
  };
}

interface QuickSetupConfig {
  companyEmail: string;
  managerEmail: string;
  reportType: 'weekly' | 'monthly';
  sendTime: string;
  includeMetrics: boolean;
}

export function AutomatedEmailDashboard() {
  const [config, setConfig] = useKV<EmailAutomationConfig>('email-automation-config', {
    isGloballyEnabled: false,
    defaultFrequency: 'weekly',
    defaultTime: '09:00',
    defaultRecipients: [],
    autoStart: true,
    notifications: {
      onSuccess: true,
      onFailure: true,
      summaryReports: true
    }
  });

  const [quickSetup, setQuickSetup] = useState<QuickSetupConfig>({
    companyEmail: '',
    managerEmail: '',
    reportType: 'weekly',
    sendTime: '09:00',
    includeMetrics: true
  });

  const [schedules, setSchedules] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [schedulerStatus, setSchedulerStatus] = useState<any>({});
  const [stats, setStats] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showQuickSetup, setShowQuickSetup] = useState(false);

  useEffect(() => {
    initializeServices();
    loadData();
    
    // Refresh data every 30 seconds
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const initializeServices = async () => {
    try {
      await emailNotificationService.initialize();
      
      if (config.autoStart && config.isGloballyEnabled) {
        await emailScheduler.start();
      }
    } catch (error) {
      console.error('Failed to initialize email services:', error);
      toast.error('Error al inicializar servicios de email');
    }
  };

  const loadData = async () => {
    try {
      const [schedulesData, logsData, statusData, statsData] = await Promise.all([
        emailNotificationService.getSchedules(),
        emailNotificationService.getLogs(),
        emailScheduler.getSchedulerStatus(),
        emailNotificationService.getEmailStats()
      ]);

      setSchedules(schedulesData);
      setLogs(logsData.slice(0, 20)); // Show last 20 logs
      setSchedulerStatus(statusData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const toggleGlobalAutomation = async (enabled: boolean) => {
    try {
      setIsLoading(true);
      
      const updatedConfig = { ...config, isGloballyEnabled: enabled };
      setConfig(updatedConfig);

      if (enabled) {
        await emailScheduler.start();
        toast.success('Automatización global activada');
      } else {
        emailScheduler.stop();
        toast.success('Automatización global desactivada');
      }
      
      await loadData();
    } catch (error) {
      console.error('Failed to toggle automation:', error);
      toast.error('Error al cambiar automatización');
    } finally {
      setIsLoading(false);
    }
  };

  const runQuickSetup = async () => {
    try {
      setIsLoading(true);

      if (!quickSetup.companyEmail && !quickSetup.managerEmail) {
        toast.error('Ingresa al menos un email para continuar');
        return;
      }

      const recipients = [
        quickSetup.companyEmail,
        quickSetup.managerEmail
      ].filter(email => email && email.includes('@')).map(email => ({
        email,
        name: email.split('@')[0],
        role: 'manager',
        companyId: 'default',
        preferences: {
          frequency: quickSetup.reportType,
          reportTypes: ['performance', 'expenses'],
          language: 'es' as const
        }
      }));

      if (recipients.length === 0) {
        toast.error('Ingresa emails válidos');
        return;
      }

      const [hour, minute] = quickSetup.sendTime.split(':');

      const schedule = {
        id: `quick-setup-${Date.now()}`,
        name: `Reporte ${quickSetup.reportType === 'weekly' ? 'Semanal' : 'Mensual'} Automático`,
        templateId: quickSetup.reportType === 'weekly' ? 'weekly-performance-report' : 'monthly-summary-report',
        recipients,
        schedule: {
          frequency: quickSetup.reportType,
          dayOfWeek: quickSetup.reportType === 'weekly' ? 1 : undefined, // Monday
          dayOfMonth: quickSetup.reportType === 'monthly' ? 1 : undefined, // 1st of month
          hour: parseInt(hour)
        },
        isActive: true
      };

      await emailNotificationService.saveSchedule(schedule);
      
      // Update config to enable automation
      setConfig(prev => ({ ...prev, isGloballyEnabled: true }));
      
      if (!schedulerStatus.isRunning) {
        await emailScheduler.start();
      }

      toast.success('Configuración rápida completada exitosamente');
      setShowQuickSetup(false);
      await loadData();

    } catch (error) {
      console.error('Quick setup failed:', error);
      toast.error('Error en configuración rápida');
    } finally {
      setIsLoading(false);
    }
  };

  const sendTestEmail = async (scheduleId: string) => {
    try {
      setIsLoading(true);
      const schedule = schedules.find(s => s.id === scheduleId);
      if (!schedule || schedule.recipients.length === 0) {
        toast.error('No hay destinatarios configurados');
        return;
      }

      const firstRecipient = schedule.recipients[0].email;
      const success = await emailNotificationService.testEmailSending(firstRecipient, schedule.templateId);
      
      if (success) {
        toast.success(`Email de prueba enviado a ${firstRecipient}`);
        await loadData();
      } else {
        toast.error('Error al enviar email de prueba');
      }
    } catch (error) {
      console.error('Test email failed:', error);
      toast.error('Error al enviar email de prueba');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSchedule = async (scheduleId: string, isActive: boolean) => {
    try {
      const schedule = schedules.find(s => s.id === scheduleId);
      if (!schedule) return;

      schedule.isActive = isActive;
      await emailNotificationService.saveSchedule(schedule);
      
      toast.success(`Programación ${isActive ? 'activada' : 'desactivada'}`);
      await loadData();
    } catch (error) {
      console.error('Failed to toggle schedule:', error);
      toast.error('Error al cambiar programación');
    }
  };

  const forceRunSchedule = async (scheduleId: string) => {
    try {
      setIsLoading(true);
      await emailScheduler.forceCheck();
      toast.success('Verificación forzada ejecutada');
      await loadData();
    } catch (error) {
      console.error('Force run failed:', error);
      toast.error('Error al ejecutar verificación');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteSchedule = async (scheduleId: string) => {
    try {
      await emailNotificationService.deleteSchedule(scheduleId);
      toast.success('Programación eliminada');
      await loadData();
    } catch (error) {
      console.error('Failed to delete schedule:', error);
      toast.error('Error al eliminar programación');
    }
  };

  const getSuccessRate = () => {
    if (stats.totalSent === 0) return 0;
    return Math.round(stats.successRate || 0);
  };

  const getNextScheduledTime = (schedule: any) => {
    if (!schedule.nextScheduled) return 'No programado';
    
    const next = new Date(schedule.nextScheduled);
    const now = new Date();
    const diffMs = next.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `En ${diffDays} día${diffDays > 1 ? 's' : ''}`;
    } else if (diffHours > 0) {
      return `En ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
    } else if (diffMs > 0) {
      return 'Próximamente';
    } else {
      return 'Atrasado';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">Centro de Automatización de Emails</h2>
          <p className="text-muted-foreground">Gestión centralizada de reportes automatizados</p>
        </div>
        <div className="flex items-center space-x-4">
          <Badge variant={config.isGloballyEnabled ? 'default' : 'secondary'} className="text-sm">
            <Globe className="w-4 h-4 mr-2" />
            {config.isGloballyEnabled ? 'Activo' : 'Inactivo'}
          </Badge>
          <Dialog open={showQuickSetup} onOpenChange={setShowQuickSetup}>
            <DialogTrigger asChild>
              <Button>
                <Zap className="w-4 h-4 mr-2" />
                Configuración Rápida
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Configuración Rápida de Reportes</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Email de la Empresa</Label>
                  <Input
                    type="email"
                    placeholder="admin@empresa.com"
                    value={quickSetup.companyEmail}
                    onChange={(e) => setQuickSetup(prev => ({ ...prev, companyEmail: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email del Manager</Label>
                  <Input
                    type="email"
                    placeholder="manager@empresa.com"
                    value={quickSetup.managerEmail}
                    onChange={(e) => setQuickSetup(prev => ({ ...prev, managerEmail: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Frecuencia</Label>
                    <Select
                      value={quickSetup.reportType}
                      onValueChange={(value: 'weekly' | 'monthly') => 
                        setQuickSetup(prev => ({ ...prev, reportType: value }))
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
                  <div className="space-y-2">
                    <Label>Hora de Envío</Label>
                    <Input
                      type="time"
                      value={quickSetup.sendTime}
                      onChange={(e) => setQuickSetup(prev => ({ ...prev, sendTime: e.target.value }))}
                    />
                  </div>
                </div>
                <Button onClick={runQuickSetup} disabled={isLoading} className="w-full">
                  <Target className="w-4 h-4 mr-2" />
                  {isLoading ? 'Configurando...' : 'Configurar Automáticamente'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Switch
            checked={config.isGloballyEnabled}
            onCheckedChange={toggleGlobalAutomation}
            disabled={isLoading}
          />
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Programaciones</p>
                <p className="text-2xl font-bold">{schedules.length}</p>
                <p className="text-xs text-muted-foreground">
                  {schedulerStatus.activeSchedules || 0} activas
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Mail className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm font-medium">Emails Enviados</p>
                <p className="text-2xl font-bold">{stats.totalSent || 0}</p>
                <p className="text-xs text-muted-foreground">
                  {stats.lastWeekSent || 0} esta semana
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Tasa de Éxito</p>
                <p className="text-2xl font-bold">{getSuccessRate()}%</p>
                <p className="text-xs text-muted-foreground">
                  últimos 30 días
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-orange-500" />
              <div>
                <p className="text-sm font-medium">Estado del Servicio</p>
                <p className="text-lg font-bold">
                  {schedulerStatus.isRunning ? 'Ejecutándose' : 'Detenido'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {schedulerStatus.isRunning ? 'Activo' : 'Inactivo'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-red-500" />
              <div>
                <p className="text-sm font-medium">Próxima Verificación</p>
                <p className="text-sm font-bold">
                  {schedulerStatus.nextCheck 
                    ? new Date(schedulerStatus.nextCheck).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
                    : 'N/A'
                  }
                </p>
                <p className="text-xs text-muted-foreground">
                  automática
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="schedules" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="schedules">Programaciones</TabsTrigger>
          <TabsTrigger value="logs">Historial</TabsTrigger>
          <TabsTrigger value="settings">Configuración</TabsTrigger>
          <TabsTrigger value="control">Control</TabsTrigger>
        </TabsList>

        <TabsContent value="schedules" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Programaciones de Email</h3>
            <Button size="sm" onClick={() => loadData()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Actualizar
            </Button>
          </div>
          
          {schedules.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Calendar className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No hay programaciones</h3>
                <p className="text-muted-foreground mb-4">
                  Usa la configuración rápida para crear tu primera programación automática
                </p>
                <Button onClick={() => setShowQuickSetup(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Crear Primera Programación
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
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
                        <div className="text-sm text-muted-foreground space-y-1">
                          <p>
                            <strong>Frecuencia:</strong> {schedule.schedule.frequency === 'weekly' ? 'Semanal' : 'Mensual'}
                            {schedule.schedule.frequency === 'weekly' && ` (${['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][schedule.schedule.dayOfWeek || 0]})`}
                            {schedule.schedule.frequency === 'monthly' && ` (día ${schedule.schedule.dayOfMonth || 1})`}
                            {' '}a las {schedule.schedule.hour}:00
                          </p>
                          <p><strong>Destinatarios:</strong> {schedule.recipients.length}</p>
                          <p><strong>Próximo envío:</strong> {getNextScheduledTime(schedule)}</p>
                          {schedule.lastSent && (
                            <p><strong>Último envío:</strong> {new Date(schedule.lastSent).toLocaleDateString('es-MX')}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => sendTestEmail(schedule.id)}
                          disabled={isLoading}
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                        <Switch
                          checked={schedule.isActive}
                          onCheckedChange={(checked) => toggleSchedule(schedule.id, checked)}
                        />
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteSchedule(schedule.id)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <h3 className="text-lg font-semibold">Historial de Envíos</h3>
          
          {logs.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Mail className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Sin historial de envíos</h3>
                <p className="text-muted-foreground">
                  Los emails enviados aparecerán aquí una vez que se ejecuten las programaciones
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="space-y-0">
                  {logs.map((log, index) => (
                    <div key={log.id} className={`p-4 ${index < logs.length - 1 ? 'border-b' : ''}`}>
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            {log.status === 'sent' ? (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            ) : log.status === 'failed' ? (
                              <AlertTriangle className="w-4 h-4 text-red-500" />
                            ) : (
                              <Clock className="w-4 h-4 text-yellow-500" />
                            )}
                            <span className="font-medium">{log.subject}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Para: {log.recipient}
                          </p>
                          {log.error && (
                            <p className="text-sm text-red-600">
                              Error: {log.error}
                            </p>
                          )}
                        </div>
                        <div className="text-right text-sm text-muted-foreground">
                          <p>{new Date(log.sentAt).toLocaleDateString('es-MX')}</p>
                          <p>{new Date(log.sentAt).toLocaleTimeString('es-MX')}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <h3 className="text-lg font-semibold">Configuración Global</h3>
          
          <Card>
            <CardHeader>
              <CardTitle>Preferencias de Automatización</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Inicio Automático</Label>
                  <p className="text-sm text-muted-foreground">
                    Iniciar el servicio automáticamente al cargar la aplicación
                  </p>
                </div>
                <Switch
                  checked={config.autoStart}
                  onCheckedChange={(checked) => setConfig(prev => ({ ...prev, autoStart: checked }))}
                />
              </div>
              
              <Separator />
              
              <div className="space-y-3">
                <Label>Notificaciones del Sistema</Label>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Notificar envíos exitosos</span>
                    <Switch
                      checked={config.notifications.onSuccess}
                      onCheckedChange={(checked) => 
                        setConfig(prev => ({ 
                          ...prev, 
                          notifications: { ...prev.notifications, onSuccess: checked } 
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Notificar errores de envío</span>
                    <Switch
                      checked={config.notifications.onFailure}
                      onCheckedChange={(checked) => 
                        setConfig(prev => ({ 
                          ...prev, 
                          notifications: { ...prev.notifications, onFailure: checked } 
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Reportes de resumen</span>
                    <Switch
                      checked={config.notifications.summaryReports}
                      onCheckedChange={(checked) => 
                        setConfig(prev => ({ 
                          ...prev, 
                          notifications: { ...prev.notifications, summaryReports: checked } 
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="control" className="space-y-4">
          <h3 className="text-lg font-semibold">Control del Servicio</h3>
          
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Button
                  variant={schedulerStatus.isRunning ? "secondary" : "default"}
                  onClick={() => schedulerStatus.isRunning ? emailScheduler.stop() : emailScheduler.start()}
                  disabled={isLoading}
                >
                  {schedulerStatus.isRunning ? (
                    <>
                      <Pause className="w-4 h-4 mr-2" />
                      Detener Servicio
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Iniciar Servicio
                    </>
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => forceRunSchedule('')}
                  disabled={isLoading || !schedulerStatus.isRunning}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Verificar Ahora
                </Button>
                
                <Button
                  variant="outline"
                  onClick={loadData}
                  disabled={isLoading}
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Actualizar Estado
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Estado del Sistema</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Estado del Scheduler:</span>
                    <span className={`ml-2 ${schedulerStatus.isRunning ? 'text-green-600' : 'text-red-600'}`}>
                      {schedulerStatus.isRunning ? 'Ejecutándose' : 'Detenido'}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium">Programaciones Activas:</span>
                    <span className="ml-2">{schedulerStatus.activeSchedules || 0}</span>
                  </div>
                  <div>
                    <span className="font-medium">Próxima Verificación:</span>
                    <span className="ml-2">
                      {schedulerStatus.nextCheck 
                        ? new Date(schedulerStatus.nextCheck).toLocaleTimeString('es-MX')
                        : 'N/A'
                      }
                    </span>
                  </div>
                  <div>
                    <span className="font-medium">Emails Enviados (total):</span>
                    <span className="ml-2">{stats.totalSent || 0}</span>
                  </div>
                </div>
                
                {stats.successRate !== undefined && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Tasa de Éxito</span>
                      <span>{getSuccessRate()}%</span>
                    </div>
                    <Progress value={getSuccessRate()} className="w-full" />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}