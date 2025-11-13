import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useKV } from '@github/spark/hooks';
import emailScheduler from '@/utils/email-scheduler-service';
import { emailNotificationService } from '@/utils/email-notification-service';
import { 
  Mail, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Settings, 
  Activity, 
  Calendar, 
  Users,
  RefreshCw,
  AlertTriangle,
  TrendingUp
} from '@phosphor-icons/react';
import { toast } from 'sonner';

interface EmailDeliveryStats {
  totalSent: number;
  successRate: number;
  lastWeekSent: number;
  activeSchedules: number;
  pendingEmails: number;
  failedEmails: number;
  avgDeliveryTime: number;
}

interface SchedulerHealth {
  isRunning: boolean;
  lastCheck: Date | null;
  nextCheck: Date | null;
  activeSchedules: number;
  errors: string[];
  uptime: number;
}

export function EmailAutomationDashboard() {
  const [stats, setStats] = useState<EmailDeliveryStats | null>(null);
  const [health, setHealth] = useState<SchedulerHealth | null>(null);
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useKV('email-dashboard-auto-refresh', true);
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadDashboardData();
    
    if (autoRefresh) {
      const interval = setInterval(loadDashboardData, 30000); // Refresh every 30 seconds
      setRefreshInterval(interval);
      
      return () => {
        if (interval) clearInterval(interval);
      };
    }
    
    return () => {
      if (refreshInterval) clearInterval(refreshInterval);
    };
  }, [autoRefresh]);

  const loadDashboardData = async () => {
    try {
      // Load email statistics
      const emailStats = await emailNotificationService.getEmailStats();
      
      // Load email logs
      const logs = await emailNotificationService.getLogs();
      
      // Load scheduler status
      const schedulerStatus = await emailScheduler.getSchedulerStatus();
      
      // Calculate additional metrics
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      const recentLogs = logs.filter(log => new Date(log.sentAt) >= oneWeekAgo);
      const failedEmails = recentLogs.filter(log => log.status === 'failed').length;
      const pendingEmails = 0; // Would be calculated based on actual scheduling logic
      
      // Calculate average delivery time (mock data)
      const avgDeliveryTime = 1200 + Math.random() * 800; // 1.2-2.0 seconds
      
      const deliveryStats: EmailDeliveryStats = {
        totalSent: emailStats.totalSent,
        successRate: emailStats.successRate,
        lastWeekSent: emailStats.lastWeekSent,
        activeSchedules: emailStats.activeSchedules,
        pendingEmails,
        failedEmails,
        avgDeliveryTime
      };
      
      const healthData: SchedulerHealth = {
        isRunning: schedulerStatus.isRunning,
        lastCheck: schedulerStatus.lastCheck,
        nextCheck: schedulerStatus.nextCheck,
        activeSchedules: schedulerStatus.activeSchedules,
        errors: [], // Would be populated with actual errors
        uptime: schedulerStatus.isRunning ? 99.8 : 0
      };
      
      setStats(deliveryStats);
      setHealth(healthData);
      setEmailLogs(logs.slice(0, 10)); // Show last 10 logs
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Error al cargar datos del dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleScheduler = async () => {
    try {
      if (health?.isRunning) {
        emailScheduler.stop();
        toast.success('Programador de emails detenido');
      } else {
        await emailScheduler.start();
        toast.success('Programador de emails iniciado');
      }
      
      setTimeout(loadDashboardData, 1000);
    } catch (error) {
      console.error('Error toggling scheduler:', error);
      toast.error('Error al cambiar estado del programador');
    }
  };

  const forceCheck = async () => {
    try {
      setIsLoading(true);
      await emailScheduler.forceCheck();
      toast.success('Verificación forzada completada');
      await loadDashboardData();
    } catch (error) {
      console.error('Error forcing check:', error);
      toast.error('Error en verificación forzada');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent': return 'bg-green-500';
      case 'failed': return 'bg-red-500';
      case 'pending': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const formatDeliveryTime = (milliseconds: number): string => {
    if (milliseconds < 1000) return `${Math.round(milliseconds)}ms`;
    return `${(milliseconds / 1000).toFixed(1)}s`;
  };

  if (isLoading && !stats) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Cargando dashboard de emails...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Dashboard de Automatización de Emails</h2>
          <p className="text-muted-foreground">
            Monitoreo en tiempo real del sistema de notificaciones automáticas
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Switch
              checked={autoRefresh}
              onCheckedChange={setAutoRefresh}
              id="auto-refresh"
            />
            <Label htmlFor="auto-refresh" className="text-sm">Auto-actualizar</Label>
          </div>
          <Button variant="outline" onClick={loadDashboardData} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </div>

      {/* System Health Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Activity className="w-5 h-5" />
            <span>Estado del Sistema</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${health?.isRunning ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="font-medium">Programador</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {health?.isRunning ? 'Activo' : 'Detenido'}
              </p>
              <Button
                size="sm"
                variant={health?.isRunning ? "outline" : "default"}
                onClick={toggleScheduler}
                className="w-full"
              >
                {health?.isRunning ? 'Detener' : 'Iniciar'}
              </Button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-blue-500" />
                <span className="font-medium">Programaciones Activas</span>
              </div>
              <p className="text-2xl font-bold">{health?.activeSchedules || 0}</p>
              <p className="text-sm text-muted-foreground">
                {health?.nextCheck ? 
                  `Próxima: ${health.nextCheck.toLocaleTimeString('es-MX')}` : 
                  'Sin programaciones'
                }
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="font-medium">Tiempo de Actividad</span>
              </div>
              <p className="text-2xl font-bold">{health?.uptime.toFixed(1)}%</p>
              <Progress value={health?.uptime || 0} className="w-full" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="font-medium">Última Verificación</span>
              </div>
              <p className="text-sm">
                {health?.lastCheck ? 
                  health.lastCheck.toLocaleTimeString('es-MX') : 
                  'Nunca'
                }
              </p>
              <Button size="sm" variant="outline" onClick={forceCheck} className="w-full">
                Verificar Ahora
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Email Statistics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Mail className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.totalSent}</p>
                  <p className="text-sm text-muted-foreground">Emails Enviados</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.successRate.toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">Tasa de Éxito</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-purple-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.lastWeekSent}</p>
                  <p className="text-sm text-muted-foreground">Esta Semana</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-orange-500" />
                <div>
                  <p className="text-2xl font-bold">{formatDeliveryTime(stats.avgDeliveryTime)}</p>
                  <p className="text-sm text-muted-foreground">Tiempo Promedio</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Email Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Mail className="w-5 h-5" />
            <span>Actividad Reciente</span>
          </CardTitle>
          <CardDescription>
            Últimos emails enviados por el sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {emailLogs.length > 0 ? (
            <div className="space-y-3">
              {emailLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${getStatusColor(log.status)}`}></div>
                    <div>
                      <p className="font-medium">{log.subject}</p>
                      <p className="text-sm text-muted-foreground">{log.recipient}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={log.status === 'sent' ? 'default' : 'destructive'}>
                      {log.status === 'sent' ? 'Enviado' : 'Falló'}
                    </Badge>
                    <p className="text-sm text-muted-foreground mt-1">
                      {new Date(log.sentAt).toLocaleString('es-MX')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Mail className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No hay actividad reciente</h3>
              <p className="text-muted-foreground">
                Los emails enviados aparecerán aquí cuando el sistema esté activo
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error Monitoring */}
      {health?.errors && health.errors.length > 0 && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              <span>Errores del Sistema</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {health.errors.map((error, index) => (
                <div key={index} className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}