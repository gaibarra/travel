import { emailNotificationService } from './email-notification-service';

class EmailSchedulerService {
  private static instance: EmailSchedulerService;
  private isRunning = false;
  private checkInterval: NodeJS.Timeout | null = null;
  private readonly CHECK_INTERVAL_MS = 60000; // Check every minute

  static getInstance(): EmailSchedulerService {
    if (!EmailSchedulerService.instance) {
      EmailSchedulerService.instance = new EmailSchedulerService();
    }
    return EmailSchedulerService.instance;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('Email scheduler already running');
      return;
    }

    try {
      // Initialize email service
      await emailNotificationService.initialize();
      
      this.isRunning = true;
      
      // Start periodic checks
      this.checkInterval = setInterval(() => {
        this.checkScheduledEmails().catch(console.error);
      }, this.CHECK_INTERVAL_MS);

      // Run initial check
      await this.checkScheduledEmails();
      
      console.log('Email scheduler service started');
    } catch (error) {
      console.error('Failed to start email scheduler:', error);
      throw error;
    }
  }

  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    
    this.isRunning = false;
    console.log('Email scheduler service stopped');
  }

  isActive(): boolean {
    return this.isRunning;
  }

  private async checkScheduledEmails(): Promise<void> {
    try {
      const schedules = await emailNotificationService.getSchedules();
      const now = new Date();

      console.log(`Checking ${schedules.length} schedules at ${now.toISOString()}`);

      for (const schedule of schedules) {
        if (!schedule.isActive) continue;

        const nextScheduled = schedule.nextScheduled ? new Date(schedule.nextScheduled) : null;
        
        if (nextScheduled && nextScheduled <= now) {
          console.log(`Triggering scheduled email: ${schedule.name} (${schedule.id})`);
          await this.triggerScheduledEmail(schedule.id);
        }
      }
    } catch (error) {
      console.error('Error checking scheduled emails:', error);
    }
  }

  private async triggerScheduledEmail(scheduleId: string): Promise<void> {
    try {
      console.log(`Triggering scheduled email for: ${scheduleId}`);
      
      // Get the schedule from email notification service
      const schedules = await emailNotificationService.getSchedules();
      const schedule = schedules.find(s => s.id === scheduleId);
      
      if (!schedule) {
        console.error(`Schedule ${scheduleId} not found`);
        return;
      }

      if (!schedule.isActive) {
        console.log(`Schedule ${scheduleId} is not active, skipping`);
        return;
      }

      // Get template
      const templates = await emailNotificationService.getTemplates();
      const template = templates.find(t => t.id === schedule.templateId);
      
      if (!template) {
        console.error(`Template ${schedule.templateId} not found for schedule ${scheduleId}`);
        return;
      }

      console.log(`Sending ${template.name} to ${schedule.recipients.length} recipients`);
      
      // Generate report data based on template type
      const reportData = await this.generateReportData(schedule.templateId);
      
      // Send emails to all recipients
      let successCount = 0;
      let failureCount = 0;
      
      for (const recipient of schedule.recipients) {
        try {
          const emailContent = this.populateTemplate(template, reportData);
          await this.sendEmail(recipient.email, emailContent.subject, emailContent.html, emailContent.text);
          
          // Log successful send
          await this.logEmailSent(scheduleId, schedule.templateId, recipient.email, emailContent.subject, 'sent');
          successCount++;
          
          console.log(`✅ Email sent to ${recipient.email}`);
        } catch (error) {
          console.error(`❌ Failed to send email to ${recipient.email}:`, error);
          
          // Log failed send
          await this.logEmailSent(
            scheduleId, 
            schedule.templateId, 
            recipient.email, 
            template.subject, 
            'failed', 
            error instanceof Error ? error.message : 'Unknown error'
          );
          failureCount++;
        }
      }

      // Update schedule with last sent time and calculate next run
      const now = new Date();
      const nextScheduled = this.calculateNextScheduledTime(schedule.schedule);
      
      schedule.lastSent = now;
      schedule.nextScheduled = nextScheduled;
      
      await emailNotificationService.saveSchedule(schedule);
      
      console.log(`📊 Email batch completed for ${scheduleId}: ${successCount} sent, ${failureCount} failed`);
      console.log(`⏰ Next scheduled: ${nextScheduled.toISOString()}`);
      
    } catch (error) {
      console.error(`Failed to trigger scheduled email ${scheduleId}:`, error);
    }
  }

  private async simulateEmailSending(scheduleId: string): Promise<void> {
    // This method is now deprecated in favor of the actual implementation
    console.log(`Legacy simulation method called for schedule: ${scheduleId}`);
  }

  private async generateReportData(templateId: string): Promise<Record<string, string>> {
    // Generate mock performance data based on template type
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

  private populateTemplate(template: any, data: Record<string, string>): {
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
    // Mock email sending implementation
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

  private async logEmailSent(
    scheduleId: string, 
    templateId: string, 
    recipient: string, 
    subject: string, 
    status: 'sent' | 'failed', 
    error?: string
  ): Promise<void> {
    try {
      const logs = await spark.kv.get<any[]>('email-logs') || [];
      const logEntry = {
        id: `${Date.now()}-${recipient}`,
        scheduleId,
        templateId,
        recipient,
        subject,
        sentAt: new Date(),
        status,
        error
      };
      
      logs.unshift(logEntry);
      
      // Keep only last 1000 logs
      if (logs.length > 1000) {
        logs.splice(1000);
      }
      
      await spark.kv.set('email-logs', logs);
    } catch (error) {
      console.error('Failed to log email send:', error);
    }
  }

  private calculateNextScheduledTime(schedule: any): Date {
    const now = new Date();
    const next = new Date();
    
    if (schedule.frequency === 'weekly') {
      const dayOfWeek = schedule.dayOfWeek || 0;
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

  async getSchedulerStatus(): Promise<{
    isRunning: boolean;
    nextCheck: Date | null;
    activeSchedules: number;
    lastCheck: Date | null;
  }> {
    const schedules = await emailNotificationService.getSchedules();
    const activeSchedules = schedules.filter(s => s.isActive).length;
    
    let nextCheck: Date | null = null;
    if (this.isRunning) {
      nextCheck = new Date();
      nextCheck.setMilliseconds(nextCheck.getMilliseconds() + this.CHECK_INTERVAL_MS);
    }

    return {
      isRunning: this.isRunning,
      nextCheck,
      activeSchedules,
      lastCheck: new Date() // In a real implementation, you'd track this
    };
  }

  async forceCheck(): Promise<void> {
    console.log('Forcing email schedule check...');
    await this.checkScheduledEmails();
  }
}

// Auto-start the scheduler when this module is imported
const emailScheduler = EmailSchedulerService.getInstance();

// Start the scheduler automatically
setTimeout(() => {
  emailScheduler.start().catch(console.error);
}, 2000); // Small delay to ensure everything is initialized

export default emailScheduler;