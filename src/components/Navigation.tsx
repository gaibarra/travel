import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { 
  Building, 
  Users, 
  Plane, 
  Receipt, 
  Bell, 
  Settings, 
  LogOut,
  ChevronDown,
  ChartBar,
  Shield
} from '@phosphor-icons/react';
import { getRolePermissions, getCompanyById } from '@/lib/test-data';
import { getNotificationsByUser } from '@/lib/mock-data';
import { safeUser, getUserInitials } from '@/lib/utils';

interface NavigationProps {
  currentView: string;
  onViewChange: (view: string) => void;
}

export function Navigation({ currentView, onViewChange }: NavigationProps) {
  const { user: rawUser, logout } = useAuth();
  
  // Use the safe user utility to ensure we have a valid user object
  const user = safeUser(rawUser);

  // Return early if user is not properly loaded
  if (!user) {
    return (
      <nav className="bg-white border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Building className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Gastos de Viaje</h1>
          </div>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </nav>
    );
  }

  const permissions = getRolePermissions(user.role) || {};
  const company = user.companyId ? getCompanyById(user.companyId) : null;
  const notifications = user.id ? getNotificationsByUser(user.id) : [];
  const unreadNotifications = notifications.filter(n => n && !n.isRead).length || 0;

  // Build navigation items based on user role and permissions
  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Building },
    { id: 'travel-requests', label: 'Solicitudes de Viaje', icon: Plane },
    { id: 'expenses', label: 'Gastos', icon: Receipt },
  ];

  // Add role-specific menu items
  if (permissions?.canManageEmployees) {
    navigationItems.push({ id: 'employees', label: 'Empleados', icon: Users });
  }

  if (permissions?.canGenerateReports || permissions?.canViewFinancialData) {
    navigationItems.push({ id: 'reports', label: 'Reportes', icon: ChartBar });
  }

  if (user?.role === 'SUPER_ADMIN') {
    navigationItems.push({ id: 'admin', label: 'Administración', icon: Shield });
  }

  const getRoleBadgeColor = (role: string) => {
    const colors = {
      'SUPER_ADMIN': 'bg-purple-100 text-purple-800',
      'COMPANY_ADMIN': 'bg-blue-100 text-blue-800',
      'ACCOUNTANT': 'bg-green-100 text-green-800',
      'MANAGER': 'bg-orange-100 text-orange-800',
      'EMPLOYEE': 'bg-gray-100 text-gray-800',
      'USER': 'bg-gray-100 text-gray-800',
    };
    return colors[role as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  return (
    <nav className="bg-white border-b border-border px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-8">
          <div className="flex items-center space-x-3">
            <Building className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Gastos de Viaje</h1>
          </div>
          
          <div className="flex items-center space-x-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.id}
                  variant={currentView === item.id ? 'default' : 'ghost'}
                  onClick={() => onViewChange(item.id)}
                  className="flex items-center space-x-2"
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="sm" className="relative">
            <Bell className="h-5 w-5" />
            {unreadNotifications > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-xs"
              >
                {unreadNotifications}
              </Badge>
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center space-x-2">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>
                    {getUserInitials(user)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start">
                  <span className="text-sm font-medium">{user.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge className={`text-xs ${getRoleBadgeColor(user.role)}`}>
                      {user.role.replace('_', ' ')}
                    </Badge>
                    {company && company.isVerified !== undefined && (
                      <Badge variant={company.isVerified ? 'default' : 'secondary'} className="text-xs">
                        {company.isVerified ? '✓' : '⏳'}
                      </Badge>
                    )}
                  </div>
                </div>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <div className="px-2 py-1.5">
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-xs text-muted-foreground">{user.email}</div>
                {company && company.name && (
                  <div className="text-xs text-muted-foreground mt-1">{company.name}</div>
                )}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Settings className="mr-2 h-4 w-4" />
                Configuración
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" />
                Cerrar Sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}