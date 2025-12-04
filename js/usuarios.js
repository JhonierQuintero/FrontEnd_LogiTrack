document.addEventListener('DOMContentLoaded', async () => {
    verificarAutenticacion();
    verificarAdmin();
    configurarNavbar();
    configurarLogout();
    configurarEventos();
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

function configurarEventos() {
    document.getElementById('btnCrearUsuario').addEventListener('click', abrirModalUsuario);
    document.getElementById('btnBuscar').addEventListener('click', buscarUsuario);
    document.getElementById('buscarInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') buscarUsuario();
    });
    document.getElementById('modalClose').addEventListener('click', cerrarModal);
    document.getElementById('btnCancelForm').addEventListener('click', cerrarModal);
    document.getElementById('formModal').addEventListener('submit', guardarUsuario);
    
    document.getElementById('modalForm').addEventListener('click', (e) => {
        if (e.target.id === 'modalForm') cerrarModal();
    });
}

async function buscarUsuario() {
    const username = document.getElementById('buscarInput').value.trim();
    
    if (!username) {
        Swal.fire('Advertencia', 'Ingresa un username para buscar', 'warning');
        return;
    }
    
    try {
        const usuario = await api.buscarUsuarioPorUsername(username);
        const tbody = document.querySelector('#usuariosTable');
        
        if (usuario) {
            tbody.innerHTML = `
                <tr>
                    <td><strong>${usuario.id}</strong></td>
                    <td>${usuario.username}</td>
                    <td><span class="badge badge-${usuario.role?.toLowerCase() || 'info'}">${usuario.role}</span></td>
                    <td>${usuario.correo || '-'}</td>
                    <td>
                        <button class="btn-icon delete" onclick="eliminarUsuario('${usuario.username}')" title="Eliminar">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        } else {
            tbody.innerHTML = `<tr><td colspan="5" class="loading">Usuario no encontrado</td></tr>`;
        }
    } catch (e) {
        Swal.fire('Error', e.message, 'error');
    }
}

function abrirModalUsuario() {
    document.getElementById('modalTitle').textContent = 'Crear Nuevo Usuario';
    document.getElementById('formFields').innerHTML = `
        <div class="form-group">
            <label>Username *</label>
            <input type="text" name="username" placeholder="nombre_usuario" required>
        </div>
        <div class="form-group">
            <label>Contraseña *</label>
            <input type="password" name="password" placeholder="Mínimo 6 caracteres" required minlength="6">
        </div>
        <div class="form-group">
            <label>Email *</label>
            <input type="email" name="correo" placeholder="usuario@ejemplo.com" required>
        </div>
        <div class="form-group">
            <label>Rol *</label>
            <select name="role" required>
                <option value="">Selecciona un rol...</option>
                <option value="EMPLEADO">EMPLEADO</option>
                <option value="ADMIN">ADMIN</option>
            </select>
        </div>
    `;
    document.getElementById('formModal').dataset.id = '';
    document.getElementById('modalForm').style.display = 'flex';
}

async function guardarUsuario(e) {
    e.preventDefault();
    
    const formData = new FormData(document.getElementById('formModal'));
    const datos = Object.fromEntries(formData);
    
    if (!datos.username || !datos.password || !datos.correo || !datos.role) {
        Swal.fire('Error', 'Completa todos los campos obligatorios', 'warning');
        return;
    }
    
    try {
        await api.registrarUsuario(datos);
        Swal.fire('Éxito', 'Usuario creado correctamente', 'success');
        cerrarModal();
        document.getElementById('buscarInput').value = '';
        document.querySelector('#usuariosTable').innerHTML = 
            `<tr><td colspan="5" class="loading">Usa la búsqueda para encontrar usuarios</td></tr>`;
    } catch (e) {
        Swal.fire('Error', e.message, 'error');
    }
}

function eliminarUsuario(username) {
    Swal.fire({
        title: 'Eliminar usuario',
        text: `¿Deseas eliminar el usuario "${username}"?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                await api.eliminarUsuario(username);
                Swal.fire('Éxito', 'Usuario eliminado correctamente', 'success');
                document.getElementById('buscarInput').value = '';
                document.querySelector('#usuariosTable').innerHTML = 
                    `<tr><td colspan="5" class="loading">Usa la búsqueda para encontrar usuarios</td></tr>`;
            } catch (e) {
                Swal.fire('Error', e.message || 'No se pudo eliminar el usuario', 'error');
            }
        }
    });
}

function cerrarModal() {
    document.getElementById('modalForm').style.display = 'none';
}