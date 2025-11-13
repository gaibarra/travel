import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Activity, 
  Pause, 
  Play, 
  BarChart, 
  TrendUp,
  AlertTriangle,
  Zap
} from '@phosphor-icons/react';

interface MetricPoint {
  timestamp: number;
  memory: number;
  renderTime: number;
  domNodes: number;
  fps: number;
}

interface AlertRule {
  metric: keyof MetricPoint;
  threshold: number;
  comparison: 'greater' | 'less';
  message: string;
}

export function RealTimeMonitor() {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [metrics, setMetrics] = useState<MetricPoint[]>([]);
  const [currentMetrics, setCurrentMetrics] = useState<MetricPoint | null>(null);
  const [alerts, setAlerts] = useState<string[]>([]);
  const [enableAlerts, setEnableAlerts] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const frameRef = useRef<number>(0);
  const lastFrameTime = useRef<number>(0);
  const frameCount = useRef<number>(0);

  const alertRules: AlertRule[] = [
    { metric: 'memory', threshold: 100, comparison: 'greater', message: 'High memory usage detected' },
    { metric: 'renderTime', threshold: 50, comparison: 'greater', message: 'Slow rendering detected' },
    { metric: 'domNodes', threshold: 5000, comparison: 'greater', message: 'Too many DOM nodes' },
    { metric: 'fps', threshold: 30, comparison: 'less', message: 'Low frame rate detected' }
  ];

  const collectMetrics = (): MetricPoint => {
    const timestamp = Date.now();
    let memory = 0;
    let renderTime = 0;
    const domNodes = document.querySelectorAll('*').length;
    
    // Memory measurement
    try {
      // @ts-ignore
      const memoryInfo = (performance as any).memory;
      if (memoryInfo) {
        memory = memoryInfo.usedJSHeapSize / 1024 / 1024; // MB
      }
    } catch (e) {
      // Memory API not available
    }

    // Render time measurement
    const renderStart = performance.now();
    const testDiv = document.createElement('div');
    testDiv.innerHTML = 'test';
    document.body.appendChild(testDiv);
    document.body.removeChild(testDiv);
    renderTime = performance.now() - renderStart;

    // FPS calculation
    const currentTime = performance.now();
    if (lastFrameTime.current === 0) {
      lastFrameTime.current = currentTime;
    }
    
    frameCount.current++;
    const deltaTime = currentTime - lastFrameTime.current;
    
    let fps = 60; // Default fallback
    if (deltaTime >= 1000) { // Calculate FPS every second
      fps = Math.round((frameCount.current * 1000) / deltaTime);
      frameCount.current = 0;
      lastFrameTime.current = currentTime;
    }

    return {
      timestamp,
      memory,
      renderTime,
      domNodes,
      fps
    };
  };

  const checkAlerts = (metric: MetricPoint) => {
    if (!enableAlerts) return;

    const newAlerts: string[] = [];
    
    alertRules.forEach(rule => {
      const value = metric[rule.metric];
      const shouldAlert = rule.comparison === 'greater' 
        ? value > rule.threshold 
        : value < rule.threshold;
        
      if (shouldAlert) {
        newAlerts.push(`${rule.message} (${rule.metric}: ${value})`);
      }
    });

    if (newAlerts.length > 0) {
      setAlerts(prev => [...prev.slice(-4), ...newAlerts].slice(-5)); // Keep last 5 alerts
    }
  };

  const startMonitoring = () => {
    setIsMonitoring(true);
    setMetrics([]);
    setAlerts([]);
    
    const monitor = () => {
      const metric = collectMetrics();
      setCurrentMetrics(metric);
      setMetrics(prev => [...prev.slice(-49), metric]); // Keep last 50 points
      checkAlerts(metric);
      
      if (isMonitoring) {
        frameRef.current = requestAnimationFrame(monitor);
      }
    };

    // Start immediate monitoring
    frameRef.current = requestAnimationFrame(monitor);
    
    // Also collect at regular intervals for consistency
    intervalRef.current = setInterval(() => {
      if (isMonitoring) {
        const metric = collectMetrics();
        setCurrentMetrics(metric);
        setMetrics(prev => [...prev.slice(-49), metric]);
        checkAlerts(metric);
      }
    }, 1000);
  };

  const stopMonitoring = () => {
    setIsMonitoring(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
  };

  const clearData = () => {
    setMetrics([]);
    setAlerts([]);
    setCurrentMetrics(null);
  };

  useEffect(() => {
    return () => {
      stopMonitoring();
    };
  }, []);

  const getMetricTrend = (metricName: keyof MetricPoint) => {
    if (metrics.length < 2) return 'stable';
    
    const recent = metrics.slice(-5);
    const values = recent.map(m => m[metricName]);
    const trend = values[values.length - 1] - values[0];
    
    if (Math.abs(trend) < 0.1) return 'stable';
    return trend > 0 ? 'increasing' : 'decreasing';
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing': return <TrendUp className="w-3 h-3 text-red-500" />;
      case 'decreasing': return <TrendUp className="w-3 h-3 text-green-500 rotate-180" />;
      default: return <BarChart className="w-3 h-3 text-gray-500" />;
    }
  };

  const formatMetricValue = (value: number, metric: keyof MetricPoint) => {
    switch (metric) {
      case 'memory': return `${value.toFixed(1)} MB`;
      case 'renderTime': return `${value.toFixed(2)} ms`;
      case 'domNodes': return value.toString();
      case 'fps': return `${value} fps`;
      default: return value.toString();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Real-Time System Monitor
            {isMonitoring && <Badge variant="default" className="animate-pulse">Live</Badge>}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={isMonitoring ? "destructive" : "default"}
              size="sm"
              onClick={isMonitoring ? stopMonitoring : startMonitoring}
            >
              {isMonitoring ? (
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
            <Button variant="outline" size="sm" onClick={clearData}>
              Clear
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Current Metrics */}
        {currentMetrics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">Memory</span>
                {getTrendIcon(getMetricTrend('memory'))}
              </div>
              <div className="text-lg font-bold">
                {formatMetricValue(currentMetrics.memory, 'memory')}
              </div>
              <Progress 
                value={Math.min((currentMetrics.memory / 200) * 100, 100)} 
                className="h-1 mt-1"
              />
            </Card>
            
            <Card className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">Render Time</span>
                {getTrendIcon(getMetricTrend('renderTime'))}
              </div>
              <div className="text-lg font-bold">
                {formatMetricValue(currentMetrics.renderTime, 'renderTime')}
              </div>
              <Progress 
                value={Math.min((currentMetrics.renderTime / 100) * 100, 100)} 
                className="h-1 mt-1"
              />
            </Card>
            
            <Card className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">DOM Nodes</span>
                {getTrendIcon(getMetricTrend('domNodes'))}
              </div>
              <div className="text-lg font-bold">
                {formatMetricValue(currentMetrics.domNodes, 'domNodes')}
              </div>
              <Progress 
                value={Math.min((currentMetrics.domNodes / 10000) * 100, 100)} 
                className="h-1 mt-1"
              />
            </Card>
            
            <Card className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">Frame Rate</span>
                {getTrendIcon(getMetricTrend('fps'))}
              </div>
              <div className="text-lg font-bold">
                {formatMetricValue(currentMetrics.fps, 'fps')}
              </div>
              <Progress 
                value={(currentMetrics.fps / 60) * 100} 
                className="h-1 mt-1"
              />
            </Card>
          </div>
        )}

        {/* Mini Charts */}
        {metrics.length > 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-4">
              <h3 className="font-medium mb-2">Memory Usage Trend</h3>
              <div className="h-20 flex items-end justify-between">
                {metrics.slice(-20).map((metric, index) => {
                  const height = Math.min((metric.memory / 200) * 100, 100);
                  return (
                    <div
                      key={index}
                      className="bg-primary/60 w-1 rounded-t"
                      style={{ height: `${height}%` }}
                    />
                  );
                })}
              </div>
            </Card>
            
            <Card className="p-4">
              <h3 className="font-medium mb-2">Render Performance Trend</h3>
              <div className="h-20 flex items-end justify-between">
                {metrics.slice(-20).map((metric, index) => {
                  const height = Math.min((metric.renderTime / 100) * 100, 100);
                  return (
                    <div
                      key={index}
                      className="bg-accent/60 w-1 rounded-t"
                      style={{ height: `${height}%` }}
                    />
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* Alerts */}
        {alerts.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                Recent Alerts
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-sm">Enable Alerts</span>
                <Switch 
                  checked={enableAlerts} 
                  onCheckedChange={setEnableAlerts}
                />
              </div>
            </div>
            
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {alerts.map((alert, index) => (
                <Alert key={index} className="py-2">
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription className="text-sm">
                    {alert}
                  </AlertDescription>
                </Alert>
              ))}
            </div>
          </div>
        )}

        {/* Status */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {isMonitoring ? 'Monitoring active' : 'Monitoring stopped'} • 
            {metrics.length} data points collected
          </span>
          <div className="flex items-center gap-2">
            <Zap className="w-3 h-3" />
            <span>Updates every second</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}