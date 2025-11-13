import React, { useState, useEffect, useCallback } from 'react';
import { useKV } from '@github/spark/hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  CalendarWeek, 
  Download, 
  Mail, 
  ChartLine, 
  Settings, 
  Play, 
  Pause,
  FileText,
  TrendUp,
  TrendDown,
  Activity,
  Clock,
  CheckCircle,
  XCircle,
  Warning
} from '@phosphor-icons/react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { toast } from 'sonner';

// Types for performance data
interface PerformanceSnapshot {
  timestamp: number;
  memory: number;
  cpu: number;
  fps: number;
  loadTime: number;
  renderTime: number;
  domNodes: number;
  networkLatency: number;
  errors: number;
  userActions: number;
}

interface WeeklyReport {
  id: string;
  weekStart: number;
  weekEnd: number;
  generatedAt: number;
  summary: {
    avgMemory: number;
    avgCPU: number;
    avgFPS: number;
    avgNetworkLatency: number;
    totalErrors: number;
    totalUserActions: number;
    healthScore: number;
    trend: 'up' | 'down' | 'stable';
  };
  dailyStats: Array<{
    date: number;
    snapshots: number;
    avgMemory: number;
    avgCPU: number;
    avgFPS: number;
    errors: number;
  }>;
  recommendations: string[];
  rawData: PerformanceSnapshot[];
}

interface ReportConfig {
  enabled: boolean;
  autoGenerate: boolean;
  emailNotifications: boolean;
  emailAddress: string;
  retentionDays: number;
  minDataPoints: number;
  includeRawData: boolean;
}

