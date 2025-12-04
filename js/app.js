
// ===== UTILIDADES =====
function showMessage(msg, type = 'info'){
  const container = document.getElementById('message-container');
  if(!container) {
    console.log('[message]', type, msg);
    return;
  }
  const div = document.createElement('div');
  div.className = 'message message-' + type;
  div.textContent = msg;
  container.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}

function showError(msg){
  showMessage(msg, 'error');
}

function showSuccess(msg){
  showMessage(msg, 'success');
}

function requireAuth(){
  if(!LogiApi.getToken()){
    window.location.href = 'index.html';
  }
}

function logout(){
  LogiApi.clearToken();
  localStorage.removeItem('lt_user');
  window.location.href = 'index.html';
}

// ===== NAVBAR =====
function updateNavbar(){
  const user = LogiApi.getUser();
  const userEl = document.getElementById('navbar-user');
  const roleEl = document.getElementById('navbar-role');
  if(userEl && user){
    userEl.textContent = user.username || 'Usuario';
  }
  if(roleEl && user){
    roleEl.textContent = '[' + (user.role || 'EMPLEADO') + ']';
  }
}

function attachNavbarEvents(){
  const logoutBtn = document.getElementById('logout-btn');
  if(logoutBtn) logoutBtn.addEventListener('click', logout);

  const links = document.querySelectorAll('.navbar a');
  links.forEach(link => {
    const href = link.getAttribute('href');
    if(window.location.pathname.includes(href)){
      link.classList.add('active');
    }
  });
}

// ===== LOGIN PAGE =====
function handleLoginPage(){
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const loginBtn = document.getElementById('toggle-register');
  const backBtn = document.getElementById('back-to-login');

  if(loginForm){
    loginForm.addEventListener('submit', onLoginSubmit);
  }
  if(registerForm){
    registerForm.addEventListener('submit', onRegisterSubmit);
  }
  if(loginBtn){
    loginBtn.addEventListener('click', () => {
      if(loginForm) loginForm.style.display = 'none';
      if(registerForm) registerForm.style.display = 'block';
    });
  }
  if(backBtn){
    backBtn.addEventListener('click', () => {
      if(loginForm) loginForm.style.display = 'block';
      if(registerForm) registerForm.style.display = 'none';
    });
  }
}

async function onLoginSubmit(e){
  e.preventDefault();
  try{
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const correo = document.getElementById('login-correo').value;
    
    console.log('[onLoginSubmit]', {username, correo, status: 'iniciando'});
    const res = await LogiApi.login(username, password, correo);
    console.log('[onLoginSubmit response]', res);
    
    if(res.ok && res.body && res.body.token){
      LogiApi.setToken(res.body.token);
      const meRes = await LogiApi.getMe();
      if(meRes.ok && meRes.body){
        LogiApi.setUser(meRes.body);
      }
      showSuccess('Login exitoso!');
      setTimeout(() => window.location.href = 'dashboard.html', 500);
    } else {
      const errorMsg = res.body?.message || res.body?.error || `Error ${res.status}`;
      console.error('[Login error]', errorMsg, res.body);
      showError('Login fallido: ' + errorMsg);
    }
  } catch(e){
    console.error('[Login exception]', e);
    showError('Error: ' + e.message);
  }
}

async function onRegisterSubmit(e){
  e.preventDefault();
  try{
    const username = document.getElementById('register-username').value;
    const password = document.getElementById('register-password').value;
    const correo = document.getElementById('register-correo').value;
    const role = document.getElementById('register-role').value;
    
    if(!role){
      showError('Selecciona un rol (EMPLEADO o ADMIN)');
      return;
    }
    
    console.log('[onRegisterSubmit]', {username, correo, role, status: 'iniciando'});
    const res = await LogiApi.register({ username, password, correo, role });
    console.log('[onRegisterSubmit response]', res);
    
    if(res.ok){
      showSuccess('Registro exitoso! Inicia sesión');
      document.getElementById('register-form').reset();
      document.getElementById('register-form').style.display = 'none';
      document.getElementById('login-form').style.display = 'block';
    } else {
      const errorMsg = res.body?.message || res.body?.error || `Error ${res.status}`;
      console.error('[Register error]', errorMsg, res.body);
      showError((res.body && res.body.message) || 'Error en registro');
    }
  } catch(e){
    console.error('[Register exception]', e);
    showError('Error: ' + e.message);
  }
}

