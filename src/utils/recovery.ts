// Emergency recovery utilities for the application

export enum RecoveryLevel {
  SOFT = 'soft',
  MEDIUM = 'medium', 
  HARD = 'hard',
  NUCLEAR = 'nuclear'
}

export interface RecoveryResult {
  success: boolean;
  level: RecoveryLevel;
  clearedItems: string[];
  errors: string[];
  timestamp: string;
}

export interface HealthCheck {
  storage: boolean;
  auth: boolean;
  network: boolean;
  rendering: boolean;
  overall: boolean;
}

/**
 * Comprehensive error recovery manager
 */
export class ErrorRecoveryManager {
  private static instance: ErrorRecoveryManager;
  private recoveryAttempts = 0;
  private lastRecovery: Date | null = null;
  private maxRecoveryAttempts = 3;

  static getInstance(): ErrorRecoveryManager {
    if (!ErrorRecoveryManager.instance) {
      ErrorRecoveryManager.instance = new ErrorRecoveryManager();
    }
    return ErrorRecoveryManager.instance;
  }

  /**
   * Perform application health check
   */
  async performHealthCheck(): Promise<HealthCheck> {
    const health: HealthCheck = {
      storage: false,
      auth: false,
      network: false,
      rendering: false,
      overall: false
    };

    try {
      // Storage check - improved with null safety
      if (typeof window !== 'undefined' && window.spark?.kv) {
        try {
          await window.spark.kv.set('health-check', Date.now());
          const value = await window.spark.kv.get('health-check');
          health.storage = value !== undefined && value !== null;
          await window.spark.kv.delete('health-check');
        } catch (storageError) {
          console.warn('KV storage test failed:', storageError);
          health.storage = false;
        }
      }
    } catch (error) {
      console.warn('Storage health check failed:', error);
      health.storage = false;
    }

    try {
      // Auth system check - improved with null safety
      if (typeof window !== 'undefined' && window.spark?.kv) {
        try {
          const authKeys = await window.spark.kv.keys();
          health.auth = Array.isArray(authKeys) && authKeys.some(key => 
            typeof key === 'string' && key.includes('current-user')
          );
        } catch (authError) {
          console.warn('Auth check failed:', authError);
          health.auth = false;
        }
      }
    } catch (error) {
      console.warn('Auth health check failed:', error);
      health.auth = false;
    }

    try {
      // Network check (simple) - improved
      health.network = typeof navigator !== 'undefined' && navigator.onLine === true;
    } catch (error) {
      console.warn('Network health check failed:', error);
      health.network = false;
    }

    try {
      // Rendering check - improved with null safety
      if (typeof document !== 'undefined') {
        const rootElement = document.getElementById('root');
        const errorBoundary = document.querySelector('.error-boundary');
        health.rendering = rootElement !== null && errorBoundary === null;
      } else {
        health.rendering = false;
      }
    } catch (error) {
      console.warn('Rendering health check failed:', error);
      health.rendering = false;
    }

    health.overall = health.storage && health.auth && health.network && health.rendering;
    return health;
  }

  /**
   * Soft recovery - clear temporary data and refresh state
   */
  async softRecovery(): Promise<RecoveryResult> {
    const result: RecoveryResult = {
      success: false,
      level: RecoveryLevel.SOFT,
      clearedItems: [],
      errors: [],
      timestamp: new Date().toISOString()
    };

    try {
      // KV storage cleanup
      if (typeof window !== 'undefined' && window.spark?.kv) {
        try {
          const keys = await window.spark.kv.keys();
          if (Array.isArray(keys)) {
            const tempKeys = keys.filter(key => 
              typeof key === 'string' && (
                key.includes('temp-') || 
                key.includes('cache-') ||
                key.includes('session-')
              )
            );

            for (const key of tempKeys) {
              try {
                await window.spark.kv.delete(key);
                result.clearedItems.push(key);
              } catch (deleteError) {
                result.errors.push(`Failed to delete ${key}: ${deleteError}`);
              }
            }
          }
        } catch (kvError) {
          result.errors.push(`KV operations failed: ${kvError}`);
        }
      }

      // Clear session storage
      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.clear();
          result.clearedItems.push('sessionStorage');
        } catch (sessionError) {
          result.errors.push(`Session storage clear failed: ${sessionError}`);
        }
      }

