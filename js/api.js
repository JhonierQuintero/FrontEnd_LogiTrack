const API_BASE_URL = 'https://backend-logitrack.onrender.com/api';

const api = {
    // ==================== AUTENTICACIÓN ====================
    async login(username, password) {
        return this.post('/auth/login', { username, password });
    },

    async obtenerUsuarioActual() {
        return this.get('/auth/me');
    },

    async buscarUsuarioPorUsername(username) {
        return this.get(`/auth/buscar?username=${encodeURIComponent(username)}`);
    },

    async registrarUsuario(datos) {
        return this.post('/auth/register', datos);
    },

    // ==================== USUARIOS ====================
    async obtenerTodosUsuarios() {
        return this.get('/usuarios');
    },

    async obtenerUsuarioPorId(id) {
        return this.get(`/usuarios/${id}`);
    },

    async editarUsuario(id, datos) {
        return this.put(`/usuarios/${id}`, datos);
    },

    async eliminarUsuario(id) {
        return this.delete(`/usuarios/${id}`);
    },

    // ==================== PRODUCTOS ====================
    async obtenerTodosProductos() {
        return this.get('/productos');
    },

    async obtenerProductoPorId(id) {
        return this.get(`/productos/${id}`);
    },

    async crearProducto(datos) {
        return this.post('/productos', datos);
    },

    async editarProducto(id, datos) {
        return this.put(`/productos/${id}`, datos);
    },

    async eliminarProducto(id) {
        return this.delete(`/productos/${id}`);
    },

    async obtenerProductosBajoStock(minimo = 10) {
        return this.get(`/productos/stock/bajo?stockMinimo=${minimo}`);
    },

    async obtenerProductosSinStock() {
        return this.get('/productos/stock/cero');
    },

    async obtenerProductosPorCategoria(categoria) {
        return this.get(`/productos/categoria/${categoria}`);
    },

    async obtenerInventarioPorProducto(productoId) {
        return this.get(`/productos/${productoId}/inventario`);
    },

    // ==================== BODEGAS ====================
    async obtenerTodasBodegas() {
        return this.get('/bodegas');
    },

    async obtenerBodegaPorId(id) {
        return this.get(`/bodegas/${id}`);
    },

    async crearBodega(datos) {
        return this.post('/bodegas', datos);
    },

    async editarBodega(id, datos) {
        return this.put(`/bodegas/${id}`, datos);
    },

    async eliminarBodega(id) {
        return this.delete(`/bodegas/${id}`);
    },

    async buscarBodegaPorNombre(nombre) {
        return this.get(`/bodegas/buscar/nombre?nombre=${encodeURIComponent(nombre)}`);
    },

    async buscarBodegaPorUbicacion(ubicacion) {
        return this.get(`/bodegas/buscar/ubicacion?ubicacion=${encodeURIComponent(ubicacion)}`);
    },

    async obtenerInventarioPorBodega(bodegaId) {
        return this.get(`/bodegas/${bodegaId}/inventario`);
    },

    // ==================== MOVIMIENTOS ====================
    async obtenerTodosMovimientos() {
        return this.get('/movimientos');
    },

    async obtenerMovimientoPorId(id) {
        return this.get(`/movimientos/${id}`);
    },

    async registrarEntrada(datos) {
        return this.post('/movimientos/entrada', datos);
    },

    async registrarSalida(datos) {
        return this.post('/movimientos/salida', datos);
    },

    async registrarTransferencia(datos) {
        return this.post('/movimientos/transferencia', datos);
    },

    async obtenerMovimientosPorProducto(productoId) {
        return this.get(`/movimientos/producto/${productoId}`);
    },

    async obtenerMovimientosPorTipo(tipo) {
        return this.get(`/movimientos/tipo/${tipo}`);
    },

    // ==================== AUDITORÍA ====================
    async obtenerTodasAuditorias() {
        return this.get('/auditorias');
    },

    async obtenerAuditoriaPorId(id) {
        return this.get(`/auditorias/${id}`);
    },

    async obtenerAuditoriasPorUsuario(usuarioId) {
        return this.get(`/auditorias/usuario/${usuarioId}`);
    },

    async obtenerAuditoriasPorTipo(tipo) {
        return this.get(`/auditorias/tipo/${tipo}`);
    },

    async obtenerAuditoriasPorTabla(tabla) {
        return this.get(`/auditorias/entidad/${tabla}`);
    },

    // ==================== MÉTODOS HTTP BASE ====================
    async post(endpoint, data = {}) {
        return this._request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    async get(endpoint) {
        return this._request(endpoint, {
            method: 'GET'
        });
    },

    async put(endpoint, data = {}) {
        return this._request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    async delete(endpoint) {
        return this._request(endpoint, {
            method: 'DELETE'
        });
    },

    async _request(endpoint, options = {}) {
        const url = API_BASE_URL + endpoint;
        const token = localStorage.getItem('token_logitrack');
        
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = 'Bearer ' + token;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers: headers
            });

            if (response.status === 401) {
                localStorage.removeItem('token_logitrack');
                localStorage.removeItem('user_role');
                localStorage.removeItem('user_name');
                location.href = './login.html';
                return null;
            }

            if (!response.ok) {
                const error = await response.text().catch(() => response.statusText);
                throw new Error(error || `Error ${response.status}`);
            }

            return response.json().catch(() => null);
        } catch (error) {
            console.error('Error en petición API:', error);
            throw error;
        }
    }
};