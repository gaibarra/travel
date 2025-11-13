import React, { useState } from 'react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, RefreshCw, Shield, RotateCcw, Zap, Warning } from "@phosphor-icons/react";
import { ErrorRecoveryManager, RecoveryLevel } from "@/utils/recovery";
import { emergencyRecovery, EmergencyRecoveryLevel } from "@/utils/emergency-recovery";
import { toast } from 'sonner';

interface ErrorFallbackProps {
  error: Error;
  resetErrorBoundary: () => void;
}

export const ErrorFallback = ({ error, resetErrorBoundary }: ErrorFallbackProps) => {
  const [manager] = useState(() => ErrorRecoveryManager.getInstance());
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryProgress, setRecoveryProgress] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Log error for debugging
  console.error('Application Error:', error);

  const performRecovery = async (level: RecoveryLevel = RecoveryLevel.SOFT) => {
    setIsRecovering(true);
    setRecoveryProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setRecoveryProgress(prev => Math.min(prev + 20, 90));
      }, 200);

      let result;
      switch (level) {
        case RecoveryLevel.MEDIUM:
          result = await manager.mediumRecovery();
          break;
        case RecoveryLevel.HARD:
          result = await manager.hardRecovery();
          break;
        case RecoveryLevel.NUCLEAR:
          result = await manager.nuclearRecovery();
          return; // Nuclear recovery reloads the page
        default:
          result = await manager.softRecovery();
      }

      clearInterval(progressInterval);
      setRecoveryProgress(100);

      if (result.success) {
        toast.success('Recovery completed');
        setTimeout(() => {
          resetErrorBoundary();
        }, 1000);
      } else {
        toast.error('Recovery failed');
      }
    } catch (recoveryError) {
      console.error('Recovery failed:', recoveryError);
      toast.error('Recovery process failed');
    } finally {
      setIsRecovering(false);
      setRecoveryProgress(0);
    }
  };

  const performEmergencyRecovery = async (level: EmergencyRecoveryLevel = EmergencyRecoveryLevel.SAFE_MODE) => {
    setIsRecovering(true);
    setRecoveryProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setRecoveryProgress(prev => Math.min(prev + 15, 90));
      }, 150);

      const result = await emergencyRecovery(level);
      
      clearInterval(progressInterval);
      setRecoveryProgress(100);

      if (result.success) {
        toast.success(`Emergency ${level} recovery completed`);
        if (!result.requiresReload) {
          setTimeout(() => {
            resetErrorBoundary();
          }, 1000);
        }
      } else {
        toast.error(`Emergency recovery failed: ${result.errors.join(', ')}`);
      }

    } catch (recoveryError) {
      console.error('Emergency recovery failed:', recoveryError);
      toast.error('Emergency recovery process failed');
    } finally {
      if (level !== EmergencyRecoveryLevel.NUCLEAR && level !== EmergencyRecoveryLevel.FORCE_RESET) {
        setIsRecovering(false);
        setRecoveryProgress(0);
      }
    }
  };

  const getErrorSeverity = (error: Error) => {
    const message = error.message.toLowerCase();
    if (message.includes('chunk') || message.includes('loading')) {
      return { level: 'low', suggestion: 'immediate', emergency: true };
    }
    if (message.includes('network') || message.includes('fetch')) {
      return { level: 'medium', suggestion: 'safe_mode', emergency: true };
    }
    if (message.includes('storage') || message.includes('auth') || message.includes('hydration')) {
      return { level: 'high', suggestion: 'force_reset', emergency: true };
    }
    if (message.includes('cannot read properties') || message.includes('undefined')) {
      return { level: 'critical', suggestion: 'force_reset', emergency: true };
    }
    return { level: 'unknown', suggestion: 'safe_mode', emergency: false };
  };

  const severity = getErrorSeverity(error);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-6">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Critical Application Error</AlertTitle>
          <AlertDescription>
            The application encountered a serious error. Emergency recovery is recommended.
          </AlertDescription>
        </Alert>

        {isRecovering && (
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Recovery in progress...</span>
                  <span>{recoveryProgress}%</span>
                </div>
                <Progress value={recoveryProgress} className="w-full" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Emergency Recovery Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-2 border-yellow-200">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Warning className="w-4 h-4 text-yellow-500" />
                Emergency Recovery
              </CardTitle>
              <CardDescription>
                Advanced recovery system for critical errors
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => performEmergencyRecovery(
                  severity.suggestion as EmergencyRecoveryLevel
                )}
                disabled={isRecovering}
                className="w-full"
                variant="default"
              >
                <Warning className="mr-2 h-4 w-4" />
                Emergency Fix
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-blue-500" />
                Quick Restart
              </CardTitle>
              <CardDescription>
                Try to restart without losing data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={resetErrorBoundary}
                disabled={isRecovering}
                className="w-full"
                variant="outline"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Restart App
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="text-center">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            {showAdvanced ? 'Hide' : 'Show'} Advanced Recovery Options
          </Button>
        </div>

        {showAdvanced && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-500" />
                    Safe Mode Recovery
                  </CardTitle>
                  <CardDescription>
                    Remove problematic data only
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={() => performEmergencyRecovery(EmergencyRecoveryLevel.SAFE_MODE)}
                    disabled={isRecovering}
                    className="w-full"
                    variant="outline"
                  >
                    Safe Mode
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-green-500" />
                    Standard Recovery
                  </CardTitle>
                  <CardDescription>
                    Clear temporary data and refresh
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={() => performRecovery(RecoveryLevel.SOFT)}
                    disabled={isRecovering}
                    className="w-full"
                    variant="outline"
                  >
                    Soft Recovery
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-orange-500" />
                    Force Reset
                  </CardTitle>
                  <CardDescription>
                    Clear all data and reload
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={() => performEmergencyRecovery(EmergencyRecoveryLevel.FORCE_RESET)}
                    disabled={isRecovering}
                    className="w-full"
                    variant="destructive"
                  >
                    Force Reset
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Zap className="w-4 h-4 text-red-500" />
                    Nuclear Option
                  </CardTitle>
                  <CardDescription>
                    Complete system reset
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={() => performEmergencyRecovery(EmergencyRecoveryLevel.NUCLEAR)}
                    disabled={isRecovering}
                    className="w-full"
                    variant="destructive"
                  >
                    Nuclear Recovery
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Error Details</CardTitle>
            <CardDescription>
              Technical information for debugging
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-sm">
                <span className="font-medium">Error Type:</span> {error.name}
              </div>
              <div className="text-sm">
                <span className="font-medium">Severity:</span> {severity.level}
              </div>
              <div className="text-sm">
                <span className="font-medium">Recommended Recovery:</span> {severity.suggestion}
              </div>
              <pre className="text-xs text-muted-foreground bg-muted/50 p-3 rounded border overflow-auto max-h-32">
                {error.message}
              </pre>
              {error.stack && (
                <details className="text-xs">
                  <summary className="cursor-pointer text-muted-foreground">Stack Trace</summary>
                  <pre className="mt-2 text-muted-foreground bg-muted/50 p-3 rounded border overflow-auto max-h-32">
                    {error.stack}
                  </pre>
                </details>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};