function decodificarJwt(token) {
    try {
        const payload = token.split('.')[1];
        return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    } catch (e) {
        return null;
    }
}

function estaExpirado(token) {
    const p = decodificarJwt(token);
    if (!p || !p.exp) return true;
    return Date.now() >= p.exp * 1000;
}

async function login(username, password) {
    try {
        const respuesta = await api.login(username, password);

        if (respuesta && respuesta.token) {
            localStorage.setItem('token_logitrack', respuesta.token);
            const payload = decodificarJwt(respuesta.token);
            const rol = payload?.role || payload?.roles || payload?.authorities || respuesta.role || 'EMPLEADO';
            localStorage.setItem('user_role', Array.isArray(rol) ? rol[0] : rol);
            localStorage.setItem('user_name', username);
            return { success: true, role: rol };
        } else {
            return { success: false, message: 'No se recibió token' };
        }
    } catch (error) {
        console.error('Error en login:', error);
        return { success: false, message: error.message || 'Error en la conexión' };
    }
}

function verificarAutenticacion(rolesPermitidos = []) {
    const token = localStorage.getItem('token_logitrack');
    if (!token || estaExpirado(token)) {
        localStorage.removeItem('token_logitrack');
        localStorage.removeItem('user_role');
        localStorage.removeItem('user_name');
        location.href = './login.html';
        return false;
    }
    
    if (rolesPermitidos && rolesPermitidos.length > 0) {
        const rol = localStorage.getItem('user_role') || '';
        const permitido = rolesPermitidos.some(r => rol.toUpperCase().includes(r.toUpperCase()));
        if (!permitido) {
            Swal.fire('Acceso denegado', 'No tienes permiso', 'error').then(() => {
                localStorage.removeItem('token_logitrack');
                localStorage.removeItem('user_role');
                localStorage.removeItem('user_name');
                location.href = './login.html';
            });
            return false;
        }
    }
    return true;
}

function cerrarSesion() {
    localStorage.removeItem('token_logitrack');
    localStorage.removeItem('user_role');
    localStorage.removeItem('user_name');
    location.href = './login.html';
}

function irAlDashboard() {
    const rol = localStorage.getItem('user_role') || '';
    if (rol.toUpperCase().includes('ADMIN')) {
        location.href = './dashboard.html';
    } else {
        location.href = './dashboard.html';
    }
}

// Función para inicializar autenticación al cargar una página
function initAuth(soloAdmin = false) {
    const token = localStorage.getItem('token_logitrack');
    const rol = localStorage.getItem('user_role');
    const nombre = localStorage.getItem('user_name');

    // Si no hay token, redirigir al login
    if (!token || estaExpirado(token)) {
        localStorage.clear();
        location.href = './login.html';
        return false;
    }

    // Si es solo para admins y el usuario no es admin, redirigir
    if (soloAdmin && rol !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo administradores', 'error').then(() => {
            location.href = './dashboard.html';
        });
        return false;
    }

    // Actualizar UI
    document.getElementById('navbar-user').textContent = nombre || 'Usuario';
    document.getElementById('navbar-role').textContent = `[${rol || 'EMPLEADO'}]`;

    // Botón logout
    const btnLogout = document.getElementById('logout-btn');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            Swal.fire({
                title: '¿Cerrar sesión?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Sí, salir'
            }).then(r => {
                if (r.isConfirmed) {
                    cerrarSesion();
                }
            });
        });
    }

    // Mostrar/ocultar elementos solo para admin
    const adminElements = document.querySelectorAll('.admin-only');
    adminElements.forEach(el => {
        if (rol === 'ADMIN') {
            el.style.display = '';
        } else {
            el.style.display = 'none';
        }
    });

    return true;
}