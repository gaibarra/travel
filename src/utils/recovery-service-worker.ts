/**
 * Recovery Service Worker
 * Provides offline error detection and automatic recovery
 */

// Recovery service worker for offline error detection
export class RecoveryServiceWorker {
  private static instance: RecoveryServiceWorker;
  private isOnline = navigator.onLine;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 1000;

  static getInstance(): RecoveryServiceWorker {
    if (!RecoveryServiceWorker.instance) {
      RecoveryServiceWorker.instance = new RecoveryServiceWorker();
    }
    return RecoveryServiceWorker.instance;
  }

  initialize(): void {
    this.setupNetworkListeners();
    this.setupErrorListeners();
    this.setupPerformanceMonitoring();
  }

  private setupNetworkListeners(): void {
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.reconnectAttempts = 0;
      this.handleNetworkReconnection();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      this.handleNetworkDisconnection();
    });
  }

  private setupErrorListeners(): void {
    // Global error handler
    window.addEventListener('error', (event) => {
      this.handleError(event.error, 'global');
    });

    // Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      this.handleError(event.reason, 'promise');
    });

    // Resource loading errors
    window.addEventListener('error', (event) => {
      if (event.target !== window) {
        this.handleResourceError(event);
      }
    }, true);
  }

  private setupPerformanceMonitoring(): void {
    // Monitor for memory leaks
    setInterval(() => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        if (memory.usedJSHeapSize > memory.totalJSHeapSize * 0.9) {
          console.warn('High memory usage detected');
          this.suggestRecovery('memory');
        }
      }
    }, 30000);

    // Monitor for slow performance
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (entry.duration > 3000) {
            console.warn('Slow operation detected:', entry.name);
            this.suggestRecovery('performance');
          }
        });
      });

      observer.observe({ entryTypes: ['measure', 'navigation', 'paint'] });
    }
  }

  private handleError(error: any, type: string): void {
    console.error(`Recovery SW: ${type} error detected:`, error);

    const errorMessage = error?.message || error?.toString() || 'Unknown error';
    
    // Categorize error and suggest appropriate recovery
    if (errorMessage.includes('chunk') || errorMessage.includes('loading')) {
      this.suggestRecovery('chunk');
    } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
      this.suggestRecovery('network');
    } else if (errorMessage.includes('storage') || errorMessage.includes('quota')) {
      this.suggestRecovery('storage');
    } else if (errorMessage.includes('memory')) {
      this.suggestRecovery('memory');
    } else {
      this.suggestRecovery('general');
    }
  }

  private handleResourceError(event: Event): void {
    const target = event.target as HTMLElement;
    const tagName = target.tagName?.toLowerCase();
    
    console.warn('Resource loading failed:', target);

    if (tagName === 'script') {
      this.suggestRecovery('script');
    } else if (tagName === 'link') {
      this.suggestRecovery('stylesheet');
    } else if (tagName === 'img') {
      this.suggestRecovery('image');
    }
  }

  private handleNetworkDisconnection(): void {
    console.warn('Network disconnected');
    
    // Store current state before going offline
    if (window.spark?.kv) {
      window.spark.kv.set('offline-state', {
        timestamp: Date.now(),
        url: window.location.href,
        userAgent: navigator.userAgent
      }).catch(console.error);
    }

    // Show offline notification
    this.showNotification('Network disconnected. Working in offline mode.', 'warning');
  }

  private handleNetworkReconnection(): void {
    console.log('Network reconnected');
    
    // Restore state and sync if needed
    this.showNotification('Network reconnected. Syncing data...', 'success');
    
    // Attempt to reload critical resources
    this.reloadCriticalResources();
  }

  private async reloadCriticalResources(): Promise<void> {
    try {
      // Check if main app is still functional
      const healthCheck = await fetch(window.location.origin, { 
        method: 'HEAD',
        cache: 'no-cache'
      });

      if (!healthCheck.ok) {
        this.suggestRecovery('reload');
      }
    } catch (error) {
      console.error('Health check failed:', error);
      this.suggestRecovery('network');
    }
  }

  private suggestRecovery(type: string): void {
    const suggestions = {
      chunk: 'Page resources failed to load. Try refreshing the page.',
      network: 'Network issues detected. Check your connection and try again.',
      storage: 'Storage quota exceeded. Consider clearing old data.',
      memory: 'High memory usage detected. Consider closing other tabs.',
      script: 'JavaScript resources failed to load. Try refreshing the page.',
      stylesheet: 'Style resources failed to load. The page may look broken.',
      image: 'Image resources failed to load.',
      performance: 'Slow performance detected. Consider refreshing the page.',
      reload: 'Application may be corrupted. Consider reloading.',
      general: 'An error occurred. Try refreshing if issues persist.'
    };

    const message = suggestions[type as keyof typeof suggestions] || suggestions.general;
    
    // Store recovery suggestion
    if (window.spark?.kv) {
      window.spark.kv.set('recovery-suggestion', {
        type,
        message,
        timestamp: Date.now()
      }).catch(console.error);
    }

    // Show user notification
    this.showNotification(message, 'error');
  }

  private showNotification(message: string, type: 'success' | 'warning' | 'error'): void {
    // Try to use the app's toast system if available
    if (typeof window !== 'undefined' && 'toast' in window) {
      const toast = (window as any).toast;
      switch (type) {
        case 'success':
          toast.success(message);
          break;
        case 'warning':
          toast.warning(message);
          break;
        case 'error':
          toast.error(message);
          break;
      }
    } else {
      // Fallback to console
      console.log(`[${type.toUpperCase()}] ${message}`);
    }
  }

  // Public API for manual recovery operations
  async performEmergencyReload(): Promise<void> {
    try {
      // Clear service worker cache
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(
          cacheNames.map(cacheName => caches.delete(cacheName))
        );
      }

      // Force reload
      window.location.reload();
    } catch (error) {
      console.error('Emergency reload failed:', error);
      window.location.href = window.location.href;
    }
  }

  getConnectionStatus(): boolean {
    return this.isOnline;
  }

  getReconnectAttempts(): number {
    return this.reconnectAttempts;
  }
}

// Auto-initialize when imported
if (typeof window !== 'undefined') {
  const recoveryServiceWorker = RecoveryServiceWorker.getInstance();
  recoveryServiceWorker.initialize();
  
  // Expose for debugging
  (window as any).recoveryServiceWorker = recoveryServiceWorker;
}

export default RecoveryServiceWorker;