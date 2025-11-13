import React from 'react';

/**
 * Runtime Error Detection and Analysis System
 * Captures, categorizes, and provides solutions for runtime errors
 */

export interface RuntimeError {
  id: string;
  timestamp: Date;
  type: 'javascript' | 'promise' | 'resource' | 'network' | 'security' | 'performance';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  stack?: string;
  context: {
    userAgent: string;
    url: string;
    componentStack?: string;
    props?: any;
    state?: any;
  };
  solution?: string;
  impact: 'none' | 'minor' | 'major' | 'blocking';
}

export interface ErrorPattern {
  pattern: RegExp;
  type: RuntimeError['type'];
  severity: RuntimeError['severity'];
  solution: string;
  impact: RuntimeError['impact'];
}

class RuntimeErrorDetector {
  private static instance: RuntimeErrorDetector;
  private errors: RuntimeError[] = [];
  private listeners: ((error: RuntimeError) => void)[] = [];
  private errorPatterns: ErrorPattern[] = [];

  private constructor() {
    this.initializeErrorPatterns();
    this.setupErrorHandlers();
  }

  static getInstance(): RuntimeErrorDetector {
    if (!RuntimeErrorDetector.instance) {
      RuntimeErrorDetector.instance = new RuntimeErrorDetector();
    }
    return RuntimeErrorDetector.instance;
  }

  private initializeErrorPatterns(): void {
    this.errorPatterns = [
      // JavaScript Errors
      {
        pattern: /Cannot read propert(y|ies) of undefined/,
        type: 'javascript',
        severity: 'high',
        solution: 'Add null/undefined checks before accessing object properties. Use optional chaining (?.) operator.',
        impact: 'major'
      },
      {
        pattern: /Cannot read propert(y|ies) of null/,
        type: 'javascript',
        severity: 'high',
        solution: 'Ensure objects are initialized before use. Add null checks or default values.',
        impact: 'major'
      },
      {
        pattern: /is not a function/,
        type: 'javascript',
        severity: 'critical',
        solution: 'Verify function exists and is properly imported. Check for typos in function names.',
        impact: 'blocking'
      },
      {
        pattern: /Maximum call stack size exceeded/,
        type: 'javascript',
        severity: 'critical',
        solution: 'Fix infinite recursion. Add base cases to recursive functions or break circular dependencies.',
        impact: 'blocking'
      },
      {
        pattern: /Out of memory/,
        type: 'performance',
        severity: 'critical',
        solution: 'Optimize memory usage. Remove unused variables, clear intervals, and optimize data structures.',
        impact: 'blocking'
      },
      
      // React-specific Errors
      {
        pattern: /Cannot update a component while rendering a different component/,
        type: 'javascript',
        severity: 'high',
        solution: 'Move state updates to useEffect or event handlers. Avoid setState in render methods.',
        impact: 'major'
      },
      {
        pattern: /Maximum update depth exceeded/,
        type: 'javascript',
        severity: 'critical',
        solution: 'Fix infinite state update loops. Check useEffect dependencies and state update logic.',
        impact: 'blocking'
      },
      {
        pattern: /Hook .* cannot be called conditionally/,
        type: 'javascript',
        severity: 'critical',
        solution: 'Move hooks to component top level. Ensure hooks are called in the same order every render.',
        impact: 'blocking'
      },

      // Network Errors
      {
        pattern: /Failed to fetch/,
        type: 'network',
        severity: 'medium',
        solution: 'Check network connectivity. Implement retry logic and error handling for fetch requests.',
        impact: 'minor'
      },
      {
        pattern: /NetworkError/,
        type: 'network',
        severity: 'medium',
        solution: 'Verify API endpoints and network connectivity. Add offline handling.',
        impact: 'minor'
      },
      {
        pattern: /CORS/,
        type: 'security',
        severity: 'high',
        solution: 'Configure CORS headers on server or use appropriate proxy configuration.',
        impact: 'major'
      },

      // Resource Loading Errors
      {
        pattern: /Loading CSS chunk .* failed/,
        type: 'resource',
        severity: 'medium',
        solution: 'Check if CSS files are accessible. Implement fallback loading or retry mechanism.',
        impact: 'minor'
      },
      {
        pattern: /Loading chunk .* failed/,
        type: 'resource',
        severity: 'medium',
        solution: 'Check if JavaScript chunks are accessible. Implement lazy loading retry logic.',
        impact: 'minor'
      },

      // Performance Issues
      {
        pattern: /Script error/,
        type: 'javascript',
        severity: 'low',
        solution: 'Enable CORS for external scripts or add crossorigin attribute to script tags.',
        impact: 'none'
      }
    ];
  }

