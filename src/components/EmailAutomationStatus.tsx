import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Mail, 
  CheckCircle, 
  Clock, 
  Calendar, 
  TrendingUp, 
  AlertCircle,
  Settings,
  Play,
  Pause,
  Send
} from '@phosphor-icons/react';
import { emailAutomationManager } from '@/utils/email-automation-manager';
import { toast } from 'sonner';

interface SystemStatus {
  isInitialized: boolean;
  isRunning: boolean;
  activeSchedules: number;
  totalRecipients: number;
  lastWeekSent: number;
  successRate: number;
  nextScheduledRun?: Date;
}

export function EmailAutomationStatus() {
  const [status, setStatus] = useState<SystemStatus>({
    isInitialized: false,
    isRunning: false,
    activeSchedules: 0,
    totalRecipients: 0,
    lastWeekSent: 0,
    successRate: 0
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
      const systemStatus = await emailAutomationManager.getSystemStatus();
      setStatus(systemStatus);
    } catch (error) {
      console.error('Failed to load email automation status:', error);
    }
  };

  const toggleAutomation = async () => {
    try {
      setIsLoading(true);
      
      if (status.isRunning) {
        await emailAutomationManager.stopAutomation();
        toast.success('Automatización de emails desactivada');
      } else {
        await emailAutomationManager.startAutomation();
        toast.success('Automatización de emails activada');
      }
      
      await loadStatus();
    } catch (error) {
      console.error('Failed to toggle automation:', error);
      toast.error('Error al cambiar automatización');
    } finally {
      setIsLoading(false);
    }
  };

  const sendQuickTest = async () => {
    try {
      setIsLoading(true);
      const success = await emailAutomationManager.sendTestReport('test@ejemplo.com');
      
      if (success) {
        toast.success('Email de prueba enviado exitosamente');
      } else {
        toast.error('Error al enviar email de prueba');
      }
      
      await loadStatus();
    } catch (error) {
      console.error('Test email failed:', error);
      toast.error('Error al enviar email de prueba');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = () => {
    if (!status.isInitialized) return 'bg-gray-500';
    if (!status.isRunning) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getStatusText = () => {
    if (!status.isInitialized) return 'Inicializando';
    if (!status.isRunning) return 'Detenido';
    return 'Activo';
  };

  const formatNextRun = () => {
    if (!status.nextScheduledRun) return 'No programado';
    
    const now = new Date();
    const next = new Date(status.nextScheduledRun);
    const diffHours = Math.floor((next.getTime() - now.getTime()) / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `En ${diffDays} día${diffDays > 1 ? 's' : ''}`;
    } else if (diffHours > 0) {
      return `En ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
    } else {
      return 'Próximamente';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center space-x-2">
            <Mail className="w-5 h-5" />
            <span>Automatización de Emails</span>
          </CardTitle>
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${getStatusColor()}`} />
            <Badge variant={status.isRunning ? 'default' : 'secondary'}>
              {getStatusText()}
            </Badge>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Status Overview */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium">Programaciones</span>
            </div>
            <p className="text-2xl font-bold">{status.activeSchedules}</p>
            <p className="text-xs text-muted-foreground">activas</p>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium">Enviados</span>
            </div>
            <p className="text-2xl font-bold">{status.lastWeekSent}</p>
            <p className="text-xs text-muted-foreground">esta semana</p>
          </div>
        </div>

        <Separator />

        {/* Success Rate */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-purple-500" />
              <span className="text-sm font-medium">Tasa de Éxito</span>
            </div>
            <span className="text-sm font-bold">{status.successRate}%</span>
          </div>
          <Progress value={status.successRate} className="w-full" />
        </div>

        <Separator />

        {/* Next Run Info */}
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-orange-500" />
            <span className="text-sm font-medium">Próximo Envío</span>
          </div>
          <p className="text-sm text-muted-foreground">{formatNextRun()}</p>
        </div>

        <Separator />

        {/* Control Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            size="sm"
            variant={status.isRunning ? "secondary" : "default"}
            onClick={toggleAutomation}
            disabled={isLoading || !status.isInitialized}
          >
            {status.isRunning ? (
              <>
                <Pause className="w-4 h-4 mr-2" />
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
            size="sm"
            variant="outline"
            onClick={sendQuickTest}
            disabled={isLoading}
          >
            <Send className="w-4 h-4 mr-2" />
            Prueba
          </Button>
        </div>

        {/* Warning for inactive state */}
        {status.isInitialized && !status.isRunning && (
          <div className="flex items-start space-x-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-yellow-800">Automatización Inactiva</p>
              <p className="text-yellow-700">
                Los reportes no se enviarán automáticamente hasta que actives el servicio.
              </p>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        {status.totalRecipients > 0 && (
          <div className="text-center pt-2 border-t">
            <p className="text-xs text-muted-foreground">
              {status.totalRecipients} destinatario{status.totalRecipients > 1 ? 's' : ''} configurado{status.totalRecipients > 1 ? 's' : ''}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}