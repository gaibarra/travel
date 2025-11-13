import React, { useState, useEffect } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { AuthProvider, useAuth } from '@/hooks/use-auth';
import { LoginForm } from '@/components/LoginForm';
import { TestComponent } from '@/components/TestComponent';
import { DebugPanel } from '@/components/DebugPanel';
import { ErrorTest } from '@/components/ErrorTest';
import { PerformanceProfiler } from '@/components/PerformanceProfiler';
import { RuntimeErrorMonitor } from '@/components/RuntimeErrorMonitor';
import { SystemHealthCheck } from '@/components/SystemHealthCheck';
import { ErrorRecoveryPanel } from '@/components/ErrorRecoveryPanel';
import { EmergencyRecoveryPanel } from '@/components/EmergencyRecoveryPanel';
import { ComprehensiveDiagnostic } from '@/components/ComprehensiveDiagnostic';
import { RealTimeMonitor } from '@/components/RealTimeMonitor';
import { AutoHealthMonitor } from '@/components/AutoHealthMonitor';
import { PerformanceMetricsTracker } from '@/components/PerformanceMetricsTracker';
import { HealthDashboard } from '@/components/HealthDashboard';
import { GettingStartedGuide } from '@/components/GettingStartedGuide';
import { ExpenseTracker } from '@/components/ExpenseTracker';
import { AutomatedEmailDashboard } from '@/components/AutomatedEmailDashboard';
import { EmailAutomationStatus } from '@/components/EmailAutomationStatus';
import { SimpleApp } from '@/SimpleApp';
import { Toaster } from '@/components/ui/sonner';
import { ErrorFallback } from '@/ErrorFallback';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ErrorRecoveryManager, initializeRecovery } from '@/utils/recovery';
import { initializeEmergencyRecovery, emergencyRecovery, EmergencyRecoveryLevel } from '@/utils/emergency-recovery';
import RecoveryServiceWorker from '@/utils/recovery-service-worker';
import { Settings, Shield, Bug, Activity, Monitor, Lightbulb, Hammer, Warning, Wrench, Mail } from '@phosphor-icons/react';
import { toast } from 'sonner';