  private setupErrorHandlers(): void {
    // Global JavaScript errors
    window.addEventListener('error', (event) => {
      this.handleError({
        type: 'javascript',
        message: event.message,
        stack: event.error?.stack,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    });

    // Unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.handleError({
        type: 'promise',
        message: event.reason?.message || String(event.reason),
        stack: event.reason?.stack
      });
    });

    // Resource loading errors
    window.addEventListener('error', (event) => {
      if (event.target !== window) {
        const target = event.target as HTMLElement;
        this.handleError({
          type: 'resource',
          message: `Failed to load resource: ${target.tagName}`,
          stack: undefined,
          resource: {
            tagName: target.tagName,
            src: (target as any).src || (target as any).href,
            currentSrc: (target as any).currentSrc
          }
        });
      }
    }, true);

    // Performance monitoring
    this.setupPerformanceMonitoring();
  }

  private setupPerformanceMonitoring(): void {
    // Monitor long tasks
    if ('PerformanceObserver' in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.duration > 50) { // Tasks longer than 50ms
              this.handleError({
                type: 'performance',
                message: `Long task detected: ${entry.duration.toFixed(2)}ms`,
                performance: {
                  duration: entry.duration,
                  startTime: entry.startTime,
                  name: entry.name
                }
              });
            }
          }
        });

        observer.observe({ entryTypes: ['longtask'] });
      } catch (e) {
        // PerformanceObserver not supported or configuration error
        console.warn('Performance monitoring not available:', e);
      }
    }

    // Monitor memory usage
    setInterval(() => {
      this.checkMemoryUsage();
    }, 30000); // Check every 30 seconds
  }

  private checkMemoryUsage(): void {
    try {
      // @ts-ignore
      const memory = (performance as any).memory;
      if (memory) {
        const usedMB = memory.usedJSHeapSize / 1024 / 1024;
        const totalMB = memory.totalJSHeapSize / 1024 / 1024;
        const percentage = (usedMB / totalMB) * 100;

        if (percentage > 90) {
          this.handleError({
            type: 'performance',
            message: `High memory usage: ${percentage.toFixed(1)}%`,
            memory: {
              used: usedMB,
              total: totalMB,
              percentage
            }
          });
        }
      }
    } catch (e) {
      // Memory API not available
    }
  }

  private handleError(errorData: any): void {
    const runtimeError: RuntimeError = {
      id: generateErrorId(),
      timestamp: new Date(),
      type: errorData.type || 'javascript',
      severity: 'medium',
      message: errorData.message || 'Unknown error',
      stack: errorData.stack,
      context: {
        userAgent: navigator.userAgent,
        url: window.location.href,
        ...errorData
      },
      impact: 'minor'
    };

    // Analyze error with patterns
    this.analyzeError(runtimeError);

    // Store error
    this.errors.push(runtimeError);

    // Keep only last 100 errors
    if (this.errors.length > 100) {
      this.errors = this.errors.slice(-100);
    }

    // Notify listeners
    this.listeners.forEach(listener => listener(runtimeError));
  }

  private analyzeError(error: RuntimeError): void {
    for (const pattern of this.errorPatterns) {
      if (pattern.pattern.test(error.message)) {
        error.type = pattern.type;
        error.severity = pattern.severity;
        error.solution = pattern.solution;
        error.impact = pattern.impact;
        break;
      }
    }
  }

  // Public API
  getErrors(): RuntimeError[] {
    return [...this.errors];
  }

  getErrorsByType(type: RuntimeError['type']): RuntimeError[] {
    return this.errors.filter(error => error.type === type);
  }

  getErrorsBySeverity(severity: RuntimeError['severity']): RuntimeError[] {
    return this.errors.filter(error => error.severity === severity);
  }

  getCriticalErrors(): RuntimeError[] {
    return this.errors.filter(error => error.severity === 'critical');
  }

  getErrorStats(): {
    total: number;
    byType: Record<string, number>;
    bySeverity: Record<string, number>;
    recentCount: number;
  } {
    const stats = {
      total: this.errors.length,
      byType: {} as Record<string, number>,
      bySeverity: {} as Record<string, number>,
      recentCount: 0
    };

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    this.errors.forEach(error => {
      // Count by type
      stats.byType[error.type] = (stats.byType[error.type] || 0) + 1;
      
      // Count by severity
      stats.bySeverity[error.severity] = (stats.bySeverity[error.severity] || 0) + 1;
      
      // Count recent errors
      if (error.timestamp > oneHourAgo) {
        stats.recentCount++;
      }
    });

    return stats;
  }

  clearErrors(): void {
    this.errors = [];
  }

  subscribe(listener: (error: RuntimeError) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  // Manual error reporting
  reportError(message: string, context?: any): void {
    this.handleError({
      type: 'javascript',
      message,
      ...context
    });
  }

  // Error boundary integration
  reportReactError(error: Error, errorInfo: any): void {
    this.handleError({
      type: 'javascript',
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      errorBoundary: true
    });
  }
}

function generateErrorId(): string {
  return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Export singleton instance
export const runtimeErrorDetector = RuntimeErrorDetector.getInstance();

// React Hook for using error detector
export function useRuntimeErrors() {
  const [errors, setErrors] = React.useState<RuntimeError[]>([]);
  const [stats, setStats] = React.useState(() => runtimeErrorDetector.getErrorStats());

  React.useEffect(() => {
    // Initial load
    setErrors(runtimeErrorDetector.getErrors());
    
    // Subscribe to new errors
    const unsubscribe = runtimeErrorDetector.subscribe((newError) => {
      setErrors(current => [...current, newError]);
      setStats(runtimeErrorDetector.getErrorStats());
    });

    // Update stats periodically
    const interval = setInterval(() => {
      setStats(runtimeErrorDetector.getErrorStats());
    }, 5000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const clearErrors = React.useCallback(() => {
    runtimeErrorDetector.clearErrors();
    setErrors([]);
    setStats(runtimeErrorDetector.getErrorStats());
  }, []);

  const reportError = React.useCallback((message: string, context?: any) => {
    runtimeErrorDetector.reportError(message, context);
  }, []);

  return {
    errors,
    stats,
    clearErrors,
    reportError,
    getCriticalErrors: () => runtimeErrorDetector.getCriticalErrors(),
    getErrorsByType: (type: RuntimeError['type']) => runtimeErrorDetector.getErrorsByType(type),
    getErrorsBySeverity: (severity: RuntimeError['severity']) => runtimeErrorDetector.getErrorsBySeverity(severity)
  };
}