import { enhancedEmailService } from './enhanced-email-service';
import { emailNotificationService } from './email-notification-service';
import emailScheduler from './email-scheduler-service';

interface AutomationConfig {
  isEnabled: boolean;
  autoStart: boolean;
  checkInterval: number; // minutes
  defaultSchedule: {
    frequency: 'weekly' | 'monthly';
    dayOfWeek: number;
    hour: number;
    minute: number;
  };
  notifications: {
    onSuccess: boolean;
    onError: boolean;
    dailySummary: boolean;
  };
}

class EmailAutomationManager {
  private static instance: EmailAutomationManager;
  private isInitialized = false;
  private config: AutomationConfig | null = null;

  static getInstance(): EmailAutomationManager {
    if (!EmailAutomationManager.instance) {
      EmailAutomationManager.instance = new EmailAutomationManager();
    }
    return EmailAutomationManager.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('🚀 Initializing Email Automation System...');

      // Load configuration
      await this.loadConfiguration();

      // Initialize all email services
      await Promise.all([
        enhancedEmailService.initialize(),
        emailNotificationService.initialize()
      ]);

      // Auto-start if configured
      if (this.config?.autoStart && this.config?.isEnabled) {
        await this.startAutomation();
      }

      // Set up default weekly schedule if none exists
      await this.ensureDefaultSchedules();

      this.isInitialized = true;
      console.log('✅ Email Automation System initialized successfully');

      // Send initialization notification
      this.notifyInitialization();

    } catch (error) {
      console.error('❌ Failed to initialize Email Automation System:', error);
      throw error;
    }
  }

  private async loadConfiguration(): Promise<void> {
    const defaultConfig: AutomationConfig = {
      isEnabled: false,
      autoStart: true,
      checkInterval: 1, // Check every minute
      defaultSchedule: {
        frequency: 'weekly',
        dayOfWeek: 1, // Monday
        hour: 9,
        minute: 0
      },
      notifications: {
        onSuccess: true,
        onError: true,
        dailySummary: false
      }
    };

    this.config = await spark.kv.get<AutomationConfig>('email-automation-config') || defaultConfig;
    
    // Save default config if it doesn't exist
    if (!await spark.kv.get<AutomationConfig>('email-automation-config')) {
      await spark.kv.set('email-automation-config', this.config);
    }
  }

  private async ensureDefaultSchedules(): Promise<void> {
    try {
      const schedules = await enhancedEmailService.getSchedules();
      
      if (schedules.length === 0) {
        console.log('📅 Creating default weekly schedule...');
        
        const defaultSchedule = {
          id: `default-weekly-${Date.now()}`,
          name: 'Reporte Semanal Automático',
          description: 'Reporte semanal de rendimiento y métricas del sistema',
          templateId: 'weekly-performance-report',
          recipients: [], // Will be populated when users are added
          schedule: {
            frequency: 'weekly' as const,
            dayOfWeek: this.config?.defaultSchedule.dayOfWeek || 1,
            hour: this.config?.defaultSchedule.hour || 9,
            minute: this.config?.defaultSchedule.minute || 0,
            timezone: 'America/Mexico_City'
          },
          filters: {
            includeMetrics: true,
            includeCharts: false,
            includeTrends: true,
            dateRange: 'week' as const
          },
          isActive: false, // Inactive until recipients are added
          createdAt: new Date(),
          sendCount: 0,
          successCount: 0,
          failureCount: 0
        };

        await enhancedEmailService.saveSchedule(defaultSchedule);
        console.log('✅ Default weekly schedule created');
      }
    } catch (error) {
      console.error('Error creating default schedules:', error);
    }
  }

  async startAutomation(): Promise<void> {
    try {
      console.log('▶️ Starting Email Automation...');
      
      if (!enhancedEmailService.isRunning()) {
        await enhancedEmailService.initialize();
      }

      // Update configuration
      if (this.config) {
        this.config.isEnabled = true;
        await spark.kv.set('email-automation-config', this.config);
      }

      console.log('✅ Email Automation started successfully');
    } catch (error) {
      console.error('❌ Failed to start Email Automation:', error);
      throw error;
    }
  }

  async stopAutomation(): Promise<void> {
    try {
      console.log('⏹️ Stopping Email Automation...');
      
      await enhancedEmailService.stopScheduler();

      // Update configuration
      if (this.config) {
        this.config.isEnabled = false;
        await spark.kv.set('email-automation-config', this.config);
      }

      console.log('✅ Email Automation stopped successfully');
    } catch (error) {
      console.error('❌ Failed to stop Email Automation:', error);
      throw error;
    }
  }

  async createQuickWeeklySetup(emails: string[]): Promise<string> {
    try {
      if (!emails || emails.length === 0) {
        throw new Error('No email addresses provided');
      }

      console.log(`📧 Setting up weekly reports for ${emails.length} recipient(s)...`);

      // Create recipients
      const recipients = emails.map(email => ({
        email,
        name: email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1),
        role: 'manager' as const,
        companyId: 'default',
        department: 'General',
        preferences: {
          frequency: 'weekly' as const,
          reportTypes: ['performance', 'metrics'],
          language: 'es' as const,
          timeZone: 'America/Mexico_City',
          format: 'html' as const
        },
        isActive: true
      }));

      // Create schedule
      const schedule = {
        id: `quick-weekly-${Date.now()}`,
        name: 'Reportes Semanales - Configuración Rápida',
        description: 'Reportes semanales configurados automáticamente',
        templateId: 'weekly-performance-report',
        recipients,
        schedule: {
          frequency: 'weekly' as const,
          dayOfWeek: 1, // Monday
          hour: 9,
          minute: 0,
          timezone: 'America/Mexico_City'
        },
        filters: {
          includeMetrics: true,
          includeCharts: false,
          includeTrends: true,
          dateRange: 'week' as const
        },
        isActive: true,
        createdAt: new Date(),
        sendCount: 0,
        successCount: 0,
        failureCount: 0
      };

      await enhancedEmailService.saveSchedule(schedule);

      // Start automation if not already running
      if (!this.config?.isEnabled) {
        await this.startAutomation();
      }

      console.log(`✅ Quick setup completed for schedule: ${schedule.id}`);
      return schedule.id;

    } catch (error) {
      console.error('❌ Quick setup failed:', error);
      throw error;
    }
  }

  async sendTestReport(email: string, templateId: string = 'weekly-performance-report'): Promise<boolean> {
    try {
      console.log(`🧪 Sending test report to ${email}...`);
      
      const success = await enhancedEmailService.testEmailSending(email, templateId);
      
      if (success) {
        console.log(`✅ Test report sent successfully to ${email}`);
      } else {
        console.log(`❌ Failed to send test report to ${email}`);
      }

      return success;
    } catch (error) {
      console.error('Test report error:', error);
      return false;
    }
  }

  async getSystemStatus(): Promise<{
    isInitialized: boolean;
    isRunning: boolean;
    activeSchedules: number;
    totalRecipients: number;
    lastWeekSent: number;
    successRate: number;
    nextScheduledRun?: Date;
  }> {
    try {
      const stats = await enhancedEmailService.getAdvancedStats();
      const schedules = await enhancedEmailService.getSchedules();
      
      // Find next scheduled run
      const activeSchedules = schedules.filter(s => s.isActive);
      const nextRuns = activeSchedules
        .map(s => s.nextScheduled)
        .filter(date => date)
        .map(date => new Date(date!))
        .sort((a, b) => a.getTime() - b.getTime());

      return {
        isInitialized: this.isInitialized,
        isRunning: enhancedEmailService.isRunning(),
        activeSchedules: stats.activeSchedules,
        totalRecipients: stats.totalRecipients,
        lastWeekSent: stats.lastWeekSent,
        successRate: Math.round(stats.successRate),
        nextScheduledRun: nextRuns.length > 0 ? nextRuns[0] : undefined
      };
    } catch (error) {
      console.error('Error getting system status:', error);
      return {
        isInitialized: this.isInitialized,
        isRunning: false,
        activeSchedules: 0,
        totalRecipients: 0,
        lastWeekSent: 0,
        successRate: 0
      };
    }
  }

  async updateConfiguration(updates: Partial<AutomationConfig>): Promise<void> {
    if (!this.config) return;

    this.config = { ...this.config, ...updates };
    await spark.kv.set('email-automation-config', this.config);
    
    console.log('⚙️ Configuration updated:', updates);
  }

  getConfiguration(): AutomationConfig | null {
    return this.config;
  }

  private notifyInitialization(): void {
    // This could integrate with a notification system
    console.log('📢 Email Automation System is ready for use');
  }

  // Utility method for debugging
  async getDebugInfo(): Promise<{
    config: AutomationConfig | null;
    schedules: any[];
    templates: any[];
    recentLogs: any[];
    stats: any;
  }> {
    const [schedules, templates, logs, stats] = await Promise.all([
      enhancedEmailService.getSchedules(),
      enhancedEmailService.getTemplates(),
      enhancedEmailService.getLogs(),
      enhancedEmailService.getAdvancedStats()
    ]);

    return {
      config: this.config,
      schedules,
      templates,
      recentLogs: logs.slice(0, 10),
      stats
    };
  }
}

// Create singleton instance
export const emailAutomationManager = EmailAutomationManager.getInstance();

// Auto-initialize when this module is imported
setTimeout(() => {
  emailAutomationManager.initialize().catch(error => {
    console.error('Failed to auto-initialize Email Automation:', error);
  });
}, 1000); // Small delay to ensure everything is set up

// Export utilities for quick access
export const setupWeeklyReports = (emails: string[]) => 
  emailAutomationManager.createQuickWeeklySetup(emails);

export const sendTestEmail = (email: string, templateId?: string) => 
  emailAutomationManager.sendTestReport(email, templateId);

export const getEmailSystemStatus = () => 
  emailAutomationManager.getSystemStatus();

export const startEmailAutomation = () => 
  emailAutomationManager.startAutomation();

export const stopEmailAutomation = () => 
  emailAutomationManager.stopAutomation();