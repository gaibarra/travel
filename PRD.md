# Gastos de Viaje - Sistema de Gestión Multi-Tenant

Sistema integral de gestión de gastos de viaje con verificación de comprobantes fiscales para cumplimiento de leyes fiscales mexicanas.

**Experience Qualities**:
1. **Professional** - Interface corporativa que transmite confianza y cumplimiento normativo
2. **Efficient** - Flujos optimizados para aprobaciones rápidas y gestión de gastos
3. **Secure** - Manejo seguro de datos fiscales sensibles y documentos empresariales

**Complexity Level**: Complex Application (advanced functionality, accounts)
- Sistema multi-tenant con roles avanzados, flujos de aprobación, gestión documental y cumplimiento fiscal

## Essential Features

### Autenticación y Roles
- **Functionality**: Sistema de autenticación con 6 niveles de roles (SUPER_ADMIN, COMPANY_ADMIN, ACCOUNTANT, MANAGER, EMPLOYEE, USER)
- **Purpose**: Control granular de acceso y segregación de funciones empresariales
- **Trigger**: Login/registro del usuario
- **Progression**: Login → Verificación de empresa → Dashboard según rol → Acceso a módulos permitidos
- **Success criteria**: Usuarios acceden solo a funciones autorizadas por su rol

### Gestión de Empresas
- **Functionality**: Registro, verificación y administración de empresas con empleados
- **Purpose**: Estructura multi-tenant para separación de datos empresariales
- **Trigger**: Registro de nueva empresa o invitación de empleado
- **Progression**: Registro empresa → Verificación admin → Configuración → Invitar empleados → Asignación roles
- **Success criteria**: Empresas operan independientemente con sus propios usuarios y datos

### Solicitudes de Viaje
- **Functionality**: Creación, edición, cancelación con flujo de aprobaciones múltiples
- **Purpose**: Control presupuestario y planificación de viajes corporativos
- **Trigger**: Empleado necesita viajar por trabajo
- **Progression**: Crear solicitud → Adjuntar documentos → Enviar aprobación → Revisión manager → Aprobación final → Notificación
- **Success criteria**: Viajes aprobados tienen presupuesto asignado y trazabilidad completa

### Gestión de Gastos
- **Functionality**: Registro de gastos con estados (DRAFT, PENDING, APPROVED, REJECTED, REIMBURSED) y adjuntos
- **Purpose**: Reembolso y control fiscal de gastos de viaje
- **Trigger**: Empleado incurre en gasto durante viaje
- **Progression**: Crear gasto → Adjuntar comprobante → Validación fiscal → Enviar aprobación → Reembolso
- **Success criteria**: Gastos cumplen normativas fiscales mexicanas y son reembolsados correctamente

### Verificación Fiscal
- **Functionality**: Validación automática de comprobantes fiscales mexicanos (CFDIs)
- **Purpose**: Cumplimiento de normativas fiscales del SAT
- **Trigger**: Usuario adjunta comprobante fiscal
- **Progression**: Subir archivo → Extracción datos → Validación SAT → Notificación resultado → Aprobación/rechazo
- **Success criteria**: Solo comprobantes válidos son aceptados para reembolso

## Edge Case Handling

- **Comprobantes inválidos**: Rechazo automático con explicación de errores fiscales
- **Solicitudes duplicadas**: Detección y prevención de gastos duplicados
- **Empleados sin empresa**: Flujo de invitación y asignación empresarial
- **Documentos corruptos**: Validación de archivos y formatos soportados
- **Roles sin permisos**: Redirección a dashboard apropiado según nivel de acceso

## Design Direction

La interfaz debe proyectar profesionalismo corporativo con eficiencia operativa, utilizando un diseño limpio que facilite el procesamiento rápido de documentos fiscales y aprobaciones empresariales.

## Color Selection

Complementary (opposite colors) - Azul corporativo con acentos naranjas para crear confianza profesional con elementos de acción destacados.

- **Primary Color**: Azul corporativo (oklch(0.45 0.15 240)) - Transmite confianza y profesionalismo
- **Secondary Colors**: Gris neutro (oklch(0.75 0.02 240)) para fondos y elementos secundarios
- **Accent Color**: Naranja energético (oklch(0.65 0.18 45)) para CTAs y elementos de acción importantes
- **Foreground/Background Pairings**:
  - Background (Blanco): Texto principal gris oscuro (oklch(0.25 0.02 240)) - Ratio 8.2:1 ✓
  - Primary (Azul): Texto blanco (oklch(0.98 0 0)) - Ratio 5.1:1 ✓
  - Secondary (Gris): Texto oscuro (oklch(0.25 0.02 240)) - Ratio 4.8:1 ✓
  - Accent (Naranja): Texto blanco (oklch(0.98 0 0)) - Ratio 4.9:1 ✓

## Font Selection

Tipografía sans-serif moderna que proyecte eficiencia y legibilidad en contextos corporativos con énfasis en claridad de datos fiscales.

- **Typographic Hierarchy**:
  - H1 (Títulos principales): Inter Bold/32px/tight letter spacing
  - H2 (Secciones): Inter SemiBold/24px/normal spacing
  - H3 (Subsecciones): Inter Medium/18px/normal spacing
  - Body (Contenido): Inter Regular/16px/relaxed line height
  - Small (Metadatos): Inter Regular/14px/normal spacing

## Animations

Animaciones sutiles que refuercen la eficiencia operativa sin distraer del procesamiento de documentos críticos.

- **Purposeful Meaning**: Transiciones suaves que comunican estados de aprobación y progreso de solicitudes
- **Hierarchy of Movement**: Notificaciones en tiempo real tienen prioridad visual, seguidas por cambios de estado de documentos

## Component Selection

- **Components**: 
  - Cards para dashboards y resúmenes de gastos
  - Tables para listados de solicitudes y empleados
  - Forms para captura de gastos y solicitudes
  - Dialogs para aprobaciones y verificaciones
  - Badges para estados y roles
  - Progress para flujos de aprobación
- **Customizations**: 
  - DocumentUpload component para manejo de comprobantes
  - ApprovalFlow component para visualización de proceso
  - FiscalValidator component para verificación de CFDIs
- **States**: Botones con estados de carga durante validaciones fiscales, inputs con validación en tiempo real
- **Icon Selection**: Upload para documentos, Check/X para aprobaciones, Building para empresas, Users para empleados
- **Spacing**: Espaciado generoso (space-6, space-8) para facilitar lectura de datos fiscales
- **Mobile**: Cards apiladas en móvil, tablas con scroll horizontal, formularios de una columna