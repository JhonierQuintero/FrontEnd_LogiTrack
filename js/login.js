document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const btnText = document.getElementById('loginButtonText');
    const spinner = document.getElementById('loginSpinner');

    // Si ya hay sesión válida, redirigir
    const token = localStorage.getItem('token_logitrack');
    if (token && !estaExpirado(token)) {
        irAlDashboard();
        return;
    }

    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault(); // Crítico: evita GET

        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;

        if (!username || !password) {
            Swal.fire('Error', 'Completa usuario y contraseña', 'error');
            return;
        }

        if (spinner) spinner.classList.remove('hidden');
        if (btnText) btnText.textContent = 'Conectando...';

        try {
            const resultado = await login(username, password);
            console.log('Resultado login:', resultado);
            
            if (resultado.success) {
                Swal.fire({ 
                    icon: 'success', 
                    title: 'Bienvenido', 
                    showConfirmButton: false, 
                    timer: 700 
                });
                setTimeout(() => irAlDashboard(), 800);
            } else {
                Swal.fire('Error', resultado.message || 'Credenciales inválidas', 'error');
            }
        } catch (err) {
            console.error('Error:', err);
            Swal.fire('Error', 'Error de conexión: ' + err.message, 'error');
        } finally {
            if (spinner) spinner.classList.add('hidden');
            if (btnText) btnText.textContent = 'Iniciar Sesión';
        }
    });
});