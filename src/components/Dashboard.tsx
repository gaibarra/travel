import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Plane, 
  Receipt, 
  CheckCircle, 
  Clock, 
  Users, 
  Building,
  TrendUp,
  AlertTriangle
} from '@phosphor-icons/react';
import { 
  getCompanyById, 
  getRolePermissions 
} from '@/lib/test-data';
import { 
  getTravelRequestsByCompany, 
  getExpensesByCompany, 
  getNotificationsByUser,
  getTravelRequestsByUser,
  getExpensesByUser
} from '@/lib/mock-data';
import { safeUser } from '@/lib/utils';

export function Dashboard() {
  const { user: rawUser } = useAuth();
  
  // Use the safe user utility to ensure we have a valid user object
  const user = safeUser(rawUser);

  if (!user) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  const company = user.companyId ? getCompanyById(user.companyId) : null;
  const permissions = getRolePermissions(user.role) || {};
  const notifications = user.id ? getNotificationsByUser(user.id) : [];
  
  // Get data based on user role and permissions
  const canViewCompanyData = permissions.canViewCompanyData || permissions.canViewAllData;
  const travelRequests = canViewCompanyData && user.companyId
    ? getTravelRequestsByCompany(user.companyId) || []
    : user.id ? getTravelRequestsByUser(user.id) || [] : [];
  const expenses = canViewCompanyData && user.companyId
    ? getExpensesByCompany(user.companyId) || []
    : user.id ? getExpensesByUser(user.id) || [] : [];

  // Calculate statistics
  const pendingTravelRequests = travelRequests.filter(tr => tr.status === 'PENDING').length;
  const pendingExpenses = expenses.filter(exp => exp.status === 'PENDING');
  const totalPendingAmount = pendingExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
  const approvedExpenses = expenses.filter(exp => exp.status === 'APPROVED').length;
  const validReceipts = expenses.filter(exp => exp.fiscalValidation?.isValid).length;
  const totalReceipts = expenses.filter(exp => exp.receipts && exp.receipts.length > 0).length;

  const stats = [
    {
      title: user.role === 'EMPLOYEE' || user.role === 'USER' ? 'Mis Solicitudes' : 'Solicitudes de Viaje',
      value: travelRequests.length.toString(),
      change: `${pendingTravelRequests} pendientes`,
      icon: Plane,
      color: 'text-blue-600',
    },
    {
      title: user.role === 'EMPLOYEE' || user.role === 'USER' ? 'Mis Gastos' : 'Gastos Pendientes',
      value: `$${totalPendingAmount.toLocaleString()}`,
      change: `${pendingExpenses.length} comprobantes`,
      icon: Receipt,
      color: 'text-orange-600',
    },
    {
      title: permissions.canApproveExpenses ? 'Aprobaciones Pendientes' : 'Gastos Aprobados',
      value: permissions.canApproveExpenses ? pendingTravelRequests.toString() : approvedExpenses.toString(),
      change: permissions.canApproveExpenses ? 'Requieren acción' : 'Este mes',
      icon: Clock,
      color: 'text-yellow-600',
    },
    {
      title: permissions.canManageEmployees ? 'Empleados Activos' : 'Notificaciones',
      value: permissions.canManageEmployees ? '24' : notifications.filter(n => !n.isRead).length.toString(),
      change: permissions.canManageEmployees ? '+3 este trimestre' : 'No leídas',
      icon: Users,
      color: 'text-green-600',
    },
  ];

  // Get recent expenses for display
  const recentExpenses = expenses
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3)
    .map(expense => ({
      id: expense.id,
      title: expense.title || 'Gasto sin título',
      amount: expense.amount || 0,
      status: expense.status || 'PENDING',
      date: new Date(expense.expenseDate || expense.createdAt).toLocaleDateString('es-MX'),
      user: user.name, // In a real app, this would be the expense creator's name
    }));

  const getStatusBadge = (status: string) => {
    const variants = {
      'DRAFT': { variant: 'outline' as const, text: 'Borrador' },
      'PENDING': { variant: 'secondary' as const, text: 'Pendiente' },
      'APPROVED': { variant: 'default' as const, text: 'Aprobado' },
      'REJECTED': { variant: 'destructive' as const, text: 'Rechazado' },
      'REIMBURSED': { variant: 'default' as const, text: 'Reembolsado' },
    };
    return variants[status as keyof typeof variants] || variants.PENDING;
  };

  const validReceiptPercentage = totalReceipts > 0 ? Math.round((validReceipts / totalReceipts) * 100) : 0;
  const cfdiPercentage = Math.min(validReceiptPercentage + 10, 100); // Mock CFDI percentage
  const satValidationPercentage = Math.max(validReceiptPercentage - 15, 0); // Mock SAT validation

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">
            Bienvenido, {user.name}
          </h2>
          <p className="text-muted-foreground">
            {permissions.canViewCompanyData ? 'Resumen de actividades de tu empresa' : 'Resumen de tus actividades'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="outline">{user.role}</Badge>
            {company && company.name && (
              <Badge className={company.isVerified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                <Building className="mr-2 h-4 w-4" />
                {company.isVerified ? 'Empresa Verificada' : 'Verificación Pendiente'}
              </Badge>
            )}
          </div>
        </div>
        {company && company.name && (
          <div className="text-right">
            <div className="font-medium">{company.name}</div>
            <div className="text-sm text-muted-foreground">RFC: {company.rfc || 'N/A'}</div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  {stat.change}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Receipt className="mr-2 h-5 w-5" />
              Gastos Recientes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentExpenses.map((expense) => {
              const statusInfo = getStatusBadge(expense.status);
              return (
                <div key={expense.id} className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div className="space-y-1">
                    <div className="font-medium">{expense.title}</div>
                    <div className="text-sm text-muted-foreground">
                      {expense.user} • {expense.date}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <div className="font-medium">${expense.amount.toLocaleString()}</div>
                      <Badge variant={statusInfo.variant} className="text-xs">
                        {statusInfo.text}
                      </Badge>
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendUp className="mr-2 h-5 w-5" />
              Cumplimiento Fiscal
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Comprobantes Válidos</span>
                <span>{validReceiptPercentage}%</span>
              </div>
              <Progress value={validReceiptPercentage} className="h-2" />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>CFDI Procesados</span>
                <span>{cfdiPercentage}%</span>
              </div>
              <Progress value={cfdiPercentage} className="h-2" />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Validación SAT</span>
                <span>{satValidationPercentage}%</span>
              </div>
              <Progress value={satValidationPercentage} className="h-2" />
            </div>

            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                <div className="text-sm">
                  <div className="font-medium text-yellow-800">Atención requerida</div>
                  <div className="text-sm text-muted-foreground">
                    {expenses.filter(exp => !exp.fiscalValidation?.isValid).length} comprobantes requieren validación manual
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CheckCircle className="mr-2 h-5 w-5" />
            Acciones Rápidas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
              <Plane className="h-8 w-8 text-primary mb-2" />
              <div className="font-medium">Nueva Solicitud de Viaje</div>
              <div className="text-sm text-muted-foreground">Crear una solicitud de viaje</div>
            </div>
            
            <div className="p-4 border border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
              <Receipt className="h-8 w-8 text-accent mb-2" />
              <div className="font-medium">Registrar Gasto</div>
              <div className="text-sm text-muted-foreground">Añadir un nuevo gasto</div>
            </div>
            
            <div className="p-4 border border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
              <Users className="h-8 w-8 text-green-600 mb-2" />
              <div className="font-medium">Invitar Empleado</div>
              <div className="text-sm text-muted-foreground">Agregar nuevo miembro al equipo</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}