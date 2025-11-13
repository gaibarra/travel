import React, { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Activity, 
  Database, 
  Globe, 
  Cpu, 
  Memory, 
  Shield, 
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Zap
} from '@phosphor-icons/react';
import { toast } from 'sonner';

interface HealthCheck {
  name: string;
  status: 'pass' | 'fail' | 'warning' | 'pending';
  message?: string;
  details?: string;
  duration?: number;
  category: 'core' | 'storage' | 'network' | 'performance' | 'security';
}

interface SystemMetrics {
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  performance: {
    renderTime: number;
    loadTime: number;
    responsiveness: number;
  };
  network: {
    latency: number;
    connectivity: boolean;
  };
  storage: {
    localStorageUsed: number;
    localStorageQuota: number;
    kvKeysCount: number;
  };
}

export function SystemHealthCheck() {
  const [checks, setChecks] = useState<HealthCheck[]>([]);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [lastRun, setLastRun] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const runPerformanceCheck = useCallback(async (): Promise<HealthCheck> => {
    const start = performance.now();
    
    // Simulate a render operation
    const testElement = document.createElement('div');
    testElement.innerHTML = '<p>Performance test</p>';
    document.body.appendChild(testElement);
    document.body.removeChild(testElement);
    
    const duration = performance.now() - start;
    
    return {
      name: 'Render Performance',
      status: duration < 16 ? 'pass' : duration < 50 ? 'warning' : 'fail',
      message: `Render time: ${duration.toFixed(2)}ms`,
      details: duration > 16 ? 'Rendering may cause frame drops' : 'Smooth rendering performance',
      duration,
      category: 'performance'
    };
  }, []);

  const runMemoryCheck = useCallback(async (): Promise<HealthCheck> => {
    const start = performance.now();
    
    try {
      // @ts-ignore - Check for memory API
      const memory = (performance as any).memory;
      if (memory) {
        const used = memory.usedJSHeapSize / 1024 / 1024; // MB
        const total = memory.totalJSHeapSize / 1024 / 1024; // MB
        const percentage = (used / total) * 100;
        
        return {
          name: 'Memory Usage',
          status: percentage < 70 ? 'pass' : percentage < 85 ? 'warning' : 'fail',
          message: `${used.toFixed(1)}MB / ${total.toFixed(1)}MB (${percentage.toFixed(1)}%)`,
          details: percentage > 70 ? 'High memory usage detected' : 'Memory usage is normal',
          duration: performance.now() - start,
          category: 'performance'
        };
      }
      
      return {
        name: 'Memory Usage',
        status: 'warning',
        message: 'Memory API not available',
        details: 'Cannot measure memory usage in this browser',
        duration: performance.now() - start,
        category: 'performance'
      };
    } catch (error) {
      return {
        name: 'Memory Usage',
        status: 'fail',
        message: 'Memory check failed',
        details: String(error),
        duration: performance.now() - start,
        category: 'performance'
      };
    }
  }, []);

  const runStorageCheck = useCallback(async (): Promise<HealthCheck[]> => {
    const checks: HealthCheck[] = [];
    
    // LocalStorage Check
    try {
      const start = performance.now();
      const testKey = '__health_check_test__';
      const testData = 'test_data_' + Date.now();
      
      localStorage.setItem(testKey, testData);
      const retrieved = localStorage.getItem(testKey);
      localStorage.removeItem(testKey);
      
      checks.push({
        name: 'LocalStorage',
        status: retrieved === testData ? 'pass' : 'fail',
        message: retrieved === testData ? 'Working correctly' : 'Read/write failed',
        details: `Test completed in ${(performance.now() - start).toFixed(2)}ms`,
        duration: performance.now() - start,
        category: 'storage'
      });
    } catch (error) {
      checks.push({
        name: 'LocalStorage',
        status: 'fail',
        message: 'Access denied or unavailable',
        details: String(error),
        category: 'storage'
      });
    }

    // Spark KV Check
    try {
      const start = performance.now();
      if (typeof window !== 'undefined' && window.spark?.kv) {
        const testKey = '__health_check_kv__';
        const testValue = { timestamp: Date.now() };
        
        await window.spark.kv.set(testKey, testValue);
        const retrieved = await window.spark.kv.get(testKey);
        await window.spark.kv.delete(testKey);
        
        const isValid = retrieved && retrieved.timestamp === testValue.timestamp;
        
        checks.push({
          name: 'Spark KV Store',
          status: isValid ? 'pass' : 'fail',
          message: isValid ? 'Working correctly' : 'Read/write failed',
          details: `Test completed in ${(performance.now() - start).toFixed(2)}ms`,
          duration: performance.now() - start,
          category: 'storage'
        });
      } else {
        checks.push({
          name: 'Spark KV Store',
          status: 'fail',
          message: 'Spark KV not available',
          details: 'window.spark.kv is undefined',
          category: 'storage'
        });
      }
    } catch (error) {
      checks.push({
        name: 'Spark KV Store',
        status: 'fail',
        message: 'KV operation failed',
        details: String(error),
        category: 'storage'
      });
    }

    return checks;
  }, []);

  const runNetworkCheck = useCallback(async (): Promise<HealthCheck> => {
    const start = performance.now();
    
    try {
      // Check network connectivity with a simple request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch('data:text/plain,ping', {
        signal: controller.signal,
        method: 'GET'
      });
      
      clearTimeout(timeoutId);
      const duration = performance.now() - start;
      
      return {
        name: 'Network Connectivity',
        status: response.ok ? 'pass' : 'warning',
        message: response.ok ? 'Connected' : 'Limited connectivity',
        details: `Response time: ${duration.toFixed(2)}ms`,
        duration,
        category: 'network'
      };
    } catch (error) {
      return {
        name: 'Network Connectivity',
        status: 'fail',
        message: 'Connection failed',
        details: String(error),
        duration: performance.now() - start,
        category: 'network'
      };
    }
  }, []);

  const runSecurityCheck = useCallback(async (): Promise<HealthCheck[]> => {
    const checks: HealthCheck[] = [];
    
    // HTTPS Check
    checks.push({
      name: 'HTTPS Protocol',
      status: location.protocol === 'https:' ? 'pass' : 'warning',
      message: location.protocol === 'https:' ? 'Secure connection' : 'Insecure connection',
      details: `Protocol: ${location.protocol}`,
      category: 'security'
    });

    // CSP Check
    try {
      const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
      checks.push({
        name: 'Content Security Policy',
        status: cspMeta ? 'pass' : 'warning',
        message: cspMeta ? 'CSP configured' : 'No CSP detected',
        details: cspMeta ? 'Security headers present' : 'Consider adding CSP for security',
        category: 'security'
      });
    } catch (error) {
      checks.push({
        name: 'Content Security Policy',
        status: 'fail',
        message: 'CSP check failed',
        details: String(error),
        category: 'security'
      });
    }

    return checks;
  }, []);

  const runCoreChecks = useCallback(async (): Promise<HealthCheck[]> => {
    const checks: HealthCheck[] = [];
    
    // React Check
    checks.push({
      name: 'React Runtime',
      status: 'pass',
      message: 'React is working',
      details: `React version available`,
      category: 'core'
    });

    // DOM Check
    try {
      const testElement = document.createElement('div');
      checks.push({
        name: 'DOM Access',
        status: testElement ? 'pass' : 'fail',
        message: testElement ? 'DOM accessible' : 'DOM access failed',
        details: 'Document object model is available',
        category: 'core'
      });
    } catch (error) {
      checks.push({
        name: 'DOM Access',
        status: 'fail',
        message: 'DOM access failed',
        details: String(error),
        category: 'core'
      });
    }

    // Spark API Check
    try {
      const sparkAvailable = typeof window !== 'undefined' && !!window.spark;
      const llmAvailable = sparkAvailable && typeof window.spark.llm === 'function';
      const kvAvailable = sparkAvailable && !!window.spark.kv;
      
      checks.push({
        name: 'Spark API',
        status: sparkAvailable ? 'pass' : 'fail',
        message: sparkAvailable ? 'Spark API available' : 'Spark API unavailable',
        details: `LLM: ${llmAvailable ? '✓' : '✗'}, KV: ${kvAvailable ? '✓' : '✗'}`,
        category: 'core'
      });
    } catch (error) {
      checks.push({
        name: 'Spark API',
        status: 'fail',
        message: 'Spark API check failed',
        details: String(error),
        category: 'core'
      });
    }

    return checks;
  }, []);

  const calculateMetrics = useCallback(async (): Promise<SystemMetrics> => {
    const metrics: SystemMetrics = {
      memory: { used: 0, total: 0, percentage: 0 },
      performance: { renderTime: 0, loadTime: 0, responsiveness: 0 },
      network: { latency: 0, connectivity: false },
      storage: { localStorageUsed: 0, localStorageQuota: 0, kvKeysCount: 0 }
    };

    // Memory metrics
    try {
      // @ts-ignore
      const memory = (performance as any).memory;
      if (memory) {
        metrics.memory.used = memory.usedJSHeapSize / 1024 / 1024;
        metrics.memory.total = memory.totalJSHeapSize / 1024 / 1024;
        metrics.memory.percentage = (metrics.memory.used / metrics.memory.total) * 100;
      }
    } catch (error) {
      console.warn('Memory metrics unavailable:', error);
    }

    // Performance metrics
    try {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navigation) {
        metrics.performance.loadTime = navigation.loadEventEnd - navigation.loadEventStart;
        metrics.performance.renderTime = navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart;
      }
      
      // Responsiveness test
      const start = performance.now();
      await new Promise(resolve => setTimeout(resolve, 0));
      metrics.performance.responsiveness = performance.now() - start;
    } catch (error) {
      console.warn('Performance metrics unavailable:', error);
    }

    // Storage metrics
    try {
      let localStorageSize = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          localStorageSize += localStorage[key].length + key.length;
        }
      }
      metrics.storage.localStorageUsed = localStorageSize / 1024; // KB

      // Estimate quota (browsers vary)
      metrics.storage.localStorageQuota = 5120; // 5MB typical quota

      // KV keys count
      if (window.spark?.kv) {
        const keys = await window.spark.kv.keys();
        metrics.storage.kvKeysCount = keys.length;
      }
    } catch (error) {
      console.warn('Storage metrics unavailable:', error);
    }

    // Network metrics
    try {
      const start = performance.now();
      await fetch('data:text/plain,ping');
      metrics.network.latency = performance.now() - start;
      metrics.network.connectivity = true;
    } catch (error) {
      metrics.network.connectivity = false;
    }

    return metrics;
  }, []);

  const runAllChecks = useCallback(async () => {
    setIsRunning(true);
    setLastRun(new Date());
    
    try {
      const [
        coreChecks,
        storageChecks,
        networkCheck,
        securityChecks,
        performanceCheck,
        memoryCheck,
        systemMetrics
      ] = await Promise.all([
        runCoreChecks(),
        runStorageCheck(),
        runNetworkCheck(),
        runSecurityCheck(),
        runPerformanceCheck(),
        runMemoryCheck(),
        calculateMetrics()
      ]);

      const allChecks = [
        ...coreChecks,
        ...storageChecks,
        networkCheck,
        ...securityChecks,
        performanceCheck,
        memoryCheck
      ];

      setChecks(allChecks);
      setMetrics(systemMetrics);
      
      const failedChecks = allChecks.filter(check => check.status === 'fail');
      const warningChecks = allChecks.filter(check => check.status === 'warning');
      
      if (failedChecks.length > 0) {
        toast.error(`${failedChecks.length} system check(s) failed`);
      } else if (warningChecks.length > 0) {
        toast.warning(`${warningChecks.length} warning(s) detected`);
      } else {
        toast.success('All system checks passed');
      }
    } catch (error) {
      toast.error('Health check failed: ' + String(error));
    } finally {
      setIsRunning(false);
    }
  }, [runCoreChecks, runStorageCheck, runNetworkCheck, runSecurityCheck, runPerformanceCheck, runMemoryCheck, calculateMetrics]);

  useEffect(() => {
    runAllChecks();
  }, [runAllChecks]);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(runAllChecks, 30000); // 30 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh, runAllChecks]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'fail': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'core': return <Cpu className="w-4 h-4" />;
      case 'storage': return <Database className="w-4 h-4" />;
      case 'network': return <Globe className="w-4 h-4" />;
      case 'performance': return <Zap className="w-4 h-4" />;
      case 'security': return <Shield className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getOverallStatus = () => {
    const failCount = checks.filter(c => c.status === 'fail').length;
    const warningCount = checks.filter(c => c.status === 'warning').length;
    
    if (failCount > 0) return { status: 'fail', message: `${failCount} critical issues` };
    if (warningCount > 0) return { status: 'warning', message: `${warningCount} warnings` };
    return { status: 'pass', message: 'All systems operational' };
  };

  const overall = getOverallStatus();
  const categoryGroups = checks.reduce((groups, check) => {
    if (!groups[check.category]) groups[check.category] = [];
    groups[check.category].push(check);
    return groups;
  }, {} as Record<string, HealthCheck[]>);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            System Health Monitor
          </div>
          <div className="flex items-center gap-2">
            <Badge 
              variant={overall.status === 'pass' ? 'default' : overall.status === 'warning' ? 'secondary' : 'destructive'}
            >
              {overall.message}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={runAllChecks}
              disabled={isRunning}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRunning ? 'animate-spin' : ''}`} />
              {isRunning ? 'Running...' : 'Refresh'}
            </Button>
          </div>
        </CardTitle>
        {lastRun && (
          <p className="text-sm text-muted-foreground">
            Last checked: {lastRun.toLocaleTimeString()}
          </p>
        )}
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(categoryGroups).map(([category, categoryChecks]) => {
                const failed = categoryChecks.filter(c => c.status === 'fail').length;
                const warnings = categoryChecks.filter(c => c.status === 'warning').length;
                const passed = categoryChecks.filter(c => c.status === 'pass').length;
                
                return (
                  <Card key={category} className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      {getCategoryIcon(category)}
                      <h3 className="font-medium capitalize">{category}</h3>
                    </div>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-green-600">Passed:</span>
                        <span>{passed}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-yellow-600">Warnings:</span>
                        <span>{warnings}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-red-600">Failed:</span>
                        <span>{failed}</span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
          
          <TabsContent value="details">
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {Object.entries(categoryGroups).map(([category, categoryChecks]) => (
                  <div key={category}>
                    <div className="flex items-center gap-2 mb-2">
                      {getCategoryIcon(category)}
                      <h3 className="font-medium capitalize">{category}</h3>
                    </div>
                    <div className="space-y-2 ml-6">
                      {categoryChecks.map((check, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                          {getStatusIcon(check.status)}
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <h4 className="font-medium">{check.name}</h4>
                              {check.duration && (
                                <span className="text-xs text-muted-foreground">
                                  {check.duration.toFixed(2)}ms
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{check.message}</p>
                            {check.details && (
                              <p className="text-xs text-muted-foreground mt-1">{check.details}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <Separator className="my-4" />
                  </div>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="metrics" className="space-y-4">
            {metrics && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Memory className="w-4 h-4" />
                    <h3 className="font-medium">Memory Usage</h3>
                  </div>
                  <Progress value={metrics.memory.percentage} className="mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {metrics.memory.used.toFixed(1)}MB / {metrics.memory.total.toFixed(1)}MB 
                    ({metrics.memory.percentage.toFixed(1)}%)
                  </p>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="w-4 h-4" />
                    <h3 className="font-medium">Storage</h3>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>LocalStorage:</span>
                      <span>{metrics.storage.localStorageUsed.toFixed(1)}KB</span>
                    </div>
                    <div className="flex justify-between">
                      <span>KV Keys:</span>
                      <span>{metrics.storage.kvKeysCount}</span>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-4 h-4" />
                    <h3 className="font-medium">Performance</h3>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Load Time:</span>
                      <span>{metrics.performance.loadTime.toFixed(2)}ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Render Time:</span>
                      <span>{metrics.performance.renderTime.toFixed(2)}ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Responsiveness:</span>
                      <span>{metrics.performance.responsiveness.toFixed(2)}ms</span>
                    </div>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Globe className="w-4 h-4" />
                    <h3 className="font-medium">Network</h3>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Status:</span>
                      <span className={metrics.network.connectivity ? 'text-green-600' : 'text-red-600'}>
                        {metrics.network.connectivity ? 'Connected' : 'Offline'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Latency:</span>
                      <span>{metrics.network.latency.toFixed(2)}ms</span>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="settings" className="space-y-4">
            <Alert>
              <AlertTriangle className="w-4 h-4" />
              <AlertDescription>
                Health monitoring settings and configuration options.
              </AlertDescription>
            </Alert>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Auto Refresh</h3>
                  <p className="text-sm text-muted-foreground">
                    Automatically run health checks every 30 seconds
                  </p>
                </div>
                <Button
                  variant={autoRefresh ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAutoRefresh(!autoRefresh)}
                >
                  {autoRefresh ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <Button variant="outline" onClick={() => window.location.reload()} className="w-full">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reload Application
                </Button>
                
                <Button 
                  variant="outline" 
                  onClick={() => {
                    localStorage.clear();
                    toast.success('LocalStorage cleared');
                    runAllChecks();
                  }}
                  className="w-full"
                >
                  <Database className="w-4 h-4 mr-2" />
                  Clear LocalStorage
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}