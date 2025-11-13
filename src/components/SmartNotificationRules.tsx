import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useKV } from '@github/spark/hooks';
import { emailNotificationService } from '@/utils/email-notification-service';
import { Mail, Settings, Clock, Users, Plus, Trash, Bell } from '@phosphor-icons/react';
import { toast } from 'sonner';

interface NotificationRule {
  id: string;
  name: string;
  isEnabled: boolean;
  trigger: {
    type: 'schedule' | 'event' | 'threshold';
    condition: string;
    value?: number;
  };
  recipients: string[];
  template: string;
  frequency: 'immediate' | 'daily' | 'weekly' | 'monthly';
  lastTriggered?: Date;
  nextScheduled?: Date;
}

const TRIGGER_TYPES = [
  { value: 'schedule', label: 'Programado' },
  { value: 'event', label: 'Evento del Sistema' },
  { value: 'threshold', label: 'Umbral de Métrica' }
];

const FREQUENCY_OPTIONS = [
  { value: 'immediate', label: 'Inmediato' },
  { value: 'daily', label: 'Diario' },
  { value: 'weekly', label: 'Semanal' },
  { value: 'monthly', label: 'Mensual' }
];

const EVENT_CONDITIONS = [
  { value: 'system_error', label: 'Error del Sistema' },
  { value: 'high_response_time', label: 'Tiempo de Respuesta Alto' },
  { value: 'email_failure', label: 'Fallo de Email' },
  { value: 'user_login', label: 'Inicio de Sesión' },
  { value: 'expense_submitted', label: 'Gasto Enviado' },
  { value: 'report_generated', label: 'Reporte Generado' }
];

const THRESHOLD_CONDITIONS = [
  { value: 'error_rate', label: 'Tasa de Errores (%)' },
  { value: 'response_time', label: 'Tiempo de Respuesta (ms)' },
  { value: 'active_users', label: 'Usuarios Activos' },
  { value: 'daily_expenses', label: 'Gastos Diarios ($)' },
  { value: 'failed_emails', label: 'Emails Fallidos' }
];

