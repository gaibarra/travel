/**
 * Comprehensive diagnostic utilities for system health monitoring
 */

export interface DiagnosticResult {
  category: string;
  name: string;
  status: 'pass' | 'fail' | 'warning' | 'info';
  message: string;
  details?: string;
  timestamp: Date;
  duration?: number;
  metadata?: Record<string, any>;
}

export interface SystemInfo {
  browser: {
    name: string;
    version: string;
    userAgent: string;
  };
  device: {
    type: 'mobile' | 'tablet' | 'desktop';
    screenSize: { width: number; height: number };
    pixelRatio: number;
  };
  environment: {
    protocol: string;
    host: string;
    origin: string;
    timezone: string;
    language: string;
  };
  capabilities: {
    localStorage: boolean;
    sessionStorage: boolean;
    webGL: boolean;
    webWorkers: boolean;
    serviceWorkers: boolean;
    geolocation: boolean;
    notifications: boolean;
    clipboard: boolean;
  };
}

class DiagnosticManager {
  private static instance: DiagnosticManager;
  private results: DiagnosticResult[] = [];
  private listeners: ((results: DiagnosticResult[]) => void)[] = [];

  static getInstance(): DiagnosticManager {
    if (!DiagnosticManager.instance) {
      DiagnosticManager.instance = new DiagnosticManager();
    }
    return DiagnosticManager.instance;
  }

  addResult(result: DiagnosticResult): void {
    this.results.push({
      ...result,
      timestamp: new Date()
    });
    this.notifyListeners();
  }

  getResults(): DiagnosticResult[] {
    return [...this.results];
  }

  getResultsByCategory(category: string): DiagnosticResult[] {
    return this.results.filter(r => r.category === category);
  }

  clearResults(): void {
    this.results = [];
    this.notifyListeners();
  }

  subscribe(listener: (results: DiagnosticResult[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.results));
  }
}

export const diagnostics = DiagnosticManager.getInstance();

/**
 * Detect browser information
 */
export function detectBrowser(): { name: string; version: string; userAgent: string } {
  const userAgent = navigator.userAgent;
  
  // Simple browser detection
  let name = 'Unknown';
  let version = 'Unknown';
  
  if (userAgent.includes('Chrome')) {
    name = 'Chrome';
    const match = userAgent.match(/Chrome\/([0-9.]+)/);
    version = match ? match[1] : 'Unknown';
  } else if (userAgent.includes('Firefox')) {
    name = 'Firefox';
    const match = userAgent.match(/Firefox\/([0-9.]+)/);
    version = match ? match[1] : 'Unknown';
  } else if (userAgent.includes('Safari')) {
    name = 'Safari';
    const match = userAgent.match(/Version\/([0-9.]+)/);
    version = match ? match[1] : 'Unknown';
  } else if (userAgent.includes('Edge')) {
    name = 'Edge';
    const match = userAgent.match(/Edge\/([0-9.]+)/);
    version = match ? match[1] : 'Unknown';
  }
  
  return { name, version, userAgent };
}

/**
 * Detect device type and characteristics
 */
export function detectDevice(): {
  type: 'mobile' | 'tablet' | 'desktop';
  screenSize: { width: number; height: number };
  pixelRatio: number;
} {
  const width = window.innerWidth;
  const height = window.innerHeight;
  
  let type: 'mobile' | 'tablet' | 'desktop' = 'desktop';
  if (width < 768) {
    type = 'mobile';
  } else if (width < 1024) {
    type = 'tablet';
  }
  
  return {
    type,
    screenSize: { width, height },
    pixelRatio: window.devicePixelRatio || 1
  };
}

/**
 * Check browser capabilities
 */
