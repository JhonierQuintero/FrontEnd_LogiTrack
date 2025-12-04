let productosGlobal = [];

document.addEventListener('DOMContentLoaded', async () => {
    verificarAutenticacion();
    configurarNavbar();
    configurarLogout();
    configurarEventos();
    await cargarProductos();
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
    document.getElementById('btnCrearProducto')?.addEventListener('click', abrirModalProducto);
    document.getElementById('buscarProductos').addEventListener('input', filtrarProductos);
    document.getElementById('modalClose').addEventListener('click', cerrarModal);
    document.getElementById('btnCancelForm').addEventListener('click', cerrarModal);
    document.getElementById('formModal').addEventListener('submit', guardarProducto);
    
    document.getElementById('modalForm').addEventListener('click', (e) => {
        if (e.target.id === 'modalForm') cerrarModal();
    });
}

async function cargarProductos() {
    try {
        productosGlobal = await api.obtenerTodosProductos();
        mostrarProductos(productosGlobal);
    } catch (e) {
        Swal.fire('Error', 'No se pudieron cargar los productos: ' + e.message, 'error');
        document.querySelector('#productosTable').innerHTML = 
            `<tr><td colspan="6" class="loading">Error: ${e.message}</td></tr>`;
    }
}

function mostrarProductos(productos) {
    const tbody = document.querySelector('#productosTable');
    const isAdmin = localStorage.getItem('user_role') === 'ADMIN';
    
    if (!productos || productos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No hay productos registrados</td></tr>';
        return;
    }
    
    tbody.innerHTML = productos.map(p => `
        <tr>
            <td><strong>${p.id}</strong></td>
            <td>${p.nombre}</td>
            <td>${p.categoria || '-'}</td>
            <td>
                <span class="stock-badge ${p.stock < 7 ? 'bajo' : 'ok'}">
                    ${p.stock}
                </span>
            </td>
            <td>$${(p.precio || 0).toFixed(2)}</td>
            <td>
                <button class="btn-icon edit" onclick="editarProducto(${p.id})" ${!isAdmin ? 'disabled' : ''} title="Editar">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon delete" onclick="eliminarProducto(${p.id})" ${!isAdmin ? 'disabled' : ''} title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function filtrarProductos() {
    const query = document.getElementById('buscarProductos').value.toLowerCase();
    const filtrados = productosGlobal.filter(p => 
        p.nombre.toLowerCase().includes(query) || 
        (p.categoria && p.categoria.toLowerCase().includes(query))
    );
    mostrarProductos(filtrados);
}

function abrirModalProducto() {
    if (localStorage.getItem('user_role') !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo ADMIN puede crear productos', 'warning');
        return;
    }
    
    document.getElementById('modalTitle').textContent = 'Nuevo Producto';
    document.getElementById('formFields').innerHTML = `
        <div class="form-group">
            <label>Nombre *</label>
            <input type="text" name="nombre" required placeholder="Ej: Laptop Dell XPS">
        </div>
        <div class="form-group">
            <label>Categoría</label>
            <input type="text" name="categoria" placeholder="Ej: Electrónica">
        </div>
        <div class="form-group">
            <label>Stock</label>
            <input type="number" name="stock" min="0" value="0" placeholder="Ej: 100">
        </div>
        <div class="form-group">
            <label>Precio</label>
            <input type="number" name="precio" step="0.01" min="0" value="0" placeholder="Ej: 999.99">
        </div>
        <div class="form-group">
            <label>Descripción</label>
            <textarea name="descripcion" style="resize: vertical; min-height: 80px;" placeholder="Descripción del producto..."></textarea>
        </div>
    `;
    document.getElementById('formModal').dataset.id = '';
    document.getElementById('modalForm').style.display = 'flex';
}

function editarProducto(id) {
    if (localStorage.getItem('user_role') !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo ADMIN puede editar', 'warning');
        return;
    }
    
    const producto = productosGlobal.find(p => p.id === id);
    if (!producto) return;
    
    document.getElementById('modalTitle').textContent = 'Editar Producto';
    document.getElementById('formFields').innerHTML = `
        <div class="form-group">
            <label>Nombre *</label>
            <input type="text" name="nombre" value="${producto.nombre}" required>
        </div>
        <div class="form-group">
            <label>Categoría</label>
            <input type="text" name="categoria" value="${producto.categoria || ''}">
        </div>
        <div class="form-group">
            <label>Stock</label>
            <input type="number" name="stock" value="${producto.stock || 0}" min="0">
        </div>
        <div class="form-group">
            <label>Precio</label>
            <input type="number" name="precio" step="0.01" value="${producto.precio || 0}" min="0">
        </div>
        <div class="form-group">
            <label>Descripción</label>
            <textarea name="descripcion" style="resize: vertical; min-height: 80px;">${producto.descripcion || ''}</textarea>
        </div>
    `;
    document.getElementById('formModal').dataset.id = id;
    document.getElementById('modalForm').style.display = 'flex';
}

async function guardarProducto(e) {
    e.preventDefault();
    
    const formData = new FormData(document.getElementById('formModal'));
    const datos = Object.fromEntries(formData);
    const id = document.getElementById('formModal').dataset.id;
    
    try {
        if (id) {
            await api.editarProducto(id, datos);
            Swal.fire('Éxito', 'Producto actualizado correctamente', 'success');
        } else {
            await api.crearProducto(datos);
            Swal.fire('Éxito', 'Producto creado correctamente', 'success');
        }
        cerrarModal();
        await cargarProductos();
    } catch (e) {
        Swal.fire('Error', e.message, 'error');
    }
}

async function eliminarProducto(id) {
    if (localStorage.getItem('user_role') !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo ADMIN puede eliminar', 'warning');
        return;
    }
    
    const result = await Swal.fire({
        title: '¿Eliminar producto?',
        text: 'Esta acción no se puede deshacer',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });
    
    if (result.isConfirmed) {
        try {
            await api.eliminarProducto(id);
            Swal.fire('Éxito', 'Producto eliminado correctamente', 'success');
            await cargarProductos();
        } catch (e) {
            Swal.fire('Error', e.message, 'error');
        }
    }
}

function cerrarModal() {
    document.getElementById('modalForm').style.display = 'none';
}