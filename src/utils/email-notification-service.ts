import { useKV } from '@github/spark/hooks';

// Email notification configuration
export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  variables: string[];
}

export interface NotificationRecipient {
  email: string;
  name: string;
  role: string;
  companyId: string;
  preferences: {
    frequency: 'weekly' | 'monthly' | 'disabled';
    reportTypes: string[];
    language: 'es' | 'en';
  };
}

export interface EmailSchedule {
  id: string;
  name: string;
  templateId: string;
  recipients: NotificationRecipient[];
  schedule: {
    frequency: 'weekly' | 'monthly';
    dayOfWeek?: number; // 0-6 (Sunday-Saturday) for weekly
    dayOfMonth?: number; // 1-31 for monthly
    hour: number; // 0-23
  };
  isActive: boolean;
  lastSent?: Date;
  nextScheduled?: Date;
}

export interface EmailNotificationLog {
  id: string;
  scheduleId: string;
  templateId: string;
  recipient: string;
  subject: string;
  sentAt: Date;
  status: 'sent' | 'failed' | 'pending';
  error?: string;
  deliveryId?: string;
}

// Default email templates
const defaultTemplates: EmailTemplate[] = [
  {
    id: 'weekly-performance-report',
    name: 'Reporte Semanal de Rendimiento',
    subject: 'Reporte Semanal de Rendimiento - {{week}}',
    htmlContent: `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; }
            .header { text-align: center; margin-bottom: 30px; }
            .metric { background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 5px; }
            .metric-value { font-size: 24px; font-weight: bold; color: #007bff; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Reporte Semanal de Rendimiento</h1>
              <p>Semana del {{weekStart}} al {{weekEnd}}</p>
            </div>
            
            <div class="metric">
              <h3>Gastos Totales</h3>
              <div class="metric-value">{{totalExpenses}}</div>
            </div>
            
            <div class="metric">
              <h3>Solicitudes de Viaje</h3>
              <div class="metric-value">{{travelRequests}}</div>
            </div>
            
            <div class="metric">
              <h3>Tiempo de Respuesta Promedio</h3>
              <div class="metric-value">{{avgResponseTime}}ms</div>
            </div>
            
            <div class="metric">
              <h3>Errores del Sistema</h3>
              <div class="metric-value">{{systemErrors}}</div>
            </div>
            
            <div class="footer">
              <p>Sistema de Gestión de Gastos de Viaje</p>
              <p>Generado automáticamente el {{generatedAt}}</p>
            </div>
          </div>
        </body>
      </html>
    `,
    textContent: `
Reporte Semanal de Rendimiento
Semana del {{weekStart}} al {{weekEnd}}

Gastos Totales: {{totalExpenses}}
Solicitudes de Viaje: {{travelRequests}}
Tiempo de Respuesta Promedio: {{avgResponseTime}}ms
Errores del Sistema: {{systemErrors}}

Sistema de Gestión de Gastos de Viaje
Generado automáticamente el {{generatedAt}}
    `,
    variables: ['week', 'weekStart', 'weekEnd', 'totalExpenses', 'travelRequests', 'avgResponseTime', 'systemErrors', 'generatedAt']
  },
  {
    id: 'monthly-summary-report',
    name: 'Resumen Mensual',
    subject: 'Resumen Mensual - {{month}} {{year}}',
    htmlContent: `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; }
            .header { text-align: center; margin-bottom: 30px; }
            .section { margin: 20px 0; }
            .metric-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
            .metric { background: #f8f9fa; padding: 15px; border-radius: 5px; }
            .metric-value { font-size: 20px; font-weight: bold; color: #28a745; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Resumen Mensual</h1>
              <p>{{month}} {{year}}</p>
            </div>
            
            <div class="section">
              <h2>Métricas Principales</h2>
              <div class="metric-grid">
                <div class="metric">
                  <h4>Total Gastado</h4>
                  <div class="metric-value">{{monthlyTotal}}</div>
                </div>
                <div class="metric">
                  <h4>Solicitudes Procesadas</h4>
                  <div class="metric-value">{{requestsProcessed}}</div>
                </div>
                <div class="metric">
                  <h4>Usuarios Activos</h4>
                  <div class="metric-value">{{activeUsers}}</div>
                </div>
                <div class="metric">
                  <h4>Disponibilidad del Sistema</h4>
                  <div class="metric-value">{{systemUptime}}%</div>
                </div>
              </div>
            </div>
            
            <div class="section">
              <h2>Tendencias</h2>
              <p>Comparado con el mes anterior:</p>
              <ul>
                <li>Gastos: {{expensesTrend}}</li>
                <li>Solicitudes: {{requestsTrend}}</li>
                <li>Rendimiento: {{performanceTrend}}</li>
              </ul>
            </div>
          </div>
        </body>
      </html>
    `,
    textContent: `
Resumen Mensual - {{month}} {{year}}

Métricas Principales:
- Total Gastado: {{monthlyTotal}}
- Solicitudes Procesadas: {{requestsProcessed}}
- Usuarios Activos: {{activeUsers}}
- Disponibilidad del Sistema: {{systemUptime}}%

Tendencias (comparado con el mes anterior):
- Gastos: {{expensesTrend}}
- Solicitudes: {{requestsTrend}}
- Rendimiento: {{performanceTrend}}

Sistema de Gestión de Gastos de Viaje
    `,
    variables: ['month', 'year', 'monthlyTotal', 'requestsProcessed', 'activeUsers', 'systemUptime', 'expensesTrend', 'requestsTrend', 'performanceTrend']
  }
];

