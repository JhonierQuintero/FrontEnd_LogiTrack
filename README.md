# LogiTrack Frontend

Sistema profesional de gestión de inventario con interfaz moderna y responsive.

## Estructura

- **index.html** - Página de login y registro
- **dashboard.html** - Panel principal con estadísticas
- **bodegas.html** - Gestión de bodegas
- **productos.html** - Gestión de productos
- **movimientos.html** - Registro de movimientos (entrada, salida, transferencia)
- **auditoria.html** - Historial de auditoría (solo administradores)
- **css/style.css** - Estilos profesionales con diseño responsive
- **js/api.js** - Cliente API completo con 40+ endpoints
- **js/app.js** - Lógica de la aplicación y UI

## Instalación y Uso

### Requisitos
- Backend LogiTrack corriendo en `http://localhost:8080`
- Un servidor web simple (Python, Node.js, etc.)

### Opción 1: Python (Recomendado)
```powershell
cd c:\Users\Colver\Videos\LogiTrackFull\frontend
python -m http.server 5501
```

Luego accede a `http://localhost:5501` en tu navegador.

## Funcionalidades

### Autenticación
- Login con usuario, contraseña y correo
- Registro de nuevos usuarios
- Token JWT almacenado en localStorage
- Sesión persistente

### Dashboard
- Estadísticas en tiempo real
- Enlaces rápidos a todas las secciones

### Gestión de Bodegas, Productos, Movimientos y Auditoría
- Interfaz completa para todas las operaciones CRUD
- Tablas responsive
- Formularios validados
- Eliminación con confirmación

## API Backend

Se conecta a 40+ endpoints del backend:
- 3 de autenticación
- 11 de bodegas
- 12 de productos
- 11 de movimientos
- 9 de auditoría

Ver js/api.js para lista completa.

## Características Técnicas

- Vanilla JavaScript (sin frameworks)
- Responsive Design
- Token JWT seguro
- Interfaz profesional

---

**Última actualización:** 2024
