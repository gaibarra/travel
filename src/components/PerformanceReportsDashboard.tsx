import React, { useState, useEffect } from 'react';
import { useKV } from '@github/spark/hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Dashboard, 
  TrendUp, 
  TrendDown, 
  Activity, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Warning,
  ChartLine,
  Calendar,
  Download,
  Refresh
} from '@phosphor-icons/react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { toast } from 'sonner';
import { performanceReportingService } from '@/utils/performance-reporting-service';

interface DashboardMetrics {
  currentHealth: number;
  weeklyTrend: 'up' | 'down' | 'stable';
  activeAlerts: number;
  reportsGenerated: number;
  dataPointsCollected: number;
  lastReportDate: number | null;
  systemStatus: 'excellent' | 'good' | 'warning' | 'critical';
}

export function PerformanceReportsDashboard() {
  const [reports] = useKV<any[]>('weekly-performance-reports', []);
  const [performanceData] = useKV<any[]>('performance-snapshots', []);
  const [notifications] = useKV<any[]>('performance-notifications', []);
  const [config] = useKV<any>('report-config', {});
  
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    currentHealth: 0,
    weeklyTrend: 'stable',
    activeAlerts: 0,
    reportsGenerated: 0,
    dataPointsCollected: 0,
    lastReportDate: null,
    systemStatus: 'good'
  });
  
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Calculate dashboard metrics
  useEffect(() => {
    const calculateMetrics = () => {
      const latestReport = reports[0];
      const currentHealth = latestReport?.summary.healthScore || 0;
      const weeklyTrend = latestReport?.summary.trend || 'stable';
      
      const activeAlerts = notifications.filter(n => 
        !n.read && (n.type === 'alert' || n.type === 'warning')
      ).length;
      
      const reportsGenerated = reports.length;
      const dataPointsCollected = performanceData.length;
      const lastReportDate = latestReport?.generatedAt || null;
      
      let systemStatus: 'excellent' | 'good' | 'warning' | 'critical' = 'good';
      if (currentHealth >= 90) systemStatus = 'excellent';
      else if (currentHealth >= 70) systemStatus = 'good';
      else if (currentHealth >= 50) systemStatus = 'warning';
      else systemStatus = 'critical';

      setMetrics({
        currentHealth,
        weeklyTrend,
        activeAlerts,
        reportsGenerated,
        dataPointsCollected,
        lastReportDate,
        systemStatus
      });
    };

    calculateMetrics();
  }, [reports, performanceData, notifications]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-500';
      case 'good': return 'text-blue-500';
      case 'warning': return 'text-yellow-500';
      case 'critical': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'excellent': return 'default';
      case 'good': return 'secondary';
      case 'warning': return 'destructive';
      case 'critical': return 'destructive';
      default: return 'outline';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendUp className="w-4 h-4 text-green-500" />;
      case 'down': return <TrendDown className="w-4 h-4 text-red-500" />;
      case 'stable': return <Activity className="w-4 h-4 text-blue-500" />;
      default: return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const refreshDashboard = async () => {
    setIsRefreshing(true);
    try {
      // Force a manual data collection
      await performanceReportingService.forceReportGeneration();
      toast.success('Dashboard data refreshed');
    } catch (error) {
      toast.error('Failed to refresh dashboard');
    } finally {
      setIsRefreshing(false);
    }
  };

  const exportDashboardData = () => {
    const dashboardData = {
      metrics,
      reports: reports.slice(0, 5), // Last 5 reports
      recentPerformanceData: performanceData.slice(-100), // Last 100 data points
      activeNotifications: notifications.filter(n => !n.read),
      configuration: config,
      exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(dashboardData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-dashboard-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success('Dashboard data exported');
  };

  // Format trend data for charts
  const formatTrendData = () => {
    return reports.slice(-12).reverse().map(report => ({
      week: new Date(report.weekStart).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
      health: Math.round(report.summary.healthScore),
      memory: Math.round(report.summary.avgMemory),
      cpu: Math.round(report.summary.avgCPU),
      fps: Math.round(report.summary.avgFPS),
      errors: report.summary.totalErrors
    }));
  };

  // Format status distribution for pie chart
  const formatStatusData = () => {
    const statusCounts = reports.reduce((acc, report) => {
      const score = report.summary.healthScore;
      let status = 'good';
      if (score >= 90) status = 'excellent';
      else if (score >= 70) status = 'good';
      else if (score >= 50) status = 'warning';
      else status = 'critical';
      
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(statusCounts).map(([status, count]) => ({
      name: status,
      value: count,
      color: status === 'excellent' ? '#22c55e' : 
             status === 'good' ? '#3b82f6' :
             status === 'warning' ? '#f59e0b' : '#ef4444'
    }));
  };

  const trendData = formatTrendData();
  const statusData = formatStatusData();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dashboard className="w-5 h-5" />
            Performance Reports Dashboard
            <Badge 
              variant={getStatusBadgeVariant(metrics.systemStatus)}
              className={getStatusColor(metrics.systemStatus)}
            >
              {metrics.systemStatus.toUpperCase()}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={exportDashboardData}
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={refreshDashboard}
              disabled={isRefreshing}
            >
              <Refresh className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">System Health</span>
                  {getTrendIcon(metrics.weeklyTrend)}
                </div>
                <div className={`text-2xl font-bold ${getStatusColor(metrics.systemStatus)}`}>
                  {Math.round(metrics.currentHealth)}%
                </div>
                <Progress value={metrics.currentHealth} className="mt-2" />
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Warning className="w-4 h-4" />
                  <span className="text-sm font-medium">Active Alerts</span>
                </div>
                <div className="text-2xl font-bold">
                  {metrics.activeAlerts}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Require attention
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm font-medium">Reports</span>
                </div>
                <div className="text-2xl font-bold">
                  {metrics.reportsGenerated}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Generated total
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4" />
                  <span className="text-sm font-medium">Data Points</span>
                </div>
                <div className="text-2xl font-bold">
                  {metrics.dataPointsCollected.toLocaleString()}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Collected
                </div>
              </Card>
            </div>

            {/* Current Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-4">
                <h3 className="font-medium mb-4 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Current Status
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">System Health:</span>
                    <Badge variant={getStatusBadgeVariant(metrics.systemStatus)}>
                      {metrics.systemStatus}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Weekly Trend:</span>
                    <div className="flex items-center gap-1">
                      {getTrendIcon(metrics.weeklyTrend)}
                      <span className="text-sm capitalize">{metrics.weeklyTrend}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Tracking Status:</span>
                    <Badge variant="default">
                      {config.enabled ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Auto Reports:</span>
                    <Badge variant={config.autoGenerate ? 'default' : 'secondary'}>
                      {config.autoGenerate ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <h3 className="font-medium mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Recent Activity
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Last Report:</span>
                    <span className="text-sm text-muted-foreground">
                      {metrics.lastReportDate 
                        ? new Date(metrics.lastReportDate).toLocaleDateString()
                        : 'Never'
                      }
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Unread Notifications:</span>
                    <Badge variant="outline">
                      {notifications.filter(n => !n.read).length}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Data Collection:</span>
                    <span className="text-sm text-muted-foreground">
                      {performanceData.length > 0 
                        ? `${Math.round((Date.now() - performanceData[performanceData.length - 1].timestamp) / 1000 / 60)} min ago`
                        : 'No data'
                      }
                    </span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Quick Stats */}
            {reports.length > 0 && (
              <Card className="p-4">
                <h3 className="font-medium mb-4">Latest Report Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                  <div>
                    <div className="text-lg font-bold">{Math.round(reports[0].summary.avgMemory)} MB</div>
                    <div className="text-xs text-muted-foreground">Avg Memory</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold">{Math.round(reports[0].summary.avgCPU)}%</div>
                    <div className="text-xs text-muted-foreground">Avg CPU</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold">{Math.round(reports[0].summary.avgFPS)}</div>
                    <div className="text-xs text-muted-foreground">Avg FPS</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold">{reports[0].summary.totalErrors}</div>
                    <div className="text-xs text-muted-foreground">Errors</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold">{Math.round(reports[0].summary.avgNetworkLatency)} ms</div>
                    <div className="text-xs text-muted-foreground">Network</div>
                  </div>
                </div>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="trends" className="space-y-6">
            {trendData.length >= 2 ? (
              <>
                <Card className="p-4">
                  <h3 className="font-medium mb-4">Health Score Trend</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="week" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip />
                        <Area type="monotone" dataKey="health" stroke="#22c55e" fill="#22c55e" fillOpacity={0.3} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-4">
                    <h3 className="font-medium mb-4">Performance Metrics</h3>
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="week" />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="memory" stroke="#8884d8" strokeWidth={2} />
                          <Line type="monotone" dataKey="cpu" stroke="#82ca9d" strokeWidth={2} />
                          <Line type="monotone" dataKey="fps" stroke="#ffc658" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-4">
                    <h3 className="font-medium mb-4">System Health Distribution</h3>
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            outerRadius={60}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {statusData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>
              </>
            ) : (
              <Alert>
                <ChartLine className="w-4 h-4" />
                <AlertDescription>
                  Need at least 2 weekly reports to display performance trends. 
                  Generate more reports to see trend analysis.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-medium">Active Performance Alerts</h3>
              <Badge variant="outline">
                {metrics.activeAlerts} active
              </Badge>
            </div>

            {metrics.activeAlerts > 0 ? (
              <div className="space-y-3">
                {notifications
                  .filter(n => !n.read && (n.type === 'alert' || n.type === 'warning'))
                  .slice(0, 10)
                  .map((notification) => (
                    <Card key={notification.id} className="p-4 border-l-4 border-l-red-500">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          {notification.type === 'alert' ? (
                            <XCircle className="w-5 h-5 text-red-500 mt-0.5" />
                          ) : (
                            <Warning className="w-5 h-5 text-yellow-500 mt-0.5" />
                          )}
                          <div>
                            <h4 className="font-medium">{notification.title}</h4>
                            <p className="text-sm text-muted-foreground">{notification.message}</p>
                            <div className="text-xs text-muted-foreground mt-1">
                              {new Date(notification.timestamp).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <Badge variant={notification.type === 'alert' ? 'destructive' : 'secondary'}>
                          {notification.type}
                        </Badge>
                      </div>
                    </Card>
                  ))
                }
              </div>
            ) : (
              <Alert>
                <CheckCircle className="w-4 h-4" />
                <AlertDescription>
                  No active performance alerts. System is operating normally.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="reports" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-medium">Recent Performance Reports</h3>
              <Badge variant="outline">
                {metrics.reportsGenerated} total
              </Badge>
            </div>

            {reports.length > 0 ? (
              <div className="space-y-3">
                {reports.slice(0, 5).map((report) => (
                  <Card key={report.id} className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-medium">
                          Week of {new Date(report.weekStart).toLocaleDateString()}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          Generated {new Date(report.generatedAt).toLocaleString()}
                        </p>
                        {report.isAutoGenerated && (
                          <Badge variant="outline" className="mt-1">
                            Auto-generated
                          </Badge>
                        )}
                      </div>
                      <div className="text-right">
                        <div className={`text-xl font-bold ${getStatusColor(
                          report.summary.healthScore >= 90 ? 'excellent' :
                          report.summary.healthScore >= 70 ? 'good' :
                          report.summary.healthScore >= 50 ? 'warning' : 'critical'
                        )}`}>
                          {Math.round(report.summary.healthScore)}%
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          {getTrendIcon(report.summary.trend)}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Alert>
                <Calendar className="w-4 h-4" />
                <AlertDescription>
                  No performance reports generated yet. Enable auto-generation or create reports manually.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}