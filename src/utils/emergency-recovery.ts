/**
 * Emergency Recovery System - Bulletproof recovery mechanisms
 * This module provides fail-safe recovery options when the main recovery system fails
 */

export enum EmergencyRecoveryLevel {
  IMMEDIATE = 'immediate',
  FORCE_RESET = 'force_reset',
  NUCLEAR = 'nuclear',
  SAFE_MODE = 'safe_mode'
}

export interface EmergencyRecoveryResult {
  success: boolean;
  level: EmergencyRecoveryLevel;
  actions: string[];
  errors: string[];
  timestamp: string;
  requiresReload: boolean;
}

/**
 * Emergency Recovery Manager - Last resort when everything else fails
 */
export class EmergencyRecoveryManager {
  private static instance: EmergencyRecoveryManager;
  private recoveryInProgress = false;

  static getInstance(): EmergencyRecoveryManager {
    if (!EmergencyRecoveryManager.instance) {
      EmergencyRecoveryManager.instance = new EmergencyRecoveryManager();
    }
    return EmergencyRecoveryManager.instance;
  }

  /**
   * Immediate recovery - Fix critical issues without data loss
   */
  async immediateRecovery(): Promise<EmergencyRecoveryResult> {
    if (this.recoveryInProgress) {
      return {
        success: false,
        level: EmergencyRecoveryLevel.IMMEDIATE,
        actions: [],
        errors: ['Recovery already in progress'],
        timestamp: new Date().toISOString(),
        requiresReload: false
      };
    }

    this.recoveryInProgress = true;
    const result: EmergencyRecoveryResult = {
      success: false,
      level: EmergencyRecoveryLevel.IMMEDIATE,
      actions: [],
      errors: [],
      timestamp: new Date().toISOString(),
      requiresReload: false
    };

    try {
      // Clear React error boundaries
      if (typeof document !== 'undefined') {
        const errorBoundaries = document.querySelectorAll('[data-error-boundary]');
        errorBoundaries.forEach(boundary => {
          boundary.removeAttribute('data-error-boundary');
          result.actions.push('Cleared error boundary');
        });
      }

      // Clear any stuck React states
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const keysToRemove = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.includes('react-') || key.includes('_react'))) {
              keysToRemove.push(key);
            }
          }
          keysToRemove.forEach(key => {
            localStorage.removeItem(key);
            result.actions.push(`Removed React state: ${key}`);
          });
        }
      } catch (error) {
        result.errors.push(`LocalStorage cleanup failed: ${error}`);
      }

      // Clear session storage entirely
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.clear();
          result.actions.push('Cleared session storage');
        }
      } catch (error) {
        result.errors.push(`Session storage clear failed: ${error}`);
      }

      result.success = result.errors.length === 0;
    } catch (error) {
      result.errors.push(`Immediate recovery failed: ${error}`);
    } finally {
      this.recoveryInProgress = false;
    }

    return result;
  }

  /**
   * Force reset - Aggressive cleanup and reload
   */
  async forceReset(): Promise<EmergencyRecoveryResult> {
    const result: EmergencyRecoveryResult = {
      success: false,
      level: EmergencyRecoveryLevel.FORCE_RESET,
      actions: [],
      errors: [],
      timestamp: new Date().toISOString(),
      requiresReload: true
    };

    try {
      // Clear all browser storage
      if (typeof localStorage !== 'undefined') {
        try {
          const keyCount = localStorage.length;
          localStorage.clear();
          result.actions.push(`Cleared ${keyCount} localStorage items`);
        } catch (error) {
          result.errors.push(`LocalStorage clear failed: ${error}`);
        }
      }

      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.clear();
          result.actions.push('Cleared session storage');
        } catch (error) {
          result.errors.push(`Session storage clear failed: ${error}`);
        }
      }

      // Clear KV storage using the spark API
      if (typeof window !== 'undefined' && window.spark?.kv) {
        try {
          const keys = await window.spark.kv.keys();
          let clearedCount = 0;
          for (const key of keys) {
            try {
              await window.spark.kv.delete(key);
              clearedCount++;
            } catch (deleteError) {
              result.errors.push(`Failed to delete KV key ${key}: ${deleteError}`);
            }
          }
          result.actions.push(`Cleared ${clearedCount} KV storage items`);
        } catch (error) {
          result.errors.push(`KV storage clear failed: ${error}`);
        }
      }

      // Clear cookies
      if (typeof document !== 'undefined') {
        try {
          const cookies = document.cookie.split(';');
          cookies.forEach(cookie => {
            const eqPos = cookie.indexOf('=');
            const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
            if (name) {
              document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
              result.actions.push(`Cleared cookie: ${name}`);
            }
          });
        } catch (error) {
          result.errors.push(`Cookie clear failed: ${error}`);
        }
      }

      result.success = true;

      // Force reload after a short delay
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          window.location.href = window.location.origin;
        }
      }, 500);

    } catch (error) {
      result.errors.push(`Force reset failed: ${error}`);
    }

    return result;
  }

  /**
   * Nuclear recovery - Complete reset of everything
   */
  async nuclearRecovery(): Promise<EmergencyRecoveryResult> {
    const result: EmergencyRecoveryResult = {
      success: false,
      level: EmergencyRecoveryLevel.NUCLEAR,
      actions: [],
      errors: [],
      timestamp: new Date().toISOString(),
      requiresReload: true
    };

    try {
      // Everything from force reset
      const forceResult = await this.forceReset();
      result.actions.push(...forceResult.actions);
      result.errors.push(...forceResult.errors);

      // Clear IndexedDB
      if (typeof window !== 'undefined' && 'indexedDB' in window) {
        try {
          const databases = await indexedDB.databases();
          for (const db of databases) {
            if (db.name) {
              indexedDB.deleteDatabase(db.name);
              result.actions.push(`Deleted database: ${db.name}`);
            }
          }
        } catch (error) {
          result.errors.push(`IndexedDB clear failed: ${error}`);
        }
      }

      // Clear cache storage
      if (typeof window !== 'undefined' && 'caches' in window) {
        try {
          const cacheNames = await caches.keys();
          for (const cacheName of cacheNames) {
            await caches.delete(cacheName);
            result.actions.push(`Deleted cache: ${cacheName}`);
          }
        } catch (error) {
          result.errors.push(`Cache clear failed: ${error}`);
        }
      }

      // Unregister service workers
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const registration of registrations) {
            await registration.unregister();
            result.actions.push('Unregistered service worker');
          }
        } catch (error) {
          result.errors.push(`Service worker cleanup failed: ${error}`);
        }
      }

      result.success = true;

      // Force reload with cache bypass
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          window.location.href = window.location.origin + '?_cache_bust=' + Date.now();
        }
      }, 1000);

    } catch (error) {
      result.errors.push(`Nuclear recovery failed: ${error}`);
    }

    return result;
  }

  /**
   * Safe mode - Minimal functionality recovery
   */
  async safeMode(): Promise<EmergencyRecoveryResult> {
    const result: EmergencyRecoveryResult = {
      success: false,
      level: EmergencyRecoveryLevel.SAFE_MODE,
      actions: [],
      errors: [],
      timestamp: new Date().toISOString(),
      requiresReload: false
    };

    try {
      // Only clear problematic data, keep user preferences
      if (typeof window !== 'undefined' && window.spark?.kv) {
        try {
          const keys = await window.spark.kv.keys();
          const keysToRemove = keys.filter(key => 
            key.includes('temp-') || 
            key.includes('cache-') ||
            key.includes('error-') ||
            key.includes('session-')
          );
          
          for (const key of keysToRemove) {
            try {
              await window.spark.kv.delete(key);
              result.actions.push(`Removed problematic key: ${key}`);
            } catch (deleteError) {
              result.errors.push(`Failed to delete key ${key}: ${deleteError}`);
            }
          }
        } catch (error) {
          result.errors.push(`Safe mode KV cleanup failed: ${error}`);
        }
      }

      // Clear only temporary localStorage items
      if (typeof localStorage !== 'undefined') {
        try {
          const keysToRemove = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.includes('temp-') || key.includes('cache-') || key.includes('error-'))) {
              keysToRemove.push(key);
            }
          }
          keysToRemove.forEach(key => {
            localStorage.removeItem(key);
            result.actions.push(`Removed temporary item: ${key}`);
          });
        } catch (error) {
          result.errors.push(`Safe mode localStorage cleanup failed: ${error}`);
        }
      }

      result.success = result.errors.length === 0;
    } catch (error) {
      result.errors.push(`Safe mode failed: ${error}`);
    }

    return result;
  }

  /**
   * Check if emergency recovery is needed
   */
  isEmergencyRecoveryNeeded(): boolean {
    try {
      // Check for critical errors
      const hasErrorBoundary = typeof document !== 'undefined' && 
        document.querySelector('[data-error-boundary]') !== null;
      
      // Check for React hydration errors
      const hasHydrationErrors = typeof window !== 'undefined' && 
        window.console && 
        window.console.error.toString().includes('hydration');

      // Check for storage corruption
      let hasStorageIssues = false;
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem('_test', 'test');
          localStorage.removeItem('_test');
        } catch {
          hasStorageIssues = true;
        }
      }

      return hasErrorBoundary || hasHydrationErrors || hasStorageIssues;
    } catch {
      return true;
    }
  }

  /**
   * Auto emergency recovery - Choose the best recovery method
   */
  async autoEmergencyRecovery(): Promise<EmergencyRecoveryResult> {
    // Start with safe mode
    let result = await this.safeMode();
    
    if (!result.success) {
      // Try immediate recovery
      result = await this.immediateRecovery();
      
      if (!result.success) {
        // Try force reset
        result = await this.forceReset();
        
        if (!result.success) {
          // Last resort: nuclear
          result = await this.nuclearRecovery();
        }
      }
    }

    return result;
  }
}

