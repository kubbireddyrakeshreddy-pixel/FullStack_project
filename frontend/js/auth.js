document.addEventListener('DOMContentLoaded', () => {
    // If already logged in, redirect
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    if (token && role) {
        routeBasedOnRole(role);
    }

    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const showLoginBtn = document.getElementById('show-login');
    const showRegisterBtn = document.getElementById('show-register');

    const loginError = document.getElementById('login-error');
    const regError = document.getElementById('reg-error');

    // UI Toggle
    const toggleAuth = (showLogin) => {
        loginError.textContent = '';
        regError.textContent = '';
        if (showLogin) {
            loginForm.classList.add('active-form');
            loginForm.classList.remove('hidden-form');
            registerForm.classList.add('hidden-form');
            registerForm.classList.remove('active-form');
            showLoginBtn.classList.add('active');
            showRegisterBtn.classList.remove('active');
        } else {
            registerForm.classList.add('active-form');
            registerForm.classList.remove('hidden-form');
            loginForm.classList.add('hidden-form');
            loginForm.classList.remove('active-form');
            showRegisterBtn.classList.add('active');
            showLoginBtn.classList.remove('active');
        }
    };

    showLoginBtn.addEventListener('click', () => toggleAuth(true));
    showRegisterBtn.addEventListener('click', () => toggleAuth(false));

    // Handle Login
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const btn = e.target.querySelector('button');

        try {
            loginError.textContent = '';
            btn.textContent = 'Signing in...';
            btn.disabled = true;

            const data = await API.login(email, password);

            // Save to localStorage
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify({ id: data.id, name: data.name, email: data.email, role: data.role }));
            localStorage.setItem('role', data.role);

            // Redirect
            routeBasedOnRole(data.role);

        } catch (error) {
            loginError.textContent = error.message;
            btn.textContent = 'Sign In';
            btn.disabled = false;
        }
    });

    // Handle Register
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;
        const role = document.getElementById('reg-role').value;
        const btn = e.target.querySelector('button');

        try {
            regError.textContent = '';
            btn.textContent = 'Creating account...';
            btn.disabled = true;

            const data = await API.register(name, email, password, role);

            // Save to localStorage
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify({ id: data.id, name: data.name, email: data.email, role: data.role }));
            localStorage.setItem('role', data.role);

            // Redirect
            routeBasedOnRole(data.role);

        } catch (error) {
            regError.textContent = error.message;
            btn.textContent = 'Sign Up';
            btn.disabled = false;
        }
    });
});