      result.success = result.errors.length === 0;
    } catch (error) {
      result.errors.push(`Soft recovery error: ${error}`);
    }

    return result;
  }

  /**
   * Medium recovery - clear user data but preserve core settings
   */
  async mediumRecovery(): Promise<RecoveryResult> {
    const result: RecoveryResult = {
      success: false,
      level: RecoveryLevel.MEDIUM,
      clearedItems: [],
      errors: [],
      timestamp: new Date().toISOString()
    };

    try {
      // KV storage cleanup
      if (typeof window !== 'undefined' && window.spark?.kv) {
        try {
          const keys = await window.spark.kv.keys();
          if (Array.isArray(keys)) {
            const userKeys = keys.filter(key => 
              typeof key === 'string' && (
                key.includes('current-user') || 
                key.includes('user-preferences') ||
                key.includes('form-data') ||
                key.includes('temp-')
              )
            );

            for (const key of userKeys) {
              try {
                await window.spark.kv.delete(key);
                result.clearedItems.push(key);
              } catch (deleteError) {
                result.errors.push(`Failed to delete ${key}: ${deleteError}`);
              }
            }
          }
        } catch (kvError) {
          result.errors.push(`KV operations failed: ${kvError}`);
        }
      }

      // Clear most localStorage except critical settings
      if (typeof localStorage !== 'undefined') {
        try {
          const keysToRemove: string[] = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && !key.includes('system-') && !key.includes('config-')) {
              keysToRemove.push(key);
            }
          }
          
          keysToRemove.forEach(key => {
            try {
              localStorage.removeItem(key);
              result.clearedItems.push(`localStorage.${key}`);
            } catch (removeError) {
              result.errors.push(`Failed to remove localStorage ${key}: ${removeError}`);
            }
          });
        } catch (localStorageError) {
          result.errors.push(`localStorage operations failed: ${localStorageError}`);
        }
      }

      result.success = result.errors.length === 0;
    } catch (error) {
      result.errors.push(`Medium recovery error: ${error}`);
    }

    return result;
  }

  /**
   * Hard recovery - clear all data except system critical
   */
  async hardRecovery(): Promise<RecoveryResult> {
    const result: RecoveryResult = {
      success: false,
      level: RecoveryLevel.HARD,
      clearedItems: [],
      errors: [],
      timestamp: new Date().toISOString()
    };

    try {
      // KV storage cleanup
      if (typeof window !== 'undefined' && window.spark?.kv) {
        try {
          const keys = await window.spark.kv.keys();
          if (Array.isArray(keys)) {
            const nonSystemKeys = keys.filter(key => 
              typeof key === 'string' && (
                !key.includes('system-critical') &&
                !key.includes('app-version')
              )
            );

            for (const key of nonSystemKeys) {
              try {
                await window.spark.kv.delete(key);
                result.clearedItems.push(key);
              } catch (deleteError) {
                result.errors.push(`Failed to delete ${key}: ${deleteError}`);
              }
            }
          }
        } catch (kvError) {
          result.errors.push(`KV operations failed: ${kvError}`);
        }
      }

      // Clear all localStorage
      if (typeof localStorage !== 'undefined') {
        try {
          const keys = Object.keys(localStorage);
          localStorage.clear();
          result.clearedItems.push(...keys.map(k => `localStorage.${k}`));
        } catch (localStorageError) {
          result.errors.push(`localStorage clear failed: ${localStorageError}`);
        }
      }

      // Clear all sessionStorage
      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.clear();
          result.clearedItems.push('sessionStorage');
        } catch (sessionError) {
          result.errors.push(`sessionStorage clear failed: ${sessionError}`);
        }
      }

      result.success = result.errors.length === 0;
    } catch (error) {
      result.errors.push(`Hard recovery error: ${error}`);
    }

    return result;
  }

  /**
   * Nuclear recovery - clear everything and force reload
   */
  async nuclearRecovery(): Promise<RecoveryResult> {
    const result: RecoveryResult = {
      success: false,
      level: RecoveryLevel.NUCLEAR,
      clearedItems: [],
      errors: [],
      timestamp: new Date().toISOString()
    };

    try {
      // Clear all KV storage
      if (typeof window !== 'undefined' && window.spark?.kv) {
        try {
          const keys = await window.spark.kv.keys();
          if (Array.isArray(keys)) {
            for (const key of keys) {
              try {
                await window.spark.kv.delete(key);
                result.clearedItems.push(key);
              } catch (deleteError) {
                result.errors.push(`Failed to delete ${key}: ${deleteError}`);
              }
            }
          }
        } catch (kvError) {
          result.errors.push(`KV operations failed: ${kvError}`);
        }
      }

      // Clear all browser storage
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.clear();
          result.clearedItems.push('localStorage');
        } catch (localStorageError) {
          result.errors.push(`localStorage clear failed: ${localStorageError}`);
        }
      }

      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.clear();
          result.clearedItems.push('sessionStorage');
        } catch (sessionError) {
          result.errors.push(`sessionStorage clear failed: ${sessionError}`);
        }
      }

      // Clear IndexedDB if possible
      if (typeof window !== 'undefined' && 'indexedDB' in window) {
        try {
          const databases = await indexedDB.databases();
          for (const db of databases) {
            if (db.name) {
              try {
                indexedDB.deleteDatabase(db.name);
                result.clearedItems.push(`indexedDB.${db.name}`);
              } catch (dbError) {
                result.errors.push(`Failed to delete database ${db.name}: ${dbError}`);
              }
            }
          }
        } catch (error) {
          result.errors.push(`IndexedDB clear error: ${error}`);
        }
      }

      result.success = true;
      
      // Force reload after a short delay
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          window.location.href = window.location.origin;
        }
      }, 1000);

    } catch (error) {
      result.errors.push(`Nuclear recovery error: ${error}`);
    }

    return result;
  }

  /**
   * Auto recovery - intelligently choose recovery level based on health
   */
  async autoRecovery(): Promise<RecoveryResult> {
    // Prevent infinite recovery loops
    if (this.recoveryAttempts >= this.maxRecoveryAttempts) {
      return this.nuclearRecovery();
    }

    this.recoveryAttempts++;
    this.lastRecovery = new Date();

    const health = await this.performHealthCheck();
    
    if (health.overall) {
      // System seems healthy, try soft recovery
      return this.softRecovery();
    } else if (health.storage && health.network) {
      // Storage and network OK, try medium recovery
      return this.mediumRecovery();
    } else if (health.network) {
      // Only network OK, try hard recovery
      return this.hardRecovery();
    } else {
      // Everything is broken, go nuclear
      return this.nuclearRecovery();
    }
  }

  /**
   * Reset recovery attempt counter
   */
  resetRecoveryCounter(): void {
    this.recoveryAttempts = 0;
    this.lastRecovery = null;
  }

  /**
   * Get recovery statistics
   */
  getRecoveryStats() {
    return {
      attempts: this.recoveryAttempts,
      lastRecovery: this.lastRecovery,
      maxAttempts: this.maxRecoveryAttempts
    };
  }
}

