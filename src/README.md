# Sistema de Gastos de Viaje - Credenciales de Prueba

## Resumen del Sistema

Este es un sistema multi-tenant para la gestión de gastos de viaje empresariales con verificación fiscal según las leyes mexicanas.

## Credenciales de Prueba por Rol

### SUPER_ADMIN
- **Email:** superadmin@sistema.com
- **Password:** super123
- **Descripción:** Super Administrador del Sistema
- **Permisos:** Gestión completa del sistema, todas las empresas

### COMPANY_ADMIN
- **TechCorp (verificada):**
  - Email: admin@techcorp.mx
  - Password: admin123
- **InnovateLab (verificada):**
  - Email: admin@innovatelab.mx  
  - Password: admin123
- **StartupHub (no verificada):**
  - Email: admin@startuphub.mx
  - Password: admin123

### ACCOUNTANT
- **TechCorp:**
  - Email: contador@techcorp.mx
  - Password: cuenta123
- **InnovateLab:**
  - Email: contador@innovatelab.mx
  - Password: cuenta123

### MANAGER
- **TechCorp:**
  - Email: manager@techcorp.mx
  - Password: manager123
- **InnovateLab:**
  - Email: manager@innovatelab.mx
  - Password: manager123

### EMPLOYEE
- **TechCorp:**
  - Email: empleado@techcorp.mx
  - Password: emp123
- **InnovateLab:**
  - Email: empleado@innovatelab.mx
  - Password: emp123
- **StartupHub:**
  - Email: empleado@startuphub.mx
  - Password: emp123

### USER
- **TechCorp:**
  - Email: usuario@techcorp.mx
  - Password: user123
- **InnovateLab:**
  - Email: usuario@innovatelab.mx
  - Password: user123

## Funcionalidades por Rol

### SUPER_ADMIN
- Gestión de todas las empresas
- Verificación de empresas
- Administración de usuarios del sistema
- Acceso a todos los datos

### COMPANY_ADMIN
- Gestión de empleados de su empresa
- Configuración de empresa
- Aprobación de gastos y viajes
- Acceso a datos de su empresa

### ACCOUNTANT
- Validación de documentos fiscales
- Generación de reportes financieros
- Reembolsos de gastos
- Visualización de todos los gastos de la empresa

### MANAGER
- Aprobación de solicitudes de viaje
- Aprobación de gastos de su equipo
- Gestión de miembros del equipo
- Visualización de datos del equipo

### EMPLOYEE
- Creación de solicitudes de viaje
- Registro de gastos
- Subida de comprobantes
- Visualización de sus propios datos

### USER
- Registro de gastos básicos
- Subida de comprobantes
- Visualización de sus propios datos

## Empresas de Prueba

1. **TechCorp México S.A. de C.V.**
   - RFC: TCM930101000
   - Estado: Verificada ✓
   - Usuarios: 6

2. **InnovateLab S.A.P.I. de C.V.**
   - RFC: INN940201001
   - Estado: Verificada ✓
   - Usuarios: 5

3. **StartupHub S. de R.L. de C.V.**
   - RFC: STH950301002
   - Estado: No Verificada ⏳
   - Usuarios: 2

## Características del Sistema

- **Multi-tenant:** Cada empresa tiene sus propios datos segregados
- **Verificación Fiscal:** Validación de comprobantes según normativa mexicana
- **Flujo de Aprobaciones:** Solicitudes de viaje y gastos requieren aprobación
- **Notificaciones:** Sistema de notificaciones en tiempo real
- **Auditoría:** Registro completo de todas las acciones
- **Documentos:** Subida y gestión de comprobantes fiscales (PDF, imágenes)