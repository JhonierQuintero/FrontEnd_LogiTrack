document.addEventListener('DOMContentLoaded', async () => {
    verificarAutenticacion();
    configurarNavbar();
    configurarLogout();
    configurarEventos();
    await cargarMovimientos();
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

function configurarEventos() {
    document.getElementById('btnNuevaEntrada').addEventListener('click', () => abrirModalMovimiento('ENTRADA'));
    document.getElementById('btnNuevaSalida').addEventListener('click', () => abrirModalMovimiento('SALIDA'));
    document.getElementById('btnNuevaTransferencia').addEventListener('click', () => abrirModalMovimiento('TRANSFERENCIA'));
    document.getElementById('modalClose').addEventListener('click', cerrarModal);
    document.getElementById('btnCancelForm').addEventListener('click', cerrarModal);
    document.getElementById('formModal').addEventListener('submit', guardarMovimiento);
    
    document.getElementById('modalForm').addEventListener('click', (e) => {
        if (e.target.id === 'modalForm') cerrarModal();
    });
}

async function cargarMovimientos() {
    try {
        const movimientos = await api.obtenerTodosMovimientos();
        mostrarMovimientos(movimientos);
    } catch (e) {
        Swal.fire('Error', 'No se pudieron cargar los movimientos: ' + e.message, 'error');
        document.querySelector('#movimientosTable').innerHTML = 
            `<tr><td colspan="6" class="loading">Error: ${e.message}</td></tr>`;
    }
}

function mostrarMovimientos(movimientos) {
    const tbody = document.querySelector('#movimientosTable');
    
    if (!movimientos || movimientos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No hay movimientos registrados</td></tr>';
        return;
    }
    
    tbody.innerHTML = movimientos.map(m => {
        const fecha = m.fecha ? new Date(m.fecha).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }) : '-';
        
        let bodega = '-';
        let cantidad = m.detalles?.[0]?.cantidad || 0;
        
        if (m.tipo === 'ENTRADA' && m.bodegaDestino) {
            bodega = m.bodegaDestino.nombre;
        } else if (m.tipo === 'SALIDA' && m.bodegaOrigen) {
            bodega = m.bodegaOrigen.nombre;
        } else if (m.tipo === 'TRANSFERENCIA') {
            bodega = `${m.bodegaOrigen?.nombre || ''} → ${m.bodegaDestino?.nombre || ''}`;
        }
        
        return `
            <tr>
                <td><strong>${m.id}</strong></td>
                <td>${fecha}</td>
                <td>
                    <span class="badge badge-${m.tipo.toLowerCase()}">
                        ${m.tipo === 'ENTRADA' ? '⬇️' : m.tipo === 'SALIDA' ? '⬆️' : '↔️'} ${m.tipo}
                    </span>
                </td>
                <td>${m.detalles?.[0]?.producto?.nombre || '-'}</td>
                <td>${cantidad}</td>
                <td>${bodega}</td>
            </tr>
        `;
    }).join('');
}

async function abrirModalMovimiento(tipo) {
    const userRole = localStorage.getItem('user_role');
    
    if (userRole !== 'EMPLEADO' && userRole !== 'ADMIN') {
        Swal.fire('Acceso denegado', 'Solo empleados y admins pueden registrar movimientos', 'warning');
        return;
    }
    
    try {
        const bodegas = await api.obtenerTodasBodegas();
        const productos = await api.obtenerTodosProductos();
        
        document.getElementById('modalTitle').textContent = `Registrar ${tipo}`;
        
        let html = `
            <div class="form-group">
                <label>Producto *</label>
                <select name="productoId" required>
                    <option value="">Selecciona un producto...</option>
                    ${productos.map(p => `<option value="${p.id}">${p.nombre} (Stock: ${p.stock})</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Cantidad *</label>
                <input type="number" name="cantidad" min="1" value="1" required placeholder="Cantidad a mover">
            </div>
            <input type="hidden" name="tipo" value="${tipo}">
        `;
        
        if (tipo === 'ENTRADA') {
            html += `
                <div class="form-group">
                    <label>Bodega Destino *</label>
                    <select name="bodegaDestinoId" required>
                        <option value="">Selecciona una bodega...</option>
                        ${bodegas.map(b => `<option value="${b.id}">${b.nombre}</option>`).join('')}
                    </select>
                </div>
            `;
        } else if (tipo === 'SALIDA') {
            html += `
                <div class="form-group">
                    <label>Bodega Origen *</label>
                    <select name="bodegaOrigenId" required>
                        <option value="">Selecciona una bodega...</option>
                        ${bodegas.map(b => `<option value="${b.id}">${b.nombre}</option>`).join('')}
                    </select>
                </div>
            `;
        } else if (tipo === 'TRANSFERENCIA') {
            html += `
                <div class="form-group">
                    <label>Bodega Origen *</label>
                    <select name="bodegaOrigenId" required>
                        <option value="">Selecciona bodega origen...</option>
                        ${bodegas.map(b => `<option value="${b.id}">${b.nombre}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Bodega Destino *</label>
                    <select name="bodegaDestinoId" required>
                        <option value="">Selecciona bodega destino...</option>
                        ${bodegas.map(b => `<option value="${b.id}">${b.nombre}</option>`).join('')}
                    </select>
                </div>
            `;
        }
        
        html += `
            <div class="form-group">
                <label>Observaciones</label>
                <textarea name="observaciones" style="resize: vertical; min-height: 80px;" placeholder="Observaciones del movimiento..."></textarea>
            </div>
        `;
        
        document.getElementById('formFields').innerHTML = html;
        document.getElementById('formModal').dataset.tipo = tipo;
        document.getElementById('modalForm').style.display = 'flex';
    } catch (e) {
        Swal.fire('Error', 'No se pudieron cargar los datos: ' + e.message, 'error');
    }
}

async function guardarMovimiento(e) {
    e.preventDefault();
    
    const formData = new FormData(document.getElementById('formModal'));
    const datos = Object.fromEntries(formData);
    const tipo = datos.tipo;
    
    try {
        if (tipo === 'ENTRADA') {
            await api.registrarEntrada(datos);
        } else if (tipo === 'SALIDA') {
            await api.registrarSalida(datos);
        } else if (tipo === 'TRANSFERENCIA') {
            await api.registrarTransferencia(datos);
        }
        
        Swal.fire('Éxito', `${tipo} registrada correctamente`, 'success');
        cerrarModal();
        await cargarMovimientos();
    } catch (e) {
        Swal.fire('Error', e.message, 'error');
    }
}

function cerrarModal() {
    document.getElementById('modalForm').style.display = 'none';
}