// Legacy functions for backward compatibility
export async function emergencyReset(): Promise<boolean> {
  const manager = ErrorRecoveryManager.getInstance();
  const result = await manager.autoRecovery();
  return result.success;
}

export function forceReload(): void {
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

export function isAppCorrupted(): boolean {
  try {
    const currentUrl = window.location.href;
    return currentUrl.includes('error') || 
           document.querySelector('.error-boundary') !== null ||
           !!document.querySelector('[data-error]') ||
           !document.getElementById('root');
  } catch {
    return true;
  }
}

// Auto-detect and recover from critical errors on load
export function initializeRecovery(): void {
  if (typeof window !== 'undefined') {
    const manager = ErrorRecoveryManager.getInstance();
    
    // Listen for unhandled errors
    window.addEventListener('error', async (event) => {
      console.error('Unhandled error detected:', event.error);
      if (event.error?.name === 'ChunkLoadError' || 
          event.error?.message?.includes('Loading chunk')) {
        await manager.softRecovery();
        window.location.reload();
      }
    });

    // Listen for unhandled promise rejections
    window.addEventListener('unhandledrejection', async (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      if (event.reason?.message?.includes('storage') ||
          event.reason?.message?.includes('network')) {
        await manager.mediumRecovery();
      }
    });

    // Reset recovery counter on successful load
    window.addEventListener('load', () => {
      manager.resetRecoveryCounter();
    });
  }
}