class EmailNotificationService {
  private static instance: EmailNotificationService;
  private scheduledJobs: Map<string, NodeJS.Timeout> = new Map();
  private isInitialized = false;

  static getInstance(): EmailNotificationService {
    if (!EmailNotificationService.instance) {
      EmailNotificationService.instance = new EmailNotificationService();
    }
    return EmailNotificationService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Initialize default templates if they don't exist
      const existingTemplates = await spark.kv.get<EmailTemplate[]>('email-templates');
      if (!existingTemplates || existingTemplates.length === 0) {
        await spark.kv.set('email-templates', defaultTemplates);
      }

      // Initialize empty schedules if they don't exist
      const existingSchedules = await spark.kv.get<EmailSchedule[]>('email-schedules');
      if (!existingSchedules) {
        await spark.kv.set('email-schedules', []);
      }

      // Initialize empty logs if they don't exist
      const existingLogs = await spark.kv.get<EmailNotificationLog[]>('email-logs');
      if (!existingLogs) {
        await spark.kv.set('email-logs', []);
      }

      // Start scheduler
      this.startScheduler();
      
      this.isInitialized = true;
      console.log('Email notification service initialized');
    } catch (error) {
      console.error('Failed to initialize email notification service:', error);
      throw error;
    }
  }

  async getTemplates(): Promise<EmailTemplate[]> {
    return await spark.kv.get<EmailTemplate[]>('email-templates') || [];
  }

  async saveTemplate(template: EmailTemplate): Promise<void> {
    const templates = await this.getTemplates();
    const index = templates.findIndex(t => t.id === template.id);
    
    if (index >= 0) {
      templates[index] = template;
    } else {
      templates.push(template);
    }
    
    await spark.kv.set('email-templates', templates);
  }

  async getSchedules(): Promise<EmailSchedule[]> {
    return await spark.kv.get<EmailSchedule[]>('email-schedules') || [];
  }

  async saveSchedule(schedule: EmailSchedule): Promise<void> {
    const schedules = await this.getSchedules();
    const index = schedules.findIndex(s => s.id === schedule.id);
    
    // Calculate next scheduled time
    schedule.nextScheduled = this.calculateNextScheduledTime(schedule.schedule);
    
    if (index >= 0) {
      schedules[index] = schedule;
    } else {
      schedules.push(schedule);
    }
    
    await spark.kv.set('email-schedules', schedules);
    
    // Update scheduler
    this.updateScheduler(schedule);
  }

  async deleteSchedule(scheduleId: string): Promise<void> {
    const schedules = await this.getSchedules();
    const updatedSchedules = schedules.filter(s => s.id !== scheduleId);
    await spark.kv.set('email-schedules', updatedSchedules);
    
    // Clear any existing scheduled job
    if (this.scheduledJobs.has(scheduleId)) {
      clearTimeout(this.scheduledJobs.get(scheduleId)!);
      this.scheduledJobs.delete(scheduleId);
    }
  }

  async getLogs(): Promise<EmailNotificationLog[]> {
    return await spark.kv.get<EmailNotificationLog[]>('email-logs') || [];
  }

  private async addLog(log: EmailNotificationLog): Promise<void> {
    const logs = await this.getLogs();
    logs.unshift(log); // Add to beginning for chronological order
    
    // Keep only last 1000 logs to prevent storage bloat
    if (logs.length > 1000) {
      logs.splice(1000);
    }
    
    await spark.kv.set('email-logs', logs);
  }

  private calculateNextScheduledTime(schedule: EmailSchedule['schedule']): Date {
    const now = new Date();
    const next = new Date();
    
    if (schedule.frequency === 'weekly') {
      const dayOfWeek = schedule.dayOfWeek || 0; // Default to Sunday
      const daysUntilNext = (dayOfWeek - now.getDay() + 7) % 7;
      
      next.setDate(now.getDate() + (daysUntilNext === 0 ? 7 : daysUntilNext));
      next.setHours(schedule.hour, 0, 0, 0);
      
      // If the time has already passed today, schedule for next week
      if (next <= now) {
        next.setDate(next.getDate() + 7);
      }
    } else if (schedule.frequency === 'monthly') {
      const dayOfMonth = schedule.dayOfMonth || 1;
      next.setDate(dayOfMonth);
      next.setHours(schedule.hour, 0, 0, 0);
      
      // If the day has already passed this month, schedule for next month
      if (next <= now) {
        next.setMonth(next.getMonth() + 1);
      }
    }
    
    return next;
  }

  private startScheduler(): void {
    // Check for pending emails every minute
    setInterval(() => {
      this.checkAndSendScheduledEmails();
    }, 60000); // 1 minute
  }

  private updateScheduler(schedule: EmailSchedule): void {
    // Clear existing job if any
    if (this.scheduledJobs.has(schedule.id)) {
      clearTimeout(this.scheduledJobs.get(schedule.id)!);
    }

    if (!schedule.isActive || !schedule.nextScheduled) return;

    const now = new Date();
    const timeUntilNext = schedule.nextScheduled.getTime() - now.getTime();

    if (timeUntilNext > 0) {
      const timeoutId = setTimeout(() => {
        this.sendScheduledEmail(schedule.id);
      }, timeUntilNext);

      this.scheduledJobs.set(schedule.id, timeoutId);
    }
  }

  private async checkAndSendScheduledEmails(): Promise<void> {
    try {
      const schedules = await this.getSchedules();
      const now = new Date();

      for (const schedule of schedules) {
        if (schedule.isActive && schedule.nextScheduled && schedule.nextScheduled <= now) {
          await this.sendScheduledEmail(schedule.id);
        }
      }
    } catch (error) {
      console.error('Error checking scheduled emails:', error);
    }
  }

  private async sendScheduledEmail(scheduleId: string): Promise<void> {
    try {
      const schedules = await this.getSchedules();
      const schedule = schedules.find(s => s.id === scheduleId);
      
      if (!schedule) {
        console.error(`Schedule ${scheduleId} not found`);
        return;
      }

      const templates = await this.getTemplates();
      const template = templates.find(t => t.id === schedule.templateId);
      
      if (!template) {
        console.error(`Template ${schedule.templateId} not found`);
        return;
      }

      // Generate report data
      const reportData = await this.generateReportData(template.id);

      // Send to each recipient
      for (const recipient of schedule.recipients) {
        if (recipient.preferences.frequency === 'disabled') continue;

        try {
          const emailContent = this.populateTemplate(template, reportData);
          await this.sendEmail(recipient.email, emailContent.subject, emailContent.html, emailContent.text);

          // Log successful send
          await this.addLog({
            id: `${Date.now()}-${recipient.email}`,
            scheduleId: schedule.id,
            templateId: template.id,
            recipient: recipient.email,
            subject: emailContent.subject,
            sentAt: new Date(),
            status: 'sent'
          });
        } catch (error) {
          console.error(`Failed to send email to ${recipient.email}:`, error);
          
          // Log failed send
          await this.addLog({
            id: `${Date.now()}-${recipient.email}-error`,
            scheduleId: schedule.id,
            templateId: template.id,
            recipient: recipient.email,
            subject: template.subject,
            sentAt: new Date(),
            status: 'failed',
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      // Update schedule with last sent time and next scheduled time
      schedule.lastSent = new Date();
      schedule.nextScheduled = this.calculateNextScheduledTime(schedule.schedule);
      await this.saveSchedule(schedule);

    } catch (error) {
      console.error(`Error sending scheduled email ${scheduleId}:`, error);
    }
  }

  private async generateReportData(templateId: string): Promise<Record<string, string>> {
    // This would normally fetch real data from your database/API
    // For now, we'll generate mock data based on the template type
    
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const data: Record<string, string> = {
      week: `Semana ${Math.ceil(now.getDate() / 7)}`,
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

    if (templateId === 'weekly-performance-report') {
      // Generate weekly performance data
      data.totalExpenses = `$${(Math.random() * 50000 + 10000).toFixed(2)} MXN`;
      data.travelRequests = Math.floor(Math.random() * 50 + 10).toString();
      data.avgResponseTime = Math.floor(Math.random() * 200 + 100).toString();
      data.systemErrors = Math.floor(Math.random() * 5).toString();
    } else if (templateId === 'monthly-summary-report') {
      // Generate monthly summary data
      data.monthlyTotal = `$${(Math.random() * 200000 + 50000).toFixed(2)} MXN`;
      data.requestsProcessed = Math.floor(Math.random() * 200 + 50).toString();
      data.activeUsers = Math.floor(Math.random() * 100 + 20).toString();
      data.systemUptime = (99.5 + Math.random() * 0.5).toFixed(2);
      data.expensesTrend = Math.random() > 0.5 ? '+12% ⬆️' : '-5% ⬇️';
      data.requestsTrend = Math.random() > 0.5 ? '+8% ⬆️' : '-3% ⬇️';
      data.performanceTrend = Math.random() > 0.5 ? '+15% ⬆️' : '-2% ⬇️';
    }

    return data;
  }

  private populateTemplate(template: EmailTemplate, data: Record<string, string>): {
    subject: string;
    html: string;
    text: string;
  } {
    let subject = template.subject;
    let html = template.htmlContent;
    let text = template.textContent;

    // Replace all variables with actual data
    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      subject = subject.replace(regex, value);
      html = html.replace(regex, value);
      text = text.replace(regex, value);
    }

    return { subject, html, text };
  }

  private async sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
    // This is a mock implementation
    // In a real application, you would integrate with an email service like:
    // - SendGrid
    // - Mailgun
    // - AWS SES
    // - Nodemailer with SMTP
    
    console.log(`📧 Sending email to: ${to}`);
    console.log(`📧 Subject: ${subject}`);
    console.log(`📧 Content length: ${html.length} chars`);
    
    // Simulate email sending delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
    
    // Simulate occasional failures (5% failure rate)
    if (Math.random() < 0.05) {
      throw new Error('Failed to send email - service temporarily unavailable');
    }
    
    console.log(`✅ Email sent successfully to ${to}`);
  }

  async testEmailSending(to: string, templateId: string): Promise<boolean> {
    try {
      const templates = await this.getTemplates();
      const template = templates.find(t => t.id === templateId);
      
      if (!template) {
        throw new Error(`Template ${templateId} not found`);
      }

      const reportData = await this.generateReportData(templateId);
      const emailContent = this.populateTemplate(template, reportData);
      
      await this.sendEmail(to, `[TEST] ${emailContent.subject}`, emailContent.html, emailContent.text);
      
      // Log test email
      await this.addLog({
        id: `test-${Date.now()}`,
        scheduleId: 'test',
        templateId: templateId,
        recipient: to,
        subject: emailContent.subject,
        sentAt: new Date(),
        status: 'sent'
      });
      
      return true;
    } catch (error) {
      console.error('Test email failed:', error);
      return false;
    }
  }

  async getEmailStats(): Promise<{
    totalSent: number;
    successRate: number;
    lastWeekSent: number;
    activeSchedules: number;
  }> {
    const logs = await this.getLogs();
    const schedules = await this.getSchedules();
    
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const totalSent = logs.filter(log => log.status === 'sent').length;
    const totalAttempted = logs.length;
    const successRate = totalAttempted > 0 ? (totalSent / totalAttempted) * 100 : 0;
    const lastWeekSent = logs.filter(log => 
      log.status === 'sent' && new Date(log.sentAt) >= oneWeekAgo
    ).length;
    const activeSchedules = schedules.filter(s => s.isActive).length;
    
    return {
      totalSent,
      successRate,
      lastWeekSent,
      activeSchedules
    };
  }
}

export const emailNotificationService = EmailNotificationService.getInstance();