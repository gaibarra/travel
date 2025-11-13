import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { clearUserStorage } from '@/utils/clear-storage';
import { 
  generateHealthReport, 
  getSystemInfo, 
  diagnostics,
  type DiagnosticResult,
  type SystemInfo 
} from '@/utils/diagnostics';
import { 
  Bug, 
  Database, 
  Cpu, 
  Monitor, 
  Globe, 
  Shield,
  RefreshCw,
  Download,
  Trash,
  AlertTriangle,
  Info
} from '@phosphor-icons/react';
import { toast } from 'sonner';

export function DebugPanel() {
  const { user, logout } = useAuth();
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [healthReport, setHealthReport] = useState<any>(null);
  const [diagnosticResults, setDiagnosticResults] = useState<DiagnosticResult[]>([]);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  useEffect(() => {
    // Get system info immediately
    setSystemInfo(getSystemInfo());
    
    // Subscribe to diagnostic results
    const unsubscribe = diagnostics.subscribe(setDiagnosticResults);
    setDiagnosticResults(diagnostics.getResults());
    
    return unsubscribe;
  }, []);

  const handleClearStorage = async () => {
    try {
      await clearUserStorage();
      logout();
      toast.success('Storage cleared successfully');
    } catch (error) {
      toast.error('Error clearing storage');
    }
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    try {
      const report = await generateHealthReport();
      setHealthReport(report);
      toast.success('Health report generated');
    } catch (error) {
      toast.error('Failed to generate report');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleDownloadReport = () => {
    if (!healthReport) return;
    
    const reportData = {
      ...healthReport,
      userInfo: user,
      diagnostics: diagnosticResults
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `health-report-${new Date().toISOString().slice(0, 19)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearDiagnostics = () => {
    diagnostics.clearResults();
    toast.success('Diagnostic results cleared');
  };

  const runQuickTest = (testName: string) => {
    const start = performance.now();
    
    try {
      switch (testName) {
        case 'render':
          // Test DOM manipulation
          const testDiv = document.createElement('div');
          testDiv.innerHTML = 'Test content';
          document.body.appendChild(testDiv);
          document.body.removeChild(testDiv);
          
          diagnostics.addResult({
            category: 'performance',
            name: 'DOM Render Test',
            status: 'pass',
            message: 'DOM manipulation working',
            duration: performance.now() - start
          });
          break;
          
        case 'storage':
          // Test localStorage
          localStorage.setItem('__debug_test__', 'test');
          const value = localStorage.getItem('__debug_test__');
          localStorage.removeItem('__debug_test__');
          
          diagnostics.addResult({
            category: 'storage',
            name: 'LocalStorage Test',
            status: value === 'test' ? 'pass' : 'fail',
            message: value === 'test' ? 'LocalStorage working' : 'LocalStorage failed',
            duration: performance.now() - start
          });
          break;
          
        case 'network':
          // Test fetch
          fetch('data:text/plain,test')
            .then(() => {
              diagnostics.addResult({
                category: 'network',
                name: 'Fetch API Test',
                status: 'pass',
                message: 'Fetch API working',
                duration: performance.now() - start
              });
            })
            .catch((error) => {
              diagnostics.addResult({
                category: 'network',
                name: 'Fetch API Test',
                status: 'fail',
                message: 'Fetch API failed',
                details: String(error),
                duration: performance.now() - start
              });
            });
          break;
          
        case 'memory':
          // Test memory usage
          const arrays: number[][] = [];
          for (let i = 0; i < 1000; i++) {
            arrays.push(new Array(100).fill(i));
          }
          
          // @ts-ignore
          const memory = (performance as any).memory;
          const memoryUsed = memory ? memory.usedJSHeapSize / 1024 / 1024 : 0;
          
          diagnostics.addResult({
            category: 'performance',
            name: 'Memory Allocation Test',
            status: 'pass',
            message: memory ? `Memory used: ${memoryUsed.toFixed(1)}MB` : 'Memory API unavailable',
            duration: performance.now() - start
          });
          break;
      }
    } catch (error) {
      diagnostics.addResult({
        category: 'error',
        name: `${testName} Test`,
        status: 'fail',
        message: 'Test failed',
        details: String(error),
        duration: performance.now() - start
      });
    }
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Bug className="w-5 h-5" />
            Advanced Debug Panel
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleGenerateReport}
              disabled={isGeneratingReport}
            >
              <Cpu className="w-4 h-4 mr-2" />
              {isGeneratingReport ? 'Generating...' : 'Health Report'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleClearStorage}>
              <Trash className="w-4 h-4 mr-2" />
              Clear Storage
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="user" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="user">User Data</TabsTrigger>
            <TabsTrigger value="system">System Info</TabsTrigger>
            <TabsTrigger value="diagnostics">Diagnostics</TabsTrigger>
            <TabsTrigger value="tests">Quick Tests</TabsTrigger>
            <TabsTrigger value="report">Health Report</TabsTrigger>
          </TabsList>
          
          <TabsContent value="user" className="space-y-4">
            <div>
              <Badge variant="outline">User Object Status</Badge>
              <ScrollArea className="h-40 mt-2">
                <pre className="p-3 bg-muted text-xs rounded overflow-auto">
                  {JSON.stringify(user, null, 2)}
                </pre>
              </ScrollArea>
            </div>
            
            <div>
              <Badge variant="outline">User Properties Check</Badge>
              <div className="mt-2 space-y-1 text-sm">
                <p>user exists: {user ? '✅' : '❌'}</p>
                {user && (
                  <>
                    <p>user.id: {user.id ? '✅' : '❌'} ({user.id})</p>
                    <p>user.name: {user.name ? '✅' : '❌'} ({user.name})</p>
                    <p>user.email: {user.email ? '✅' : '❌'} ({user.email})</p>
                    <p>user.role: {user.role ? '✅' : '❌'} ({user.role})</p>
                    <p>user.companyId: {user.companyId ? '✅' : '❌'} ({user.companyId})</p>
                  </>
                )}
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="system" className="space-y-4">
            {systemInfo && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Monitor className="w-4 h-4" />
                      <h3 className="font-medium">Browser & Device</h3>
                    </div>
                    <div className="space-y-1 text-sm">
                      <p><span className="font-medium">Browser:</span> {systemInfo.browser.name} {systemInfo.browser.version}</p>
                      <p><span className="font-medium">Device:</span> {systemInfo.device.type}</p>
                      <p><span className="font-medium">Screen:</span> {systemInfo.device.screenSize.width}x{systemInfo.device.screenSize.height}</p>
                      <p><span className="font-medium">Pixel Ratio:</span> {systemInfo.device.pixelRatio}</p>
                    </div>
                  </Card>
                  
                  <Card className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Globe className="w-4 h-4" />
                      <h3 className="font-medium">Environment</h3>
                    </div>
                    <div className="space-y-1 text-sm">
                      <p><span className="font-medium">Protocol:</span> {systemInfo.environment.protocol}</p>
                      <p><span className="font-medium">Host:</span> {systemInfo.environment.host}</p>
                      <p><span className="font-medium">Language:</span> {systemInfo.environment.language}</p>
                      <p><span className="font-medium">Timezone:</span> {systemInfo.environment.timezone}</p>
                    </div>
                  </Card>
                </div>
                
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-4 h-4" />
                    <h3 className="font-medium">Browser Capabilities</h3>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                    {Object.entries(systemInfo.capabilities).map(([capability, supported]) => (
                      <div key={capability} className="flex justify-between">
                        <span className="capitalize">{capability}:</span>
                        <span className={supported ? 'text-green-600' : 'text-red-600'}>
                          {supported ? '✅' : '❌'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </TabsContent>
          
          <TabsContent value="diagnostics" className="space-y-4">
            <div className="flex justify-between items-center">
              <Badge variant="outline">
                {diagnosticResults.length} diagnostic results
              </Badge>
              <Button variant="outline" size="sm" onClick={handleClearDiagnostics}>
                Clear Results
              </Button>
            </div>
            
            <ScrollArea className="h-60">
              <div className="space-y-2">
                {diagnosticResults.map((result, index) => (
                  <div key={index} className="border rounded p-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-medium text-sm">{result.name}</h4>
                      <Badge 
                        variant={
                          result.status === 'pass' ? 'default' :
                          result.status === 'warning' ? 'secondary' :
                          result.status === 'fail' ? 'destructive' : 'outline'
                        }
                        className="text-xs"
                      >
                        {result.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{result.message}</p>
                    {result.details && (
                      <p className="text-xs text-muted-foreground mt-1">{result.details}</p>
                    )}
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{result.category}</span>
                      <span>{result.timestamp.toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
                
                {diagnosticResults.length === 0 && (
                  <Alert>
                    <Info className="w-4 h-4" />
                    <AlertDescription>
                      No diagnostic results yet. Run some tests to see results here.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="tests" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Button variant="outline" onClick={() => runQuickTest('render')}>
                <Monitor className="w-4 h-4 mr-2" />
                Render Test
              </Button>
              <Button variant="outline" onClick={() => runQuickTest('storage')}>
                <Database className="w-4 h-4 mr-2" />
                Storage Test
              </Button>
              <Button variant="outline" onClick={() => runQuickTest('network')}>
                <Globe className="w-4 h-4 mr-2" />
                Network Test
              </Button>
              <Button variant="outline" onClick={() => runQuickTest('memory')}>
                <Cpu className="w-4 h-4 mr-2" />
                Memory Test
              </Button>
            </div>
            
            <Alert>
              <Info className="w-4 h-4" />
              <AlertDescription>
                Quick tests help identify specific issues. Results appear in the Diagnostics tab.
              </AlertDescription>
            </Alert>
          </TabsContent>
          
          <TabsContent value="report" className="space-y-4">
            {healthReport ? (
              <>
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-medium">System Health Report</h3>
                    <p className="text-sm text-muted-foreground">
                      Generated: {new Date(healthReport.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleDownloadReport}>
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Overall Score</h4>
                    <div className="flex items-center gap-3">
                      <Progress value={healthReport.overallScore} className="flex-1" />
                      <span className="font-medium">{healthReport.overallScore}/100</span>
                    </div>
                  </div>
                  
                  {healthReport.issues.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2 text-destructive">Issues Detected</h4>
                      <ul className="space-y-1">
                        {healthReport.issues.map((issue: string, index: number) => (
                          <li key={index} className="text-sm flex items-center gap-2">
                            <AlertTriangle className="w-3 h-3 text-destructive" />
                            {issue}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {healthReport.recommendations.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Recommendations</h4>
                      <ul className="space-y-1">
                        {healthReport.recommendations.map((rec: string, index: number) => (
                          <li key={index} className="text-sm flex items-center gap-2">
                            <Info className="w-3 h-3 text-primary" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Alert>
                <Info className="w-4 h-4" />
                <AlertDescription>
                  Click "Health Report" to generate a comprehensive system analysis.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}