export function checkCapabilities(): SystemInfo['capabilities'] {
  const capabilities: SystemInfo['capabilities'] = {
    localStorage: false,
    sessionStorage: false,
    webGL: false,
    webWorkers: false,
    serviceWorkers: false,
    geolocation: false,
    notifications: false,
    clipboard: false
  };

  // LocalStorage
  try {
    localStorage.setItem('__test__', 'test');
    localStorage.removeItem('__test__');
    capabilities.localStorage = true;
  } catch (e) {
    capabilities.localStorage = false;
  }

  // SessionStorage
  try {
    sessionStorage.setItem('__test__', 'test');
    sessionStorage.removeItem('__test__');
    capabilities.sessionStorage = true;
  } catch (e) {
    capabilities.sessionStorage = false;
  }

  // WebGL
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    capabilities.webGL = !!gl;
  } catch (e) {
    capabilities.webGL = false;
  }

  // Web Workers
  capabilities.webWorkers = typeof Worker !== 'undefined';

  // Service Workers
  capabilities.serviceWorkers = 'serviceWorker' in navigator;

  // Geolocation
  capabilities.geolocation = 'geolocation' in navigator;

  // Notifications
  capabilities.notifications = 'Notification' in window;

  // Clipboard
  capabilities.clipboard = 'clipboard' in navigator;

  return capabilities;
}

/**
 * Get comprehensive system information
 */
export function getSystemInfo(): SystemInfo {
  return {
    browser: detectBrowser(),
    device: detectDevice(),
    environment: {
      protocol: location.protocol,
      host: location.host,
      origin: location.origin,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language
    },
    capabilities: checkCapabilities()
  };
}

/**
 * Run performance benchmark
 */
export async function runPerformanceBenchmark(): Promise<{
  renderTime: number;
  computeTime: number;
  memoryUsage?: number;
  domNodes: number;
}> {
  const results = {
    renderTime: 0,
    computeTime: 0,
    memoryUsage: undefined as number | undefined,
    domNodes: 0
  };

  // Render performance test
  const renderStart = performance.now();
  const testDiv = document.createElement('div');
  testDiv.innerHTML = '<div>'.repeat(100) + 'Performance Test' + '</div>'.repeat(100);
  document.body.appendChild(testDiv);
  document.body.removeChild(testDiv);
  results.renderTime = performance.now() - renderStart;

  // Compute performance test
  const computeStart = performance.now();
  let sum = 0;
  for (let i = 0; i < 100000; i++) {
    sum += Math.random() * Math.sin(i);
  }
  results.computeTime = performance.now() - computeStart;

  // Memory usage (if available)
  try {
    // @ts-ignore
    const memory = (performance as any).memory;
    if (memory) {
      results.memoryUsage = memory.usedJSHeapSize / 1024 / 1024; // MB
    }
  } catch (e) {
    // Memory API not available
  }

  // DOM node count
  results.domNodes = document.querySelectorAll('*').length;

  return results;
}

/**
 * Test network connectivity and latency
 */
export async function testNetworkConnectivity(): Promise<{
  connected: boolean;
  latency: number;
  throughput?: number;
}> {
  const results = {
    connected: false,
    latency: 0,
    throughput: undefined as number | undefined
  };

  try {
    const start = performance.now();
    
    // Test with a small data URL to avoid CORS issues
    const response = await fetch('data:text/plain,connectivity-test', {
      method: 'GET',
      cache: 'no-cache'
    });
    
    results.latency = performance.now() - start;
    results.connected = response.ok;

    // Throughput test with larger data
    if (response.ok) {
      const throughputStart = performance.now();
      const largeData = 'x'.repeat(10000); // 10KB
      await fetch(`data:text/plain,${largeData}`);
      const throughputTime = performance.now() - throughputStart;
      results.throughput = (10000 / throughputTime) * 1000; // bytes per second
    }
  } catch (error) {
    results.connected = false;
    results.latency = -1;
  }

  return results;
}

/**
 * Check for memory leaks
 */
