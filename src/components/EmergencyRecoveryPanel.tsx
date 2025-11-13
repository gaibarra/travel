import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Warning, 
  Lightning, 
  Shield, 
  RefreshCw,
  Zap,
  CheckCircle,
  XCircle,
  Activity
} from '@phosphor-icons/react';
import { 
  EmergencyRecoveryManager, 
  EmergencyRecoveryLevel, 
  EmergencyRecoveryResult,
  emergencyRecovery
} from '@/utils/emergency-recovery';
import { toast } from 'sonner';

export function EmergencyRecoveryPanel() {
  const [manager] = useState(() => EmergencyRecoveryManager.getInstance());
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryProgress, setRecoveryProgress] = useState(0);
  const [lastResult, setLastResult] = useState<EmergencyRecoveryResult | null>(null);
  const [isEmergencyNeeded, setIsEmergencyNeeded] = useState(false);

  useEffect(() => {
    checkEmergencyStatus();
    const interval = setInterval(checkEmergencyStatus, 5000);
    return () => clearInterval(interval);
  }, [manager]);

  const checkEmergencyStatus = () => {
    const needed = manager.isEmergencyRecoveryNeeded();
    setIsEmergencyNeeded(needed);
  };

  const performEmergencyRecovery = async (level: EmergencyRecoveryLevel) => {
    setIsRecovering(true);
    setRecoveryProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setRecoveryProgress(prev => Math.min(prev + 15, 90));
      }, 150);

      const result = await emergencyRecovery(level);
      
      clearInterval(progressInterval);
      setRecoveryProgress(100);
      setLastResult(result);

      if (result.success) {
        toast.success(`${level.toUpperCase()} emergency recovery completed`);
        if (!result.requiresReload) {
          setTimeout(checkEmergencyStatus, 1000);
        }
      } else {
        toast.error(`Emergency recovery failed: ${result.errors.join(', ')}`);
      }

    } catch (error) {
      toast.error('Emergency recovery process failed');
      console.error('Emergency recovery error:', error);
    } finally {
      if (!lastResult?.requiresReload) {
        setIsRecovering(false);
        setRecoveryProgress(0);
      }
    }
  };

  const performAutoRecovery = async () => {
    await performEmergencyRecovery(EmergencyRecoveryLevel.SAFE_MODE);
  };

  const getStatusIcon = (needed: boolean) => {
    return needed ? (
      <Warning className="w-4 h-4 text-red-500" />
    ) : (
      <CheckCircle className="w-4 h-4 text-green-500" />
    );
  };

  const getStatusBadge = (needed: boolean) => {
    return (
      <Badge variant={needed ? "destructive" : "default"}>
        {needed ? "Emergency Recovery Needed" : "System Stable"}
      </Badge>
    );
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Lightning className="w-5 h-5 text-yellow-500" />
              Emergency Recovery Center
            </CardTitle>
            <CardDescription>
              Last resort recovery tools for critical system failures
            </CardDescription>
          </div>
          {getStatusBadge(isEmergencyNeeded)}
        </div>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="status" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="status">System Status</TabsTrigger>
            <TabsTrigger value="emergency">Emergency Tools</TabsTrigger>
            <TabsTrigger value="results">Recovery Results</TabsTrigger>
          </TabsList>

          <TabsContent value="status" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Emergency Status Check</h3>
              <Button 
                variant="outline" 
                onClick={checkEmergencyStatus}
                size="sm"
              >
                {getStatusIcon(false)}
                Check Status
              </Button>
            </div>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Emergency Recovery Needed</p>
                    <p className="text-xs text-muted-foreground">
                      Critical system errors detected
                    </p>
                  </div>
                  {getStatusIcon(isEmergencyNeeded)}
                </div>
              </CardContent>
            </Card>

            {isEmergencyNeeded && (
              <Alert variant="destructive">
                <Warning className="h-4 w-4" />
                <AlertDescription>
                  Critical system issues detected. Emergency recovery is recommended.
                </AlertDescription>
              </Alert>
            )}

            {isEmergencyNeeded && (
              <div className="flex justify-center">
                <Button 
                  onClick={performAutoRecovery}
                  disabled={isRecovering}
                  className="flex items-center gap-2"
                >
                  <Lightning className="w-4 h-4" />
                  Emergency Auto-Recovery
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="emergency" className="space-y-4">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Emergency Recovery Options</h3>
              
              {isRecovering && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Emergency recovery in progress...</span>
                    <span>{recoveryProgress}%</span>
                  </div>
                  <Progress value={recoveryProgress} className="w-full" />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Shield className="w-4 h-4 text-blue-500" />
                      Safe Mode Recovery
                    </CardTitle>
                    <CardDescription>
                      Remove problematic data while preserving user settings
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="outline" 
                      onClick={() => performEmergencyRecovery(EmergencyRecoveryLevel.SAFE_MODE)}
                      disabled={isRecovering}
                      className="w-full"
                    >
                      Safe Mode Recovery
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-green-500" />
                      Immediate Recovery
                    </CardTitle>
                    <CardDescription>
                      Quick fix for React and rendering issues
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="outline" 
                      onClick={() => performEmergencyRecovery(EmergencyRecoveryLevel.IMMEDIATE)}
                      disabled={isRecovering}
                      className="w-full"
                    >
                      Immediate Recovery
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Warning className="w-4 h-4 text-orange-500" />
                      Force Reset
                    </CardTitle>
                    <CardDescription>
                      Aggressive cleanup and application reload
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="destructive" 
                      onClick={() => performEmergencyRecovery(EmergencyRecoveryLevel.FORCE_RESET)}
                      disabled={isRecovering}
                      className="w-full"
                    >
                      Force Reset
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
                      Complete system reset - removes everything
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="destructive" 
                      onClick={() => performEmergencyRecovery(EmergencyRecoveryLevel.NUCLEAR)}
                      disabled={isRecovering}
                      className="w-full"
                    >
                      Nuclear Recovery
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="results" className="space-y-4">
            <h3 className="text-lg font-semibold">Last Recovery Result</h3>
            
            {lastResult ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    {lastResult.success ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                    Emergency Recovery Result
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium">Level</p>
                      <Badge>{lastResult.level.toUpperCase()}</Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Status</p>
                      <Badge variant={lastResult.success ? "default" : "destructive"}>
                        {lastResult.success ? "Success" : "Failed"}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Actions Performed</p>
                      <p className="text-sm text-muted-foreground">{lastResult.actions.length}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Requires Reload</p>
                      <p className="text-sm text-muted-foreground">
                        {lastResult.requiresReload ? "Yes" : "No"}
                      </p>
                    </div>
                  </div>

                  {lastResult.actions.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Actions Performed:</p>
                      <ul className="text-xs text-muted-foreground space-y-1">
                        {lastResult.actions.map((action, index) => (
                          <li key={index}>• {action}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {lastResult.errors.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-red-600 mb-2">Errors:</p>
                      <ul className="text-xs text-red-500 space-y-1">
                        {lastResult.errors.map((error, index) => (
                          <li key={index}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground">
                    <p>Timestamp: {new Date(lastResult.timestamp).toLocaleString()}</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center text-muted-foreground">
                    <Activity className="w-8 h-8 mx-auto mb-2" />
                    <p>No emergency recovery performed yet</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}