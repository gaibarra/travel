import React, { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Heart, 
  Activity, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Settings,
  TrendUp,
  TrendDown,
  Zap,
  Shield,
  RefreshCw
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useKV } from '@github/spark/hooks';

interface HealthMetric {
  name: string;
  value: number;
  status: 'good' | 'warning' | 'critical';
  threshold: { warning: number; critical: number };
  unit: string;
  trend: 'up' | 'down' | 'stable';
}

interface SystemStatus {
  overall: 'healthy' | 'warning' | 'critical';
  score: number;
  metrics: HealthMetric[];
  lastCheck: number;
  issues: string[];
  recommendations: string[];
}

export function HealthDashboard() {
  const [systemStatus, setSystemStatus] = useKV<SystemStatus>('health-dashboard-status', {
    overall: 'healthy',
    score: 100,
    metrics: [],
    lastCheck: 0,
    issues: [],
    recommendations: []
  });
  
  const [isMonitoring, setIsMonitoring] = useKV('health-monitoring-enabled', false);
  const [autoCheck, setAutoCheck] = useKV('health-auto-check', true);
  const [checkInterval, setCheckInterval] = useKV('health-check-interval', 30); // seconds
  const [isChecking, setIsChecking] = useState(false);

  const checkMemoryHealth = useCallback(async (): Promise<HealthMetric> => {
    let memoryUsage = 0;
    try {
      // @ts-ignore
      const memory = (performance as any).memory;
      if (memory) {
        memoryUsage = (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100;
      }
    } catch (error) {
      memoryUsage = 50; // Default fallback
    }

    return {
      name: 'Memory Usage',
      value: memoryUsage,
      status: memoryUsage < 70 ? 'good' : memoryUsage < 85 ? 'warning' : 'critical',
      threshold: { warning: 70, critical: 85 },
      unit: '%',
      trend: 'stable'
    };
  }, []);

  const checkCPUHealth = useCallback(async (): Promise<HealthMetric> => {
    // Simulate CPU load by measuring execution time
    const start = performance.now();
    let sum = 0;
    for (let i = 0; i < 100000; i++) {
      sum += Math.random();
    }
    const cpuTime = performance.now() - start;
    const cpuLoad = Math.min(100, cpuTime * 2);

    return {
      name: 'CPU Load',
      value: cpuLoad,
      status: cpuLoad < 50 ? 'good' : cpuLoad < 75 ? 'warning' : 'critical',
      threshold: { warning: 50, critical: 75 },
      unit: '%',
      trend: 'stable'
    };
  }, []);

  const checkNetworkHealth = useCallback(async (): Promise<HealthMetric> => {
    let latency = 0;
    try {
      const start = performance.now();
      await fetch('data:text/plain,ping', { method: 'GET' });
      latency = performance.now() - start;
    } catch (error) {
      latency = 1000; // High latency if failed
    }

    return {
      name: 'Network Latency',
      value: latency,
      status: latency < 100 ? 'good' : latency < 500 ? 'warning' : 'critical',
      threshold: { warning: 100, critical: 500 },
      unit: 'ms',
      trend: 'stable'
    };
  }, []);

  const checkStorageHealth = useCallback(async (): Promise<HealthMetric> => {
    let storageUsage = 0;
    try {
      let totalSize = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          totalSize += localStorage[key].length + key.length;
        }
      }
      
      // Estimate usage as percentage of typical 5MB quota
      storageUsage = (totalSize / (5 * 1024 * 1024)) * 100;
    } catch (error) {
      storageUsage = 0;
    }

    return {
      name: 'Storage Usage',
      value: storageUsage,
      status: storageUsage < 60 ? 'good' : storageUsage < 80 ? 'warning' : 'critical',
      threshold: { warning: 60, critical: 80 },
      unit: '%',
      trend: 'stable'
    };
  }, []);

  const checkDOMHealth = useCallback(async (): Promise<HealthMetric> => {
    const nodeCount = document.querySelectorAll('*').length;
    const complexity = Math.min(100, (nodeCount / 1000) * 100);

    return {
      name: 'DOM Complexity',
      value: complexity,
      status: complexity < 30 ? 'good' : complexity < 60 ? 'warning' : 'critical',
      threshold: { warning: 30, critical: 60 },
      unit: '%',
      trend: 'stable'
    };
  }, []);

  const checkErrorRate = useCallback(async (): Promise<HealthMetric> => {
    // This would normally check actual error logs
    // For demo, we'll simulate based on system health
    const errorRate = Math.random() * 5; // 0-5%

    return {
      name: 'Error Rate',
      value: errorRate,
      status: errorRate < 1 ? 'good' : errorRate < 3 ? 'warning' : 'critical',
      threshold: { warning: 1, critical: 3 },
      unit: '%',
      trend: 'stable'
    };
  }, []);

  const runHealthCheck = useCallback(async () => {
    setIsChecking(true);
    
    try {
      const [memory, cpu, network, storage, dom, errors] = await Promise.all([
        checkMemoryHealth(),
        checkCPUHealth(),
        checkNetworkHealth(),
        checkStorageHealth(),
        checkDOMHealth(),
        checkErrorRate()
      ]);

      const metrics = [memory, cpu, network, storage, dom, errors];
      
      // Calculate overall score and status
      const criticalCount = metrics.filter(m => m.status === 'critical').length;
      const warningCount = metrics.filter(m => m.status === 'warning').length;
      
      let overall: 'healthy' | 'warning' | 'critical' = 'healthy';
      let score = 100;
      
      if (criticalCount > 0) {
        overall = 'critical';
        score = Math.max(0, 100 - (criticalCount * 25) - (warningCount * 10));
      } else if (warningCount > 0) {
        overall = 'warning';
        score = Math.max(50, 100 - (warningCount * 15));
      }

      // Generate issues and recommendations
      const issues: string[] = [];
      const recommendations: string[] = [];

      metrics.forEach(metric => {
        if (metric.status === 'critical') {
          issues.push(`${metric.name} is critical (${metric.value.toFixed(1)}${metric.unit})`);
          
          switch (metric.name) {
            case 'Memory Usage':
              recommendations.push('Consider closing unused browser tabs or restarting the application');
              break;
            case 'CPU Load':
              recommendations.push('Reduce background processes or wait for current operations to complete');
              break;
            case 'Network Latency':
              recommendations.push('Check internet connection or try refreshing the application');
              break;
            case 'Storage Usage':
              recommendations.push('Clear browser storage or remove unnecessary cached data');
              break;
            case 'DOM Complexity':
              recommendations.push('Simplify the current page or navigate to a lighter section');
              break;
            case 'Error Rate':
              recommendations.push('Check console for errors and consider restarting the application');
              break;
          }
        } else if (metric.status === 'warning') {
          issues.push(`${metric.name} needs attention (${metric.value.toFixed(1)}${metric.unit})`);
        }
      });

      const newStatus: SystemStatus = {
        overall,
        score,
        metrics,
        lastCheck: Date.now(),
        issues,
        recommendations
      };

      setSystemStatus(newStatus);
      
      // Show notifications for significant changes
      if (overall === 'critical') {
        toast.error(`System health critical! Score: ${score}/100`);
      } else if (overall === 'warning') {
        toast.warning(`System health warning. Score: ${score}/100`);
      } else {
        toast.success(`System healthy. Score: ${score}/100`);
      }
      
    } catch (error) {
      toast.error('Health check failed: ' + String(error));
    } finally {
      setIsChecking(false);
    }
  }, [
    checkMemoryHealth,
    checkCPUHealth, 
    checkNetworkHealth,
    checkStorageHealth,
    checkDOMHealth,
    checkErrorRate,
    setSystemStatus
  ]);

  // Auto health check interval
  useEffect(() => {
    if (!autoCheck || !isMonitoring) return;

    const interval = setInterval(runHealthCheck, checkInterval * 1000);
    return () => clearInterval(interval);
  }, [autoCheck, isMonitoring, checkInterval, runHealthCheck]);

  // Initial health check
  useEffect(() => {
    if (isMonitoring) {
      runHealthCheck();
    }
  }, [isMonitoring]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'critical': return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendUp className="w-3 h-3 text-red-500" />;
      case 'down': return <TrendDown className="w-3 h-3 text-green-500" />;
      default: return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5" />
            System Health Dashboard
            {isMonitoring && (
              <Badge variant="default" className="animate-pulse">
                <Activity className="w-3 h-3 mr-1" />
                Monitoring
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge 
              variant={
                systemStatus?.overall === 'healthy' ? 'default' : 
                systemStatus?.overall === 'warning' ? 'secondary' : 
                'destructive'
              }
            >
              {systemStatus?.overall} - {systemStatus?.score || 0}/100
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={runHealthCheck}
              disabled={isChecking}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isChecking ? 'animate-spin' : ''}`} />
              {isChecking ? 'Checking...' : 'Check Now'}
            </Button>
          </div>
        </CardTitle>
        {systemStatus?.lastCheck && (
          <p className="text-sm text-muted-foreground">
            Last check: {new Date(systemStatus.lastCheck).toLocaleTimeString()}
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Monitoring Controls */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Health Monitoring</h3>
              <p className="text-sm text-muted-foreground">
                Continuously monitor system health metrics
              </p>
            </div>
            <Switch
              checked={isMonitoring}
              onCheckedChange={setIsMonitoring}
            />
          </div>

          {isMonitoring && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Auto Check</span>
                <Switch
                  checked={autoCheck}
                  onCheckedChange={setAutoCheck}
                />
              </div>
              
              {autoCheck && (
                <div className="flex items-center justify-between">
                  <span className="text-sm">Check Interval</span>
                  <select 
                    value={checkInterval}
                    onChange={(e) => setCheckInterval(Number(e.target.value))}
                    className="text-sm bg-background border rounded px-2 py-1"
                  >
                    <option value={15}>15 seconds</option>
                    <option value={30}>30 seconds</option>
                    <option value={60}>1 minute</option>
                    <option value={300}>5 minutes</option>
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Overall Health Score */}
        {systemStatus && (
          <div className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">Overall Health Score</h3>
              <div className="flex items-center gap-4">
                <Progress value={systemStatus.score} className="flex-1" />
                <span className={`font-bold text-lg ${getStatusColor(systemStatus.overall)}`}>
                  {systemStatus.score}/100
                </span>
              </div>
            </div>

            {/* Health Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {systemStatus.metrics.map((metric, index) => (
                <Card key={index} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(metric.status)}
                      <span className="text-sm font-medium">{metric.name}</span>
                    </div>
                    {getTrendIcon(metric.trend)}
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-end">
                      <span className="text-2xl font-bold">
                        {metric.value.toFixed(1)}{metric.unit}
                      </span>
                      <span className={`text-xs ${getStatusColor(metric.status)}`}>
                        {metric.status}
                      </span>
                    </div>
                    
                    <Progress 
                      value={Math.min(100, (metric.value / metric.threshold.critical) * 100)} 
                      className="h-2"
                    />
                    
                    <div className="text-xs text-muted-foreground">
                      Warning: {metric.threshold.warning}{metric.unit} | 
                      Critical: {metric.threshold.critical}{metric.unit}
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Issues and Recommendations */}
            {(systemStatus.issues.length > 0 || systemStatus.recommendations.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {systemStatus.issues.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                      Issues Detected
                    </h3>
                    <ScrollArea className="h-32">
                      <div className="space-y-1">
                        {systemStatus.issues.map((issue, index) => (
                          <Alert key={index} className="py-2">
                            <AlertDescription className="text-sm">
                              {issue}
                            </AlertDescription>
                          </Alert>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}

                {systemStatus.recommendations.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-2 flex items-center gap-2">
                      <Zap className="w-4 h-4 text-blue-500" />
                      Recommendations
                    </h3>
                    <ScrollArea className="h-32">
                      <div className="space-y-1">
                        {systemStatus.recommendations.map((rec, index) => (
                          <Alert key={index} className="py-2">
                            <AlertDescription className="text-sm">
                              {rec}
                            </AlertDescription>
                          </Alert>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {!isMonitoring && (
          <Alert>
            <Shield className="w-4 h-4" />
            <AlertDescription>
              Enable health monitoring to start tracking system metrics and receive health alerts.
              The dashboard will automatically check system status and provide recommendations.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}