import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { emailNotificationService, EmailTemplate } from '@/utils/email-notification-service';
import { Mail, Eye, Edit, Plus, Code, Save, Trash } from '@phosphor-icons/react';
import { toast } from 'sonner';

export function EmailTemplateManager() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [previewData, setPreviewData] = useState<Record<string, string>>({});

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const loadedTemplates = await emailNotificationService.getTemplates();
      setTemplates(loadedTemplates);
    } catch (error) {
      console.error('Error loading templates:', error);
      toast.error('Error al cargar plantillas');
    }
  };

  const createNewTemplate = () => {
    const newTemplate: EmailTemplate = {
      id: `template-${Date.now()}`,
      name: 'Nueva Plantilla',
      subject: 'Asunto del Email',
      htmlContent: `
        <html>
          <head>
            <style>
              body { 
                font-family: Arial, sans-serif; 
                margin: 0; 
                padding: 20px; 
                background-color: #f5f5f5; 
              }
              .container { 
                max-width: 600px; 
                margin: 0 auto; 
                background: white; 
                padding: 30px; 
                border-radius: 8px; 
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
              }
              .header { 
                text-align: center; 
                margin-bottom: 30px; 
                border-bottom: 2px solid #007bff;
                padding-bottom: 20px;
              }
              .content { 
                line-height: 1.6; 
                color: #333; 
              }
              .footer { 
                margin-top: 30px; 
                padding-top: 20px; 
                border-top: 1px solid #eee; 
                text-align: center; 
                color: #666;
                font-size: 12px;
              }
              .button {
                display: inline-block;
                padding: 12px 24px;
                background-color: #007bff;
                color: white;
                text-decoration: none;
                border-radius: 5px;
                margin: 20px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>{{title}}</h1>
              </div>
              
              <div class="content">
                <p>Hola {{recipientName}},</p>
                <p>{{message}}</p>
              </div>
              
              <div class="footer">
                <p>Este es un email automático del Sistema de Gestión</p>
                <p>Generado el {{generatedAt}}</p>
              </div>
            </div>
          </body>
        </html>
      `,
      textContent: `
{{title}}

Hola {{recipientName}},

{{message}}

--
Este es un email automático del Sistema de Gestión
Generado el {{generatedAt}}
      `,
      variables: ['title', 'recipientName', 'message', 'generatedAt']
    };
    setEditingTemplate(newTemplate);
    setShowEditor(true);
  };

  const editTemplate = (template: EmailTemplate) => {
    setEditingTemplate({ ...template });
    setShowEditor(true);
  };

  const saveTemplate = async () => {
    if (!editingTemplate) return;

    setIsLoading(true);
    try {
      await emailNotificationService.saveTemplate(editingTemplate);
      await loadTemplates();
      setShowEditor(false);
      setEditingTemplate(null);
      toast.success('Plantilla guardada exitosamente');
    } catch (error) {
      console.error('Error saving template:', error);
      toast.error('Error al guardar plantilla');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteTemplate = async (templateId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta plantilla?')) return;

    setIsLoading(true);
    try {
      const updatedTemplates = templates.filter(t => t.id !== templateId);
      await Promise.all(updatedTemplates.map(t => emailNotificationService.saveTemplate(t)));
      await loadTemplates();
      toast.success('Plantilla eliminada');
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Error al eliminar plantilla');
    } finally {
      setIsLoading(false);
    }
  };

  const previewTemplate = (template: EmailTemplate) => {
    setSelectedTemplate(template);
    
    // Generate sample data for preview
    const sampleData: Record<string, string> = {
      title: 'Reporte Semanal de Rendimiento',
      recipientName: 'Juan Pérez',
      message: 'Este es tu reporte semanal con las métricas más importantes del sistema.',
      generatedAt: new Date().toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      week: 'Semana 42',
      weekStart: new Date().toLocaleDateString('es-MX'),
      weekEnd: new Date().toLocaleDateString('es-MX'),
      totalExpenses: '$45,230.50 MXN',
      travelRequests: '23',
      avgResponseTime: '150ms',
      systemErrors: '2',
      month: new Date().toLocaleDateString('es-MX', { month: 'long' }),
      year: new Date().getFullYear().toString(),
      monthlyTotal: '$186,450.25 MXN',
      requestsProcessed: '89',
      activeUsers: '45',
      systemUptime: '99.8',
      expensesTrend: '+12% ⬆️',
      requestsTrend: '+8% ⬆️',
      performanceTrend: '+15% ⬆️'
    };
    
    setPreviewData(sampleData);
    setShowPreview(true);
  };

  const populateTemplatePreview = (content: string, data: Record<string, string>): string => {
    let result = content;
    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      result = result.replace(regex, value);
    }
    return result;
  };

  const extractVariables = (content: string): string[] => {
    const matches = content.match(/{{\w+}}/g);
    if (!matches) return [];
    
    const variables = matches.map(match => match.replace(/[{}]/g, ''));
    return [...new Set(variables)]; // Remove duplicates
  };

  const updateTemplateContent = (field: keyof EmailTemplate, value: string) => {
    if (!editingTemplate) return;
    
    const updated = { ...editingTemplate, [field]: value };
    
    // Auto-extract variables when content changes
    if (field === 'htmlContent' || field === 'textContent') {
      const htmlVars = extractVariables(updated.htmlContent);
      const textVars = extractVariables(updated.textContent);
      const subjectVars = extractVariables(updated.subject);
      
      updated.variables = [...new Set([...htmlVars, ...textVars, ...subjectVars])];
    }
    
    setEditingTemplate(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Gestión de Plantillas de Email</h2>
          <p className="text-muted-foreground">
            Crea y administra plantillas para notificaciones automáticas
          </p>
        </div>
        <Button onClick={createNewTemplate} disabled={isLoading}>
          <Plus className="w-4 h-4 mr-2" />
          Nueva Plantilla
        </Button>
      </div>

      {/* Templates Grid */}
      <div className="grid gap-4">
        {templates.map((template) => (
          <Card key={template.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <Mail className="w-5 h-5" />
                    <span>{template.name}</span>
                  </CardTitle>
                  <CardDescription>{template.subject}</CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => previewTemplate(template)}
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    Vista Previa
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => editTemplate(template)}
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteTemplate(template.id)}
                    disabled={isLoading}
                  >
                    <Trash className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {template.variables.map((variable) => (
                    <Badge key={variable} variant="secondary" className="text-xs">
                      {'{{'}{variable}{'}}'}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {templates.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Mail className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay plantillas configuradas</h3>
            <p className="text-muted-foreground mb-4">
              Crea tu primera plantilla de email para comenzar
            </p>
            <Button onClick={createNewTemplate}>
              <Plus className="w-4 h-4 mr-2" />
              Crear Primera Plantilla
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Template Editor Dialog */}
      <Dialog open={showEditor} onOpenChange={setShowEditor}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate?.id.startsWith('template-') ? 'Nueva Plantilla' : 'Editar Plantilla'}
            </DialogTitle>
            <DialogDescription>
              Configura el contenido y las variables de la plantilla de email
            </DialogDescription>
          </DialogHeader>
          
          {editingTemplate && (
            <div className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="templateName">Nombre de la Plantilla</Label>
                  <Input
                    id="templateName"
                    value={editingTemplate.name}
                    onChange={(e) => updateTemplateContent('name', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="subject">Asunto del Email</Label>
                  <Input
                    id="subject"
                    value={editingTemplate.subject}
                    onChange={(e) => updateTemplateContent('subject', e.target.value)}
                    placeholder="Usa {{variable}} para contenido dinámico"
                  />
                </div>
              </div>

              {/* Content Tabs */}
              <Tabs defaultValue="html" className="w-full">
                <TabsList>
                  <TabsTrigger value="html">
                    <Code className="w-4 h-4 mr-2" />
                    HTML
                  </TabsTrigger>
                  <TabsTrigger value="text">Texto Plano</TabsTrigger>
                  <TabsTrigger value="variables">Variables</TabsTrigger>
                </TabsList>
                
                <TabsContent value="html" className="space-y-2">
                  <Label>Contenido HTML</Label>
                  <Textarea
                    value={editingTemplate.htmlContent}
                    onChange={(e) => updateTemplateContent('htmlContent', e.target.value)}
                    rows={15}
                    className="font-mono text-sm"
                    placeholder="Contenido HTML del email..."
                  />
                </TabsContent>
                
                <TabsContent value="text" className="space-y-2">
                  <Label>Contenido de Texto Plano</Label>
                  <Textarea
                    value={editingTemplate.textContent}
                    onChange={(e) => updateTemplateContent('textContent', e.target.value)}
                    rows={10}
                    placeholder="Versión de texto plano del email..."
                  />
                </TabsContent>
                
                <TabsContent value="variables" className="space-y-2">
                  <Label>Variables Detectadas</Label>
                  <div className="p-4 bg-muted rounded-md">
                    <div className="flex flex-wrap gap-2">
                      {editingTemplate.variables.map((variable) => (
                        <Badge key={variable} variant="outline">
                          {'{{'}{variable}{'}}'}
                        </Badge>
                      ))}
                    </div>
                    {editingTemplate.variables.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        No se detectaron variables. Usa {'{{'variable{}}}'} en el contenido.
                      </p>
                    )}
                  </div>
                </TabsContent>
              </Tabs>

              {/* Actions */}
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowEditor(false);
                    setEditingTemplate(null);
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={() => previewTemplate(editingTemplate)}
                  variant="outline"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Vista Previa
                </Button>
                <Button onClick={saveTemplate} disabled={isLoading || !editingTemplate.name}>
                  <Save className="w-4 h-4 mr-2" />
                  {isLoading ? 'Guardando...' : 'Guardar'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Vista Previa: {selectedTemplate?.name}</DialogTitle>
            <DialogDescription>
              Preview del email con datos de ejemplo
            </DialogDescription>
          </DialogHeader>
          
          {selectedTemplate && (
            <Tabs defaultValue="html" className="w-full">
              <TabsList>
                <TabsTrigger value="html">Vista HTML</TabsTrigger>
                <TabsTrigger value="text">Texto Plano</TabsTrigger>
                <TabsTrigger value="subject">Asunto</TabsTrigger>
              </TabsList>
              
              <TabsContent value="html">
                <div className="border rounded-md p-4 bg-white">
                  <div
                    dangerouslySetInnerHTML={{
                      __html: populateTemplatePreview(selectedTemplate.htmlContent, previewData)
                    }}
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="text">
                <div className="border rounded-md p-4 bg-muted">
                  <pre className="whitespace-pre-wrap text-sm">
                    {populateTemplatePreview(selectedTemplate.textContent, previewData)}
                  </pre>
                </div>
              </TabsContent>
              
              <TabsContent value="subject">
                <div className="border rounded-md p-4 bg-muted">
                  <p className="font-semibold">
                    {populateTemplatePreview(selectedTemplate.subject, previewData)}
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}