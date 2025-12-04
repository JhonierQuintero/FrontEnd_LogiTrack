let bodegasGlobal = [];

document.addEventListener('DOMContentLoaded', async () => {
    verificarAutenticacion();
    configurarNavbar();
    configurarLogout();
    configurarEventos();
    await cargarBodegas();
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
    
    const adminBtns = document.querySelectorAll('.admin-only');
    adminBtns.forEach(btn => {
        if (userRole === 'ADMIN') {
            btn.style.display = '';
        } else {
            btn.style.display = 'none';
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

function configurarEventos() {
    document.getElementById('btnCrearBodega')?.addEventListener('click', abrirModalBodega);
    document.getElementById('buscarBodegas').addEventListener('input', filtrarBodegas);
    document.getElementById('modalClose').addEventListener('click', cerrarModal);
    document.getElementById('btnCancelForm').addEventListener('click', cerrarModal);
    document.getElementById('formModal').addEventListener('submit', guardarBodega);
    
    document.getElementById('modalForm').addEventListener('click', (e) => {
        if (e.target.id === 'modalForm') cerrarModal();
    });
}

async function cargarBodegas() {
    try {
        bodegasGlobal = await api.obtenerTodasBodegas();
        mostrarBodegas(bodegasGlobal);
    } catch (e) {
        Swal.fire('Error', 'No se pudieron cargar las bodegas: ' + e.message, 'error');
        document.querySelector('#bodegasTable').innerHTML = 
            `<tr><td colspan="6" class="loading">Error: ${e.message}</td></tr>`;
    }
}

function mostrarBodegas(bodegas) {
    const tbody = document.querySelector('#bodegasTable');
    const isAdmin = localStorage.getItem('user_role') === 'ADMIN';
    
    if (!bodegas || bodegas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No hay bodegas registradas</td></tr>';
        return;
    }
    
    tbody.innerHTML = bodegas.map(b => `
        <tr>
            <td><strong>${b.id}</strong></td>
            <td>${b.nombre}</td>
            <td>${b.ubicacion || '-'}</td>
            <td>${b.capacidad || '-'}</td>
            <td>${b.encargado?.username || '-'}</td>
            <td>
                <button class="btn-icon edit" onclick="editarBodega(${b.id})" ${!isAdmin ? 'disabled' : ''} title="Editar">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon delete" onclick="eliminarBodega(${b.id})" ${!isAdmin ? 'disabled' : ''} title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function filtrarBodegas() {
    const query = document.getElementById('buscarBodegas').value.toLowerCase();
    const filtradas = bodegasGlobal.filter(b => 
        b.nombre.toLowerCase().includes(query) || 
        (b.ubicacion && b.ubicacion.toLowerCase().includes(query))
    );
    mostrarBodegas(filtradas);
}

function abrirModalBodega() {
    if (localStorage.getItem('user_role') !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo ADMIN puede crear bodegas', 'warning');
        return;
    }
    
    document.getElementById('modalTitle').textContent = 'Nueva Bodega';
    document.getElementById('formFields').innerHTML = `
        <div class="form-group">
            <label>Nombre *</label>
            <input type="text" name="nombre" required placeholder="Ej: Bodega Central">
        </div>
        <div class="form-group">
            <label>Ubicación</label>
            <input type="text" name="ubicacion" placeholder="Ej: Piso 1, Zona A">
        </div>
        <div class="form-group">
            <label>Capacidad</label>
            <input type="number" name="capacidad" min="0" placeholder="Ej: 500">
        </div>
    `;
    document.getElementById('formModal').dataset.id = '';
    document.getElementById('modalForm').style.display = 'flex';
}

function editarBodega(id) {
    if (localStorage.getItem('user_role') !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo ADMIN puede editar', 'warning');
        return;
    }
    
    const bodega = bodegasGlobal.find(b => b.id === id);
    if (!bodega) return;
    
    document.getElementById('modalTitle').textContent = 'Editar Bodega';
    document.getElementById('formFields').innerHTML = `
        <div class="form-group">
            <label>Nombre *</label>
            <input type="text" name="nombre" value="${bodega.nombre}" required>
        </div>
        <div class="form-group">
            <label>Ubicación</label>
            <input type="text" name="ubicacion" value="${bodega.ubicacion || ''}">
        </div>
        <div class="form-group">
            <label>Capacidad</label>
            <input type="number" name="capacidad" value="${bodega.capacidad || ''}" min="0">
        </div>
    `;
    document.getElementById('formModal').dataset.id = id;
    document.getElementById('modalForm').style.display = 'flex';
}

async function guardarBodega(e) {
    e.preventDefault();
    
    const formData = new FormData(document.getElementById('formModal'));
    const datos = Object.fromEntries(formData);
    const id = document.getElementById('formModal').dataset.id;
    
    try {
        if (id) {
            await api.editarBodega(id, datos);
            Swal.fire('Éxito', 'Bodega actualizada correctamente', 'success');
        } else {
            await api.crearBodega(datos);
            Swal.fire('Éxito', 'Bodega creada correctamente', 'success');
        }
        cerrarModal();
        await cargarBodegas();
    } catch (e) {
        Swal.fire('Error', e.message, 'error');
    }
}

async function eliminarBodega(id) {
    if (localStorage.getItem('user_role') !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo ADMIN puede eliminar', 'warning');
        return;
    }
    
    const result = await Swal.fire({
        title: '¿Eliminar bodega?',
        text: 'Esta acción no se puede deshacer',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });
    
    if (result.isConfirmed) {
        try {
            await api.eliminarBodega(id);
            Swal.fire('Éxito', 'Bodega eliminada correctamente', 'success');
            await cargarBodegas();
        } catch (e) {
            Swal.fire('Error', e.message, 'error');
        }
    }
}

function cerrarModal() {
    document.getElementById('modalForm').style.display = 'none';
}