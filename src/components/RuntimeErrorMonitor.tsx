import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  useRuntimeErrors, 
  type RuntimeError,
  runtimeErrorDetector 
} from '@/utils/runtime-error-detector';
import {
  AlertTriangle,
  Bug,
  Shield,
  Globe,
  Cpu,
  Database,
  RefreshCw,
  Trash,
  Play,
  Code
} from '@phosphor-icons/react';
import { toast } from 'sonner';

export function RuntimeErrorMonitor() {
  const { 
    errors, 
    stats, 
    clearErrors, 
    reportError, 
    getCriticalErrors,
    getErrorsByType,
    getErrorsBySeverity 
  } = useRuntimeErrors();
  
  const [selectedError, setSelectedError] = useState<RuntimeError | null>(null);

  const getSeverityColor = (severity: RuntimeError['severity']) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getTypeIcon = (type: RuntimeError['type']) => {
    switch (type) {
      case 'javascript': return <Code className="w-4 h-4" />;
      case 'promise': return <Bug className="w-4 h-4" />;
      case 'resource': return <Database className="w-4 h-4" />;
      case 'network': return <Globe className="w-4 h-4" />;
      case 'security': return <Shield className="w-4 h-4" />;
      case 'performance': return <Cpu className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const getImpactColor = (impact: RuntimeError['impact']) => {
    switch (impact) {
      case 'blocking': return 'text-red-600';
      case 'major': return 'text-orange-600';
      case 'minor': return 'text-yellow-600';
      case 'none': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    return new Intl.DateTimeFormat('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit'
    }).format(timestamp);
  };

  const triggerTestError = (type: string) => {
    try {
      switch (type) {
        case 'undefined-property':
          // @ts-ignore
          const obj = null;
          console.log(obj.someProperty);
          break;
          
        case 'function-error':
          // @ts-ignore
          const notAFunction = null;
          notAFunction();
          break;
          
        case 'promise-rejection':
          Promise.reject(new Error('Test promise rejection'));
          break;
          
        case 'custom-error':
          throw new Error('Test custom error for debugging purposes');
          
        case 'memory-test':
          // Simulate memory intensive operation
          const arrays: number[][] = [];
          for (let i = 0; i < 10000; i++) {
            arrays.push(new Array(1000).fill(Math.random()));
          }
          reportError('Memory-intensive operation completed', { 
            arraysCreated: arrays.length,
            memoryTest: true 
          });
          break;
          
        case 'performance-test':
          // Simulate long-running task
          const start = performance.now();
          let result = 0;
          for (let i = 0; i < 1000000; i++) {
            result += Math.random() * Math.sin(i);
          }
          const duration = performance.now() - start;
          if (duration > 50) {
            reportError(`Long-running task detected: ${duration.toFixed(2)}ms`, {
              duration,
              performanceTest: true
            });
          }
          break;
          
        default:
          reportError('Manual test error', { testType: type });
      }
    } catch (error) {
      // Error will be caught by global handler
    }
  };

  const handleClearErrors = () => {
    clearErrors();
    toast.success('Runtime errors cleared');
  };

  const criticalErrors = getCriticalErrors();
  const hasRecentErrors = stats.recentCount > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bug className="w-5 h-5" />
            Runtime Error Monitor
            {hasRecentErrors && (
              <Badge variant="destructive" className="animate-pulse">
                {stats.recentCount} recent
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleClearErrors}>
              <Trash className="w-4 h-4 mr-2" />
              Clear ({stats.total})
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-3">
            <div className="text-sm text-muted-foreground">Total Errors</div>
            <div className="text-2xl font-bold">{stats.total}</div>
          </Card>
          
          <Card className="p-3">
            <div className="text-sm text-muted-foreground">Critical</div>
            <div className="text-2xl font-bold text-red-600">
              {stats.bySeverity.critical || 0}
            </div>
          </Card>
          
          <Card className="p-3">
            <div className="text-sm text-muted-foreground">Recent (1h)</div>
            <div className="text-2xl font-bold text-orange-600">
              {stats.recentCount}
            </div>
          </Card>
          
          <Card className="p-3">
            <div className="text-sm text-muted-foreground">Most Common</div>
            <div className="text-sm font-bold">
              {Object.entries(stats.byType).sort(([,a], [,b]) => b - a)[0]?.[0] || 'None'}
            </div>
          </Card>
        </div>

        {/* Critical Errors Alert */}
        {criticalErrors.length > 0 && (
          <Alert className="mb-4">
            <AlertTriangle className="w-4 h-4" />
            <AlertDescription>
              {criticalErrors.length} critical error(s) detected that may prevent the application from functioning properly.
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="recent" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="recent">Recent Errors</TabsTrigger>
            <TabsTrigger value="critical">Critical</TabsTrigger>
            <TabsTrigger value="analysis">Analysis</TabsTrigger>
            <TabsTrigger value="test">Test Errors</TabsTrigger>
          </TabsList>
          
          <TabsContent value="recent">
            <ScrollArea className="h-80">
              <div className="space-y-2">
                {errors.slice(-20).reverse().map((error) => (
                  <div 
                    key={error.id} 
                    className="border rounded p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => setSelectedError(error)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getTypeIcon(error.type)}
                        <Badge variant={getSeverityColor(error.severity)}>
                          {error.severity}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {error.type}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatTimestamp(error.timestamp)}
                      </span>
                    </div>
                    
                    <p className="text-sm font-medium mb-1">{error.message}</p>
                    
                    <div className="flex items-center justify-between">
                      <span className={`text-xs ${getImpactColor(error.impact)}`}>
                        Impact: {error.impact}
                      </span>
                      {error.solution && (
                        <Badge variant="secondary" className="text-xs">
                          Solution available
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
                
                {errors.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Bug className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No runtime errors detected</p>
                    <p className="text-xs">Application is running smoothly</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="critical">
            <ScrollArea className="h-80">
              <div className="space-y-2">
                {criticalErrors.map((error) => (
                  <Alert key={error.id} className="p-4">
                    <AlertTriangle className="w-4 h-4" />
                    <div className="ml-2">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{error.message}</h4>
                        <span className="text-xs text-muted-foreground">
                          {formatTimestamp(error.timestamp)}
                        </span>
                      </div>
                      
                      {error.solution && (
                        <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
                          <strong>Solution:</strong> {error.solution}
                        </div>
                      )}
                      
                      {error.stack && (
                        <details className="mt-2">
                          <summary className="text-xs cursor-pointer">Stack trace</summary>
                          <pre className="text-xs mt-1 p-2 bg-muted rounded overflow-auto">
                            {error.stack}
                          </pre>
                        </details>
                      )}
                    </div>
                  </Alert>
                ))}
                
                {criticalErrors.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No critical errors</p>
                    <p className="text-xs">System stability is good</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="analysis" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-4">
                <h3 className="font-medium mb-2">Errors by Type</h3>
                <div className="space-y-2">
                  {Object.entries(stats.byType).map(([type, count]) => (
                    <div key={type} className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        {getTypeIcon(type as RuntimeError['type'])}
                        <span className="capitalize text-sm">{type}</span>
                      </div>
                      <Badge variant="outline">{count}</Badge>
                    </div>
                  ))}
                </div>
              </Card>
              
              <Card className="p-4">
                <h3 className="font-medium mb-2">Errors by Severity</h3>
                <div className="space-y-2">
                  {Object.entries(stats.bySeverity).map(([severity, count]) => (
                    <div key={severity} className="flex justify-between items-center">
                      <span className="capitalize text-sm">{severity}</span>
                      <Badge variant={getSeverityColor(severity as RuntimeError['severity'])}>
                        {count}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
            
            {/* Recommendations */}
            <Card className="p-4">
              <h3 className="font-medium mb-2">Recommendations</h3>
              <div className="space-y-2 text-sm">
                {stats.total === 0 && (
                  <p className="text-green-600">✅ No errors detected. Application is stable.</p>
                )}
                
                {stats.bySeverity.critical > 0 && (
                  <p className="text-red-600">❌ Critical errors need immediate attention.</p>
                )}
                
                {(stats.bySeverity.high || 0) > 5 && (
                  <p className="text-orange-600">⚠️ High number of errors. Consider debugging.</p>
                )}
                
                {stats.byType.performance > 0 && (
                  <p className="text-yellow-600">⚡ Performance issues detected. Check CPU and memory usage.</p>
                )}
                
                {stats.byType.network > 0 && (
                  <p className="text-blue-600">🌐 Network issues detected. Check connectivity and API endpoints.</p>
                )}
              </div>
            </Card>
          </TabsContent>
          
          <TabsContent value="test" className="space-y-4">
            <Alert>
              <Play className="w-4 h-4" />
              <AlertDescription>
                Use these buttons to trigger test errors and verify the monitoring system works correctly.
              </AlertDescription>
            </Alert>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => triggerTestError('undefined-property')}
              >
                Undefined Property
              </Button>
              
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => triggerTestError('function-error')}
              >
                Function Error
              </Button>
              
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => triggerTestError('promise-rejection')}
              >
                Promise Rejection
              </Button>
              
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => triggerTestError('custom-error')}
              >
                Custom Error
              </Button>
              
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => triggerTestError('memory-test')}
              >
                Memory Test
              </Button>
              
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => triggerTestError('performance-test')}
              >
                Performance Test
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {/* Error Detail Modal */}
        {selectedError && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelectedError(null)}>
            <Card className="max-w-2xl w-full m-4 max-h-[80vh] overflow-auto" onClick={e => e.stopPropagation()}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Error Details
                  <Button variant="outline" size="sm" onClick={() => setSelectedError(null)}>
                    Close
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <strong>Type:</strong> {selectedError.type}
                  </div>
                  <div>
                    <strong>Severity:</strong> 
                    <Badge variant={getSeverityColor(selectedError.severity)} className="ml-2">
                      {selectedError.severity}
                    </Badge>
                  </div>
                  <div>
                    <strong>Impact:</strong> 
                    <span className={`ml-2 ${getImpactColor(selectedError.impact)}`}>
                      {selectedError.impact}
                    </span>
                  </div>
                  <div>
                    <strong>Time:</strong> {formatTimestamp(selectedError.timestamp)}
                  </div>
                </div>
                
                <Separator />
                
                <div>
                  <strong>Message:</strong>
                  <p className="mt-1 p-2 bg-muted rounded">{selectedError.message}</p>
                </div>
                
                {selectedError.solution && (
                  <>
                    <Separator />
                    <div>
                      <strong>Recommended Solution:</strong>
                      <p className="mt-1 p-2 bg-blue-50 rounded">{selectedError.solution}</p>
                    </div>
                  </>
                )}
                
                {selectedError.stack && (
                  <>
                    <Separator />
                    <div>
                      <strong>Stack Trace:</strong>
                      <ScrollArea className="h-40">
                        <pre className="text-xs mt-1 p-2 bg-muted rounded">
                          {selectedError.stack}
                        </pre>
                      </ScrollArea>
                    </div>
                  </>
                )}
                
                <Separator />
                
                <div>
                  <strong>Context:</strong>
                  <ScrollArea className="h-32">
                    <pre className="text-xs mt-1 p-2 bg-muted rounded">
                      {JSON.stringify(selectedError.context, null, 2)}
                    </pre>
                  </ScrollArea>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </CardContent>
    </Card>
  );
}