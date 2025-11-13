# Credenciales de Prueba - Sistema de Gastos de Viaje

## Resumen del Sistema
Sistema multi-tenant de gestión de gastos de viaje con 6 roles de usuario diferentes distribuidos en 3 empresas de prueba.

## Empresas Disponibles

### 1. TechCorp México S.A. de C.V. (Verificada)
- **RFC:** TCM930101000
- **Estado:** Empresa verificada ✅
- **Dirección:** Av. Reforma 123, Col. Centro, CDMX

### 2. InnovateLab S.A.P.I. de C.V. (Verificada)
- **RFC:** INN940201001
- **Estado:** Empresa verificada ✅
- **Dirección:** Blvd. Avila Camacho 456, Guadalajara, JAL

### 3. StartupHub S. de R.L. de C.V. (No Verificada)
- **RFC:** STH950301002
- **Estado:** Empresa pendiente de verificación ⏳
- **Dirección:** Av. Universidad 789, Monterrey, NL

## Credenciales por Rol

### SUPER_ADMIN
**Ana Rodríguez** - Super Administrador del Sistema
- **Email:** `superadmin@sistema.com`
- **Contraseña:** `super123`
- **Permisos:** Control total del sistema, gestión de todas las empresas

---

### COMPANY_ADMIN

**Carlos Mendoza** - Administrador de TechCorp
- **Email:** `admin@techcorp.mx`
- **Contraseña:** `admin123`
- **Empresa:** TechCorp México (Verificada)

**Patricia López** - Administrador de InnovateLab
- **Email:** `admin@innovatelab.mx`
- **Contraseña:** `admin123`
- **Empresa:** InnovateLab (Verificada)

**Fernando Castro** - Administrador de StartupHub
- **Email:** `admin@startuphub.mx`
- **Contraseña:** `admin123`
- **Empresa:** StartupHub (No Verificada)

---

### ACCOUNTANT

**María Elena García** - Contador de TechCorp
- **Email:** `contador@techcorp.mx`
- **Contraseña:** `cuenta123`
- **Empresa:** TechCorp México

**José Luis Herrera** - Contador de InnovateLab
- **Email:** `contador@innovatelab.mx`
- **Contraseña:** `cuenta123`
- **Empresa:** InnovateLab

---

### MANAGER

**Roberto Sánchez** - Gerente de TechCorp
- **Email:** `manager@techcorp.mx`
- **Contraseña:** `manager123`
- **Empresa:** TechCorp México

**Sofía Ramírez** - Gerente de InnovateLab
- **Email:** `manager@innovatelab.mx`
- **Contraseña:** `manager123`
- **Empresa:** InnovateLab

---

### EMPLOYEE

**Laura Jiménez** - Empleado de TechCorp
- **Email:** `empleado@techcorp.mx`
- **Contraseña:** `emp123`
- **Empresa:** TechCorp México

**Alejandro Torres** - Empleado de InnovateLab
- **Email:** `empleado@innovatelab.mx`
- **Contraseña:** `emp123`
- **Empresa:** InnovateLab

**Valeria Ruiz** - Empleado de StartupHub
- **Email:** `empleado@startuphub.mx`
- **Contraseña:** `emp123`
- **Empresa:** StartupHub

---

### USER

**Diego Morales** - Usuario básico de TechCorp
- **Email:** `usuario@techcorp.mx`
- **Contraseña:** `user123`
- **Empresa:** TechCorp México

**Gabriela Flores** - Usuario básico de InnovateLab
- **Email:** `usuario@innovatelab.mx`
- **Contraseña:** `user123`
- **Empresa:** InnovateLab

## Permisos por Rol

### SUPER_ADMIN
- ✅ Gestión de todas las empresas
- ✅ Gestión de usuarios
- ✅ Visualización de todos los datos
- ✅ Modificación del sistema
- ✅ Verificación de empresas

### COMPANY_ADMIN
- ✅ Gestión de la empresa
- ✅ Gestión de empleados
- ✅ Visualización de datos de la empresa
- ✅ Modificación de configuraciones
- ✅ Aprobación de gastos y viajes

### ACCOUNTANT
- ✅ Visualización de datos financieros
- ✅ Validación de documentos fiscales
- ✅ Generación de reportes
- ✅ Reembolso de gastos
- ✅ Visualización de todos los gastos

### MANAGER
- ✅ Aprobación de solicitudes de viaje
- ✅ Aprobación de gastos
- ✅ Visualización de datos del equipo
- ✅ Gestión de miembros del equipo

### EMPLOYEE
- ✅ Creación de solicitudes de viaje
- ✅ Creación de gastos
- ✅ Visualización de datos propios
- ✅ Carga de comprobantes

### USER
- ✅ Creación de gastos
- ✅ Visualización de datos propios
- ✅ Carga de comprobantes

## Instrucciones de Uso

1. **Acceso Rápido:** En la pantalla de login, haz clic en "Usar Cuenta" en cualquier tarjeta de credenciales
2. **Manual:** Copia y pega las credenciales manualmente
3. **Explorar Roles:** Prueba diferentes roles para ver los distintos permisos y vistas
4. **Empresas:** Compara funcionalidades entre empresas verificadas y no verificadas

## Notas Importantes

- Todas las contraseñas son simples para facilitar las pruebas
- Los datos se mantienen en el almacenamiento local del navegador
- El sistema simula validaciones de documentos fiscales mexicanos
- Cada empresa tiene su propio conjunto de datos aislados (multi-tenant)