// ===== DASHBOARD PAGE =====
function handleDashboardPage(){
  requireAuth();
  updateNavbar();
  attachNavbarEvents();
  loadDashboardStats();
}

async function loadDashboardStats(){
  try{
    const [totalBodegas, totalProductos, totalMovimientos] = await Promise.all([
      LogiApi.getTotalBodegas(),
      LogiApi.getTotalProductos(),
      LogiApi.getTotalMovimientos()
    ]);

    const statsHtml = `
      <div class="dashboard-grid">
        <div class="stat-card">
          <h3>Total Bodegas</h3>
          <p class="stat-value">${totalBodegas.body || 0}</p>
        </div>
        <div class="stat-card">
          <h3>Total Productos</h3>
          <p class="stat-value">${totalProductos.body || 0}</p>
        </div>
        <div class="stat-card">
          <h3>Total Movimientos</h3>
          <p class="stat-value">${totalMovimientos.body || 0}</p>
        </div>
      </div>
    `;

    const container = document.getElementById('dashboard-stats');
    if(container) container.innerHTML = statsHtml;
  } catch(e){
    showError('Error cargando estadísticas: ' + e.message);
  }
}

// ===== BODEGAS PAGE =====
function handleBodegasPage(){
  requireAuth();
  updateNavbar();
  attachNavbarEvents();
  loadBodegasTable();
  attachBodegasEvents();
}

async function loadBodegasTable(){
  try{
    const toggle = document.getElementById('toggle-bodegas-inactivos');
    const includeInactive = toggle && toggle.checked;
    const res = includeInactive ? await LogiApi.listBodegasAll() : await LogiApi.listBodegas();
    const bodegas = res.body || [];
    let html = '';
    
    if(bodegas.length === 0){
      html = '<tr><td colspan="6">Sin bodegas registradas</td></tr>';
    } else {
      bodegas.forEach(b => {
        const isInactive = b.estado && b.estado === 'INACTIVO';
        html += `
          <tr>
            <td>${b.id}</td>
            <td>${b.nombre}</td>
            <td>${b.ubicacion}</td>
            <td>${b.capacidad}</td>
            <td>${b.encargadoNombre || '-'}</td>
            <td>${b.estado || 'ACTIVO'}</td>
            <td>
              ${isInactive ? `<button class="btn-small" onclick="reactivateBodega(${b.id})">Reactivar</button>` : `<button class="btn-small" onclick="editBodega(${b.id})">Editar</button>`}
              ${isInactive ? '' : `<button class="btn-small btn-danger" onclick="deleteBodega(${b.id})">Eliminar</button>`}
            </td>
          </tr>
        `;
      });
    }

    const tbody = document.querySelector('#bodegas-table tbody');
    if(tbody) tbody.innerHTML = html;
  } catch(e){
    showError('Error cargando bodegas: ' + e.message);
  }
}

