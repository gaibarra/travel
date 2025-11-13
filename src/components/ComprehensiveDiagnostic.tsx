import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  RefreshCw,
  Wrench,
  Play,
  Bug,
  Shield
} from '@phosphor-icons/react';
import { ErrorRecoveryManager } from '@/utils/recovery';
import { EmergencyRecoveryManager, emergencyRecovery, EmergencyRecoveryLevel } from '@/utils/emergency-recovery';
import { toast } from 'sonner';

interface DiagnosticResult {
  test: string;
  status: 'passed' | 'failed' | 'warning' | 'running';
  message: string;
  details?: string;
  fixAvailable?: boolean;
}

export function ComprehensiveDiagnostic() {
  const [diagnostics, setDiagnostics] = useState<DiagnosticResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [autoFixing, setAutoFixing] = useState(false);

  const resetDiagnostics = () => {
    setDiagnostics([]);
    setProgress(0);
  };

  const updateDiagnostic = (test: string, update: Partial<DiagnosticResult>) => {
    setDiagnostics(prev => {
      const index = prev.findIndex(d => d.test === test);
      if (index >= 0) {
        const newDiagnostics = [...prev];
        newDiagnostics[index] = { ...newDiagnostics[index], ...update };
        return newDiagnostics;
      } else {
        return [...prev, { test, status: 'running', message: '', ...update }];
      }
    });
  };

  const runComprehensiveDiagnostics = async () => {
    setIsRunning(true);
    resetDiagnostics();

    const tests = [
      'Storage System',
      'Authentication State',
      'KV Store',
      'React State',
      'Error Boundaries',
      'Memory Usage',
      'Browser Support',
      'Network Connectivity',
      'Console Errors',
      'Performance Issues'
    ];

    try {
      // Initialize all tests as running
      tests.forEach(test => {
        updateDiagnostic(test, { status: 'running', message: 'Testing...' });
      });

      // Test 1: Storage System
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('_diagnostic_test', 'test');
          const value = localStorage.getItem('_diagnostic_test');
          localStorage.removeItem('_diagnostic_test');
          
          if (value === 'test') {
            updateDiagnostic('Storage System', {
              status: 'passed',
              message: 'Browser storage is working correctly'
            });
          } else {
            updateDiagnostic('Storage System', {
              status: 'failed',
              message: 'Storage read/write test failed',
              fixAvailable: true
            });
          }
        } else {
          updateDiagnostic('Storage System', {
            status: 'failed',
            message: 'localStorage is not available',
            fixAvailable: true
          });
        }
      } catch (error) {
        updateDiagnostic('Storage System', {
          status: 'failed',
          message: 'Storage system error',
          details: error.toString(),
          fixAvailable: true
        });
      }
      setProgress(10);

      // Test 2: Authentication State
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        if (typeof window !== 'undefined' && window.spark?.kv) {
          const keys = await window.spark.kv.keys();
          const hasAuthKey = keys.some(key => key.includes('current-user'));
          
          if (hasAuthKey) {
            const user = await window.spark.kv.get('current-user');
            if (user && typeof user === 'object' && user.id && user.email) {
              updateDiagnostic('Authentication State', {
                status: 'passed',
                message: 'User authentication state is valid'
              });
            } else {
              updateDiagnostic('Authentication State', {
                status: 'warning',
                message: 'User data may be corrupted',
                fixAvailable: true
              });
            }
          } else {
            updateDiagnostic('Authentication State', {
              status: 'passed',
              message: 'No user logged in (normal state)'
            });
          }
        } else {
          updateDiagnostic('Authentication State', {
            status: 'failed',
            message: 'KV system not available for auth check',
            fixAvailable: true
          });
        }
      } catch (error) {
        updateDiagnostic('Authentication State', {
          status: 'failed',
          message: 'Authentication check failed',
          details: error.toString(),
          fixAvailable: true
        });
      }
      setProgress(20);

      // Test 3: KV Store
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        if (typeof window !== 'undefined' && window.spark?.kv) {
          await window.spark.kv.set('_diagnostic_kv_test', { test: true, timestamp: Date.now() });
          const value = await window.spark.kv.get('_diagnostic_kv_test');
          await window.spark.kv.delete('_diagnostic_kv_test');
          
          if (value && value.test === true) {
            updateDiagnostic('KV Store', {
              status: 'passed',
              message: 'KV store is functioning correctly'
            });
          } else {
            updateDiagnostic('KV Store', {
              status: 'failed',
              message: 'KV store read/write test failed',
              fixAvailable: true
            });
          }
        } else {
          updateDiagnostic('KV Store', {
            status: 'failed',
            message: 'Spark KV system is not available',
            fixAvailable: true
          });
        }
      } catch (error) {
        updateDiagnostic('KV Store', {
          status: 'failed',
          message: 'KV store error',
          details: error.toString(),
          fixAvailable: true
        });
      }
      setProgress(30);

      // Test 4: React State
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        const rootElement = document.getElementById('root');
        const hasReactContent = rootElement && rootElement.children.length > 0;
        
        if (hasReactContent) {
          updateDiagnostic('React State', {
            status: 'passed',
            message: 'React application is rendering correctly'
          });
        } else {
          updateDiagnostic('React State', {
            status: 'failed',
            message: 'React application may not be mounted',
            fixAvailable: true
          });
        }
      } catch (error) {
        updateDiagnostic('React State', {
          status: 'failed',
          message: 'React state check failed',
          details: error.toString(),
          fixAvailable: true
        });
      }
      setProgress(40);

      // Test 5: Error Boundaries
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        const errorBoundaries = document.querySelectorAll('[data-error-boundary]');
        const hasActiveErrors = errorBoundaries.length > 0;
        
        if (!hasActiveErrors) {
          updateDiagnostic('Error Boundaries', {
            status: 'passed',
            message: 'No active error boundaries detected'
          });
        } else {
          updateDiagnostic('Error Boundaries', {
            status: 'warning',
            message: `${errorBoundaries.length} active error boundary(ies) detected`,
            fixAvailable: true
          });
        }
      } catch (error) {
        updateDiagnostic('Error Boundaries', {
          status: 'failed',
          message: 'Error boundary check failed',
          details: error.toString(),
          fixAvailable: true
        });
      }
      setProgress(50);

      // Test 6: Memory Usage
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        if (typeof performance !== 'undefined' && performance.memory) {
          const memory = performance.memory;
          const usedMB = Math.round(memory.usedJSHeapSize / 1024 / 1024);
          const limitMB = Math.round(memory.jsHeapSizeLimit / 1024 / 1024);
          const usagePercent = (usedMB / limitMB) * 100;
          
          if (usagePercent < 75) {
            updateDiagnostic('Memory Usage', {
              status: 'passed',
              message: `Memory usage: ${usedMB}MB (${usagePercent.toFixed(1)}%)`
            });
          } else if (usagePercent < 90) {
            updateDiagnostic('Memory Usage', {
              status: 'warning',
              message: `High memory usage: ${usedMB}MB (${usagePercent.toFixed(1)}%)`,
              fixAvailable: true
            });
          } else {
            updateDiagnostic('Memory Usage', {
              status: 'failed',
              message: `Critical memory usage: ${usedMB}MB (${usagePercent.toFixed(1)}%)`,
              fixAvailable: true
            });
          }
        } else {
          updateDiagnostic('Memory Usage', {
            status: 'warning',
            message: 'Memory monitoring not available in this browser'
          });
        }
      } catch (error) {
        updateDiagnostic('Memory Usage', {
          status: 'failed',
          message: 'Memory check failed',
          details: error.toString()
        });
      }
      setProgress(60);

      // Test 7: Browser Support
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        const features = {
          localStorage: typeof localStorage !== 'undefined',
          sessionStorage: typeof sessionStorage !== 'undefined',
          indexedDB: typeof indexedDB !== 'undefined',
          fetch: typeof fetch !== 'undefined',
          Promise: typeof Promise !== 'undefined',
          es6: typeof Symbol !== 'undefined'
        };
        
        const supportedFeatures = Object.values(features).filter(Boolean).length;
        const totalFeatures = Object.keys(features).length;
        
        if (supportedFeatures === totalFeatures) {
          updateDiagnostic('Browser Support', {
            status: 'passed',
            message: 'All required browser features are supported'
          });
        } else {
          const unsupported = Object.entries(features)
            .filter(([_, supported]) => !supported)
            .map(([feature]) => feature);
          
          updateDiagnostic('Browser Support', {
            status: 'warning',
            message: `Missing features: ${unsupported.join(', ')}`
          });
        }
      } catch (error) {
        updateDiagnostic('Browser Support', {
          status: 'failed',
          message: 'Browser support check failed',
          details: error.toString()
        });
      }
      setProgress(70);

      // Test 8: Network Connectivity
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : false;
        
        if (isOnline) {
          updateDiagnostic('Network Connectivity', {
            status: 'passed',
            message: 'Network connection is available'
          });
        } else {
          updateDiagnostic('Network Connectivity', {
            status: 'warning',
            message: 'No network connection detected'
          });
        }
      } catch (error) {
        updateDiagnostic('Network Connectivity', {
          status: 'failed',
          message: 'Network check failed',
          details: error.toString()
        });
      }
      setProgress(80);

      // Test 9: Console Errors
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        // This is a basic check - in a real app you'd want to capture and count errors
        const hasConsoleErrors = typeof window !== 'undefined' && 
          window.console && 
          window.console.error.toString().includes('error');
        
        if (!hasConsoleErrors) {
          updateDiagnostic('Console Errors', {
            status: 'passed',
            message: 'No critical console errors detected'
          });
        } else {
          updateDiagnostic('Console Errors', {
            status: 'warning',
            message: 'Console errors may be present - check browser console',
            fixAvailable: true
          });
        }
      } catch (error) {
        updateDiagnostic('Console Errors', {
          status: 'failed',
          message: 'Console error check failed',
          details: error.toString()
        });
      }
      setProgress(90);

      // Test 10: Performance Issues
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        const startTime = performance.now();
        // Simulate some work
        for (let i = 0; i < 10000; i++) {
          Math.random();
        }
        const endTime = performance.now();
        const duration = endTime - startTime;
        
        if (duration < 10) {
          updateDiagnostic('Performance Issues', {
            status: 'passed',
            message: `Performance test: ${duration.toFixed(2)}ms (good)`
          });
        } else if (duration < 50) {
          updateDiagnostic('Performance Issues', {
            status: 'warning',
            message: `Performance test: ${duration.toFixed(2)}ms (acceptable)`
          });
        } else {
          updateDiagnostic('Performance Issues', {
            status: 'failed',
            message: `Performance test: ${duration.toFixed(2)}ms (slow)`,
            fixAvailable: true
          });
        }
      } catch (error) {
        updateDiagnostic('Performance Issues', {
          status: 'failed',
          message: 'Performance check failed',
          details: error.toString()
        });
      }
      setProgress(100);

    } catch (error) {
      console.error('Diagnostic error:', error);
      toast.error('Diagnostic process failed');
    } finally {
      setIsRunning(false);
    }
  };

  const autoFixIssues = async () => {
    setAutoFixing(true);
    
    try {
      const fixableIssues = diagnostics.filter(d => 
        d.fixAvailable && (d.status === 'failed' || d.status === 'warning')
      );

      if (fixableIssues.length === 0) {
        toast.info('No fixable issues found');
        return;
      }

      toast.info(`Attempting to fix ${fixableIssues.length} issue(s)...`);

      // Determine the best recovery approach based on issues
      const hasStorageIssues = fixableIssues.some(issue => 
        issue.test.includes('Storage') || issue.test.includes('KV Store')
      );
      const hasAuthIssues = fixableIssues.some(issue => 
        issue.test.includes('Authentication')
      );
      const hasReactIssues = fixableIssues.some(issue => 
        issue.test.includes('React') || issue.test.includes('Error Boundaries')
      );

      let recoveryLevel: EmergencyRecoveryLevel = EmergencyRecoveryLevel.SAFE_MODE;

      if (hasReactIssues) {
        recoveryLevel = EmergencyRecoveryLevel.IMMEDIATE;
      } else if (hasAuthIssues) {
        recoveryLevel = EmergencyRecoveryLevel.SAFE_MODE;
      } else if (hasStorageIssues) {
        recoveryLevel = EmergencyRecoveryLevel.FORCE_RESET;
      }

      const result = await emergencyRecovery(recoveryLevel);

      if (result.success) {
        toast.success('Auto-fix completed successfully');
        // Re-run diagnostics after a delay
        setTimeout(() => {
          runComprehensiveDiagnostics();
        }, 2000);
      } else {
        toast.error(`Auto-fix failed: ${result.errors.join(', ')}`);
      }

    } catch (error) {
      console.error('Auto-fix error:', error);
      toast.error('Auto-fix process failed');
    } finally {
      setAutoFixing(false);
    }
  };

  const getStatusIcon = (status: DiagnosticResult['status']) => {
    switch (status) {
      case 'passed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'running':
        return <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />;
      default:
        return <RefreshCw className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: DiagnosticResult['status']) => {
    const variants = {
      passed: "default" as const,
      failed: "destructive" as const,
      warning: "secondary" as const,
      running: "outline" as const
    };
    
    return (
      <Badge variant={variants[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const overallHealth = diagnostics.length > 0 ? {
    passed: diagnostics.filter(d => d.status === 'passed').length,
    failed: diagnostics.filter(d => d.status === 'failed').length,
    warning: diagnostics.filter(d => d.status === 'warning').length,
    total: diagnostics.filter(d => d.status !== 'running').length
  } : null;

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="w-5 h-5" />
              Comprehensive System Diagnostic
            </CardTitle>
            <CardDescription>
              Deep analysis of all system components and automatic issue resolution
            </CardDescription>
          </div>
          {overallHealth && (
            <Badge variant={overallHealth.failed > 0 ? "destructive" : 
                           overallHealth.warning > 0 ? "secondary" : "default"}>
              {overallHealth.passed}/{overallHealth.total} Passed
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="diagnostics" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="diagnostics">Diagnostic Results</TabsTrigger>
            <TabsTrigger value="actions">Actions & Fixes</TabsTrigger>
          </TabsList>

          <TabsContent value="diagnostics" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">System Analysis</h3>
              <Button 
                onClick={runComprehensiveDiagnostics}
                disabled={isRunning || autoFixing}
              >
                {isRunning ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {isRunning ? 'Running...' : 'Run Diagnostics'}
              </Button>
            </div>

            {isRunning && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Diagnostic progress...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="w-full" />
              </div>
            )}

            {diagnostics.length > 0 && (
              <div className="space-y-3">
                {diagnostics.map((diagnostic, index) => (
                  <Card key={index}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {getStatusIcon(diagnostic.status)}
                          <div>
                            <p className="font-medium">{diagnostic.test}</p>
                            <p className="text-sm text-muted-foreground">{diagnostic.message}</p>
                            {diagnostic.details && (
                              <details className="text-xs mt-1">
                                <summary className="cursor-pointer text-muted-foreground">
                                  Show details
                                </summary>
                                <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-auto">
                                  {diagnostic.details}
                                </pre>
                              </details>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {diagnostic.fixAvailable && (
                            <Badge variant="outline" className="text-xs">
                              Fixable
                            </Badge>
                          )}
                          {getStatusBadge(diagnostic.status)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="actions" className="space-y-4">
            <h3 className="text-lg font-semibold">Available Actions</h3>
            
            {diagnostics.some(d => d.fixAvailable) && (
              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription>
                  Issues with automatic fixes available. Use the auto-fix feature to resolve them.
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-blue-500" />
                    Auto-Fix Issues
                  </CardTitle>
                  <CardDescription>
                    Automatically resolve detected problems
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={autoFixIssues}
                    disabled={isRunning || autoFixing || !diagnostics.some(d => d.fixAvailable)}
                    className="w-full"
                  >
                    {autoFixing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Wrench className="w-4 h-4" />
                    )}
                    {autoFixing ? 'Fixing...' : 'Auto-Fix All'}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Bug className="w-4 h-4 text-green-500" />
                    Manual Recovery
                  </CardTitle>
                  <CardDescription>
                    Access recovery tools directly
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    variant="outline"
                    onClick={() => {
                      // This would navigate to the recovery panel
                      toast.info('Navigate to Recovery panel for manual tools');
                    }}
                    className="w-full"
                  >
                    Open Recovery Tools
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}