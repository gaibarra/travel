import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Timer, 
  Play, 
  Square, 
  TrendUp, 
  Database,
  Cpu,
  Code,
  AlertTriangle
} from '@phosphor-icons/react';

interface PerformanceEntry {
  name: string;
  type: string;
  startTime: number;
  duration: number;
  details?: Record<string, any>;
}

interface ProfilerResults {
  renderOperations: PerformanceEntry[];
  networkRequests: PerformanceEntry[];
  computeOperations: PerformanceEntry[];
  memorySnapshots: Array<{ timestamp: number; used: number; total: number }>;
  summary: {
    totalRenderTime: number;
    averageRenderTime: number;
    slowestRender: PerformanceEntry | null;
    memoryTrend: 'stable' | 'increasing' | 'decreasing';
    performanceScore: number;
  };
}

export function PerformanceProfiler() {
  const [isProfileing, setIsProfileing] = useState(false);
  const [results, setResults] = useState<ProfilerResults | null>(null);
  const [currentSession, setCurrentSession] = useState<PerformanceEntry[]>([]);
  const [startTime, setStartTime] = useState<number>(0);

  const startProfiler = () => {
    setIsProfileing(true);
    setStartTime(performance.now());
    setCurrentSession([]);
    setResults(null);
    
    // Clear existing performance entries
    performance.clearMarks();
    performance.clearMeasures();
    
    // Mark the start of profiling
    performance.mark('profiler-start');
    
    // Start collecting performance data
    collectPerformanceData();
  };

  const stopProfiler = () => {
    setIsProfileing(false);
    performance.mark('profiler-end');
    
    // Generate final results
    generateResults();
  };

  const collectPerformanceData = () => {
    if (!isProfileing) return;

    // Collect navigation timing
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (navigation) {
      const navigationEntry: PerformanceEntry = {
        name: 'Page Load',
        type: 'navigation',
        startTime: navigation.loadEventStart,
        duration: navigation.loadEventEnd - navigation.loadEventStart,
        details: {
          domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
          firstContentfulPaint: getFirstContentfulPaint(),
          timeToInteractive: estimateTimeToInteractive(navigation)
        }
      };
      
      setCurrentSession(prev => [...prev, navigationEntry]);
    }

    // Collect resource timing
    const resources = performance.getEntriesByType('resource');
    resources.forEach(resource => {
      const resourceEntry: PerformanceEntry = {
        name: resource.name,
        type: 'resource',
        startTime: resource.startTime,
        duration: resource.duration,
        details: {
          size: (resource as PerformanceResourceTiming).transferSize || 0,
          cached: (resource as PerformanceResourceTiming).transferSize === 0
        }
      };
      
      setCurrentSession(prev => [...prev, resourceEntry]);
    });

    // Collect paint timing
    const paintEntries = performance.getEntriesByType('paint');
    paintEntries.forEach(paint => {
      const paintEntry: PerformanceEntry = {
        name: paint.name,
        type: 'paint',
        startTime: paint.startTime,
        duration: 0,
        details: {
          metric: paint.name
        }
      };
      
      setCurrentSession(prev => [...prev, paintEntry]);
    });

    // Continue collecting if still profiling
    if (isProfileing) {
      setTimeout(collectPerformanceData, 1000);
    }
  };

  const getFirstContentfulPaint = (): number => {
    const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
    return fcpEntry ? fcpEntry.startTime : 0;
  };

  const estimateTimeToInteractive = (navigation: PerformanceNavigationTiming): number => {
    // Simple estimation: DOMContentLoaded + some buffer for JS execution
    return navigation.domContentLoadedEventEnd + 500;
  };

  const generateResults = () => {
    const renderOperations: PerformanceEntry[] = [];
    const networkRequests: PerformanceEntry[] = [];
    const computeOperations: PerformanceEntry[] = [];
    const memorySnapshots: Array<{ timestamp: number; used: number; total: number }> = [];

    // Categorize entries
    currentSession.forEach(entry => {
      switch (entry.type) {
        case 'paint':
        case 'navigation':
          renderOperations.push(entry);
          break;
        case 'resource':
          networkRequests.push(entry);
          break;
        default:
          computeOperations.push(entry);
      }
    });

    // Collect memory snapshots
    try {
      // @ts-ignore
      const memory = (performance as any).memory;
      if (memory) {
        memorySnapshots.push({
          timestamp: performance.now(),
          used: memory.usedJSHeapSize / 1024 / 1024,
          total: memory.totalJSHeapSize / 1024 / 1024
        });
      }
    } catch (e) {
      // Memory API not available
    }

    // Calculate summary
    const totalRenderTime = renderOperations.reduce((sum, op) => sum + op.duration, 0);
    const averageRenderTime = renderOperations.length > 0 ? totalRenderTime / renderOperations.length : 0;
    const slowestRender = renderOperations.reduce((slowest, current) => 
      !slowest || current.duration > slowest.duration ? current : slowest, 
      null as PerformanceEntry | null
    );

    let memoryTrend: 'stable' | 'increasing' | 'decreasing' = 'stable';
    if (memorySnapshots.length >= 2) {
      const firstSnapshot = memorySnapshots[0];
      const lastSnapshot = memorySnapshots[memorySnapshots.length - 1];
      const diff = lastSnapshot.used - firstSnapshot.used;
      memoryTrend = diff > 5 ? 'increasing' : diff < -5 ? 'decreasing' : 'stable';
    }

    // Calculate performance score (0-100)
    let performanceScore = 100;
    if (averageRenderTime > 50) performanceScore -= 20;
    if (totalRenderTime > 1000) performanceScore -= 15;
    if (networkRequests.some(req => req.duration > 5000)) performanceScore -= 25;
    if (memoryTrend === 'increasing') performanceScore -= 20;

    const results: ProfilerResults = {
      renderOperations,
      networkRequests,
      computeOperations,
      memorySnapshots,
      summary: {
        totalRenderTime,
        averageRenderTime,
        slowestRender,
        memoryTrend,
        performanceScore: Math.max(0, performanceScore)
      }
    };

    setResults(results);
  };

  const runPerformanceTest = async (testType: string) => {
    performance.mark(`${testType}-start`);
    
    try {
      switch (testType) {
        case 'dom-manipulation':
          await testDOMManipulation();
          break;
        case 'computation':
          await testComputation();
          break;
        case 'memory-allocation':
          await testMemoryAllocation();
          break;
        case 'async-operations':
          await testAsyncOperations();
          break;
      }
    } catch (error) {
      console.error(`Performance test ${testType} failed:`, error);
    }
    
    performance.mark(`${testType}-end`);
    performance.measure(testType, `${testType}-start`, `${testType}-end`);
    
    // Add to current session
    const measure = performance.getEntriesByName(testType)[0];
    if (measure) {
      const entry: PerformanceEntry = {
        name: testType,
        type: 'test',
        startTime: measure.startTime,
        duration: measure.duration,
        details: { testType }
      };
      
      setCurrentSession(prev => [...prev, entry]);
    }
  };

  const testDOMManipulation = async (): Promise<void> => {
    return new Promise(resolve => {
      const container = document.createElement('div');
      document.body.appendChild(container);
      
      // Create and manipulate many DOM elements
      for (let i = 0; i < 1000; i++) {
        const element = document.createElement('div');
        element.textContent = `Element ${i}`;
        element.style.display = i % 2 === 0 ? 'block' : 'none';
        container.appendChild(element);
      }
      
      // Clean up
      setTimeout(() => {
        document.body.removeChild(container);
        resolve();
      }, 10);
    });
  };

  const testComputation = async (): Promise<void> => {
    return new Promise(resolve => {
      // CPU-intensive computation
      let result = 0;
      for (let i = 0; i < 1000000; i++) {
        result += Math.sqrt(i) * Math.sin(i) + Math.cos(i);
      }
      
      setTimeout(() => resolve(), 0);
    });
  };

  const testMemoryAllocation = async (): Promise<void> => {
    return new Promise(resolve => {
      // Allocate and release memory
      const arrays: number[][] = [];
      
      for (let i = 0; i < 100; i++) {
        arrays.push(new Array(10000).fill(Math.random()));
      }
      
      setTimeout(() => {
        arrays.length = 0; // Clear references
        resolve();
      }, 100);
    });
  };

  const testAsyncOperations = async (): Promise<void> => {
    const promises = [];
    
    for (let i = 0; i < 10; i++) {
      promises.push(
        new Promise(resolve => setTimeout(resolve, Math.random() * 100))
      );
    }
    
    await Promise.all(promises);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const formatDuration = (duration: number) => {
    return `${duration.toFixed(2)}ms`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Timer className="w-5 h-5" />
            Performance Profiler
            {isProfileing && <Badge variant="default" className="animate-pulse">Recording</Badge>}
          </div>
          <div className="flex gap-2">
            <Button
              variant={isProfileing ? "destructive" : "default"}
              size="sm"
              onClick={isProfileing ? stopProfiler : startProfiler}
            >
              {isProfileing ? (
                <>
                  <Square className="w-4 h-4 mr-2" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start Profiling
                </>
              )}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        {!results && !isProfileing && (
          <Alert>
            <Timer className="w-4 h-4" />
            <AlertDescription>
              Click "Start Profiling" to begin analyzing application performance. 
              Interact with the application, then stop profiling to see results.
            </AlertDescription>
          </Alert>
        )}
        
        {isProfileing && (
          <div className="space-y-4">
            <Alert>
              <Timer className="w-4 h-4" />
              <AlertDescription>
                Profiling in progress... Collected {currentSession.length} performance entries.
              </AlertDescription>
            </Alert>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => runPerformanceTest('dom-manipulation')}
              >
                <Code className="w-4 h-4 mr-2" />
                DOM Test
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => runPerformanceTest('computation')}
              >
                <Cpu className="w-4 h-4 mr-2" />
                CPU Test
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => runPerformanceTest('memory-allocation')}
              >
                <Database className="w-4 h-4 mr-2" />
                Memory Test
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => runPerformanceTest('async-operations')}
              >
                <Timer className="w-4 h-4 mr-2" />
                Async Test
              </Button>
            </div>
          </div>
        )}
        
        {results && (
          <Tabs defaultValue="summary" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="render">Rendering</TabsTrigger>
              <TabsTrigger value="network">Network</TabsTrigger>
              <TabsTrigger value="memory">Memory</TabsTrigger>
            </TabsList>
            
            <TabsContent value="summary" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <h3 className="font-medium mb-2">Performance Score</h3>
                  <div className="flex items-center gap-3">
                    <Progress value={results.summary.performanceScore} className="flex-1" />
                    <span className={`font-bold text-lg ${getScoreColor(results.summary.performanceScore)}`}>
                      {results.summary.performanceScore}/100
                    </span>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <h3 className="font-medium mb-2">Memory Trend</h3>
                  <div className="flex items-center gap-2">
                    <TrendUp 
                      className={`w-4 h-4 ${
                        results.summary.memoryTrend === 'increasing' ? 'text-red-600' :
                        results.summary.memoryTrend === 'decreasing' ? 'text-green-600 rotate-180' :
                        'text-gray-500'
                      }`} 
                    />
                    <span className="capitalize">{results.summary.memoryTrend}</span>
                  </div>
                </Card>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="font-medium">Total Render Time:</span>
                  <p>{formatDuration(results.summary.totalRenderTime)}</p>
                </div>
                <div>
                  <span className="font-medium">Average Render Time:</span>
                  <p>{formatDuration(results.summary.averageRenderTime)}</p>
                </div>
                <div>
                  <span className="font-medium">Slowest Operation:</span>
                  <p>{results.summary.slowestRender?.name || 'None'}</p>
                </div>
              </div>
              
              {results.summary.performanceScore < 70 && (
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    Performance issues detected. Check the detailed tabs for specific optimizations.
                  </AlertDescription>
                </Alert>
              )}
            </TabsContent>
            
            <TabsContent value="render">
              <ScrollArea className="h-80">
                <div className="space-y-2">
                  {results.renderOperations.map((op, index) => (
                    <div key={index} className="border rounded p-3">
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium">{op.name}</h4>
                        <Badge variant={op.duration > 50 ? "destructive" : "default"}>
                          {formatDuration(op.duration)}
                        </Badge>
                      </div>
                      {op.details && (
                        <div className="text-sm text-muted-foreground mt-1">
                          {Object.entries(op.details).map(([key, value]) => (
                            <div key={key}>{key}: {String(value)}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
            
            <TabsContent value="network">
              <ScrollArea className="h-80">
                <div className="space-y-2">
                  {results.networkRequests.map((req, index) => (
                    <div key={index} className="border rounded p-3">
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium text-sm truncate">{req.name}</h4>
                        <Badge variant={req.duration > 1000 ? "destructive" : "default"}>
                          {formatDuration(req.duration)}
                        </Badge>
                      </div>
                      {req.details && (
                        <div className="text-sm text-muted-foreground mt-1">
                          Size: {req.details.size || 'Unknown'} bytes
                          {req.details.cached && <span className="ml-2">(Cached)</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
            
            <TabsContent value="memory">
              <div className="space-y-4">
                {results.memorySnapshots.length > 0 ? (
                  <div className="space-y-2">
                    {results.memorySnapshots.map((snapshot, index) => (
                      <div key={index} className="flex justify-between items-center p-2 border rounded">
                        <span className="text-sm">
                          {new Date(snapshot.timestamp).toLocaleTimeString()}
                        </span>
                        <span className="text-sm font-medium">
                          {snapshot.used.toFixed(1)}MB / {snapshot.total.toFixed(1)}MB
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Alert>
                    <Database className="w-4 h-4" />
                    <AlertDescription>
                      Memory API not available in this browser. Cannot provide memory analysis.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}