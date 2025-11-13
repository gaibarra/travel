import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  TrendUp, 
  ChartLine, 
  Timer, 
  Memory,
  Cpu,
  Activity,
  Download,
  Play,
  Square,
  RefreshCw
} from '@phosphor-icons/react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { toast } from 'sonner';

interface PerformanceMetric {
  timestamp: number;
  memory: number;
  cpu: number;
  fps: number;
  loadTime: number;
  renderTime: number;
  domNodes: number;
  networkLatency: number;
}

interface BenchmarkResult {
  name: string;
  score: number;
  details: Record<string, number>;
  timestamp: number;
}

export function PerformanceMetricsTracker() {
  const [isTracking, setIsTracking] = useState(false);
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [benchmarks, setBenchmarks] = useState<BenchmarkResult[]>([]);
  const [isRunningBenchmark, setIsRunningBenchmark] = useState(false);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const fpsCounterRef = useRef({ frames: 0, lastTime: 0, currentFPS: 0 });

  // Track FPS using requestAnimationFrame
  const trackFPS = useCallback(() => {
    if (!isTracking) return;
    
    const now = performance.now();
    fpsCounterRef.current.frames++;
    
    if (now >= fpsCounterRef.current.lastTime + 1000) {
      fpsCounterRef.current.currentFPS = Math.round(
        (fpsCounterRef.current.frames * 1000) / (now - fpsCounterRef.current.lastTime)
      );
      fpsCounterRef.current.frames = 0;
      fpsCounterRef.current.lastTime = now;
    }
    
    animationFrameRef.current = requestAnimationFrame(trackFPS);
  }, [isTracking]);

  const collectMetrics = useCallback(async (): Promise<PerformanceMetric> => {
    const timestamp = Date.now();
    
    // Memory metrics
    let memory = 0;
    try {
      // @ts-ignore
      const memoryInfo = (performance as any).memory;
      if (memoryInfo) {
        memory = memoryInfo.usedJSHeapSize / 1024 / 1024; // MB
      }
    } catch (error) {
      console.warn('Memory API not available');
    }

    // CPU simulation (based on execution time of simple tasks)
    const cpuStart = performance.now();
    let sum = 0;
    for (let i = 0; i < 100000; i++) {
      sum += Math.random();
    }
    const cpuTime = performance.now() - cpuStart;
    const cpu = Math.min(100, cpuTime * 2); // Normalize to percentage

    // Performance timing
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const loadTime = navigation ? navigation.loadEventEnd - navigation.loadEventStart : 0;
    const renderTime = navigation ? navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart : 0;

    // DOM complexity
    const domNodes = document.querySelectorAll('*').length;

    // Network latency test
    let networkLatency = 0;
    try {
      const start = performance.now();
      await fetch('data:text/plain,test');
      networkLatency = performance.now() - start;
    } catch (error) {
      console.warn('Network test failed');
    }

    return {
      timestamp,
      memory,
      cpu,
      fps: fpsCounterRef.current.currentFPS,
      loadTime,
      renderTime,
      domNodes,
      networkLatency
    };
  }, []);

  const startTracking = useCallback(() => {
    if (intervalRef.current) return;
    
    setIsTracking(true);
    
    // Start FPS tracking
    fpsCounterRef.current.lastTime = performance.now();
    animationFrameRef.current = requestAnimationFrame(trackFPS);
    
    // Collect metrics every 2 seconds
    intervalRef.current = setInterval(async () => {
      try {
        const metric = await collectMetrics();
        setMetrics(prev => {
          const newMetrics = [...prev, metric];
          // Keep only last 50 entries (100 seconds of data)
          return newMetrics.slice(-50);
        });
      } catch (error) {
        console.error('Error collecting metrics:', error);
      }
    }, 2000);

    toast.success('Performance tracking started');
  }, [collectMetrics, trackFPS]);

  const stopTracking = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    
    setIsTracking(false);
    toast.info('Performance tracking stopped');
  }, []);

  // Performance Benchmarks
  const runCPUBenchmark = async (): Promise<number> => {
    const iterations = 1000000;
    const start = performance.now();
    
    let result = 0;
    for (let i = 0; i < iterations; i++) {
      result += Math.sqrt(i) * Math.sin(i) + Math.cos(i);
    }
    
    const duration = performance.now() - start;
    return Math.max(0, 100 - (duration / 10)); // Higher is better
  };

  const runMemoryBenchmark = async (): Promise<number> => {
    const start = performance.now();
    const arrays: number[][] = [];
    
    try {
      // Allocate arrays
      for (let i = 0; i < 100; i++) {
        arrays.push(new Array(10000).fill(Math.random()));
      }
      
      // Access patterns
      let sum = 0;
      for (const array of arrays) {
        for (let i = 0; i < array.length; i += 100) {
          sum += array[i];
        }
      }
      
      const duration = performance.now() - start;
      return Math.max(0, 100 - (duration / 5));
    } finally {
      // Cleanup
      arrays.length = 0;
    }
  };

  const runDOMBenchmark = async (): Promise<number> => {
    const start = performance.now();
    const container = document.createElement('div');
    container.style.display = 'none';
    document.body.appendChild(container);
    
    try {
      // Create many DOM elements
      for (let i = 0; i < 1000; i++) {
        const element = document.createElement('div');
        element.className = `test-element-${i}`;
        element.textContent = `Element ${i}`;
        container.appendChild(element);
      }
      
      // Query and modify
      const elements = container.querySelectorAll('.test-element-1, .test-element-10, .test-element-100');
      elements.forEach(el => {
        el.setAttribute('data-test', 'modified');
      });
      
      const duration = performance.now() - start;
      return Math.max(0, 100 - (duration / 2));
    } finally {
      document.body.removeChild(container);
    }
  };

  const runRenderBenchmark = async (): Promise<number> => {
    const start = performance.now();
    
    // Force multiple reflows
    for (let i = 0; i < 50; i++) {
      const div = document.createElement('div');
      div.style.width = `${Math.random() * 100}px`;
      div.style.height = `${Math.random() * 100}px`;
      div.style.position = 'absolute';
      div.style.top = `${Math.random() * 100}px`;
      div.style.left = `${Math.random() * 100}px`;
      document.body.appendChild(div);
      
      // Force reflow
      div.offsetHeight;
      
      document.body.removeChild(div);
    }
    
    const duration = performance.now() - start;
    return Math.max(0, 100 - (duration / 3));
  };

  const runFullBenchmark = async () => {
    setIsRunningBenchmark(true);
    toast.info('Running performance benchmark...');
    
    try {
      const [cpuScore, memoryScore, domScore, renderScore] = await Promise.all([
        runCPUBenchmark(),
        runMemoryBenchmark(),
        runDOMBenchmark(),
        runRenderBenchmark()
      ]);
      
      const overallScore = (cpuScore + memoryScore + domScore + renderScore) / 4;
      
      const result: BenchmarkResult = {
        name: 'Full System Benchmark',
        score: Math.round(overallScore),
        details: {
          cpu: Math.round(cpuScore),
          memory: Math.round(memoryScore),
          dom: Math.round(domScore),
          render: Math.round(renderScore)
        },
        timestamp: Date.now()
      };
      
      setBenchmarks(prev => [...prev, result]);
      toast.success(`Benchmark complete! Score: ${result.score}/100`);
    } catch (error) {
      toast.error('Benchmark failed: ' + String(error));
    } finally {
      setIsRunningBenchmark(false);
    }
  };

  const exportMetrics = () => {
    const data = {
      metrics,
      benchmarks,
      timestamp: new Date().toISOString(),
      summary: getMetricsSummary()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-metrics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success('Metrics exported successfully');
  };

  const getMetricsSummary = () => {
    if (metrics.length === 0) return null;
    
    const latest = metrics[metrics.length - 1];
    const averages = {
      memory: metrics.reduce((sum, m) => sum + m.memory, 0) / metrics.length,
      cpu: metrics.reduce((sum, m) => sum + m.cpu, 0) / metrics.length,
      fps: metrics.reduce((sum, m) => sum + m.fps, 0) / metrics.length,
      networkLatency: metrics.reduce((sum, m) => sum + m.networkLatency, 0) / metrics.length
    };
    
    return { latest, averages };
  };

  const formatChartData = () => {
    return metrics.map(metric => ({
      time: new Date(metric.timestamp).toLocaleTimeString(),
      Memory: Math.round(metric.memory),
      CPU: Math.round(metric.cpu),
      FPS: metric.fps,
      'Network (ms)': Math.round(metric.networkLatency),
      'DOM Nodes': Math.round(metric.domNodes / 100) // Scale down for chart
    }));
  };

  const summary = getMetricsSummary();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChartLine className="w-5 h-5" />
            Performance Metrics Tracker
            {isTracking && (
              <Badge variant="default" className="animate-pulse">
                <Activity className="w-3 h-3 mr-1" />
                Tracking
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={runFullBenchmark}
              disabled={isRunningBenchmark}
            >
              {isRunningBenchmark ? (
                <>
                  <Timer className="w-4 h-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <TrendUp className="w-4 h-4 mr-2" />
                  Benchmark
                </>
              )}
            </Button>
            <Button
              variant={isTracking ? "destructive" : "default"}
              size="sm"
              onClick={isTracking ? stopTracking : startTracking}
            >
              {isTracking ? (
                <>
                  <Square className="w-4 h-4 mr-2" />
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

      <CardContent>
        <Tabs defaultValue="realtime" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="realtime">Real-time</TabsTrigger>
            <TabsTrigger value="charts">Charts</TabsTrigger>
            <TabsTrigger value="benchmarks">Benchmarks</TabsTrigger>
            <TabsTrigger value="export">Export</TabsTrigger>
          </TabsList>

          <TabsContent value="realtime" className="space-y-4">
            {summary ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Memory className="w-4 h-4" />
                    <span className="text-sm font-medium">Memory</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {summary.latest.memory.toFixed(1)} MB
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Avg: {summary.averages.memory.toFixed(1)} MB
                  </p>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Cpu className="w-4 h-4" />
                    <span className="text-sm font-medium">CPU Load</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {summary.latest.cpu.toFixed(0)}%
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Avg: {summary.averages.cpu.toFixed(0)}%
                  </p>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="w-4 h-4" />
                    <span className="text-sm font-medium">FPS</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {summary.latest.fps}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Avg: {summary.averages.fps.toFixed(0)}
                  </p>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Timer className="w-4 h-4" />
                    <span className="text-sm font-medium">Network</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {summary.latest.networkLatency.toFixed(0)}ms
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Avg: {summary.averages.networkLatency.toFixed(0)}ms
                  </p>
                </Card>
              </div>
            ) : (
              <Alert>
                <ChartLine className="w-4 h-4" />
                <AlertDescription>
                  Start tracking to see real-time performance metrics. 
                  Data will be collected every 2 seconds while tracking is active.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="charts" className="space-y-4">
            {metrics.length > 0 ? (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium mb-4">Memory & CPU Usage</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={formatChartData()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="Memory" stroke="#8884d8" strokeWidth={2} />
                      <Line type="monotone" dataKey="CPU" stroke="#82ca9d" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div>
                  <h3 className="text-lg font-medium mb-4">FPS Performance</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={formatChartData()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="FPS" stroke="#ffc658" fill="#ffc658" fillOpacity={0.6} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <Alert>
                <ChartLine className="w-4 h-4" />
                <AlertDescription>
                  No performance data available. Start tracking to see charts.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="benchmarks" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Benchmark Results</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={runFullBenchmark}
                disabled={isRunningBenchmark}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isRunningBenchmark ? 'animate-spin' : ''}`} />
                Run New Benchmark
              </Button>
            </div>

            {benchmarks.length > 0 ? (
              <ScrollArea className="h-80">
                <div className="space-y-4">
                  {benchmarks.map((benchmark, index) => (
                    <Card key={index} className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="font-medium">{benchmark.name}</h4>
                        <div className="text-right">
                          <div className="text-2xl font-bold">{benchmark.score}/100</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(benchmark.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Object.entries(benchmark.details).map(([key, value]) => (
                          <div key={key}>
                            <div className="text-sm font-medium capitalize">{key}</div>
                            <Progress value={value} className="mt-1" />
                            <div className="text-xs text-muted-foreground mt-1">{value}/100</div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <Alert>
                <TrendUp className="w-4 h-4" />
                <AlertDescription>
                  No benchmark results yet. Run a benchmark to measure system performance.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="export" className="space-y-4">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium mb-2">Export Data</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Download collected metrics and benchmark results as JSON file.
                </p>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Metric Snapshots:</span>
                    <span>{metrics.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Benchmark Results:</span>
                    <span>{benchmarks.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tracking Status:</span>
                    <span>{isTracking ? 'Active' : 'Stopped'}</span>
                  </div>
                </div>
              </div>

              <Button onClick={exportMetrics} className="w-full">
                <Download className="w-4 h-4 mr-2" />
                Export Performance Data
              </Button>

              <Alert>
                <Download className="w-4 h-4" />
                <AlertDescription>
                  Exported data includes all collected metrics, benchmark results, and summary statistics.
                  This can be useful for performance analysis and comparison over time.
                </AlertDescription>
              </Alert>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}