function attachBodegasEvents(){
  const form = document.getElementById('bodega-form');
  if(form) form.addEventListener('submit', onBodegaSubmit);
  
  const buscarBtn = document.getElementById('bodega-buscar-encargado');
  if(buscarBtn) {
    buscarBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      const username = document.getElementById('bodega-encargado-username').value.trim();
      if(!username) {
        showError('Ingresa un nombre de usuario');
        return;
      }
      
      try{
        const res = await LogiApi.searchUsuario(username);
        if(res.ok && res.body){
          document.getElementById('bodega-encargado-id').value = res.body.userId;
          document.getElementById('bodega-encargado-detail').textContent = `✓ Usuario encontrado: ${res.body.username} (${res.body.role})`;
          document.getElementById('bodega-encargado-info').style.display = 'block';
          showSuccess(`Usuario ${username} validado!`);
        } else {
          showError(`Usuario "${username}" no encontrado`);
          document.getElementById('bodega-encargado-id').value = '';
          document.getElementById('bodega-encargado-info').style.display = 'none';
        }
      }catch(e){
        showError('Error buscando usuario: ' + e.message);
        document.getElementById('bodega-encargado-id').value = '';
        document.getElementById('bodega-encargado-info').style.display = 'none';
      }
    });
  }
  const cancelBtn = document.getElementById('bodega-cancel');
  if(cancelBtn){
    cancelBtn.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('bodega-form').reset();
      document.getElementById('bodega-encargado-id').value = '';
      document.getElementById('bodega-encargado-info').style.display = 'none';
      document.getElementById('bodega-id').value = '';
      const submitBtn = document.getElementById('bodega-submit');
      cancelBtn.style.display = 'none';
      if(submitBtn) submitBtn.textContent = 'Crear Bodega';
    });
  }
  
  const toggle = document.getElementById('toggle-bodegas-inactivos');
  if(toggle) toggle.addEventListener('change', () => loadBodegasTable());
}

async function onBodegaSubmit(e){
  e.preventDefault();
  try{
    const nombre = document.getElementById('bodega-nombre').value;
    const ubicacion = document.getElementById('bodega-ubicacion').value;
    const capacidad = parseInt(document.getElementById('bodega-capacidad').value);
    const encargadoId = document.getElementById('bodega-encargado-id').value;
    const bodegaId = document.getElementById('bodega-id').value;
    
    let payload = { nombre, ubicacion, capacidad };
    
    if(encargadoId){
      payload.encargadoId = parseInt(encargadoId);
    }
    let res;
    if(bodegaId){
      // actualizar
      res = await LogiApi.updateBodega(bodegaId, payload);
    } else {
      // crear
      res = await LogiApi.createBodega(payload);
    }

    if(res.ok){
      showSuccess(bodegaId ? 'Bodega actualizada!' : 'Bodega creada!');
      document.getElementById('bodega-form').reset();
      document.getElementById('bodega-encargado-id').value = '';
      document.getElementById('bodega-encargado-info').style.display = 'none';
      document.getElementById('bodega-id').value = '';
      const submitBtn = document.getElementById('bodega-submit');
      const cancelBtn = document.getElementById('bodega-cancel');
      if(submitBtn) submitBtn.textContent = 'Crear Bodega';
      if(cancelBtn) cancelBtn.style.display = 'none';
      loadBodegasTable();
    } else {
      showError((res.body && (res.body.message || res.body.mensaje)) || 'Error al guardar bodega');
    }
  } catch(e){
    showError('Error: ' + e.message);
  }
}

window.editBodega = async function(id){
  try{
    const res = await LogiApi.getBodega(id);
    if(!res.ok){
      showError('No se pudo obtener la bodega');
      return;
    }
    const b = res.body;
    document.getElementById('bodega-nombre').value = b.nombre || '';
    document.getElementById('bodega-ubicacion').value = b.ubicacion || '';
    document.getElementById('bodega-capacidad').value = b.capacidad || '';
    document.getElementById('bodega-encargado-id').value = b.encargadoId || '';
    if(b.encargadoNombre){
      document.getElementById('bodega-encargado-detail').textContent = `Usuario asignado: ${b.encargadoNombre}`;
      document.getElementById('bodega-encargado-info').style.display = 'block';
    } else {
      document.getElementById('bodega-encargado-info').style.display = 'none';
    }
    document.getElementById('bodega-id').value = b.id;
    const submitBtn = document.getElementById('bodega-submit');
    const cancelBtn = document.getElementById('bodega-cancel');
    if(submitBtn) submitBtn.textContent = 'Actualizar Bodega';
    if(cancelBtn) cancelBtn.style.display = 'inline-block';
    showMessage('Editando bodega ' + id, 'info');
  }catch(e){
    showError('Error al cargar bodega: ' + e.message);
  }
};

