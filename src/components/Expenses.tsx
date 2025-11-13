import React, { useState } from 'react';
import { useKV } from '@github/spark/hooks';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Expense, ExpenseStatus } from '@/lib/types';
import { Plus, Receipt, Upload, CheckCircle, X, Clock, FileText } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { safeUser } from '@/lib/utils';

export function Expenses() {
  const { user: rawUser } = useAuth();
  const user = safeUser(rawUser);
  const [expenses, setExpenses] = useKV<Expense[]>('expenses', []);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    amount: '',
    category: '',
    expenseDate: '',
  });

  if (!user) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  const categories = [
    'Hospedaje',
    'Transporte',
    'Alimentación',
    'Combustible',
    'Entretenimiento',
    'Suministros',
    'Otros',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newExpense: Expense = {
      id: Date.now().toString(),
      title: formData.title,
      description: formData.description,
      amount: parseFloat(formData.amount),
      currency: 'MXN',
      category: formData.category,
      expenseDate: formData.expenseDate,
      status: 'DRAFT',
      userId: user.id,
      companyId: user.companyId,
      receipts: [],
      createdAt: new Date().toISOString(),
    };

    setExpenses(currentExpenses => [...currentExpenses, newExpense]);
    setFormData({
      title: '',
      description: '',
      amount: '',
      category: '',
      expenseDate: '',
    });
    setIsDialogOpen(false);
    toast.success('Gasto registrado correctamente');
  };

  const getStatusBadge = (status: ExpenseStatus) => {
    const variants = {
      'DRAFT': { variant: 'secondary' as const, text: 'Borrador', icon: FileText },
      'PENDING': { variant: 'secondary' as const, text: 'Pendiente', icon: Clock },
      'APPROVED': { variant: 'default' as const, text: 'Aprobado', icon: CheckCircle },
      'REJECTED': { variant: 'destructive' as const, text: 'Rechazado', icon: X },
      'REIMBURSED': { variant: 'default' as const, text: 'Reembolsado', icon: CheckCircle },
    };
    return variants[status];
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleStatusChange = (expenseId: string, newStatus: ExpenseStatus) => {
    setExpenses(currentExpenses =>
      currentExpenses.map(expense =>
        expense.id === expenseId ? { ...expense, status: newStatus } : expense
      )
    );
    toast.success('Estado actualizado correctamente');
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Gastos</h2>
          <p className="text-muted-foreground">
            Registra y gestiona los gastos de viaje
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Nuevo Gasto
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Registrar Nuevo Gasto</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Título del Gasto</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => updateFormData('title', e.target.value)}
                  placeholder="Ej: Hotel en Ciudad de México"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="amount">Monto (MXN)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => updateFormData('amount', e.target.value)}
                  placeholder="1500.00"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <Select value={formData.category} onValueChange={(value) => updateFormData('category', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="expense-date">Fecha del Gasto</Label>
                <Input
                  id="expense-date"
                  type="date"
                  value={formData.expenseDate}
                  onChange={(e) => updateFormData('expenseDate', e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => updateFormData('description', e.target.value)}
                  placeholder="Detalles del gasto..."
                  required
                />
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  Registrar Gasto
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {expenses.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Receipt className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                No hay gastos registrados
              </h3>
              <p className="text-muted-foreground text-center">
                Registra tu primer gasto para comenzar
              </p>
            </CardContent>
          </Card>
        ) : (
          expenses.map((expense) => {
            const statusInfo = getStatusBadge(expense.status);
            const StatusIcon = statusInfo.icon;
            return (
              <Card key={expense.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{expense.title}</CardTitle>
                    <Badge variant={statusInfo.variant} className="flex items-center space-x-1">
                      <StatusIcon className="h-3 w-3" />
                      <span>{statusInfo.text}</span>
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Monto:</span>
                      <span className="text-lg font-bold text-foreground">
                        ${expense.amount.toLocaleString()} {expense.currency}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Categoría:</span>
                      <Badge variant="outline">{expense.category}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Fecha:</span>
                      <span className="text-sm">
                        {new Date(expense.expenseDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {expense.description}
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Comprobantes:</span>
                      <Button variant="outline" size="sm">
                        <Upload className="mr-2 h-4 w-4" />
                        Subir
                      </Button>
                    </div>
                    
                    {expense.status === 'DRAFT' && (
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          className="flex-1"
                          onClick={() => handleStatusChange(expense.id, 'PENDING')}
                        >
                          Enviar para Aprobación
                        </Button>
                      </div>
                    )}
                    
                    {expense.status === 'PENDING' && (
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleStatusChange(expense.id, 'APPROVED')}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Aprobar
                        </Button>
                        <Button 
                          size="sm" 
                          variant="destructive"
                          onClick={() => handleStatusChange(expense.id, 'REJECTED')}
                        >
                          <X className="mr-2 h-4 w-4" />
                          Rechazar
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}