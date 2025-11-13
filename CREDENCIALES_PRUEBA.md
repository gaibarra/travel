# Credenciales de Prueba - Sistema de Gastos de Viaje

Este documento proporciona todas las credenciales necesarias para probar el sistema multi-tenant de gestión de gastos de viaje.

## Acceso Rápido

Todas las credenciales están disponibles directamente en la interfaz de login. Simplemente:
1. Abre la aplicación
2. En la sección "Credenciales de Prueba" (lado derecho)
3. Haz clic en "Usar" junto a cualquier usuario
4. Haz clic en "Iniciar Sesión"

## Credenciales por Rol

### SUPER_ADMIN - Control Total del Sistema
- **Email:** `superadmin@sistema.com`
- **Contraseña:** `super123`
- **Usuario:** Ana Rodríguez
- **Permisos:** Administración completa del sistema, gestión de todas las empresas

### COMPANY_ADMIN - Administradores de Empresa

#### TechCorp México (Empresa Verificada)
- **Email:** `admin@techcorp.mx`
- **Contraseña:** `admin123`
- **Usuario:** Carlos Mendoza
- **Empresa:** TechCorp México S.A. de C.V.
- **Permisos:** Gestión completa de la empresa, empleados, aprobaciones

#### InnovateLab (Empresa Verificada)
- **Email:** `admin@innovatelab.mx`
- **Contraseña:** `admin123`
- **Usuario:** Patricia López
- **Empresa:** InnovateLab S.A.P.I. de C.V.
- **Permisos:** Gestión completa de la empresa, empleados, aprobaciones

#### StartupHub (Empresa NO Verificada)
- **Email:** `admin@startuphub.mx`
- **Contraseña:** `admin123`
- **Usuario:** Fernando Castro
- **Empresa:** StartupHub S. de R.L. de C.V.
- **Permisos:** Gestión limitada hasta verificación de empresa

### ACCOUNTANT - Contadores

#### TechCorp
- **Email:** `contador@techcorp.mx`
- **Contraseña:** `cuenta123`
- **Usuario:** María Elena García
- **Permisos:** Validación fiscal, reembolsos, reportes financieros

#### InnovateLab
- **Email:** `contador@innovatelab.mx`
- **Contraseña:** `cuenta123`
- **Usuario:** José Luis Herrera
- **Permisos:** Validación fiscal, reembolsos, reportes financieros

### MANAGER - Gerentes

#### TechCorp
- **Email:** `manager@techcorp.mx`
- **Contraseña:** `manager123`
- **Usuario:** Roberto Sánchez
- **Permisos:** Aprobación de solicitudes de viaje y gastos de su equipo

#### InnovateLab
- **Email:** `manager@innovatelab.mx`
- **Contraseña:** `manager123`
- **Usuario:** Sofía Ramírez
- **Permisos:** Aprobación de solicitudes de viaje y gastos de su equipo

### EMPLOYEE - Empleados

#### TechCorp
- **Email:** `empleado@techcorp.mx`
- **Contraseña:** `emp123`
- **Usuario:** Laura Jiménez
- **Permisos:** Crear solicitudes de viaje, registrar gastos, subir comprobantes

#### InnovateLab
- **Email:** `empleado@innovatelab.mx`
- **Contraseña:** `emp123`
- **Usuario:** Alejandro Torres
- **Permisos:** Crear solicitudes de viaje, registrar gastos, subir comprobantes

#### StartupHub
- **Email:** `empleado@startuphub.mx`
- **Contraseña:** `emp123`
- **Usuario:** Valeria Ruiz
- **Permisos:** Crear solicitudes de viaje, registrar gastos, subir comprobantes

### USER - Usuarios Básicos

#### TechCorp
- **Email:** `usuario@techcorp.mx`
- **Contraseña:** `user123`
- **Usuario:** Diego Morales
- **Permisos:** Registrar gastos básicos, subir comprobantes

#### InnovateLab
- **Email:** `usuario@innovatelab.mx`
- **Contraseña:** `user123`
- **Usuario:** Gabriela Flores
- **Permisos:** Registrar gastos básicos, subir comprobantes

## Escenarios de Prueba Recomendados

### 1. Flujo Completo de Solicitud de Viaje
1. Login como `empleado@techcorp.mx`
2. Crear nueva solicitud de viaje
3. Login como `manager@techcorp.mx`
4. Aprobar la solicitud
5. Login como `empleado@techcorp.mx`
6. Registrar gastos del viaje

### 2. Validación Fiscal
1. Login como `empleado@techcorp.mx`
2. Subir comprobantes fiscales
3. Login como `contador@techcorp.mx`
4. Validar y procesar comprobantes

### 3. Administración de Empresa
1. Login como `admin@techcorp.mx`
2. Gestionar empleados
3. Ver reportes y estadísticas
4. Configurar políticas de gastos

### 4. Comparación Multi-Tenant
1. Login con usuarios de diferentes empresas
2. Verificar aislamiento de datos
3. Comparar funcionalidades entre empresas verificadas/no verificadas

## Notas Importantes

- **Datos Mock:** Todos los datos son de demostración y se resetean al recargar la aplicación
- **Persistencia:** Los datos se guardan localmente mientras la sesión esté activa
- **Notificaciones:** El sistema genera notificaciones automáticas para diferentes acciones
- **Validación Fiscal:** Simulada con datos mexicanos (RFC, UUID, etc.)
- **Multi-Tenant:** Cada empresa tiene datos completamente aislados

## Funcionalidades por Rol

### Todos los Roles
- Dashboard personalizado
- Notificaciones en tiempo real
- Perfil de usuario

### SUPER_ADMIN
- Gestión de todas las empresas
- Verificación de empresas
- Administración de usuarios globales
- Auditoría del sistema

### COMPANY_ADMIN
- Gestión de empleados de la empresa
- Aprobación de gastos y viajes
- Reportes empresariales
- Configuración de políticas

### ACCOUNTANT
- Validación de comprobantes fiscales
- Procesamiento de reembolsos
- Reportes financieros
- Cumplimiento fiscal

### MANAGER
- Aprobación de solicitudes de equipo
- Gestión de presupuestos
- Reportes de equipo

### EMPLOYEE
- Creación de solicitudes de viaje
- Registro de gastos
- Seguimiento de reembolsos

### USER
- Registro básico de gastos
- Consulta de propios gastos