window.deleteBodega = function(id){
  if(confirm('¿Confirmar eliminación?')){
    LogiApi.deleteBodega(id).then(res => {
      if(res.ok){
        showSuccess('Bodega eliminada');
        loadBodegasTable();
      } else {
        showError('Error al eliminar');
      }
    });
  }
};

window.reactivateBodega = function(id){
  if(confirm('Confirmar reactivación?')){
    LogiApi.updateBodega(id, { estado: 'ACTIVO' }).then(res => {
      if(res.ok){
        showSuccess('Bodega reactivada');
        loadBodegasTable();
      } else {
        showError('Error al reactivar');
      }
    });
  }
};

// ===== PRODUCTOS PAGE =====
function handleProductosPage(){
  requireAuth();
  updateNavbar();
  attachNavbarEvents();
  loadProductosTable();
  attachProductosEvents();
}

async function loadProductosTable(){
  try{
    const toggle = document.getElementById('toggle-productos-inactivos');
    const includeInactive = toggle && toggle.checked;
    const res = includeInactive ? await LogiApi.listProductosAll() : await LogiApi.listProductos();
    console.log('[loadProductosTable]', {includeInactive, resStatus: res.status, resBody: res.body});
    
    const productos = res.body || [];
    
    // Validar que res.body es un array
    if(!Array.isArray(productos)){
      console.error('[loadProductosTable] Error: res.body no es un array', res.body);
      showError('Error: Respuesta inválida del servidor (' + res.status + ')');
      return;
    }
    
    let html = '';
    
    if(productos.length === 0){
      html = '<tr><td colspan="7">Sin productos registrados</td></tr>';
    } else {
      productos.forEach(p => {
        const isInactive = p.estado && p.estado === 'INACTIVO';
        html += `
          <tr>
            <td>${p.id}</td>
            <td>${p.nombre}</td>
            <td>${p.categoria}</td>
            <td>${p.descripcion || ''}</td>
            <td>${p.precio}</td>
            <td>${p.stock || 0}</td>
            <td>
              ${isInactive ? `<button class="btn-small" onclick="reactivateProducto(${p.id})">Reactivar</button>` : `<button class="btn-small" onclick="editProducto(${p.id})">Editar</button>`}
              ${isInactive ? '' : `<button class="btn-small btn-danger" onclick="deleteProducto(${p.id})">Eliminar</button>`}
            </td>
          </tr>
        `;
      });
    }

    const tbody = document.querySelector('#productos-table tbody');
    if(tbody) tbody.innerHTML = html;
  } catch(e){
    console.error('[loadProductosTable exception]', e);
    showError('Error cargando productos: ' + e.message);
  }
}

function attachProductosEvents(){
  const form = document.getElementById('producto-form');
  if(form) form.addEventListener('submit', onProductoSubmit);
  const toggle = document.getElementById('toggle-productos-inactivos');
  if(toggle) toggle.addEventListener('change', () => loadProductosTable());
  const cancelBtn = document.getElementById('producto-cancel');
  if(cancelBtn) cancelBtn.addEventListener('click', () => {
    document.getElementById('producto-form').reset();
    document.getElementById('producto-id').value = '';
    const submitBtn = document.getElementById('producto-submit');
    if(submitBtn) submitBtn.textContent = 'Crear Producto';
    cancelBtn.style.display = 'none';
  });
}

async function onProductoSubmit(e){
  e.preventDefault();
  try{
    const nombre = document.getElementById('producto-nombre').value;
    const categoria = document.getElementById('producto-categoria').value;
    const precio = parseFloat(document.getElementById('producto-precio').value);
    const stock = parseInt(document.getElementById('producto-stock').value);
    const descripcion = document.getElementById('producto-descripcion').value;
    const productoId = document.getElementById('producto-id').value;
    let res;
    if(productoId){
      res = await LogiApi.updateProducto(productoId, { nombre, categoria, precio, stock, descripcion });
    } else {
      res = await LogiApi.createProducto({ nombre, categoria, precio, stock, descripcion });
    }
    if(res.ok){
      showSuccess(productoId ? 'Producto actualizado!' : 'Producto creado!');
      document.getElementById('producto-form').reset();
      document.getElementById('producto-id').value = '';
      const submitBtn = document.getElementById('producto-submit');
      const cancelBtn = document.getElementById('producto-cancel');
      if(submitBtn) submitBtn.textContent = 'Crear Producto';
      if(cancelBtn) cancelBtn.style.display = 'none';
      loadProductosTable();
    } else {
      showError((res.body && res.body.message) || 'Error al crear producto');
    }
  } catch(e){
    showError('Error: ' + e.message);
  }
}

