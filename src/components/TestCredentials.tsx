import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, EyeSlash, Copy, ArrowRight } from '@phosphor-icons/react';
import { TEST_CREDENTIALS } from '@/lib/test-data';

// Minimal type describing the shape used by this component. When TEST_CREDENTIALS
// is an empty object (prod/dev removal), these types keep TypeScript happy.
type TestCredentialEntry = {
  password: string;
  user?: {
    id: string;
    email: string;
    name?: string;
    role?: string;
  } | null;
  description?: string;
};
import { toast } from 'sonner';

interface TestCredentialsProps {
  onSelectCredentials?: (email: string, password: string) => void;
}

export function TestCredentials({ onSelectCredentials }: TestCredentialsProps) {
  const [showPasswords, setShowPasswords] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado al portapapeles');
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return 'destructive';
      case 'COMPANY_ADMIN': return 'default';
      case 'ACCOUNTANT': return 'secondary';
      case 'MANAGER': return 'outline';
      case 'EMPLOYEE': return 'secondary';
      case 'USER': return 'outline';
      default: return 'outline';
    }
  };

  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Credenciales de Prueba
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPasswords(!showPasswords)}
          >
            {showPasswords ? <EyeSlash size={16} /> : <Eye size={16} />}
            {showPasswords ? 'Ocultar' : 'Mostrar'} Contraseñas
          </Button>
        </CardTitle>
        <CardDescription>
          Utiliza estas credenciales para probar diferentes roles en el sistema
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {Object.entries(TEST_CREDENTIALS).map(([email, rawData]) => {
            const data = rawData as TestCredentialEntry | undefined;
            // Defensive: ensure data and data.user exist
            if (!data || !data.user) return null;
            const displayName = data.user?.name || email.split('@')[0];
            const role = data.user?.role || 'USER';
            return (
            <div key={email} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium">{displayName}</span>
                  <Badge variant={getRoleBadgeVariant(role)}>
                    {role}
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  {data.description}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <code className="px-2 py-1 bg-muted rounded text-sm">{email}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(email)}
                  >
                    <Copy size={14} />
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <code className="px-2 py-1 bg-muted rounded text-sm">
                  {showPasswords ? data.password : '••••••'}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(data.password)}
                >
                  <Copy size={14} />
                </Button>
                {onSelectCredentials && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectCredentials(email, data.password)}
                  >
                    <ArrowRight size={14} />
                    Usar
                  </Button>
                )}
              </div>
            </div>
            );
          })}
        </div>
        
        <div className="mt-6 p-4 bg-muted rounded-lg">
          <h4 className="font-medium mb-2">Descripción de Roles:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
            <div><strong>SUPER_ADMIN:</strong> Control total del sistema</div>
            <div><strong>COMPANY_ADMIN:</strong> Administra una empresa</div>
            <div><strong>ACCOUNTANT:</strong> Valida documentos fiscales</div>
            <div><strong>MANAGER:</strong> Aprueba solicitudes y gastos</div>
            <div><strong>EMPLOYEE:</strong> Crea solicitudes y gastos</div>
            <div><strong>USER:</strong> Funciones básicas de gastos</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}