export function SmartNotificationRules() {
  const [rules, setRules] = useKV<NotificationRule[]>('notification-rules', []);
  const [editingRule, setEditingRule] = useState<NotificationRule | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadTemplates();
    initializeDefaultRules();
  }, []);

  const loadTemplates = async () => {
    try {
      const loadedTemplates = await emailNotificationService.getTemplates();
      setTemplates(loadedTemplates);
    } catch (error) {
      console.error('Error loading templates:', error);
    }
  };

  const initializeDefaultRules = async () => {
    if (rules.length === 0) {
      const defaultRules: NotificationRule[] = [
        {
          id: 'weekly-report',
          name: 'Reporte Semanal Automático',
          isEnabled: true,
          trigger: {
            type: 'schedule',
            condition: 'weekly_monday_9am'
          },
          recipients: [],
          template: 'weekly-performance-report',
          frequency: 'weekly',
          nextScheduled: getNextMonday9AM()
        },
        {
          id: 'high-error-rate',
          name: 'Alerta de Alta Tasa de Errores',
          isEnabled: false,
          trigger: {
            type: 'threshold',
            condition: 'error_rate',
            value: 5
          },
          recipients: [],
          template: 'weekly-performance-report',
          frequency: 'immediate'
        },
        {
          id: 'system-failure',
          name: 'Notificación de Fallo del Sistema',
          isEnabled: false,
          trigger: {
            type: 'event',
            condition: 'system_error'
          },
          recipients: [],
          template: 'weekly-performance-report',
          frequency: 'immediate'
        }
      ];
      
      setRules(defaultRules);
    }
  };

  const getNextMonday9AM = (): Date => {
    const now = new Date();
    const nextMonday = new Date();
    const daysUntilMonday = (1 - now.getDay() + 7) % 7;
    nextMonday.setDate(now.getDate() + (daysUntilMonday === 0 ? 7 : daysUntilMonday));
    nextMonday.setHours(9, 0, 0, 0);
    
    if (nextMonday <= now) {
      nextMonday.setDate(nextMonday.getDate() + 7);
    }
    
    return nextMonday;
  };

  const createNewRule = () => {
    const newRule: NotificationRule = {
      id: `rule-${Date.now()}`,
      name: 'Nueva Regla de Notificación',
      isEnabled: false,
      trigger: {
        type: 'schedule',
        condition: 'weekly_monday_9am'
      },
      recipients: [],
      template: templates.length > 0 ? templates[0].id : '',
      frequency: 'weekly'
    };
    setEditingRule(newRule);
    setShowForm(true);
  };

  const editRule = (rule: NotificationRule) => {
    setEditingRule({ ...rule });
    setShowForm(true);
  };

  const saveRule = async () => {
    if (!editingRule) return;

    setIsLoading(true);
    try {
      // Calculate next scheduled time for schedule-based rules
      if (editingRule.trigger.type === 'schedule') {
        editingRule.nextScheduled = calculateNextScheduledTime(editingRule);
      }

      // Update rules list
      const existingIndex = rules.findIndex(r => r.id === editingRule.id);
      if (existingIndex >= 0) {
        const updatedRules = [...rules];
        updatedRules[existingIndex] = editingRule;
        setRules(updatedRules);
      } else {
        setRules([...rules, editingRule]);
      }

      // If it's a weekly report rule, create email schedule
      if (editingRule.trigger.type === 'schedule' && editingRule.isEnabled && editingRule.recipients.length > 0) {
        const emailSchedule = {
          id: editingRule.id,
          name: editingRule.name,
          templateId: editingRule.template,
          recipients: editingRule.recipients.map(email => ({
            email,
            name: email.split('@')[0],
            role: 'user',
            companyId: 'default',
            preferences: {
              frequency: 'weekly' as const,
              reportTypes: ['performance'],
              language: 'es' as const
            }
          })),
          schedule: {
            frequency: 'weekly' as const,
            dayOfWeek: 1, // Monday
            hour: 9
          },
          isActive: editingRule.isEnabled,
          nextScheduled: editingRule.nextScheduled
        };

        await emailNotificationService.saveSchedule(emailSchedule);
      }

      toast.success('Regla de notificación guardada');
      setShowForm(false);
      setEditingRule(null);
    } catch (error) {
      console.error('Error saving rule:', error);
      toast.error('Error al guardar regla');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteRule = async (ruleId: string) => {
    setIsLoading(true);
    try {
      const updatedRules = rules.filter(r => r.id !== ruleId);
      setRules(updatedRules);
      
      // Remove from email service if it's a schedule-based rule
      try {
        await emailNotificationService.deleteSchedule(ruleId);
      } catch (error) {
        // Schedule might not exist, that's okay
      }
      
      toast.success('Regla eliminada');
    } catch (error) {
      console.error('Error deleting rule:', error);
      toast.error('Error al eliminar regla');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleRule = async (ruleId: string, enabled: boolean) => {
    setIsLoading(true);
    try {
      const updatedRules = rules.map(r => 
        r.id === ruleId ? { ...r, isEnabled: enabled } : r
      );
      setRules(updatedRules);

      const rule = updatedRules.find(r => r.id === ruleId);
      if (rule && rule.trigger.type === 'schedule' && rule.recipients.length > 0) {
        const emailSchedule = {
          id: rule.id,
          name: rule.name,
          templateId: rule.template,
          recipients: rule.recipients.map(email => ({
            email,
            name: email.split('@')[0],
            role: 'user',
            companyId: 'default',
            preferences: {
              frequency: 'weekly' as const,
              reportTypes: ['performance'],
              language: 'es' as const
            }
          })),
          schedule: {
            frequency: 'weekly' as const,
            dayOfWeek: 1,
            hour: 9
          },
          isActive: enabled,
          nextScheduled: enabled ? calculateNextScheduledTime(rule) : undefined
        };

        await emailNotificationService.saveSchedule(emailSchedule);
      }

      toast.success(enabled ? 'Regla activada' : 'Regla desactivada');
    } catch (error) {
      console.error('Error toggling rule:', error);
      toast.error('Error al cambiar estado');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateNextScheduledTime = (rule: NotificationRule): Date => {
    const now = new Date();
    
    if (rule.frequency === 'weekly') {
      return getNextMonday9AM();
    } else if (rule.frequency === 'daily') {
      const tomorrow = new Date(now);
      tomorrow.setDate(now.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      return tomorrow;
    } else if (rule.frequency === 'monthly') {
      const nextMonth = new Date(now);
      nextMonth.setMonth(now.getMonth() + 1);
      nextMonth.setDate(1);
      nextMonth.setHours(9, 0, 0, 0);
      return nextMonth;
    }
    
    return now;
  };

  const addRecipient = (email: string) => {
    if (!editingRule || !email.trim()) return;
    
    if (!editingRule.recipients.includes(email)) {
      setEditingRule({
        ...editingRule,
        recipients: [...editingRule.recipients, email]
      });
    }
  };

  const removeRecipient = (email: string) => {
    if (!editingRule) return;
    
    setEditingRule({
      ...editingRule,
      recipients: editingRule.recipients.filter(r => r !== email)
    });
  };

  const getTriggerDescription = (rule: NotificationRule): string => {
    if (rule.trigger.type === 'schedule') {
      return `Programado ${rule.frequency}`;
    } else if (rule.trigger.type === 'event') {
      const event = EVENT_CONDITIONS.find(e => e.value === rule.trigger.condition);
      return `Cuando ocurre: ${event?.label || rule.trigger.condition}`;
    } else if (rule.trigger.type === 'threshold') {
      const metric = THRESHOLD_CONDITIONS.find(t => t.value === rule.trigger.condition);
      return `${metric?.label || rule.trigger.condition} > ${rule.trigger.value}`;
    }
    return 'Sin configurar';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Reglas de Notificación Inteligentes</h2>
          <p className="text-muted-foreground">
            Configura notificaciones automáticas basadas en eventos y métricas del sistema
          </p>
        </div>
        <Button onClick={createNewRule} disabled={isLoading}>
          <Plus className="w-4 h-4 mr-2" />
          Nueva Regla
        </Button>
      </div>

      {/* Rules List */}
      <div className="grid gap-4">
        {rules.map((rule) => (
          <Card key={rule.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <Bell className="w-5 h-5" />
                    <span>{rule.name}</span>
                    <Badge variant={rule.isEnabled ? "default" : "secondary"}>
                      {rule.isEnabled ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    {getTriggerDescription(rule)}
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={rule.isEnabled}
                    onCheckedChange={(checked) => toggleRule(rule.id, checked)}
                    disabled={isLoading}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => editRule(rule)}
                    disabled={isLoading}
                  >
                    <Settings className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteRule(rule.id)}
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
                  <span className="text-sm">{rule.recipients.length} destinatarios</span>
                </div>
                
                {rule.nextScheduled && (
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      Próxima: {new Date(rule.nextScheduled).toLocaleString('es-MX')}
                    </span>
                  </div>
                )}
                
                {rule.lastTriggered && (
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      Última vez: {new Date(rule.lastTriggered).toLocaleString('es-MX')}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {rules.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay reglas configuradas</h3>
            <p className="text-muted-foreground mb-4">
              Crea tu primera regla de notificación para comenzar
            </p>
            <Button onClick={createNewRule}>
              <Plus className="w-4 h-4 mr-2" />
              Crear Primera Regla
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Rule Editor Modal */}
      {showForm && editingRule && (
        <Card className="fixed inset-4 md:inset-8 z-50 overflow-auto bg-background border shadow-lg">
          <CardHeader>
            <CardTitle>Configurar Regla de Notificación</CardTitle>
            <CardDescription>
              Define cuándo y cómo se enviarán las notificaciones
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Basic Configuration */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="ruleName">Nombre de la Regla</Label>
                <Input
                  id="ruleName"
                  value={editingRule.name}
                  onChange={(e) => setEditingRule({ ...editingRule, name: e.target.value })}
                  placeholder="Nombre descriptivo de la regla"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="triggerType">Tipo de Disparador</Label>
                  <Select
                    value={editingRule.trigger.type}
                    onValueChange={(value: 'schedule' | 'event' | 'threshold') => 
                      setEditingRule({
                        ...editingRule,
                        trigger: { ...editingRule.trigger, type: value }
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TRIGGER_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="frequency">Frecuencia</Label>
                  <Select
                    value={editingRule.frequency}
                    onValueChange={(value: 'immediate' | 'daily' | 'weekly' | 'monthly') => 
                      setEditingRule({ ...editingRule, frequency: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FREQUENCY_OPTIONS.map((freq) => (
                        <SelectItem key={freq.value} value={freq.value}>
                          {freq.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Trigger Condition */}
              {editingRule.trigger.type === 'event' && (
                <div>
                  <Label htmlFor="eventCondition">Evento del Sistema</Label>
                  <Select
                    value={editingRule.trigger.condition}
                    onValueChange={(value) => 
                      setEditingRule({
                        ...editingRule,
                        trigger: { ...editingRule.trigger, condition: value }
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EVENT_CONDITIONS.map((event) => (
                        <SelectItem key={event.value} value={event.value}>
                          {event.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {editingRule.trigger.type === 'threshold' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="thresholdMetric">Métrica</Label>
                    <Select
                      value={editingRule.trigger.condition}
                      onValueChange={(value) => 
                        setEditingRule({
                          ...editingRule,
                          trigger: { ...editingRule.trigger, condition: value }
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {THRESHOLD_CONDITIONS.map((threshold) => (
                          <SelectItem key={threshold.value} value={threshold.value}>
                            {threshold.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="thresholdValue">Valor Umbral</Label>
                    <Input
                      id="thresholdValue"
                      type="number"
                      value={editingRule.trigger.value || ''}
                      onChange={(e) => setEditingRule({
                        ...editingRule,
                        trigger: { 
                          ...editingRule.trigger, 
                          value: parseInt(e.target.value) || 0 
                        }
                      })}
                      placeholder="Valor que dispara la notificación"
                    />
                  </div>
                </div>
              )}

              {/* Template Selection */}
              <div>
                <Label htmlFor="template">Plantilla de Email</Label>
                <Select
                  value={editingRule.template}
                  onValueChange={(value) => setEditingRule({ ...editingRule, template: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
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

              {/* Recipients */}
              <div>
                <Label>Destinatarios</Label>
                <div className="space-y-2">
                  <div className="flex space-x-2">
                    <Input
                      placeholder="email@empresa.com"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          addRecipient((e.target as HTMLInputElement).value);
                          (e.target as HTMLInputElement).value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        const input = (e.target as HTMLButtonElement).parentElement?.querySelector('input');
                        if (input && input.value) {
                          addRecipient(input.value);
                          input.value = '';
                        }
                      }}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    {editingRule.recipients.map((recipient) => (
                      <Badge key={recipient} variant="secondary" className="flex items-center space-x-1">
                        <span>{recipient}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="p-0 h-auto"
                          onClick={() => removeRecipient(recipient)}
                        >
                          <Trash className="w-3 h-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingRule(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={saveRule}
                disabled={isLoading || !editingRule.name || editingRule.recipients.length === 0}
              >
                {isLoading ? 'Guardando...' : 'Guardar Regla'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}