window.editProducto = async function(id){
  try{
    const res = await LogiApi.getProducto(id);
    if(res.ok && res.body){
      const p = res.body;
      document.getElementById('producto-id').value = p.id;
      document.getElementById('producto-nombre').value = p.nombre || '';
      document.getElementById('producto-categoria').value = p.categoria || '';
      document.getElementById('producto-precio').value = p.precio || '';
      document.getElementById('producto-stock').value = p.stock || '';
      document.getElementById('producto-descripcion').value = p.descripcion || '';
      const submitBtn = document.getElementById('producto-submit');
      const cancelBtn = document.getElementById('producto-cancel');
      if(submitBtn) submitBtn.textContent = 'Guardar cambios';
      if(cancelBtn) { cancelBtn.style.display = 'inline-block'; cancelBtn.onclick = () => {
        document.getElementById('producto-form').reset();
        document.getElementById('producto-id').value = '';
        submitBtn.textContent = 'Crear Producto';
        cancelBtn.style.display = 'none';
      }}
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      showError('No se pudo cargar producto para edición');
    }
  } catch(e){
    showError('Error: ' + e.message);
  }
};

window.deleteProducto = function(id){
  if(confirm('¿Confirmar eliminación?')){
    LogiApi.deleteProducto(id).then(res => {
      if(res.ok){
        showSuccess('Producto eliminado');
        loadProductosTable();
      } else {
        showError('Error al eliminar');
      }
    });
  }
};

window.reactivateProducto = function(id){
  if(confirm('Confirmar reactivación?')){
    LogiApi.updateProducto(id, { estado: 'ACTIVO' }).then(res => {
      if(res.ok){
        showSuccess('Producto reactivado');
        loadProductosTable();
      } else {
        showError('Error al reactivar');
      }
    });
  }
};

// ===== MOVIMIENTOS PAGE =====
function handleMovimientosPage(){
  requireAuth();
  updateNavbar();
  attachNavbarEvents();
  loadMovimientosTable();
  attachMovimientosEvents();
}

async function loadMovimientosTable(){
  try{
    const res = await LogiApi.listMovimientos();
    const movimientos = res.body || [];
    let html = '';
    
    if(movimientos.length === 0){
      html = '<tr><td colspan="6">Sin movimientos registrados</td></tr>';
    } else {
      movimientos.forEach(m => {
        html += `
          <tr>
            <td>${m.id}</td>
            <td>${m.fecha}</td>
            <td>${m.tipo}</td>
            <td>${m.cantidad}</td>
            <td>${m.productoNombre || m.productoId || ''}</td>
            <td>
              <button class="btn-small btn-danger" onclick="deleteMovimiento(${m.id})">Eliminar</button>
            </td>
          </tr>
        `;
      });
    }

    const tbody = document.querySelector('#movimientos-table tbody');
    if(tbody) tbody.innerHTML = html;
  } catch(e){
    showError('Error cargando movimientos: ' + e.message);
  }
}

function attachMovimientosEvents(){
  const form = document.getElementById('movimiento-form');
  if(form) form.addEventListener('submit', onMovimientoSubmit);

  const tipoEl = document.getElementById('movimiento-tipo');
  if(tipoEl){
    tipoEl.addEventListener('change', () => {
      const tipo = tipoEl.value;
      const simple = document.getElementById('movimiento-bodega-simple');
      const trf = document.getElementById('movimiento-bodega-transferencia');
      if(tipo === 'TRANSFERENCIA'){
        simple.style.display = 'none';
        trf.style.display = 'flex';
      } else {
        simple.style.display = 'block';
        trf.style.display = 'none';
      }
    });
  }
}

