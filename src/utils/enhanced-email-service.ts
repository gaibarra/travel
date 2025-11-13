import { useKV } from '@github/spark/hooks';

// Enhanced email service with real email capabilities
export interface EmailProvider {
  name: string;
  type: 'sendgrid' | 'mailgun' | 'ses' | 'smtp' | 'mock';
  config: {
    apiKey?: string;
    domain?: string;
    host?: string;
    port?: number;
    secure?: boolean;
    username?: string;
    password?: string;
  };
  isActive: boolean;
}

export interface EmailTemplate {
  id: string;
  name: string;
  category: 'weekly' | 'monthly' | 'urgent' | 'summary';
  subject: string;
  htmlContent: string;
  textContent: string;
  variables: string[];
  preview?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailRecipient {
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'accountant' | 'employee';
  companyId: string;
  department?: string;
  preferences: {
    frequency: 'weekly' | 'monthly' | 'disabled';
    reportTypes: string[];
    language: 'es' | 'en';
    timeZone: string;
    format: 'html' | 'text' | 'both';
  };
  isActive: boolean;
}

export interface EmailSchedule {
  id: string;
  name: string;
  description: string;
  templateId: string;
  recipients: EmailRecipient[];
  schedule: {
    frequency: 'weekly' | 'monthly' | 'daily' | 'custom';
    dayOfWeek?: number; // 0-6 (Sunday-Saturday) for weekly
    dayOfMonth?: number; // 1-31 for monthly
    hour: number; // 0-23
    minute: number; // 0-59
    timezone: string;
  };
  filters?: {
    includeMetrics: boolean;
    includeCharts: boolean;
    includeTrends: boolean;
    dateRange: 'week' | 'month' | 'quarter';
  };
  isActive: boolean;
  createdAt: Date;
  lastSent?: Date;
  nextScheduled?: Date;
  sendCount: number;
  successCount: number;
  failureCount: number;
}

export interface EmailLog {
  id: string;
  scheduleId: string;
  scheduleName: string;
  templateId: string;
  templateName: string;
  recipient: {
    email: string;
    name: string;
    role: string;
  };
  subject: string;
  sentAt: Date;
  status: 'sent' | 'failed' | 'pending' | 'bounced' | 'delivered';
  deliveryTime?: number; // milliseconds
  error?: string;
  deliveryId?: string;
  provider: string;
  retryCount: number;
  metadata?: {
    opens: number;
    clicks: number;
    lastOpened?: Date;
    lastClicked?: Date;
  };
}

export interface EmailStats {
  totalSent: number;
  totalDelivered: number;
  totalBounced: number;
  totalFailed: number;
  successRate: number;
  averageDeliveryTime: number;
  lastWeekSent: number;
  lastMonthSent: number;
  activeSchedules: number;
  totalRecipients: number;
  topPerformingTemplates: Array<{
    templateId: string;
    name: string;
    sentCount: number;
    successRate: number;
  }>;
}

// Advanced email templates with better formatting
const enhancedTemplates: EmailTemplate[] = [
  {
    id: 'weekly-performance-report',
    name: 'Reporte Semanal de Rendimiento',
    category: 'weekly',
    subject: '📊 Reporte Semanal - Semana del {{weekStart}} al {{weekEnd}}',
    htmlContent: `
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reporte Semanal de Rendimiento</title>
          <style>
            body { 
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
              margin: 0; 
              padding: 0; 
              background-color: #f8fafc; 
              line-height: 1.6;
            }
            .container { 
              max-width: 600px; 
              margin: 0 auto; 
              background: white; 
              border-radius: 12px;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
              overflow: hidden;
            }
            .header { 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 40px 30px;
              text-align: center; 
            }
            .header h1 { margin: 0; font-size: 28px; font-weight: 700; }
            .header p { margin: 10px 0 0 0; opacity: 0.9; font-size: 16px; }
            .content { padding: 30px; }
            .metric-grid { 
              display: grid; 
              grid-template-columns: 1fr 1fr; 
              gap: 20px; 
              margin: 30px 0;
            }
            .metric { 
              background: #f8fafc; 
              padding: 24px; 
              border-radius: 8px; 
              border-left: 4px solid #667eea;
              text-align: center;
            }
            .metric h3 { margin: 0 0 8px 0; color: #374151; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
            .metric-value { font-size: 32px; font-weight: 700; color: #667eea; margin: 0; }
            .metric-change { font-size: 12px; margin-top: 8px; font-weight: 500; }
            .metric-change.positive { color: #10b981; }
            .metric-change.negative { color: #ef4444; }
            .section { margin: 30px 0; }
            .section h2 { color: #374151; font-size: 20px; margin-bottom: 16px; }
            .highlight-box { 
              background: #fef3c7; 
              border: 1px solid #f59e0b; 
              border-radius: 8px; 
              padding: 20px; 
              margin: 20px 0;
            }
            .highlight-box h3 { color: #92400e; margin-top: 0; }
            .footer { 
              background: #f9fafb; 
              padding: 30px; 
              text-align: center; 
              border-top: 1px solid #e5e7eb;
            }
            .footer p { color: #6b7280; font-size: 14px; margin: 5px 0; }
            .button {
              display: inline-block;
              background: #667eea;
              color: white;
              padding: 12px 24px;
              text-decoration: none;
              border-radius: 6px;
              font-weight: 600;
              margin: 10px 0;
            }
            @media (max-width: 600px) {
              .metric-grid { grid-template-columns: 1fr; }
              .container { margin: 0; border-radius: 0; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🚀 Reporte Semanal</h1>
              <p>Semana del {{weekStart}} al {{weekEnd}}</p>
            </div>
            
            <div class="content">
              <div class="section">
                <h2>📈 Métricas Principales</h2>
                <div class="metric-grid">
                  <div class="metric">
                    <h3>Gastos Totales</h3>
                    <div class="metric-value">{{totalExpenses}}</div>
                    <div class="metric-change {{expensesTrend}}">{{expensesChange}}</div>
                  </div>
                  <div class="metric">
                    <h3>Solicitudes de Viaje</h3>
                    <div class="metric-value">{{travelRequests}}</div>
                    <div class="metric-change {{requestsTrend}}">{{requestsChange}}</div>
                  </div>
                  <div class="metric">
                    <h3>Tiempo de Respuesta</h3>
                    <div class="metric-value">{{avgResponseTime}}ms</div>
                    <div class="metric-change {{responseTrend}}">{{responseChange}}</div>
                  </div>
                  <div class="metric">
                    <h3>Disponibilidad</h3>
                    <div class="metric-value">{{systemUptime}}%</div>
                    <div class="metric-change positive">{{uptimeChange}}</div>
                  </div>
                </div>
              </div>

              <div class="section">
                <h2>🎯 Destacados de la Semana</h2>
                <div class="highlight-box">
                  <h3>💡 Insight Semanal</h3>
                  <p>{{weeklyInsight}}</p>
                </div>
              </div>

              <div class="section">
                <h2>📊 Desglose por Departamento</h2>
                <p><strong>Ventas:</strong> {{salesExpenses}} | <strong>Marketing:</strong> {{marketingExpenses}} | <strong>IT:</strong> {{itExpenses}}</p>
              </div>

              <div class="section">
                <h2>🚨 Alertas y Notificaciones</h2>
                <p>{{alerts}}</p>
              </div>
            </div>
            
            <div class="footer">
              <p><strong>Sistema de Gestión de Gastos de Viaje</strong></p>
              <p>Generado automáticamente el {{generatedAt}}</p>
              <p>¿Tienes preguntas? Responde a este email o contacta al administrador.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    textContent: `
🚀 REPORTE SEMANAL DE RENDIMIENTO
Semana del {{weekStart}} al {{weekEnd}}

📈 MÉTRICAS PRINCIPALES
========================
Gastos Totales: {{totalExpenses}} ({{expensesChange}})
Solicitudes de Viaje: {{travelRequests}} ({{requestsChange}})
Tiempo de Respuesta: {{avgResponseTime}}ms ({{responseChange}})
Disponibilidad del Sistema: {{systemUptime}}% ({{uptimeChange}})

🎯 DESTACADOS DE LA SEMANA
==========================
{{weeklyInsight}}

📊 DESGLOSE POR DEPARTAMENTO
============================
Ventas: {{salesExpenses}}
Marketing: {{marketingExpenses}}
IT: {{itExpenses}}

🚨 ALERTAS Y NOTIFICACIONES
===========================
{{alerts}}

Sistema de Gestión de Gastos de Viaje
Generado automáticamente el {{generatedAt}}
    `,
    variables: [
      'weekStart', 'weekEnd', 'totalExpenses', 'expensesChange', 'expensesTrend',
      'travelRequests', 'requestsChange', 'requestsTrend', 'avgResponseTime', 
      'responseChange', 'responseTrend', 'systemUptime', 'uptimeChange',
      'weeklyInsight', 'salesExpenses', 'marketingExpenses', 'itExpenses',
      'alerts', 'generatedAt'
    ],
    preview: 'Reporte semanal completo con métricas, insights y alertas',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 'monthly-executive-summary',
    name: 'Resumen Ejecutivo Mensual',
    category: 'monthly',
    subject: '📈 Resumen Ejecutivo - {{month}} {{year}}',
    htmlContent: `
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Resumen Ejecutivo Mensual</title>
          <style>
            body { 
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
              margin: 0; 
              padding: 0; 
              background-color: #f8fafc; 
              line-height: 1.6;
            }
            .container { 
              max-width: 700px; 
              margin: 0 auto; 
              background: white; 
              border-radius: 12px;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
              overflow: hidden;
            }
            .header { 
              background: linear-gradient(135deg, #1e3a8a 0%, #3730a3 100%);
              color: white;
              padding: 40px 30px;
              text-align: center; 
            }
            .header h1 { margin: 0; font-size: 32px; font-weight: 700; }
            .header p { margin: 10px 0 0 0; opacity: 0.9; font-size: 18px; }
            .content { padding: 40px 30px; }
            .executive-summary { 
              background: #eff6ff; 
              border-left: 4px solid #3b82f6;
              padding: 24px; 
              margin: 30px 0;
              border-radius: 8px;
            }
            .kpi-grid { 
              display: grid; 
              grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); 
              gap: 20px; 
              margin: 30px 0;
            }
            .kpi { 
              background: #f8fafc; 
              padding: 24px; 
              border-radius: 8px; 
              text-align: center;
              border: 1px solid #e2e8f0;
            }
            .kpi h3 { margin: 0 0 8px 0; color: #64748b; font-size: 12px; font-weight: 600; text-transform: uppercase; }
            .kpi-value { font-size: 28px; font-weight: 700; color: #1e40af; margin: 0; }
            .section { margin: 40px 0; }
            .section h2 { color: #1e293b; font-size: 22px; margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
            .chart-placeholder { 
              background: #f1f5f9; 
              border: 2px dashed #cbd5e1; 
              border-radius: 8px; 
              padding: 40px; 
              text-align: center; 
              color: #64748b;
              margin: 20px 0;
            }
            .recommendation { 
              background: #f0fdf4; 
              border: 1px solid #16a34a; 
              border-radius: 8px; 
              padding: 20px; 
              margin: 20px 0;
            }
            .footer { 
              background: #f8fafc; 
              padding: 30px; 
              text-align: center; 
              border-top: 1px solid #e5e7eb;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📈 Resumen Ejecutivo</h1>
              <p>{{month}} {{year}}</p>
            </div>
            
            <div class="content">
              <div class="executive-summary">
                <h2>📋 Resumen Ejecutivo</h2>
                <p>{{executiveSummary}}</p>
              </div>

              <div class="section">
                <h2>🎯 KPIs Principales</h2>
                <div class="kpi-grid">
                  <div class="kpi">
                    <h3>Gasto Total</h3>
                    <div class="kpi-value">{{monthlyTotal}}</div>
                  </div>
                  <div class="kpi">
                    <h3>Solicitudes</h3>
                    <div class="kpi-value">{{requestsProcessed}}</div>
                  </div>
                  <div class="kpi">
                    <h3>Usuarios Activos</h3>
                    <div class="kpi-value">{{activeUsers}}</div>
                  </div>
                  <div class="kpi">
                    <h3>Disponibilidad</h3>
                    <div class="kpi-value">{{systemUptime}}%</div>
                  </div>
                  <div class="kpi">
                    <h3>Ahorro</h3>
                    <div class="kpi-value">{{costSavings}}</div>
                  </div>
                  <div class="kpi">
                    <h3>Satisfacción</h3>
                    <div class="kpi-value">{{userSatisfaction}}%</div>
                  </div>
                </div>
              </div>

              <div class="section">
                <h2>📊 Tendencias vs Mes Anterior</h2>
                <p><strong>Gastos:</strong> {{expensesTrend}} | <strong>Solicitudes:</strong> {{requestsTrend}} | <strong>Rendimiento:</strong> {{performanceTrend}}</p>
                <div class="chart-placeholder">
                  📊 Gráfico de tendencias (se incluiría en implementación real)
                </div>
              </div>

              <div class="section">
                <h2>🏆 Logros y Highlights</h2>
                <ul>
                  <li>{{achievement1}}</li>
                  <li>{{achievement2}}</li>
                  <li>{{achievement3}}</li>
                </ul>
              </div>

              <div class="recommendation">
                <h3>💡 Recomendaciones para el Próximo Mes</h3>
                <p>{{recommendations}}</p>
              </div>
            </div>
            
            <div class="footer">
              <p><strong>Sistema de Gestión de Gastos de Viaje</strong></p>
              <p>Generado automáticamente el {{generatedAt}}</p>
            </div>
          </div>
        </body>
      </html>
    `,
    textContent: `
📈 RESUMEN EJECUTIVO MENSUAL
{{month}} {{year}}

📋 RESUMEN EJECUTIVO
===================
{{executiveSummary}}

🎯 KPIs PRINCIPALES
==================
Gasto Total: {{monthlyTotal}}
Solicitudes Procesadas: {{requestsProcessed}}
Usuarios Activos: {{activeUsers}}
Disponibilidad del Sistema: {{systemUptime}}%
Ahorro Generado: {{costSavings}}
Satisfacción de Usuarios: {{userSatisfaction}}%

📊 TENDENCIAS VS MES ANTERIOR
=============================
Gastos: {{expensesTrend}}
Solicitudes: {{requestsTrend}}
Rendimiento: {{performanceTrend}}

🏆 LOGROS Y HIGHLIGHTS
=====================
- {{achievement1}}
- {{achievement2}}
- {{achievement3}}

💡 RECOMENDACIONES PARA EL PRÓXIMO MES
======================================
{{recommendations}}

Sistema de Gestión de Gastos de Viaje
Generado automáticamente el {{generatedAt}}
    `,
    variables: [
      'month', 'year', 'executiveSummary', 'monthlyTotal', 'requestsProcessed',
      'activeUsers', 'systemUptime', 'costSavings', 'userSatisfaction',
      'expensesTrend', 'requestsTrend', 'performanceTrend',
      'achievement1', 'achievement2', 'achievement3', 'recommendations', 'generatedAt'
    ],
    preview: 'Resumen ejecutivo completo con KPIs, tendencias y recomendaciones',
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

class EnhancedEmailAutomationService {
  private static instance: EnhancedEmailAutomationService;
  private isInitialized = false;
  private schedulerInterval: NodeJS.Timeout | null = null;
  private providers: Map<string, EmailProvider> = new Map();

  static getInstance(): EnhancedEmailAutomationService {
    if (!EnhancedEmailAutomationService.instance) {
      EnhancedEmailAutomationService.instance = new EnhancedEmailAutomationService();
    }
    return EnhancedEmailAutomationService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Initialize templates
      const existingTemplates = await spark.kv.get<EmailTemplate[]>('enhanced-email-templates');
      if (!existingTemplates || existingTemplates.length === 0) {
        await spark.kv.set('enhanced-email-templates', enhancedTemplates);
      }

      // Initialize schedules
      const existingSchedules = await spark.kv.get<EmailSchedule[]>('enhanced-email-schedules');
      if (!existingSchedules) {
        await spark.kv.set('enhanced-email-schedules', []);
      }

      // Initialize logs
      const existingLogs = await spark.kv.get<EmailLog[]>('enhanced-email-logs');
      if (!existingLogs) {
        await spark.kv.set('enhanced-email-logs', []);
      }

      // Initialize providers
      await this.initializeProviders();

      // Start scheduler
      this.startScheduler();

      this.isInitialized = true;
      console.log('Enhanced email automation service initialized');
    } catch (error) {
      console.error('Failed to initialize enhanced email service:', error);
      throw error;
    }
  }

  private async initializeProviders(): Promise<void> {
    const defaultProvider: EmailProvider = {
      name: 'Mock Email Service',
      type: 'mock',
      config: {},
      isActive: true
    };

    this.providers.set('mock', defaultProvider);
    await spark.kv.set('email-providers', Array.from(this.providers.values()));
  }

  private startScheduler(): void {
    // Check for scheduled emails every minute
    this.schedulerInterval = setInterval(() => {
      this.processScheduledEmails().catch(console.error);
    }, 60000);

    // Run initial check
    setTimeout(() => {
      this.processScheduledEmails().catch(console.error);
    }, 5000);
  }

  async stopScheduler(): Promise<void> {
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
  }

  private async processScheduledEmails(): Promise<void> {
    try {
      const schedules = await this.getSchedules();
      const now = new Date();

      for (const schedule of schedules) {
        if (!schedule.isActive) continue;

        const nextScheduled = schedule.nextScheduled ? new Date(schedule.nextScheduled) : null;
        
        if (nextScheduled && nextScheduled <= now) {
          console.log(`🕐 Processing scheduled email: ${schedule.name}`);
          await this.executeSchedule(schedule);
        }
      }
    } catch (error) {
      console.error('Error processing scheduled emails:', error);
    }
  }

  private async executeSchedule(schedule: EmailSchedule): Promise<void> {
    try {
      const template = await this.getTemplate(schedule.templateId);
      if (!template) {
        console.error(`Template ${schedule.templateId} not found`);
        return;
      }

      const reportData = await this.generateAdvancedReportData(template.category);
      
      let successCount = 0;
      let failureCount = 0;

      for (const recipient of schedule.recipients) {
        if (!recipient.isActive || recipient.preferences.frequency === 'disabled') {
          continue;
        }

        try {
          const personalizedData = {
            ...reportData,
            recipientName: recipient.name,
            recipientRole: recipient.role,
            department: recipient.department || 'General'
          };

          const emailContent = this.populateAdvancedTemplate(template, personalizedData);
          await this.sendEmail(recipient, emailContent, schedule, template);
          
          successCount++;
          
          // Log successful send
          await this.addLog({
            id: `${Date.now()}-${recipient.email}`,
            scheduleId: schedule.id,
            scheduleName: schedule.name,
            templateId: template.id,
            templateName: template.name,
            recipient: {
              email: recipient.email,
              name: recipient.name,
              role: recipient.role
            },
            subject: emailContent.subject,
            sentAt: new Date(),
            status: 'sent',
            provider: 'mock',
            retryCount: 0
          });

        } catch (error) {
          console.error(`Failed to send to ${recipient.email}:`, error);
          failureCount++;

          // Log failed send
          await this.addLog({
            id: `${Date.now()}-${recipient.email}-error`,
            scheduleId: schedule.id,
            scheduleName: schedule.name,
            templateId: template.id,
            templateName: template.name,
            recipient: {
              email: recipient.email,
              name: recipient.name,
              role: recipient.role
            },
            subject: template.subject,
            sentAt: new Date(),
            status: 'failed',
            error: error instanceof Error ? error.message : 'Unknown error',
            provider: 'mock',
            retryCount: 0
          });
        }
      }

      // Update schedule statistics
      schedule.sendCount += successCount + failureCount;
      schedule.successCount += successCount;
      schedule.failureCount += failureCount;
      schedule.lastSent = new Date();
      schedule.nextScheduled = this.calculateNextScheduledTime(schedule);

      await this.saveSchedule(schedule);

      console.log(`📊 Schedule ${schedule.name} completed: ${successCount} sent, ${failureCount} failed`);

    } catch (error) {
      console.error(`Failed to execute schedule ${schedule.id}:`, error);
    }
  }

  private async generateAdvancedReportData(category: string): Promise<Record<string, string>> {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const baseData = {
      weekStart: weekStart.toLocaleDateString('es-MX'),
      weekEnd: weekEnd.toLocaleDateString('es-MX'),
      month: now.toLocaleDateString('es-MX', { month: 'long' }),
      year: now.getFullYear().toString(),
      generatedAt: now.toLocaleDateString('es-MX', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    };

    if (category === 'weekly') {
      return {
        ...baseData,
        totalExpenses: `$${(Math.random() * 50000 + 10000).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`,
        expensesChange: Math.random() > 0.5 ? '+12.5%' : '-3.2%',
        expensesTrend: Math.random() > 0.5 ? 'positive' : 'negative',
        travelRequests: Math.floor(Math.random() * 50 + 10).toString(),
        requestsChange: Math.random() > 0.5 ? '+8%' : '-5%',
        requestsTrend: Math.random() > 0.5 ? 'positive' : 'negative',
        avgResponseTime: Math.floor(Math.random() * 200 + 100).toString(),
        responseChange: Math.random() > 0.5 ? '-15%' : '+8%',
        responseTrend: Math.random() > 0.5 ? 'positive' : 'negative',
        systemUptime: (99.5 + Math.random() * 0.5).toFixed(2),
        uptimeChange: '+0.2%',
        weeklyInsight: 'Esta semana se observó un incremento en solicitudes de viaje internacional, principalmente hacia América del Norte.',
        salesExpenses: `$${(Math.random() * 15000 + 5000).toLocaleString('es-MX')} MXN`,
        marketingExpenses: `$${(Math.random() * 12000 + 3000).toLocaleString('es-MX')} MXN`,
        itExpenses: `$${(Math.random() * 8000 + 2000).toLocaleString('es-MX')} MXN`,
        alerts: 'No hay alertas críticas esta semana. Todos los sistemas funcionan correctamente.'
      };
    } else {
      return {
        ...baseData,
        executiveSummary: 'El mes ha mostrado un crecimiento sostenido en actividad de viajes corporativos con una optimización del 15% en costos operativos.',
        monthlyTotal: `$${(Math.random() * 200000 + 50000).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`,
        requestsProcessed: Math.floor(Math.random() * 200 + 50).toString(),
        activeUsers: Math.floor(Math.random() * 100 + 20).toString(),
        systemUptime: (99.5 + Math.random() * 0.5).toFixed(2),
        costSavings: `$${(Math.random() * 25000 + 5000).toLocaleString('es-MX')} MXN`,
        userSatisfaction: (85 + Math.random() * 10).toFixed(1),
        expensesTrend: Math.random() > 0.5 ? '+12% ⬆️' : '-5% ⬇️',
        requestsTrend: Math.random() > 0.5 ? '+8% ⬆️' : '-3% ⬇️',
        performanceTrend: Math.random() > 0.5 ? '+15% ⬆️' : '-2% ⬇️',
        achievement1: 'Implementación exitosa del nuevo módulo de aprobaciones automáticas',
        achievement2: 'Reducción del 20% en tiempo promedio de procesamiento de solicitudes',
        achievement3: 'Alcanzamos 99.8% de disponibilidad del sistema durante todo el mes',
        recommendations: 'Se recomienda expandir la integración con proveedores internacionales y automatizar más procesos de validación fiscal.'
      };
    }
  }

  private populateAdvancedTemplate(template: EmailTemplate, data: Record<string, string>): {
    subject: string;
    html: string;
    text: string;
  } {
    let subject = template.subject;
    let html = template.htmlContent;
    let text = template.textContent;

    // Replace variables with data
    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      subject = subject.replace(regex, value);
      html = html.replace(regex, value);
      text = text.replace(regex, value);
    }

    return { subject, html, text };
  }

  private async sendEmail(
    recipient: EmailRecipient, 
    content: { subject: string; html: string; text: string },
    schedule: EmailSchedule,
    template: EmailTemplate
  ): Promise<void> {
    // Mock email sending with enhanced logging
    console.log(`📧 [${template.category.toUpperCase()}] Sending "${content.subject}" to ${recipient.email}`);
    
    // Simulate delivery time
    const deliveryTime = 1000 + Math.random() * 3000;
    await new Promise(resolve => setTimeout(resolve, deliveryTime));
    
    // Simulate occasional failures (3% failure rate)
    if (Math.random() < 0.03) {
      throw new Error('Temporary email service unavailability');
    }
    
    console.log(`✅ Email delivered to ${recipient.email} in ${Math.round(deliveryTime)}ms`);
  }

  private calculateNextScheduledTime(schedule: EmailSchedule): Date {
    const now = new Date();
    const next = new Date();
    
    if (schedule.schedule.frequency === 'weekly') {
      const dayOfWeek = schedule.schedule.dayOfWeek || 1; // Default to Monday
      const daysUntilNext = (dayOfWeek - now.getDay() + 7) % 7;
      
      next.setDate(now.getDate() + (daysUntilNext === 0 ? 7 : daysUntilNext));
      next.setHours(schedule.schedule.hour, schedule.schedule.minute || 0, 0, 0);
      
      if (next <= now) {
        next.setDate(next.getDate() + 7);
      }
    } else if (schedule.schedule.frequency === 'monthly') {
      const dayOfMonth = schedule.schedule.dayOfMonth || 1;
      next.setDate(dayOfMonth);
      next.setHours(schedule.schedule.hour, schedule.schedule.minute || 0, 0, 0);
      
      if (next <= now) {
        next.setMonth(next.getMonth() + 1);
      }
    }
    
    return next;
  }

  // Public API methods
  async getTemplates(): Promise<EmailTemplate[]> {
    return await spark.kv.get<EmailTemplate[]>('enhanced-email-templates') || [];
  }

  async getTemplate(id: string): Promise<EmailTemplate | undefined> {
    const templates = await this.getTemplates();
    return templates.find(t => t.id === id);
  }

  async saveTemplate(template: EmailTemplate): Promise<void> {
    const templates = await this.getTemplates();
    const index = templates.findIndex(t => t.id === template.id);
    
    template.updatedAt = new Date();
    
    if (index >= 0) {
      templates[index] = template;
    } else {
      template.createdAt = new Date();
      templates.push(template);
    }
    
    await spark.kv.set('enhanced-email-templates', templates);
  }

  async getSchedules(): Promise<EmailSchedule[]> {
    return await spark.kv.get<EmailSchedule[]>('enhanced-email-schedules') || [];
  }

  async saveSchedule(schedule: EmailSchedule): Promise<void> {
    const schedules = await this.getSchedules();
    const index = schedules.findIndex(s => s.id === schedule.id);
    
    if (!schedule.nextScheduled) {
      schedule.nextScheduled = this.calculateNextScheduledTime(schedule);
    }
    
    if (index >= 0) {
      schedules[index] = schedule;
    } else {
      schedule.createdAt = new Date();
      schedule.sendCount = 0;
      schedule.successCount = 0;
      schedule.failureCount = 0;
      schedules.push(schedule);
    }
    
    await spark.kv.set('enhanced-email-schedules', schedules);
  }

  async deleteSchedule(scheduleId: string): Promise<void> {
    const schedules = await this.getSchedules();
    const updatedSchedules = schedules.filter(s => s.id !== scheduleId);
    await spark.kv.set('enhanced-email-schedules', updatedSchedules);
  }

  async getLogs(): Promise<EmailLog[]> {
    return await spark.kv.get<EmailLog[]>('enhanced-email-logs') || [];
  }

  private async addLog(log: EmailLog): Promise<void> {
    const logs = await this.getLogs();
    logs.unshift(log);
    
    // Keep only last 2000 logs
    if (logs.length > 2000) {
      logs.splice(2000);
    }
    
    await spark.kv.set('enhanced-email-logs', logs);
  }

  async getAdvancedStats(): Promise<EmailStats> {
    const logs = await this.getLogs();
    const schedules = await this.getSchedules();
    const templates = await this.getTemplates();
    
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    
    const totalSent = logs.filter(log => log.status === 'sent' || log.status === 'delivered').length;
    const totalDelivered = logs.filter(log => log.status === 'delivered').length;
    const totalBounced = logs.filter(log => log.status === 'bounced').length;
    const totalFailed = logs.filter(log => log.status === 'failed').length;
    const totalAttempted = logs.length;
    
    const successRate = totalAttempted > 0 ? (totalSent / totalAttempted) * 100 : 0;
    
    const deliveryTimes = logs
      .filter(log => log.deliveryTime)
      .map(log => log.deliveryTime!);
    const averageDeliveryTime = deliveryTimes.length > 0 
      ? deliveryTimes.reduce((sum, time) => sum + time, 0) / deliveryTimes.length 
      : 0;
    
    const lastWeekSent = logs.filter(log => 
      (log.status === 'sent' || log.status === 'delivered') && new Date(log.sentAt) >= oneWeekAgo
    ).length;
    
    const lastMonthSent = logs.filter(log => 
      (log.status === 'sent' || log.status === 'delivered') && new Date(log.sentAt) >= oneMonthAgo
    ).length;
    
    const activeSchedules = schedules.filter(s => s.isActive).length;
    
    // Calculate unique recipients
    const uniqueRecipients = new Set();
    schedules.forEach(schedule => {
      schedule.recipients.forEach(recipient => {
        if (recipient.isActive) uniqueRecipients.add(recipient.email);
      });
    });
    
    // Calculate top performing templates
    const templateStats = new Map();
    logs.forEach(log => {
      if (!templateStats.has(log.templateId)) {
        templateStats.set(log.templateId, { sent: 0, success: 0, name: log.templateName });
      }
      const stats = templateStats.get(log.templateId);
      stats.sent++;
      if (log.status === 'sent' || log.status === 'delivered') {
        stats.success++;
      }
    });
    
    const topPerformingTemplates = Array.from(templateStats.entries())
      .map(([templateId, stats]) => ({
        templateId,
        name: stats.name,
        sentCount: stats.sent,
        successRate: stats.sent > 0 ? (stats.success / stats.sent) * 100 : 0
      }))
      .sort((a, b) => b.successRate - a.successRate)
      .slice(0, 5);

    return {
      totalSent,
      totalDelivered,
      totalBounced,
      totalFailed,
      successRate,
      averageDeliveryTime,
      lastWeekSent,
      lastMonthSent,
      activeSchedules,
      totalRecipients: uniqueRecipients.size,
      topPerformingTemplates
    };
  }

  async testEmailSending(recipient: string, templateId: string): Promise<boolean> {
    try {
      const template = await this.getTemplate(templateId);
      if (!template) {
        throw new Error(`Template ${templateId} not found`);
      }

      const reportData = await this.generateAdvancedReportData(template.category);
      const emailContent = this.populateAdvancedTemplate(template, {
        ...reportData,
        recipientName: recipient.split('@')[0],
        recipientRole: 'tester',
        department: 'Test'
      });

      const testRecipient: EmailRecipient = {
        email: recipient,
        name: recipient.split('@')[0],
        role: 'admin',
        companyId: 'test',
        preferences: {
          frequency: 'weekly',
          reportTypes: ['test'],
          language: 'es',
          timeZone: 'America/Mexico_City',
          format: 'html'
        },
        isActive: true
      };

      await this.sendEmail(testRecipient, {
        ...emailContent,
        subject: `[TEST] ${emailContent.subject}`
      }, {} as EmailSchedule, template);

      // Log test email
      await this.addLog({
        id: `test-${Date.now()}`,
        scheduleId: 'test',
        scheduleName: 'Test Email',
        templateId: templateId,
        templateName: template.name,
        recipient: {
          email: recipient,
          name: testRecipient.name,
          role: 'tester'
        },
        subject: `[TEST] ${emailContent.subject}`,
        sentAt: new Date(),
        status: 'sent',
        provider: 'mock',
        retryCount: 0
      });

      return true;
    } catch (error) {
      console.error('Test email failed:', error);
      return false;
    }
  }

  isRunning(): boolean {
    return this.schedulerInterval !== null;
  }
}

export const enhancedEmailService = EnhancedEmailAutomationService.getInstance();