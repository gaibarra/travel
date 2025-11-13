import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Activity,
  Trash2,
  RefreshCw,
  Zap,
  Settings
} from '@phosphor-icons/react';
import { 
  ErrorRecoveryManager, 
  RecoveryLevel, 
  RecoveryResult, 
  HealthCheck 
} from '@/utils/recovery';
import { toast } from 'sonner';

export function ErrorRecoveryPanel() {
  const [manager] = useState(() => ErrorRecoveryManager.getInstance());
  const [health, setHealth] = useState<HealthCheck | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryProgress, setRecoveryProgress] = useState(0);
  const [lastRecoveryResult, setLastRecoveryResult] = useState<RecoveryResult | null>(null);
  const [stats, setStats] = useState(manager.getRecoveryStats());

  useEffect(() => {
    checkHealth();
    const interval = setInterval(() => {
      setStats(manager.getRecoveryStats());
    }, 5000);
    return () => clearInterval(interval);
  }, [manager]);

  const checkHealth = async () => {
    setIsCheckingHealth(true);
    try {
      const healthResult = await manager.performHealthCheck();
      setHealth(healthResult);
    } catch (error) {
      toast.error('Error checking system health');
      console.error('Health check error:', error);
    } finally {
      setIsCheckingHealth(false);
    }
  };

  const performRecovery = async (level: RecoveryLevel) => {
    setIsRecovering(true);
    setRecoveryProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setRecoveryProgress(prev => Math.min(prev + 20, 90));
      }, 200);

      let result: RecoveryResult;
      
      switch (level) {
        case RecoveryLevel.SOFT:
          result = await manager.softRecovery();
          break;
        case RecoveryLevel.MEDIUM:
          result = await manager.mediumRecovery();
          break;
        case RecoveryLevel.HARD:
          result = await manager.hardRecovery();
          break;
        case RecoveryLevel.NUCLEAR:
          result = await manager.nuclearRecovery();
          break;
        default:
          result = await manager.autoRecovery();
      }

      clearInterval(progressInterval);
      setRecoveryProgress(100);
      setLastRecoveryResult(result);

      if (result.success) {
        toast.success(`${level.toUpperCase()} recovery completed successfully`);
        if (level !== RecoveryLevel.NUCLEAR) {
          setTimeout(checkHealth, 1000);
        }
      } else {
        toast.error(`Recovery failed: ${result.errors.join(', ')}`);
      }

    } catch (error) {
      toast.error('Recovery process failed');
      console.error('Recovery error:', error);
    } finally {
      if (level !== RecoveryLevel.NUCLEAR) {
        setIsRecovering(false);
        setRecoveryProgress(0);
      }
    }
  };

  const performAutoRecovery = async () => {
    setIsRecovering(true);
    setRecoveryProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setRecoveryProgress(prev => Math.min(prev + 15, 90));
      }, 300);

      const result = await manager.autoRecovery();
      
      clearInterval(progressInterval);
      setRecoveryProgress(100);
      setLastRecoveryResult(result);

      if (result.success) {
        toast.success('Auto recovery completed successfully');
        setTimeout(checkHealth, 1000);
      } else {
        toast.error(`Auto recovery failed: ${result.errors.join(', ')}`);
      }

    } catch (error) {
      toast.error('Auto recovery process failed');
      console.error('Auto recovery error:', error);
    } finally {
      setIsRecovering(false);
      setRecoveryProgress(0);
    }
  };

  const getHealthIcon = (status: boolean) => {
    return status ? (
      <CheckCircle className="w-4 h-4 text-green-500" />
    ) : (
      <XCircle className="w-4 h-4 text-red-500" />
    );
  };

  const getHealthBadge = (overall: boolean) => {
    return (
      <Badge variant={overall ? "default" : "destructive"}>
        {overall ? "Healthy" : "Issues Detected"}
      </Badge>
    );
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Error Recovery Center
            </CardTitle>
            <CardDescription>
              Diagnose and recover from application errors
            </CardDescription>
          </div>
          {health && getHealthBadge(health.overall)}
        </div>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="health" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="health">System Health</TabsTrigger>
            <TabsTrigger value="recovery">Recovery Tools</TabsTrigger>
            <TabsTrigger value="history">Recovery History</TabsTrigger>
          </TabsList>

          <TabsContent value="health" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">System Health Check</h3>
              <Button 
                variant="outline" 
                onClick={checkHealth}
                disabled={isCheckingHealth}
              >
                {isCheckingHealth ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Activity className="w-4 h-4" />
                )}
                {isCheckingHealth ? 'Checking...' : 'Check Health'}
              </Button>
            </div>

            {health && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Storage</p>
                        <p className="text-xs text-muted-foreground">KV Store</p>
                      </div>
                      {getHealthIcon(health.storage)}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Auth</p>
                        <p className="text-xs text-muted-foreground">User Session</p>
                      </div>
                      {getHealthIcon(health.auth)}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Network</p>
                        <p className="text-xs text-muted-foreground">Connectivity</p>
                      </div>
                      {getHealthIcon(health.network)}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Rendering</p>
                        <p className="text-xs text-muted-foreground">UI State</p>
                      </div>
                      {getHealthIcon(health.rendering)}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {!health?.overall && health && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  System issues detected. Consider running a recovery operation.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="recovery" className="space-y-4">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Recovery Options</h3>
              
              {isRecovering && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Recovery in progress...</span>
                    <span>{recoveryProgress}%</span>
                  </div>
                  <Progress value={recoveryProgress} className="w-full" />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-blue-500" />
                      Soft Recovery
                    </CardTitle>
                    <CardDescription>
                      Clear temporary data and refresh state. Safe for most issues.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="outline" 
                      onClick={() => performRecovery(RecoveryLevel.SOFT)}
                      disabled={isRecovering}
                      className="w-full"
                    >
                      Run Soft Recovery
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-yellow-500" />
                      Medium Recovery
                    </CardTitle>
                    <CardDescription>
                      Clear user data but preserve core settings. Moderate reset.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="outline" 
                      onClick={() => performRecovery(RecoveryLevel.MEDIUM)}
                      disabled={isRecovering}
                      className="w-full"
                    >
                      Run Medium Recovery
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Trash2 className="w-4 h-4 text-orange-500" />
                      Hard Recovery
                    </CardTitle>
                    <CardDescription>
                      Clear all data except system critical. Significant reset.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="outline" 
                      onClick={() => performRecovery(RecoveryLevel.HARD)}
                      disabled={isRecovering}
                      className="w-full"
                    >
                      Run Hard Recovery
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Zap className="w-4 h-4 text-red-500" />
                      Nuclear Recovery
                    </CardTitle>
                    <CardDescription>
                      Clear everything and force reload. Last resort option.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="destructive" 
                      onClick={() => performRecovery(RecoveryLevel.NUCLEAR)}
                      disabled={isRecovering}
                      className="w-full"
                    >
                      Nuclear Recovery
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="w-4 h-4 text-green-500" />
                    Auto Recovery
                  </CardTitle>
                  <CardDescription>
                    Let the system choose the best recovery method based on current health.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={() => performAutoRecovery()}
                    disabled={isRecovering}
                    className="w-full"
                  >
                    Run Auto Recovery
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <h3 className="text-lg font-semibold">Recovery Statistics</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{stats.attempts}</div>
                  <p className="text-xs text-muted-foreground">Recovery Attempts</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{stats.maxAttempts}</div>
                  <p className="text-xs text-muted-foreground">Max Attempts</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">
                    {stats.lastRecovery ? 'Yes' : 'No'}
                  </div>
                  <p className="text-xs text-muted-foreground">Recent Recovery</p>
                </CardContent>
              </Card>
            </div>

            {stats.lastRecovery && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Last recovery performed: {stats.lastRecovery.toLocaleString()}
                </AlertDescription>
              </Alert>
            )}

            {lastRecoveryResult && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Last Recovery Result</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span>Level:</span>
                    <Badge>{lastRecoveryResult.level.toUpperCase()}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Status:</span>
                    <Badge variant={lastRecoveryResult.success ? "default" : "destructive"}>
                      {lastRecoveryResult.success ? "Success" : "Failed"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Items Cleared:</span>
                    <span className="text-sm">{lastRecoveryResult.clearedItems.length}</span>
                  </div>
                  {lastRecoveryResult.errors.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm font-medium text-red-600">Errors:</p>
                      <ul className="text-xs text-red-500 mt-1">
                        {lastRecoveryResult.errors.map((error, index) => (
                          <li key={index}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="flex justify-center">
              <Button 
                variant="outline" 
                onClick={() => {
                  manager.resetRecoveryCounter();
                  setStats(manager.getRecoveryStats());
                  toast.success('Recovery counter reset');
                }}
              >
                Reset Recovery Counter
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}