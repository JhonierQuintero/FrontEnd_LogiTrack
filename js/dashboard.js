document.addEventListener('DOMContentLoaded', async () => {
    verificarAutenticacion();
    configurarNavbar();
    configurarLogout();
    await cargarEstadisticas();
});

function verificarAutenticacion() {
    const token = localStorage.getItem('token_logitrack');
    if (!token) {
        location.href = './login.html';
        return;
    }
}

function configurarNavbar() {
    const userRole = localStorage.getItem('user_role');
    const username = localStorage.getItem('user_name');
    
    document.getElementById('navbar-user').textContent = username || 'Usuario';
    document.getElementById('navbar-role').textContent = `[${userRole}]`;
    
    const adminLinks = document.querySelectorAll('.admin-only');
    adminLinks.forEach(link => {
        if (userRole === 'ADMIN') {
            link.style.display = '';
        } else {
            link.style.display = 'none';
        }
    });
}

function configurarLogout() {
    document.getElementById('logout-btn').addEventListener('click', () => {
        Swal.fire({
            title: '¿Cerrar sesión?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, cerrar',
            cancelButtonText: 'Cancelar'
        }).then(result => {
            if (result.isConfirmed) {
                localStorage.removeItem('token_logitrack');
                localStorage.removeItem('user_role');
                localStorage.removeItem('user_name');
                location.href = './login.html';
            }
        });
    });
}

async function cargarEstadisticas() {
    try {
        const bodegas = await api.obtenerTodasBodegas();
        const productos = await api.obtenerTodosProductos();
        const movimientos = await api.obtenerTodosMovimientos();
        
        // ✅ Stock bajo < 7
        const bajoStock = productos?.filter(p => p.stock < 7).length || 0;

        document.getElementById('statBodegas').textContent = bodegas?.length || 0;
        document.getElementById('statProductos').textContent = productos?.length || 0;
        document.getElementById('statMovimientos').textContent = movimientos?.length || 0;
        document.getElementById('statBajoStock').textContent = bajoStock;
    } catch (e) {
        console.error('Error al cargar estadísticas:', e);
    }
}