async function onMovimientoSubmit(e){
  e.preventDefault();
  try{
    const tipo = document.getElementById('movimiento-tipo').value;
    const producto = parseInt(document.getElementById('movimiento-producto').value);
    const cantidad = parseInt(document.getElementById('movimiento-cantidad').value);

    let mov = { productoId: producto, cantidad };
    let res;

    if(tipo === 'ENTRADA'){
      const bodegaDestino = parseInt(document.getElementById('movimiento-bodega').value);
      mov.bodegaDestinoId = bodegaDestino;
      res = await LogiApi.registrarEntrada(mov);
    } else if(tipo === 'SALIDA'){
      const bodegaOrigen = parseInt(document.getElementById('movimiento-bodega').value);
      mov.bodegaOrigenId = bodegaOrigen;
      res = await LogiApi.registrarSalida(mov);
    } else if(tipo === 'TRANSFERENCIA'){
      const origen = parseInt(document.getElementById('movimiento-bodega-origen').value);
      const destino = parseInt(document.getElementById('movimiento-bodega-destino').value);
      mov.bodegaOrigenId = origen;
      mov.bodegaDestinoId = destino;
      res = await LogiApi.registrarTransferencia(mov);
    } else {
      showError('Selecciona un tipo de movimiento');
      return;
    }

    if(res && res.ok){
      showSuccess('Movimiento registrado!');
      document.getElementById('movimiento-form').reset();
      loadMovimientosTable();
    } else {
      showError((res && res.body && res.body.message) || 'Error al registrar movimiento');
    }
  } catch(e){
    showError('Error: ' + e.message);
  }
}

window.deleteMovimiento = function(id){
  if(confirm('¿Confirmar eliminación?')){
    LogiApi.deleteMovimiento(id).then(res => {
      if(res.ok){
        showSuccess('Movimiento eliminado');
        loadMovimientosTable();
      } else {
        showError('Error al eliminar');
      }
    });
  }
};

// ===== AUDITORIA PAGE =====
function handleAuditoriaPage(){
  requireAuth();
  const user = LogiApi.getUser();
  if(user && user.role !== 'ADMIN'){
    showError('Acceso denegado. Solo administradores.');
    setTimeout(() => window.location.href = 'dashboard.html', 1500);
    return;
  }
  updateNavbar();
  attachNavbarEvents();
  loadAuditoriaTable();
}

async function loadAuditoriaTable(){
  try{
    const res = await LogiApi.listAuditoria();
    const auditorias = res.body || [];
    let html = '';
    
    if(auditorias.length === 0){
      html = '<tr><td colspan="6">Sin registros de auditoría</td></tr>';
    } else {
      auditorias.forEach(a => {
        const detalles = (a.valorAnterior ? ('Antes: ' + a.valorAnterior) : '') + (a.valorNuevo ? (' Después: ' + a.valorNuevo) : '');
        html += `
          <tr>
            <td>${a.id}</td>
            <td>${a.usuarioNombre || (a.usuarioId || '')}</td>
            <td>${a.tipoOperacion || ''}</td>
            <td>${a.tabla || ''}</td>
            <td>${a.fecha || ''}</td>
            <td>${detalles}</td>
          </tr>
        `;
      });
    }

    const tbody = document.querySelector('#auditoria-table tbody');
    if(tbody) tbody.innerHTML = html;
  } catch(e){
    showError('Error cargando auditoría: ' + e.message);
  }
}

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
  const filename = window.location.pathname.split('/').pop() || 'index.html';
  
  if(filename === 'index.html' || filename === '') handleLoginPage();
  else if(filename === 'dashboard.html') handleDashboardPage();
  else if(filename === 'bodegas.html') handleBodegasPage();
  else if(filename === 'productos.html') handleProductosPage();
  else if(filename === 'movimientos.html') handleMovimientosPage();
  else if(filename === 'auditoria.html') handleAuditoriaPage();
});
