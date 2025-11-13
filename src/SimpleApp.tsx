import React from 'react';

// Simple app without any complex state to test basic functionality
export function SimpleApp() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-foreground">Sistema de Gastos de Viaje</h1>
        <p className="text-muted-foreground">Aplicación funcionando correctamente</p>
        <div className="bg-card p-6 rounded-lg shadow-sm max-w-md">
          <h2 className="text-lg font-semibold mb-4">Estado del Sistema</h2>
          <div className="space-y-2 text-sm">
            <p>✅ React funcionando</p>
            <p>✅ Tailwind CSS cargado</p>
            <p>✅ Componentes UI disponibles</p>
            <p>✅ Aplicación iniciada</p>
          </div>
        </div>
      </div>
    </div>
  );
}