function AppContent() {
  const { user, isLoading, logout } = useAuth();
  const [manager] = useState(() => ErrorRecoveryManager.getInstance());

  useEffect(() => {
    // Initialize both recovery systems
    initializeRecovery();
    initializeEmergencyRecovery();
    
    // Initialize recovery service worker
    RecoveryServiceWorker.getInstance();
  }, []);

  const handleEmergencyReset = async () => {
    try {
      // Show immediate feedback
      toast.info('Iniciando recuperación de emergencia...');
      
      // Try emergency recovery first
      const emergencyResult = await emergencyRecovery(EmergencyRecoveryLevel.SAFE_MODE);
      if (emergencyResult.success) {
        toast.success('Recuperación de emergencia exitosa');
        if (emergencyResult.requiresReload) {
          setTimeout(() => {
            window.location.reload();
          }, 1500);
          return;
        }
      }

      // Fallback to standard recovery
      const result = await manager.autoRecovery();
      if (result.success) {
        toast.success('Sistema recuperado exitosamente');
        // Give user time to see the success message
        setTimeout(() => {
          logout();
          window.location.reload();
        }, 1500);
      } else {
        toast.error(`Error en recuperación: ${result.errors.join(', ')}`);
        // Try nuclear recovery as fallback
        const nuclearResult = await emergencyRecovery(EmergencyRecoveryLevel.NUCLEAR);
        if (nuclearResult.success) {
          toast.success('Recuperación completa realizada');
        }
      }
    } catch (error) {
      console.error('Recovery error:', error);
      toast.error('Error crítico - forzando reinicio');
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <div className="space-y-2">
            <p className="text-muted-foreground">Cargando aplicación...</p>
            <Button variant="outline" size="sm" onClick={handleEmergencyReset}>
              Reiniciar si no carga
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginForm />;
  }

  // Additional safety check to prevent render errors
  const safeName = user?.name || user?.email || 'Usuario';

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-foreground">
            Bienvenido, {safeName}
          </h1>
          <Button variant="outline" size="sm" onClick={handleEmergencyReset}>
            <Shield className="w-4 h-4 mr-2" />
            Reiniciar App
          </Button>
        </div>

        <Tabs defaultValue="guide" className="w-full">
          <TabsList className="grid w-full grid-cols-11">
            <TabsTrigger value="guide">
              <Lightbulb className="w-4 h-4 mr-2" />
              Guía
            </TabsTrigger>
            <TabsTrigger value="build">
              <Hammer className="w-4 h-4 mr-2" />
              Construir
            </TabsTrigger>
            <TabsTrigger value="emails">
              <Mail className="w-4 h-4 mr-2" />
              Emails
            </TabsTrigger>
            <TabsTrigger value="dashboard">
              <Activity className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="metrics">
              <Monitor className="w-4 h-4 mr-2" />
              Métricas
            </TabsTrigger>
            <TabsTrigger value="health">
              <Shield className="w-4 h-4 mr-2" />
              Health
            </TabsTrigger>
            <TabsTrigger value="diagnostic">
              <Wrench className="w-4 h-4 mr-2" />
              Diagnostic
            </TabsTrigger>
            <TabsTrigger value="monitor">
              <Monitor className="w-4 h-4 mr-2" />
              Monitor
            </TabsTrigger>
            <TabsTrigger value="recovery">
              <Shield className="w-4 h-4 mr-2" />
              Recovery
            </TabsTrigger>
            <TabsTrigger value="emergency">
              <Warning className="w-4 h-4 mr-2" />
              Emergency
            </TabsTrigger>
            <TabsTrigger value="debug">
              <Bug className="w-4 h-4 mr-2" />
              Debug
            </TabsTrigger>
          </TabsList>

          <TabsContent value="guide">
            <GettingStartedGuide />
          </TabsContent>

          <TabsContent value="build">
            <ExpenseTracker />
          </TabsContent>

          <TabsContent value="emails">
            <AutomatedEmailDashboard />
          </TabsContent>

          <TabsContent value="dashboard" className="space-y-6">
            <SystemHealthCheck />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-card p-6 rounded-lg">
                <h3 className="text-lg font-semibold mb-2">Información del Usuario</h3>
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium">Email:</span> {user?.email || 'N/A'}</p>
                  <p><span className="font-medium">Rol:</span> {user?.role || 'N/A'}</p>
                  <p><span className="font-medium">Empresa ID:</span> {user?.companyId || 'N/A'}</p>
                  <p><span className="font-medium">Estado:</span> {user?.isActive ? 'Activo' : 'Inactivo'}</p>
                </div>
              </div>
              
              <div className="bg-card p-6 rounded-lg">
                <h3 className="text-lg font-semibold mb-2">Credenciales de Prueba</h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>Super Admin: superadmin@sistema.com / super123</p>
                  <p>Admin Empresa: admin@techcorp.mx / admin123</p>
                  <p>Contador: contador@techcorp.mx / cuenta123</p>
                  <p>Empleado: empleado@techcorp.mx / emp123</p>
                </div>
              </div>

              <EmailAutomationStatus />
            </div>
          </TabsContent>

          <TabsContent value="metrics">
            <div className="space-y-6">
              <PerformanceMetricsTracker />
            </div>
          </TabsContent>

          <TabsContent value="health">
            <div className="space-y-6">
              <HealthDashboard />
              <AutoHealthMonitor />
            </div>
          </TabsContent>

          <TabsContent value="diagnostic">
            <ComprehensiveDiagnostic />
          </TabsContent>

          <TabsContent value="monitor">
            <RealTimeMonitor />
          </TabsContent>

          <TabsContent value="recovery">
            <ErrorRecoveryPanel />
          </TabsContent>

          <TabsContent value="emergency">
            <EmergencyRecoveryPanel />
          </TabsContent>

          <TabsContent value="debug" className="space-y-6">
            <RuntimeErrorMonitor />
            <PerformanceProfiler />
            <ErrorTest />
            <TestComponent />
            <DebugPanel />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function App() {
  const [useSimpleApp] = useState(false); // Toggle for testing

  if (useSimpleApp) {
    return <SimpleApp />;
  }

  return (
    <ErrorBoundary 
      FallbackComponent={ErrorFallback}
      onReset={() => window.location.reload()}
    >
      <AuthProvider>
        <AppContent />
        <Toaster position="top-right" />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;