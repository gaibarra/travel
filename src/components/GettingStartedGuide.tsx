import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Lightbulb, 
  Rocket, 
  Code, 
  Users, 
  DollarSign, 
  Settings,
  CheckCircle,
  ArrowRight,
  Play,
  BookOpen,
  Target
} from '@phosphor-icons/react';
import { useKV } from '@github/spark/hooks';

interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
  category: 'setup' | 'features' | 'testing' | 'deployment';
}

const initialTasks: Task[] = [
  {
    id: 'add-expense-form',
    title: 'Crear formulario de gastos',
    description: 'Añadir un formulario para registrar gastos de viaje con categorías y montos',
    completed: false,
    difficulty: 'easy',
    category: 'features'
  },
  {
    id: 'expense-list',
    title: 'Lista de gastos',
    description: 'Mostrar una lista de todos los gastos registrados con filtros',
    completed: false,
    difficulty: 'medium',
    category: 'features'
  },
  {
    id: 'user-management',
    title: 'Gestión de usuarios',
    description: 'Panel para administrar usuarios y sus roles en el sistema',
    completed: false,
    difficulty: 'hard',
    category: 'features'
  },
  {
    id: 'company-setup',
    title: 'Configuración de empresas',
    description: 'Permitir crear y configurar empresas con sus propios datos',
    completed: false,
    difficulty: 'medium',
    category: 'setup'
  },
  {
    id: 'reports',
    title: 'Reportes y dashboard',
    description: 'Generar reportes de gastos con gráficas y estadísticas',
    completed: false,
    difficulty: 'hard',
    category: 'features'
  },
  {
    id: 'test-data',
    title: 'Datos de prueba',
    description: 'Crear datos de ejemplo para probar la aplicación',
    completed: false,
    difficulty: 'easy',
    category: 'testing'
  }
];

export function GettingStartedGuide() {
  const [tasks, setTasks] = useKV('getting-started-tasks', initialTasks);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const toggleTask = (taskId: string) => {
    setTasks(currentTasks => 
      currentTasks.map(task => 
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const completedTasks = tasks.filter(task => task.completed).length;
  const progressPercentage = (completedTasks / tasks.length) * 100;

  const filteredTasks = selectedCategory === 'all' 
    ? tasks 
    : tasks.filter(task => task.category === selectedCategory);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'hard': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'setup': return <Settings className="w-4 h-4" />;
      case 'features': return <Code className="w-4 h-4" />;
      case 'testing': return <Play className="w-4 h-4" />;
      case 'deployment': return <Rocket className="w-4 h-4" />;
      default: return <Target className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Lightbulb className="w-6 h-6 text-primary" />
            </div>
            <div>
              <CardTitle>¡Bienvenido a tu Sistema de Gastos de Viaje!</CardTitle>
              <CardDescription>
                Tienes una base sólida. Aquí tienes ideas para desarrollar tu aplicación completa.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Progreso del proyecto</span>
                <span>{completedTasks}/{tasks.length} tareas completadas</span>
              </div>
              <Progress value={progressPercentage} className="w-full" />
            </div>
            
            {progressPercentage === 100 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-green-800">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">¡Felicitaciones! Has completado todas las tareas sugeridas.</span>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Start Ideas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-blue-200 bg-blue-50/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-blue-600" />
              <CardTitle className="text-base">Gestión de Gastos</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Añade funcionalidades para registrar, categorizar y gestionar gastos de viaje.
            </p>
            <Button size="sm" variant="outline" className="w-full">
              Empezar
            </Button>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-green-50/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-green-600" />
              <CardTitle className="text-base">Multi-Tenant</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Configura el sistema para que múltiples empresas puedan usarlo.
            </p>
            <Button size="sm" variant="outline" className="w-full">
              Configurar
            </Button>
          </CardContent>
        </Card>

        <Card className="border-purple-200 bg-purple-50/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Rocket className="w-5 h-5 text-purple-600" />
              <CardTitle className="text-base">Reportes</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Crea dashboards y reportes para analizar los gastos.
            </p>
            <Button size="sm" variant="outline" className="w-full">
              Desarrollar
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Task List */}
      <Card>
        <CardHeader>
          <CardTitle>Plan de Desarrollo Sugerido</CardTitle>
          <CardDescription>
            Tareas organizadas para construir tu aplicación paso a paso
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">Todas</TabsTrigger>
              <TabsTrigger value="setup">Configuración</TabsTrigger>
              <TabsTrigger value="features">Funciones</TabsTrigger>
              <TabsTrigger value="testing">Pruebas</TabsTrigger>
              <TabsTrigger value="deployment">Deploy</TabsTrigger>
            </TabsList>

            <TabsContent value={selectedCategory} className="mt-6">
              <div className="space-y-3">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`flex items-start gap-4 p-4 rounded-lg border transition-colors ${
                      task.completed 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-white border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <button
                      onClick={() => toggleTask(task.id)}
                      className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                        task.completed
                          ? 'bg-green-500 border-green-500 text-white'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      {task.completed && <CheckCircle className="w-3 h-3" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {getCategoryIcon(task.category)}
                        <h4 className={`font-medium ${task.completed ? 'line-through text-gray-500' : ''}`}>
                          {task.title}
                        </h4>
                        <Badge 
                          variant="outline" 
                          className={getDifficultyColor(task.difficulty)}
                        >
                          {task.difficulty}
                        </Badge>
                      </div>
                      <p className={`text-sm ${task.completed ? 'text-gray-400' : 'text-gray-600'}`}>
                        {task.description}
                      </p>
                    </div>

                    {!task.completed && (
                      <Button size="sm" variant="ghost">
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* What You Have Now */}
      <Card className="border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-700">
            <CheckCircle className="w-5 h-5" />
            ¿Qué tienes ahora?
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium mb-2">✅ Sistema Base Funcional:</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Autenticación multi-usuario</li>
                <li>• Sistema de roles (Super Admin, Admin, Contador, Empleado)</li>
                <li>• Persistencia de datos con useKV</li>
                <li>• Componentes UI con shadcn</li>
                <li>• Sistema de recuperación de errores</li>
                <li>• Monitoreo en tiempo real</li>
                <li>• Formulario básico de gastos (pestaña "Construir")</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">🛠 Lo que necesitas desarrollar:</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Gestión completa de empresas</li>
                <li>• Flujo de aprobación de gastos</li>
                <li>• Reportes y análisis</li>
                <li>• Categorización avanzada</li>
                <li>• Subida de recibos</li>
                <li>• Dashboard ejecutivo</li>
                <li>• Configuración de políticas</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Recursos Útiles
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">Para el Frontend:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Usa shadcn/ui components (ya instalados)</li>
                <li>• Tailwind CSS para estilos</li>
                <li>• React Hook Form para formularios</li>
                <li>• Recharts para gráficas</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Para los Datos:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• useKV hook para persistencia</li>
                <li>• JSON para estructura de datos</li>
                <li>• Estados locales para UI</li>
                <li>• Context para datos globales</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}