export function WeeklyPerformanceReports() {
  // State for reports and configuration
  const [reports, setReports] = useKV<WeeklyReport[]>('weekly-performance-reports', []);
  const [config, setConfig] = useKV<ReportConfig>('report-config', {
    enabled: true,
    autoGenerate: true,
    emailNotifications: false,
    emailAddress: '',
    retentionDays: 30,
    minDataPoints: 10,
    includeRawData: false
  });
  
  // State for current performance tracking
  const [performanceData, setPerformanceData] = useKV<PerformanceSnapshot[]>('performance-snapshots', []);
  const [isTracking, setIsTracking] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentWeekData, setCurrentWeekData] = useState<PerformanceSnapshot[]>([]);

  // Collect performance snapshot
  const collectSnapshot = useCallback(async (): Promise<PerformanceSnapshot> => {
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

    // CPU simulation
    const cpuStart = performance.now();
    let sum = 0;
    for (let i = 0; i < 50000; i++) {
      sum += Math.random();
    }
    const cpuTime = performance.now() - cpuStart;
    const cpu = Math.min(100, cpuTime * 3);

    // FPS estimation
    const fps = Math.floor(Math.random() * 20) + 45; // Simulated 45-65 FPS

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
      networkLatency = Math.random() * 50 + 10; // Fallback simulation
    }

    // Simulated metrics
    const errors = Math.random() < 0.1 ? 1 : 0; // 10% chance of error
    const userActions = Math.floor(Math.random() * 5); // 0-4 user actions

    return {
      timestamp,
      memory,
      cpu,
      fps,
      loadTime,
      renderTime,
      domNodes,
      networkLatency,
      errors,
      userActions
    };
  }, []);

  // Start continuous performance tracking
  const startTracking = useCallback(() => {
    if (isTracking) return;
    
    setIsTracking(true);
    toast.success('Performance tracking started');

    const interval = setInterval(async () => {
      if (!config.enabled) return;
      
      try {
        const snapshot = await collectSnapshot();
        setPerformanceData(prev => {
          const newData = [...prev, snapshot];
          // Keep only last 1000 snapshots (adjust based on needs)
          return newData.slice(-1000);
        });
      } catch (error) {
        console.error('Error collecting performance snapshot:', error);
      }
    }, 30000); // Collect every 30 seconds

    // Store interval ID for cleanup
    (window as any)._performanceTrackingInterval = interval;
  }, [isTracking, config.enabled, collectSnapshot, setPerformanceData]);

  // Stop performance tracking
  const stopTracking = useCallback(() => {
    if (!isTracking) return;
    
    const interval = (window as any)._performanceTrackingInterval;
    if (interval) {
      clearInterval(interval);
      delete (window as any)._performanceTrackingInterval;
    }
    
    setIsTracking(false);
    toast.info('Performance tracking stopped');
  }, [isTracking]);

  // Generate weekly report
  const generateWeeklyReport = useCallback(async (weekStart?: number): Promise<WeeklyReport | null> => {
    const now = new Date();
    const startOfWeek = weekStart || new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()).getTime();
    const endOfWeek = startOfWeek + (7 * 24 * 60 * 60 * 1000) - 1;

    // Filter data for the week
    const weekData = performanceData.filter(
      snapshot => snapshot.timestamp >= startOfWeek && snapshot.timestamp <= endOfWeek
    );

    if (weekData.length < config.minDataPoints) {
      toast.warning(`Not enough data points (${weekData.length}/${config.minDataPoints}) for reliable report`);
      return null;
    }

    // Calculate summary statistics
    const avgMemory = weekData.reduce((sum, s) => sum + s.memory, 0) / weekData.length;
    const avgCPU = weekData.reduce((sum, s) => sum + s.cpu, 0) / weekData.length;
    const avgFPS = weekData.reduce((sum, s) => sum + s.fps, 0) / weekData.length;
    const avgNetworkLatency = weekData.reduce((sum, s) => sum + s.networkLatency, 0) / weekData.length;
    const totalErrors = weekData.reduce((sum, s) => sum + s.errors, 0);
    const totalUserActions = weekData.reduce((sum, s) => sum + s.userActions, 0);

    // Calculate health score (0-100)
    const memoryScore = Math.max(0, 100 - (avgMemory / 2)); // Penalty after 200MB
    const cpuScore = Math.max(0, 100 - avgCPU);
    const fpsScore = Math.min(100, (avgFPS / 60) * 100);
    const latencyScore = Math.max(0, 100 - (avgNetworkLatency / 2));
    const errorScore = Math.max(0, 100 - (totalErrors * 10));
    
    const healthScore = (memoryScore + cpuScore + fpsScore + latencyScore + errorScore) / 5;

    // Determine trend
    const previousReport = reports.find(r => r.weekEnd < startOfWeek);
    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (previousReport) {
      const scoreDiff = healthScore - previousReport.summary.healthScore;
      if (scoreDiff > 5) trend = 'up';
      else if (scoreDiff < -5) trend = 'down';
    }

    // Generate daily statistics
    const dailyStats = [];
    for (let i = 0; i < 7; i++) {
      const dayStart = startOfWeek + (i * 24 * 60 * 60 * 1000);
      const dayEnd = dayStart + (24 * 60 * 60 * 1000) - 1;
      const dayData = weekData.filter(s => s.timestamp >= dayStart && s.timestamp <= dayEnd);
      
      if (dayData.length > 0) {
        dailyStats.push({
          date: dayStart,
          snapshots: dayData.length,
          avgMemory: dayData.reduce((sum, s) => sum + s.memory, 0) / dayData.length,
          avgCPU: dayData.reduce((sum, s) => sum + s.cpu, 0) / dayData.length,
          avgFPS: dayData.reduce((sum, s) => sum + s.fps, 0) / dayData.length,
          errors: dayData.reduce((sum, s) => sum + s.errors, 0)
        });
      }
    }

    // Generate recommendations
    const recommendations = [];
    if (avgMemory > 150) recommendations.push('Consider optimizing memory usage - average consumption is high');
    if (avgCPU > 60) recommendations.push('CPU usage is elevated - investigate performance bottlenecks');
    if (avgFPS < 50) recommendations.push('Frame rate could be improved - check for rendering issues');
    if (avgNetworkLatency > 100) recommendations.push('Network latency is high - consider optimization');
    if (totalErrors > 5) recommendations.push('Error rate is concerning - review error logs');
    if (recommendations.length === 0) recommendations.push('System performance is excellent - no issues detected');

    const report: WeeklyReport = {
      id: `report-${startOfWeek}`,
      weekStart: startOfWeek,
      weekEnd: endOfWeek,
      generatedAt: Date.now(),
      summary: {
        avgMemory,
        avgCPU,
        avgFPS,
        avgNetworkLatency,
        totalErrors,
        totalUserActions,
        healthScore,
        trend
      },
      dailyStats,
      recommendations,
      rawData: config.includeRawData ? weekData : []
    };

    return report;
  }, [performanceData, config.minDataPoints, config.includeRawData, reports]);

  // Generate and save report
  const createReport = async (weekStart?: number) => {
    setIsGenerating(true);
    toast.info('Generating weekly performance report...');

    try {
      const report = await generateWeeklyReport(weekStart);
      if (report) {
        setReports(prev => {
          const filtered = prev.filter(r => r.id !== report.id);
          return [...filtered, report].sort((a, b) => b.weekStart - a.weekStart);
        });
        
        toast.success('Weekly report generated successfully');
        
        // Clean old reports based on retention policy
        setReports(prev => {
          const cutoff = Date.now() - (config.retentionDays * 24 * 60 * 60 * 1000);
          return prev.filter(r => r.generatedAt > cutoff);
        });
      }
    } catch (error) {
      toast.error('Failed to generate report: ' + String(error));
    } finally {
      setIsGenerating(false);
    }
  };

  // Export report as JSON
  const exportReport = (report: WeeklyReport) => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-report-${new Date(report.weekStart).toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report exported successfully');
  };

  // Auto-generate reports (check every hour)
  useEffect(() => {
    if (!config.autoGenerate) return;

    const checkInterval = setInterval(() => {
      const now = new Date();
      const dayOfWeek = now.getDay();
      const hour = now.getHours();
      
      // Generate on Sunday at midnight (start of week)
      if (dayOfWeek === 0 && hour === 0) {
        const lastWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).getTime();
        const hasReportForLastWeek = reports.some(r => r.weekStart === lastWeekStart);
        
        if (!hasReportForLastWeek) {
          createReport(lastWeekStart);
        }
      }
    }, 60 * 60 * 1000); // Check every hour

    return () => clearInterval(checkInterval);
  }, [config.autoGenerate, createReport, reports]);

  // Get current week data for preview
  useEffect(() => {
    const now = new Date();
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()).getTime();
    const endOfWeek = startOfWeek + (7 * 24 * 60 * 60 * 1000) - 1;

    const weekData = performanceData.filter(
      snapshot => snapshot.timestamp >= startOfWeek && snapshot.timestamp <= endOfWeek
    );
    setCurrentWeekData(weekData);
  }, [performanceData]);

  const formatChartData = (report: WeeklyReport) => {
    return report.dailyStats.map(day => ({
      date: new Date(day.date).toLocaleDateString('es-ES', { weekday: 'short' }),
      Memory: Math.round(day.avgMemory),
      CPU: Math.round(day.avgCPU),
      FPS: Math.round(day.avgFPS),
      Errors: day.errors,
      Snapshots: day.snapshots
    }));
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return <TrendUp className="w-4 h-4 text-green-500" />;
      case 'down': return <TrendDown className="w-4 h-4 text-red-500" />;
      case 'stable': return <Activity className="w-4 h-4 text-blue-500" />;
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarWeek className="w-5 h-5" />
            Weekly Performance Reports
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
              onClick={() => createReport()}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Report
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
                  <Pause className="w-4 h-4 mr-2" />
                  Stop Tracking
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start Tracking
                </>
              )}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="reports" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="current">Current Week</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="reports" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Generated Reports</h3>
              <div className="text-sm text-muted-foreground">
                {reports.length} reports available
              </div>
            </div>

            {reports.length > 0 ? (
              <ScrollArea className="h-96">
                <div className="space-y-4">
                  {reports.map((report) => (
                    <Card key={report.id} className="p-4">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="font-medium">
                            Week of {new Date(report.weekStart).toLocaleDateString()}
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            Generated {new Date(report.generatedAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {getTrendIcon(report.summary.trend)}
                          <div className={`text-2xl font-bold ${getHealthColor(report.summary.healthScore)}`}>
                            {Math.round(report.summary.healthScore)}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => exportReport(report)}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div className="text-center">
                          <div className="text-sm text-muted-foreground">Avg Memory</div>
                          <div className="font-medium">{report.summary.avgMemory.toFixed(1)} MB</div>
                        </div>
                        <div className="text-center">
                          <div className="text-sm text-muted-foreground">Avg CPU</div>
                          <div className="font-medium">{report.summary.avgCPU.toFixed(1)}%</div>
                        </div>
                        <div className="text-center">
                          <div className="text-sm text-muted-foreground">Avg FPS</div>
                          <div className="font-medium">{report.summary.avgFPS.toFixed(0)}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-sm text-muted-foreground">Errors</div>
                          <div className="font-medium">{report.summary.totalErrors}</div>
                        </div>
                      </div>

                      {report.dailyStats.length > 0 && (
                        <div className="h-48">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={formatChartData(report)}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="date" />
                              <YAxis />
                              <Tooltip />
                              <Bar dataKey="Memory" fill="#8884d8" />
                              <Bar dataKey="CPU" fill="#82ca9d" />
                              <Bar dataKey="FPS" fill="#ffc658" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}

                      <div className="mt-4">
                        <div className="text-sm font-medium mb-2">Recommendations:</div>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {report.recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <span className="text-primary">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <Alert>
                <FileText className="w-4 h-4" />
                <AlertDescription>
                  No reports generated yet. Start performance tracking and wait for data to accumulate,
                  or generate a report manually if you have sufficient data.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="current" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Current Week Progress</h3>
              <div className="text-sm text-muted-foreground">
                {currentWeekData.length} data points collected
              </div>
            </div>

            {currentWeekData.length > 0 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="p-4">
                    <div className="text-sm text-muted-foreground mb-1">Data Points</div>
                    <div className="text-2xl font-bold">{currentWeekData.length}</div>
                    <div className="text-xs text-muted-foreground">
                      Min required: {config.minDataPoints}
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="text-sm text-muted-foreground mb-1">Avg Memory</div>
                    <div className="text-2xl font-bold">
                      {(currentWeekData.reduce((sum, s) => sum + s.memory, 0) / currentWeekData.length).toFixed(1)} MB
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="text-sm text-muted-foreground mb-1">Avg CPU</div>
                    <div className="text-2xl font-bold">
                      {(currentWeekData.reduce((sum, s) => sum + s.cpu, 0) / currentWeekData.length).toFixed(1)}%
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="text-sm text-muted-foreground mb-1">Total Errors</div>
                    <div className="text-2xl font-bold">
                      {currentWeekData.reduce((sum, s) => sum + s.errors, 0)}
                    </div>
                  </Card>
                </div>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={currentWeekData.slice(-20).map(d => ({
                      time: new Date(d.timestamp).toLocaleTimeString(),
                      Memory: Math.round(d.memory),
                      CPU: Math.round(d.cpu),
                      FPS: d.fps
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="Memory" stroke="#8884d8" strokeWidth={2} />
                      <Line type="monotone" dataKey="CPU" stroke="#82ca9d" strokeWidth={2} />
                      <Line type="monotone" dataKey="FPS" stroke="#ffc658" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex items-center gap-2">
                  {currentWeekData.length >= config.minDataPoints ? (
                    <Badge variant="default" className="bg-green-500">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Ready for report
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      <Warning className="w-3 h-3 mr-1" />
                      Need {config.minDataPoints - currentWeekData.length} more data points
                    </Badge>
                  )}
                </div>
              </div>
            ) : (
              <Alert>
                <Activity className="w-4 h-4" />
                <AlertDescription>
                  Start performance tracking to begin collecting data for the current week.
                  Data is collected every 30 seconds while tracking is active.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <h3 className="text-lg font-medium">Performance Trends</h3>
            
            {reports.length >= 2 ? (
              <div className="space-y-6">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={reports.slice(-8).map(r => ({
                      week: new Date(r.weekStart).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
                      healthScore: Math.round(r.summary.healthScore),
                      memory: Math.round(r.summary.avgMemory),
                      cpu: Math.round(r.summary.avgCPU),
                      errors: r.summary.totalErrors
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="healthScore" stroke="#22c55e" strokeWidth={3} />
                      <Line type="monotone" dataKey="memory" stroke="#8884d8" strokeWidth={2} />
                      <Line type="monotone" dataKey="cpu" stroke="#82ca9d" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {reports.slice(-3).map((report, index) => {
                    const weekLabel = index === 0 ? 'Previous Week' : index === 1 ? 'Last Week' : 'This Week';
                    return (
                      <Card key={report.id} className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">{weekLabel}</span>
                          {getTrendIcon(report.summary.trend)}
                        </div>
                        <div className={`text-2xl font-bold ${getHealthColor(report.summary.healthScore)}`}>
                          {Math.round(report.summary.healthScore)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Health Score
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ) : (
              <Alert>
                <ChartLine className="w-4 h-4" />
                <AlertDescription>
                  Generate at least 2 weekly reports to see performance trends and analytics.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <h3 className="text-lg font-medium">Report Configuration</h3>
            
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="enabled">Enable Performance Reporting</Label>
                    <p className="text-sm text-muted-foreground">Collect performance data and generate reports</p>
                  </div>
                  <Switch
                    id="enabled"
                    checked={config.enabled}
                    onCheckedChange={(checked) => setConfig(prev => ({ ...prev, enabled: checked }))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="autoGenerate">Auto-Generate Weekly Reports</Label>
                    <p className="text-sm text-muted-foreground">Automatically create reports every Sunday</p>
                  </div>
                  <Switch
                    id="autoGenerate"
                    checked={config.autoGenerate}
                    onCheckedChange={(checked) => setConfig(prev => ({ ...prev, autoGenerate: checked }))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="includeRawData">Include Raw Data in Reports</Label>
                    <p className="text-sm text-muted-foreground">Store detailed performance snapshots in reports</p>
                  </div>
                  <Switch
                    id="includeRawData"
                    checked={config.includeRawData}
                    onCheckedChange={(checked) => setConfig(prev => ({ ...prev, includeRawData: checked }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="retentionDays">Report Retention (Days)</Label>
                  <Input
                    id="retentionDays"
                    type="number"
                    min="7"
                    max="365"
                    value={config.retentionDays}
                    onChange={(e) => setConfig(prev => ({ 
                      ...prev, 
                      retentionDays: parseInt(e.target.value) || 30 
                    }))}
                  />
                  <p className="text-xs text-muted-foreground">
                    How long to keep generated reports
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minDataPoints">Minimum Data Points</Label>
                  <Input
                    id="minDataPoints"
                    type="number"
                    min="5"
                    max="100"
                    value={config.minDataPoints}
                    onChange={(e) => setConfig(prev => ({ 
                      ...prev, 
                      minDataPoints: parseInt(e.target.value) || 10 
                    }))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Required data points for reliable reports
                  </p>
                </div>
              </div>

              <Alert>
                <Settings className="w-4 h-4" />
                <AlertDescription>
                  Performance data is collected every 30 seconds while tracking is active.
                  Reports are generated automatically every Sunday at midnight when auto-generation is enabled.
                </AlertDescription>
              </Alert>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}