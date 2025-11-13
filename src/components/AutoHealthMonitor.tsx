import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Activity, 
  TrendUp, 
  TrendDown, 
  Pause, 
  Play,
  AlertTriangle,
  CheckCircle,
  Monitor,
  Clock,
  Zap,
  Memory,
  Cpu,
  Database
} from '@phosphor-icons/react';
import { toast } from 'sonner';

interface MetricSnapshot {
  timestamp: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  performance: {
    fps: number;
    frameTime: number;
    longTasks: number;
  };
  network: {
    connections: number;
    latency: number;
  };
  dom: {
    nodes: number;
    listeners: number;
  };
}

interface HealthAlert {
  id: string;
  type: 'warning' | 'error' | 'info';
  category: 'memory' | 'performance' | 'network' | 'dom';
  message: string;
  details: string;
  timestamp: number;
  acknowledged: boolean;
}

interface MonitoringConfig {
  enabled: boolean;
  interval: number; // milliseconds
  alertThresholds: {
    memory: number; // percentage
    fps: number; // minimum FPS
    longTasks: number; // max number per interval
    latency: number; // max milliseconds
  };
  historyLimit: number; // max snapshots to keep
}

export function AutoHealthMonitor() {
  const [isRunning, setIsRunning] = useState(false);
  const [snapshots, setSnapshots] = useState<MetricSnapshot[]>([]);
  const [alerts, setAlerts] = useState<HealthAlert[]>([]);
  const [config, setConfig] = useState<MonitoringConfig>({
    enabled: false,
    interval: 5000, // 5 seconds
    alertThresholds: {
      memory: 85, // 85%
      fps: 30, // 30 FPS
      longTasks: 5, // max 5 long tasks
      latency: 1000 // 1 second
    },
    historyLimit: 100
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const fpsCounterRef = useRef({ frames: 0, lastTime: 0, fps: 0 });
  const longTaskObserverRef = useRef<PerformanceObserver | null>(null);
  const longTasksRef = useRef<number>(0);

  // FPS Monitoring
  const updateFPS = useCallback(() => {
    if (!isRunning) return;

    const now = performance.now();
    fpsCounterRef.current.frames++;

    if (now >= fpsCounterRef.current.lastTime + 1000) {
      fpsCounterRef.current.fps = Math.round(
        (fpsCounterRef.current.frames * 1000) / (now - fpsCounterRef.current.lastTime)
      );
      fpsCounterRef.current.frames = 0;
      fpsCounterRef.current.lastTime = now;
    }

    requestAnimationFrame(updateFPS);
  }, [isRunning]);

  // Long Task Observer
  useEffect(() => {
    if ('PerformanceObserver' in window) {
      try {
        longTaskObserverRef.current = new PerformanceObserver((list) => {
          longTasksRef.current += list.getEntries().length;
        });
        
        longTaskObserverRef.current.observe({ entryTypes: ['longtask'] });
      } catch (error) {
        console.warn('Long task observer not supported:', error);
      }
    }

    return () => {
      if (longTaskObserverRef.current) {
        longTaskObserverRef.current.disconnect();
      }
    };
  }, []);

  const collectMetrics = useCallback(async (): Promise<MetricSnapshot> => {
    const timestamp = Date.now();

    // Memory metrics
    let memory = { used: 0, total: 0, percentage: 0 };
    try {
      // @ts-ignore
      const memoryInfo = (performance as any).memory;
      if (memoryInfo) {
        memory.used = memoryInfo.usedJSHeapSize / 1024 / 1024; // MB
        memory.total = memoryInfo.totalJSHeapSize / 1024 / 1024; // MB
        memory.percentage = (memory.used / memory.total) * 100;
      }
    } catch (error) {
      console.warn('Memory metrics unavailable:', error);
    }

    // Performance metrics
    const performance_metrics = {
      fps: fpsCounterRef.current.fps,
      frameTime: fpsCounterRef.current.fps > 0 ? 1000 / fpsCounterRef.current.fps : 0,
      longTasks: longTasksRef.current
    };

    // Reset long tasks counter for next interval
    longTasksRef.current = 0;

    // Network metrics (simplified)
    let network = { connections: 0, latency: 0 };
    try {
      const start = performance.now();
      await fetch('data:text/plain,test', { method: 'GET' });
      network.latency = performance.now() - start;
      
      // @ts-ignore - estimate active connections
      network.connections = (navigator as any).connection?.effectiveType === '4g' ? 1 : 0;
    } catch (error) {
      console.warn('Network metrics unavailable:', error);
    }

    // DOM metrics
    const dom = {
      nodes: document.querySelectorAll('*').length,
      listeners: 0 // This would require more complex tracking
    };

    return {
      timestamp,
      memory,
      performance: performance_metrics,
      network,
      dom
    };
  }, []);

  const checkThresholds = useCallback((snapshot: MetricSnapshot): HealthAlert[] => {
    const newAlerts: HealthAlert[] = [];

    // Memory threshold
    if (snapshot.memory.percentage > config.alertThresholds.memory) {
      newAlerts.push({
        id: `memory-${Date.now()}`,
        type: 'warning',
        category: 'memory',
        message: 'High Memory Usage',
        details: `Memory usage at ${snapshot.memory.percentage.toFixed(1)}% (${snapshot.memory.used.toFixed(1)}MB)`,
        timestamp: snapshot.timestamp,
        acknowledged: false
      });
    }

    // FPS threshold
    if (snapshot.performance.fps > 0 && snapshot.performance.fps < config.alertThresholds.fps) {
      newAlerts.push({
        id: `fps-${Date.now()}`,
        type: 'warning',
        category: 'performance',
        message: 'Low Frame Rate',
        details: `FPS dropped to ${snapshot.performance.fps} (target: ${config.alertThresholds.fps}+)`,
        timestamp: snapshot.timestamp,
        acknowledged: false
      });
    }

    // Long tasks threshold
    if (snapshot.performance.longTasks > config.alertThresholds.longTasks) {
      newAlerts.push({
        id: `longtask-${Date.now()}`,
        type: 'error',
        category: 'performance',
        message: 'High Number of Long Tasks',
        details: `${snapshot.performance.longTasks} long tasks detected (max: ${config.alertThresholds.longTasks})`,
        timestamp: snapshot.timestamp,
        acknowledged: false
      });
    }

    // Network latency threshold
    if (snapshot.network.latency > config.alertThresholds.latency) {
      newAlerts.push({
        id: `latency-${Date.now()}`,
        type: 'warning',
        category: 'network',
        message: 'High Network Latency',
        details: `Network latency: ${snapshot.network.latency.toFixed(2)}ms (max: ${config.alertThresholds.latency}ms)`,
        timestamp: snapshot.timestamp,
        acknowledged: false
      });
    }

    return newAlerts;
  }, [config.alertThresholds]);

  const startMonitoring = useCallback(() => {
    if (intervalRef.current) return;

    setIsRunning(true);
    
    // Start FPS monitoring
    requestAnimationFrame(updateFPS);

    // Start metric collection
    intervalRef.current = setInterval(async () => {
      try {
        const snapshot = await collectMetrics();
        
        setSnapshots(prev => {
          const newSnapshots = [...prev, snapshot];
          // Keep only the latest snapshots
          return newSnapshots.slice(-config.historyLimit);
        });

        // Check thresholds and generate alerts
        const newAlerts = checkThresholds(snapshot);
        if (newAlerts.length > 0) {
          setAlerts(prev => [...prev, ...newAlerts]);
          
          // Show toast for new alerts
          newAlerts.forEach(alert => {
            if (alert.type === 'error') {
              toast.error(alert.message);
            } else if (alert.type === 'warning') {
              toast.warning(alert.message);
            }
          });
        }
      } catch (error) {
        console.error('Error collecting metrics:', error);
        toast.error('Metric collection failed');
      }
    }, config.interval);

    toast.success('Health monitoring started');
  }, [config.interval, config.historyLimit, collectMetrics, checkThresholds, updateFPS]);

  const stopMonitoring = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    setIsRunning(false);
    toast.info('Health monitoring stopped');
  }, []);

  const toggleMonitoring = useCallback(() => {
    if (isRunning) {
      stopMonitoring();
    } else {
      startMonitoring();
    }
  }, [isRunning, startMonitoring, stopMonitoring]);

  const acknowledgeAlert = useCallback((alertId: string) => {
    setAlerts(prev => 
      prev.map(alert => 
        alert.id === alertId ? { ...alert, acknowledged: true } : alert
      )
    );
  }, []);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
    toast.success('All alerts cleared');
  }, []);

  const getLatestSnapshot = (): MetricSnapshot | null => {
    return snapshots.length > 0 ? snapshots[snapshots.length - 1] : null;
  };

  const calculateTrend = (metric: keyof MetricSnapshot, subKey?: string): 'up' | 'down' | 'stable' => {
    if (snapshots.length < 3) return 'stable';
    
    const recent = snapshots.slice(-3);
    const values = recent.map(s => {
      const value = s[metric] as any;
      return subKey ? value[subKey] : value;
    });
    
    if (values[2] > values[0] + (values[0] * 0.1)) return 'up';
    if (values[2] < values[0] - (values[0] * 0.1)) return 'down';
    return 'stable';
  };

  const latestSnapshot = getLatestSnapshot();
  const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged);
  const recentAlerts = alerts.slice(-5);

  // Auto-start monitoring on component mount if enabled
  useEffect(() => {
    if (config.enabled && !isRunning) {
      startMonitoring();
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Monitor className="w-5 h-5" />
            Auto Health Monitor
            {isRunning && (
              <Badge variant="default" className="animate-pulse">
                <Activity className="w-3 h-3 mr-1" />
                Active
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unacknowledgedAlerts.length > 0 && (
              <Badge variant="destructive">
                {unacknowledgedAlerts.length} alerts
              </Badge>
            )}
            <Button
              variant={isRunning ? "destructive" : "default"}
              size="sm"
              onClick={toggleMonitoring}
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4 mr-2" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start
                </>
              )}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Configuration */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Auto-monitoring</h3>
              <p className="text-sm text-muted-foreground">
                Automatically collect metrics every {config.interval / 1000}s
              </p>
            </div>
            <Switch
              checked={config.enabled}
              onCheckedChange={(enabled) => {
                setConfig(prev => ({ ...prev, enabled }));
                if (enabled && !isRunning) {
                  startMonitoring();
                } else if (!enabled && isRunning) {
                  stopMonitoring();
                }
              }}
            />
          </div>
        </div>

        {/* Real-time Metrics */}
        {latestSnapshot && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Memory className="w-4 h-4" />
                  <span className="text-sm font-medium">Memory</span>
                </div>
                {calculateTrend('memory', 'percentage') === 'up' ? (
                  <TrendUp className="w-4 h-4 text-red-500" />
                ) : calculateTrend('memory', 'percentage') === 'down' ? (
                  <TrendDown className="w-4 h-4 text-green-500" />
                ) : null}
              </div>
              <div className="mt-2">
                <Progress value={latestSnapshot.memory.percentage} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">
                  {latestSnapshot.memory.percentage.toFixed(1)}%
                </p>
              </div>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  <span className="text-sm font-medium">FPS</span>
                </div>
                {calculateTrend('performance', 'fps') === 'up' ? (
                  <TrendUp className="w-4 h-4 text-green-500" />
                ) : calculateTrend('performance', 'fps') === 'down' ? (
                  <TrendDown className="w-4 h-4 text-red-500" />
                ) : null}
              </div>
              <div className="mt-2">
                <div className="text-lg font-bold">
                  {latestSnapshot.performance.fps || 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {latestSnapshot.performance.frameTime.toFixed(1)}ms/frame
                </p>
              </div>
            </Card>

            <Card className="p-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4" />
                <span className="text-sm font-medium">Long Tasks</span>
              </div>
              <div className="mt-2">
                <div className="text-lg font-bold">
                  {latestSnapshot.performance.longTasks}
                </div>
                <p className="text-xs text-muted-foreground">
                  last {config.interval / 1000}s
                </p>
              </div>
            </Card>

            <Card className="p-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4" />
                <span className="text-sm font-medium">DOM Nodes</span>
              </div>
              <div className="mt-2">
                <div className="text-lg font-bold">
                  {latestSnapshot.dom.nodes.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  elements
                </p>
              </div>
            </Card>
          </div>
        )}

        {/* Recent Alerts */}
        {recentAlerts.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Recent Alerts</h3>
              <Button variant="outline" size="sm" onClick={clearAlerts}>
                Clear All
              </Button>
            </div>
            <ScrollArea className="h-40">
              <div className="space-y-2">
                {recentAlerts.map((alert) => (
                  <Alert key={alert.id} className={`${
                    alert.acknowledged ? 'opacity-50' : ''
                  }`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-2">
                        {alert.type === 'error' ? (
                          <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5" />
                        ) : alert.type === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5" />
                        ) : (
                          <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <AlertDescription>
                            <div className="font-medium">{alert.message}</div>
                            <div className="text-sm text-muted-foreground">
                              {alert.details}
                            </div>
                            <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <Clock className="w-3 h-3" />
                              {new Date(alert.timestamp).toLocaleTimeString()}
                            </div>
                          </AlertDescription>
                        </div>
                      </div>
                      {!alert.acknowledged && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => acknowledgeAlert(alert.id)}
                        >
                          Ack
                        </Button>
                      )}
                    </div>
                  </Alert>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Status Summary */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Activity className="w-4 h-4" />
            {isRunning ? 'Monitoring active' : 'Monitoring stopped'}
          </div>
          <div>•</div>
          <div>{snapshots.length} snapshots collected</div>
          <div>•</div>
          <div>{alerts.length} total alerts</div>
        </div>

        {!isRunning && snapshots.length === 0 && (
          <Alert>
            <Monitor className="w-4 h-4" />
            <AlertDescription>
              Start monitoring to collect real-time performance metrics and health data.
              The system will automatically alert you when thresholds are exceeded.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}