/**
 * Global emergency recovery function
 */
export async function emergencyRecovery(level?: EmergencyRecoveryLevel): Promise<EmergencyRecoveryResult> {
  const manager = EmergencyRecoveryManager.getInstance();
  
  switch (level) {
    case EmergencyRecoveryLevel.IMMEDIATE:
      return manager.immediateRecovery();
    case EmergencyRecoveryLevel.FORCE_RESET:
      return manager.forceReset();
    case EmergencyRecoveryLevel.NUCLEAR:
      return manager.nuclearRecovery();
    case EmergencyRecoveryLevel.SAFE_MODE:
      return manager.safeMode();
    default:
      return manager.autoEmergencyRecovery();
  }
}

/**
 * Initialize emergency recovery system
 */
export function initializeEmergencyRecovery() {
  if (typeof window !== 'undefined') {
    const manager = EmergencyRecoveryManager.getInstance();
    
    // Listen for critical errors
    window.addEventListener('error', async (event) => {
      if (event.error?.name === 'ChunkLoadError' || 
          event.error?.message?.includes('Loading chunk') ||
          event.error?.message?.includes('Loading CSS chunk')) {
        console.warn('Critical loading error detected, initiating emergency recovery');
        await manager.immediateRecovery();
        window.location.reload();
      }
    });

    // Listen for unhandled promise rejections
    window.addEventListener('unhandledrejection', async (event) => {
      if (event.reason?.message?.includes('hydration') ||
          event.reason?.message?.includes('React') ||
          event.reason?.message?.includes('Cannot read properties of null')) {
        console.warn('Critical React error detected, initiating emergency recovery');
        await manager.safeMode();
      }
    });

    // Check if emergency recovery is needed on load
    window.addEventListener('load', () => {
      if (manager.isEmergencyRecoveryNeeded()) {
        console.warn('Emergency recovery needed, initiating automatic recovery');
        manager.autoEmergencyRecovery();
      }
    });

    // Global emergency recovery function
    (window as any).emergencyRecovery = emergencyRecovery;
  }
}