export function checkMemoryLeaks(): {
  hasLeaks: boolean;
  details: string[];
  recommendations: string[];
} {
  const details: string[] = [];
  const recommendations: string[] = [];
  let hasLeaks = false;

  try {
    // @ts-ignore
    const memory = (performance as any).memory;
    if (memory) {
      const usedMB = memory.usedJSHeapSize / 1024 / 1024;
      const totalMB = memory.totalJSHeapSize / 1024 / 1024;
      const percentage = (usedMB / totalMB) * 100;

      details.push(`Memory usage: ${usedMB.toFixed(1)}MB / ${totalMB.toFixed(1)}MB (${percentage.toFixed(1)}%)`);

      if (percentage > 80) {
        hasLeaks = true;
        details.push('High memory usage detected');
        recommendations.push('Consider reducing component complexity');
        recommendations.push('Check for unreleased event listeners');
        recommendations.push('Optimize large data structures');
      }
    } else {
      details.push('Memory API not available for detailed analysis');
    }

    // Check for common leak patterns
    const eventListeners = getEventListenerCount();
    if (eventListeners > 100) {
      hasLeaks = true;
      details.push(`High number of event listeners: ${eventListeners}`);
      recommendations.push('Audit event listener cleanup in useEffect hooks');
    }

    // Check DOM node count
    const domNodes = document.querySelectorAll('*').length;
    if (domNodes > 5000) {
      hasLeaks = true;
      details.push(`High DOM node count: ${domNodes}`);
      recommendations.push('Consider virtualizing large lists');
      recommendations.push('Remove unused DOM nodes');
    }

  } catch (error) {
    details.push(`Memory leak check failed: ${error}`);
  }

  return { hasLeaks, details, recommendations };
}

/**
 * Estimate event listener count (approximation)
 */
function getEventListenerCount(): number {
  // This is a rough approximation since there's no direct API
  // to count all event listeners
  const allElements = document.querySelectorAll('*');
  let estimatedCount = 0;
  
  // Common events that might have listeners
  const commonEvents = ['click', 'scroll', 'resize', 'load', 'error'];
  
  allElements.forEach(element => {
    commonEvents.forEach(event => {
      // This is very rough estimation
      if ((element as any)[`on${event}`]) {
        estimatedCount++;
      }
    });
  });

  return estimatedCount;
}

/**
 * Generate system health report
 */
export async function generateHealthReport(): Promise<{
  timestamp: Date;
  systemInfo: SystemInfo;
  performance: Awaited<ReturnType<typeof runPerformanceBenchmark>>;
  network: Awaited<ReturnType<typeof testNetworkConnectivity>>;
  memory: ReturnType<typeof checkMemoryLeaks>;
  overallScore: number;
  issues: string[];
  recommendations: string[];
}> {
  const timestamp = new Date();
  const systemInfo = getSystemInfo();
  const performance = await runPerformanceBenchmark();
  const network = await testNetworkConnectivity();
  const memory = checkMemoryLeaks();
  
  const issues: string[] = [];
  const recommendations: string[] = [];
  let score = 100;

  // Analyze performance
  if (performance.renderTime > 50) {
    score -= 10;
    issues.push('Slow rendering performance');
    recommendations.push('Optimize component rendering');
  }

  if (performance.computeTime > 100) {
    score -= 10;
    issues.push('Slow computation performance');
    recommendations.push('Optimize algorithms and reduce complexity');
  }

  // Analyze network
  if (!network.connected) {
    score -= 20;
    issues.push('Network connectivity issues');
    recommendations.push('Check internet connection');
  } else if (network.latency > 1000) {
    score -= 15;
    issues.push('High network latency');
    recommendations.push('Optimize network requests');
  }

  // Analyze memory
  if (memory.hasLeaks) {
    score -= 25;
    issues.push(...memory.details);
    recommendations.push(...memory.recommendations);
  }

  // Analyze capabilities
  if (!systemInfo.capabilities.localStorage) {
    score -= 5;
    issues.push('LocalStorage unavailable');
    recommendations.push('Implement fallback storage solution');
  }

  return {
    timestamp,
    systemInfo,
    performance,
    network,
    memory,
    overallScore: Math.max(0, score),
    issues,
    recommendations
  };
}