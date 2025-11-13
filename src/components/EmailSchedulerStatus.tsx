import React, { useState, useEffect } from 'react';
import emailScheduler from '@/utils/email-scheduler-service';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Clock, Mail, Play, Square, RefreshCw } from '@phosphor-icons/react';
import { toast } from 'sonner';

interface SchedulerStatus {
  isRunning: boolean;
  nextCheck: Date | null;
  activeSchedules: number;
  lastCheck: Date | null;
}

export function EmailSchedulerStatus() {
  const [status, setStatus] = useState<SchedulerStatus>({
    isRunning: false,
    nextCheck: null,
    activeSchedules: 0,
    lastCheck: null
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadStatus();
    
    // Refresh status every 30 seconds
    const interval = setInterval(loadStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadStatus = async () => {
    try {
      const schedulerStatus = await emailScheduler.getSchedulerStatus();
      setStatus(schedulerStatus);
    } catch (error) {
      console.error('Failed to load scheduler status:', error);
    }
  };

  const handleStartStop = async () => {
    try {
      setIsLoading(true);
      
      if (status.isRunning) {
        emailScheduler.stop();
        toast.success('Programador de emails detenido');
      } else {
        await emailScheduler.start();
        toast.success('Programador de emails iniciado');
      }
      
      await loadStatus();
    } catch (error) {
      console.error('Failed to start/stop scheduler:', error);
      toast.error('Error al cambiar estado del programador');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForceCheck = async () => {
    try {
      setIsLoading(true);
      await emailScheduler.forceCheck();
      toast.success('Verificación forzada completada');
      await loadStatus();
    } catch (error) {
      console.error('Failed to force check:', error);
      toast.error('Error al forzar verificación');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Mail className="w-5 h-5" />
            <span>Estado del Programador de Emails</span>
          </div>
          <Badge variant={status.isRunning ? 'default' : 'secondary'}>
            {status.isRunning ? 'Activo' : 'Inactivo'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center space-x-2">
            <CheckCircle className={`w-4 h-4 ${status.isRunning ? 'text-green-500' : 'text-gray-400'}`} />
            <div>
              <p className="text-sm font-medium">Estado</p>
              <p className="text-xs text-muted-foreground">
                {status.isRunning ? 'Ejecutándose' : 'Detenido'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Mail className="w-4 h-4 text-blue-500" />
            <div>
              <p className="text-sm font-medium">Programaciones Activas</p>
              <p className="text-xs text-muted-foreground">
                {status.activeSchedules} configuradas
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-purple-500" />
            <div>
              <p className="text-sm font-medium">Próxima Verificación</p>
              <p className="text-xs text-muted-foreground">
                {status.nextCheck 
                  ? new Date(status.nextCheck).toLocaleTimeString('es-MX', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })
                  : 'No programada'
                }
              </p>
            </div>
          </div>
        </div>

        <div className="flex space-x-2">
          <Button
            onClick={handleStartStop}
            disabled={isLoading}
            variant={status.isRunning ? 'destructive' : 'default'}
            size="sm"
          >
            {status.isRunning ? (
              <>
                <Square className="w-4 h-4 mr-2" />
                Detener
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Iniciar
              </>
            )}
          </Button>

          <Button
            onClick={handleForceCheck}
            disabled={isLoading || !status.isRunning}
            variant="outline"
            size="sm"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Verificar Ahora
          </Button>

          <Button
            onClick={loadStatus}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Actualizar Estado
          </Button>
        </div>

        {status.lastCheck && (
          <div className="text-xs text-muted-foreground">
            Última verificación: {new Date(status.lastCheck).toLocaleString('es-MX')}
          </div>
        )}
      </CardContent>
    </Card>
  );
}