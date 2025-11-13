import React, { useState, useEffect } from 'react';
import { useKV } from '@github/spark/hooks';
import { emailNotificationService } from '@/utils/email-notification-service';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, CheckCircle, Clock, Mail, Send, Settings, Users, Calendar, BarChart3, TrendingUp, AlertTriangle } from '@phosphor-icons/react';
import { toast } from 'sonner';

interface EmailQuickSetup {
  reportType: 'weekly' | 'monthly';
  recipients: string[];
  frequency: 'weekly' | 'monthly';
  enabled: boolean;
}

interface DeliveryStatus {
  total: number;
  sent: number;
  failed: number;
  pending: number;
}

export function AutomatedEmailNotifications() {
  const [quickSetup, setQuickSetup] = useKV<EmailQuickSetup>('email-quick-setup', {
    reportType: 'weekly',
    recipients: [],
    frequency: 'weekly',
    enabled: false
  });
  
  const [isInitialized, setIsInitialized] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatus>({
    total: 0,
    sent: 0,
    failed: 0,
    pending: 0
  });
  const [newRecipient, setNewRecipient] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    initializeEmailService();
  }, []);

  useEffect(() => {
    if (isInitialized) {
      loadDeliveryStatus();
      // Refresh status every 30 seconds
      const interval = setInterval(loadDeliveryStatus, 30000);
      return () => clearInterval(interval);
    }
  }, [isInitialized]);

  const initializeEmailService = async () => {
    try {
      await emailNotificationService.initialize();
      setIsInitialized(true);
      
      // Auto-setup weekly report if not configured
      if (!quickSetup.enabled && quickSetup.recipients.length === 0) {
        await setupDefaultWeeklyReport();
      }
      
      toast.success('Servicio de email inicializado');
    } catch (error) {
      console.error('Failed to initialize email service:', error);
      toast.error('Error al inicializar servicio de email');
    }
  };

  const setupDefaultWeeklyReport = async () => {
    try {
      // Create a default weekly schedule if none exists
      const schedules = await emailNotificationService.getSchedules();
      
      if (schedules.length === 0) {
        const defaultSchedule = {
          id: `auto-weekly-${Date.now()}`,
          name: 'Reporte Semanal Automático',
          templateId: 'weekly-performance-report',
          recipients: [],
          schedule: {
            frequency: 'weekly' as const,
            dayOfWeek: 1, // Monday
            hour: 9
          },
          isActive: false
        };
        
        await emailNotificationService.saveSchedule(defaultSchedule);
        toast.info('Programación semanal predeterminada creada');
      }
    } catch (error) {
      console.error('Failed to setup default report:', error);
    }
  };

  const loadDeliveryStatus = async () => {
    try {
      const logs = await emailNotificationService.getLogs();
      const last24Hours = new Date();
      last24Hours.setDate(last24Hours.getDate() - 1);
      
      const recentLogs = logs.filter(log => new Date(log.sentAt) >= last24Hours);
      
      setDeliveryStatus({
        total: recentLogs.length,
        sent: recentLogs.filter(log => log.status === 'sent').length,
        failed: recentLogs.filter(log => log.status === 'failed').length,
        pending: recentLogs.filter(log => log.status === 'pending').length
      });
    } catch (error) {
      console.error('Failed to load delivery status:', error);
    }
  };

  const addRecipient = async () => {
    if (!newRecipient || !newRecipient.includes('@')) {
      toast.error('Por favor ingresa un email válido');
      return;
    }

    if (quickSetup.recipients.includes(newRecipient)) {
      toast.error('Este email ya está en la lista');
      return;
    }

    const updatedSetup = {
      ...quickSetup,
      recipients: [...quickSetup.recipients, newRecipient]
    };
    
    setQuickSetup(updatedSetup);
    setNewRecipient('');
    toast.success('Destinatario agregado');
  };

  const removeRecipient = async (email: string) => {
    const updatedSetup = {
      ...quickSetup,
      recipients: quickSetup.recipients.filter(r => r !== email)
    };
    
    setQuickSetup(updatedSetup);
    toast.success('Destinatario eliminado');
  };

  const toggleEmailService = async (enabled: boolean) => {
    try {
      setIsLoading(true);
      
      const updatedSetup = { ...quickSetup, enabled };
      setQuickSetup(updatedSetup);

      if (enabled && quickSetup.recipients.length > 0) {
        // Create or update the automated schedule
        await createAutomatedSchedule(updatedSetup);
        toast.success('Reportes automatizados activados');
      } else if (!enabled) {
        await disableAutomatedSchedule();
        toast.success('Reportes automatizados desactivados');
      } else {
        toast.error('Agrega al menos un destinatario antes de activar');
        setQuickSetup(prev => ({ ...prev, enabled: false }));
      }
    } catch (error) {
      console.error('Failed to toggle email service:', error);
      toast.error('Error al cambiar configuración');
    } finally {
      setIsLoading(false);
    }
  };

  const createAutomatedSchedule = async (setup: EmailQuickSetup) => {
    const schedules = await emailNotificationService.getSchedules();
    const existingSchedule = schedules.find(s => s.name === 'Reporte Semanal Automático');

    const recipients = setup.recipients.map(email => ({
      email,
      name: email.split('@')[0],
      role: 'user',
      companyId: 'default',
      preferences: {
        frequency: setup.frequency,
        reportTypes: [setup.reportType],
        language: 'es' as const
      }
    }));

    const scheduleData = {
      id: existingSchedule?.id || `auto-${setup.reportType}-${Date.now()}`,
      name: 'Reporte Semanal Automático',
      templateId: setup.reportType === 'weekly' ? 'weekly-performance-report' : 'monthly-summary-report',
      recipients,
      schedule: {
        frequency: setup.frequency,
        dayOfWeek: setup.frequency === 'weekly' ? 1 : undefined, // Monday
        dayOfMonth: setup.frequency === 'monthly' ? 1 : undefined, // 1st of month
        hour: 9
      },
      isActive: true
    };

    await emailNotificationService.saveSchedule(scheduleData);
  };

  const disableAutomatedSchedule = async () => {
    const schedules = await emailNotificationService.getSchedules();
    const autoSchedule = schedules.find(s => s.name === 'Reporte Semanal Automático');
    
    if (autoSchedule) {
      await emailNotificationService.saveSchedule({
        ...autoSchedule,
        isActive: false
      });
    }
  };

  const sendTestReport = async () => {
    if (!testEmail) {
      toast.error('Por favor ingresa un email para la prueba');
      return;
    }

    try {
      setIsLoading(true);
      const templateId = quickSetup.reportType === 'weekly' ? 'weekly-performance-report' : 'monthly-summary-report';
      const success = await emailNotificationService.testEmailSending(testEmail, templateId);
      
      if (success) {
        toast.success(`Reporte de prueba enviado a ${testEmail}`);
        await loadDeliveryStatus();
      } else {
        toast.error('Error al enviar reporte de prueba');
      }
    } catch (error) {
      console.error('Test report failed:', error);
      toast.error('Error al enviar reporte de prueba');
    } finally {
      setIsLoading(false);
    }
  };

  const getDeliverySuccessRate = () => {
    if (deliveryStatus.total === 0) return 0;
    return Math.round((deliveryStatus.sent / deliveryStatus.total) * 100);
  };

  if (!isInitialized) {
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
          <h2 className="text-2xl font-bold">Notificaciones Automatizadas</h2>
          <p className="text-muted-foreground">Configuración rápida de reportes semanales por email</p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={quickSetup.enabled ? 'default' : 'secondary'}>
            {quickSetup.enabled ? 'Activo' : 'Inactivo'}
          </Badge>
          <Switch
            checked={quickSetup.enabled}
            onCheckedChange={toggleEmailService}
            disabled={isLoading}
          />
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Mail className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total (24h)</p>
                <p className="text-2xl font-bold">{deliveryStatus.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm font-medium">Enviados</p>
                <p className="text-2xl font-bold">{deliveryStatus.sent}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <div>
                <p className="text-sm font-medium">Fallos</p>
                <p className="text-2xl font-bold">{deliveryStatus.failed}</p>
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
                <p className="text-2xl font-bold">{getDeliverySuccessRate()}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delivery Status Progress */}
      {deliveryStatus.total > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5" />
              <span>Estado de Entrega (Últimas 24h)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Enviados Exitosamente</span>
                <span>{deliveryStatus.sent}/{deliveryStatus.total}</span>
              </div>
              <Progress value={getDeliverySuccessRate()} className="w-full" />
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-green-600">{deliveryStatus.sent}</p>
                <p className="text-xs text-muted-foreground">Enviados</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-600">{deliveryStatus.failed}</p>
                <p className="text-xs text-muted-foreground">Fallos</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-600">{deliveryStatus.pending}</p>
                <p className="text-xs text-muted-foreground">Pendientes</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="setup" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="setup">Configuración Rápida</TabsTrigger>
          <TabsTrigger value="recipients">Destinatarios</TabsTrigger>
          <TabsTrigger value="test">Pruebas</TabsTrigger>
        </TabsList>

        <TabsContent value="setup" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="w-5 h-5" />
                <span>Configuración de Reportes</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tipo de Reporte</Label>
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
                      <SelectItem value="weekly">Reporte Semanal</SelectItem>
                      <SelectItem value="monthly">Resumen Mensual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Frecuencia de Envío</Label>
                  <Select
                    value={quickSetup.frequency}
                    onValueChange={(value: 'weekly' | 'monthly') => 
                      setQuickSetup(prev => ({ ...prev, frequency: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Semanal (Lunes 9:00 AM)</SelectItem>
                      <SelectItem value="monthly">Mensual (1ro del mes 9:00 AM)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Información sobre el Envío</p>
                    <p className="text-sm text-muted-foreground">
                      Los reportes se enviarán automáticamente según la frecuencia seleccionada. 
                      Incluyen métricas de rendimiento, gastos totales, y estado del sistema.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recipients" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="w-5 h-5" />
                <span>Gestión de Destinatarios</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <div className="flex-1">
                  <Input
                    placeholder="email@ejemplo.com"
                    value={newRecipient}
                    onChange={(e) => setNewRecipient(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addRecipient()}
                  />
                </div>
                <Button onClick={addRecipient}>
                  Agregar
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Destinatarios Actuales ({quickSetup.recipients.length})</Label>
                {quickSetup.recipients.length === 0 ? (
                  <div className="text-center p-6 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No hay destinatarios configurados</p>
                    <p className="text-sm">Agrega emails para comenzar a enviar reportes</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {quickSetup.recipients.map((email) => (
                      <div key={email} className="flex justify-between items-center p-3 border rounded">
                        <div className="flex items-center space-x-2">
                          <Mail className="w-4 h-4 text-muted-foreground" />
                          <span>{email}</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeRecipient(email)}
                        >
                          Eliminar
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Send className="w-5 h-5" />
                <span>Envío de Prueba</span>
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

              <Button 
                onClick={sendTestReport} 
                disabled={isLoading || !testEmail}
                className="w-full"
              >
                <Send className="w-4 h-4 mr-2" />
                {isLoading ? 'Enviando...' : 'Enviar Reporte de Prueba'}
              </Button>

              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-yellow-800">Nota sobre las Pruebas</p>
                    <p className="text-sm text-yellow-700">
                      Los emails de prueba contienen datos simulados y se marcan con [TEST] en el asunto. 
                      Esto te permite verificar que el formato y contenido del reporte son correctos.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Next Scheduled Send */}
      {quickSetup.enabled && quickSetup.recipients.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-green-500" />
              <div>
                <p className="font-medium">Próximo Envío Programado</p>
                <p className="text-sm text-muted-foreground">
                  {quickSetup.frequency === 'weekly' 
                    ? 'Lunes a las 9:00 AM' 
                    : 'Primer día del mes a las 9:00 AM'
                  } - {quickSetup.recipients.length} destinatario(s)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}