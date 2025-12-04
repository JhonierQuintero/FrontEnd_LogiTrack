document.addEventListener('DOMContentLoaded', async () => {
    verificarAutenticacion();
    verificarAdmin();
    configurarNavbar();
    configurarLogout();
    await cargarAuditoria();
});

function verificarAutenticacion() {
    const token = localStorage.getItem('token_logitrack');
    if (!token) {
        location.href = './login.html';
        return;
    }
}

function verificarAdmin() {
    const userRole = localStorage.getItem('user_role');
    if (userRole !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo ADMIN puede acceder aquí', 'warning').then(() => {
            location.href = './dashboard.html';
        });
    }
}

function configurarNavbar() {
    const userRole = localStorage.getItem('user_role');
    const username = localStorage.getItem('user_name');
    
    document.getElementById('navbar-user').textContent = username || 'Usuario';
    document.getElementById('navbar-role').textContent = `[${userRole}]`;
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

async function cargarAuditoria() {
    try {
        const auditorias = await api.obtenerTodasAuditorias();
        mostrarAuditoria(auditorias);
    } catch (e) {
        Swal.fire('Error', 'No se pudieron cargar las auditorías: ' + e.message, 'error');
        document.querySelector('#auditoriasTable').innerHTML = 
            `<tr><td colspan="6" class="loading">Error: ${e.message}</td></tr>`;
    }
}

function mostrarAuditoria(auditorias) {
    const tbody = document.querySelector('#auditoriasTable');
    
    if (!auditorias || auditorias.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No hay registros de auditoría</td></tr>';
        return;
    }
    
    tbody.innerHTML = auditorias.map(a => {
        const fecha = a.fecha ? new Date(a.fecha).toLocaleString('es-ES', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        }) : '-';
        
        let detalles = '-';
        if (a.valorAnterior || a.valorNuevo) {
            detalles = `Anterior: ${a.valorAnterior || '...'}<br>Nuevo: ${a.valorNuevo || '...'}`;
        }
        
        return `
            <tr>
                <td><strong>${a.id}</strong></td>
                <td>${a.usuario?.username || a.usuarioNombre || '-'}</td>
                <td>
                    <span class="badge badge-${a.tipoOperacion?.toLowerCase() || 'info'}">
                        ${a.tipoOperacion}
                    </span>
                </td>
                <td>${a.tabla || '-'}</td>
                <td>${fecha}</td>
                <td>${detalles}</td>
            </tr>
        `;
    }).join('');
}