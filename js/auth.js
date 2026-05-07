// auth.js
const USERS_KEY = "routex_users";

function getInitialUsers() {
    return [
        { id: "1", name: "Ramesh Kumar", email: "employee@tcs.com", role: "employee", department: "Engineering", manager: "2", status: "active", grade: "C3", band: "B", password: "password" },
        { id: "2", name: "Suresh Sharma", email: "supervisor@tcs.com", role: "supervisor", department: "Engineering", manager: "4", status: "active", grade: "C4", band: "C", password: "password" },
        { id: "3", name: "Anjali Desai", email: "mac@tcs.com", role: "mac_approver", department: "MAC", manager: "4", status: "active", grade: "C4", band: "C", password: "password" },
        { id: "4", name: "Vikram Singh", email: "finance@tcs.com", role: "finance_approver", department: "Finance", manager: "5", status: "active", grade: "C5", band: "D", password: "password" },
        { id: "5", name: "Priya Patel", email: "admin@tcs.com", role: "admin", department: "Admin", manager: null, status: "active", grade: "C5", band: "D", password: "password" }
    ];
}

function listUsers() {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
        const init = getInitialUsers();
        localStorage.setItem(USERS_KEY, JSON.stringify(init));
        return init;
    }
    return JSON.parse(raw);
}

function upsertUser(user) {
    let users = listUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) {
        users[idx] = { ...users[idx], ...user };
    } else {
        users.push(user);
    }
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function deleteUser(id) {
    let users = listUsers();
    users = users.filter(u => u.id !== id);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

window.Auth = {
    listUsers, upsertUser, deleteUser
};

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    
    // If we're on the login page
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const emailInput = document.getElementById('email').value.trim();
            const passwordInput = document.getElementById('password').value;
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            
            // Basic UI loading state
            const originalBtnText = submitBtn.innerHTML;
            submitBtn.innerHTML = 'Signing in...';
            submitBtn.disabled = true;

            setTimeout(() => {
                const usersList = listUsers();
                const user = usersList.find(u => u.email.toLowerCase() === emailInput.toLowerCase());
                
                if (!user) {
                    alert('User not found. Try one of the demo accounts.');
                    submitBtn.innerHTML = originalBtnText;
                    submitBtn.disabled = false;
                    return;
                }

                const expectedPassword = user.password || 'password';
                if (passwordInput !== expectedPassword) {
                    alert('Invalid password.');
                    submitBtn.innerHTML = originalBtnText;
                    submitBtn.disabled = false;
                    return;
                }

                // Simulate session creation
                const session = {
                    user,
                    token: "mock_jwt_token_for_" + user.role,
                    expiresAt: Date.now() + 86400000
                };

                localStorage.setItem('routex_session', JSON.stringify(session));
                window.location.href = 'dashboard.html';
            }, 800); // fake network delay
        });

        // Quick login buttons
        const quickBtns = document.querySelectorAll('.quick-login-btn');
        quickBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const email = btn.getAttribute('data-email');
                document.getElementById('email').value = email;
                document.getElementById('password').value = 'password';
                
                // Update active state visual
                quickBtns.forEach(b => {
                    b.classList.remove('ring-2', 'ring-ring', 'ring-offset-2', 'ring-offset-background', 'bg-primary', 'text-primary-foreground');
                    b.classList.add('bg-transparent');
                });
                btn.classList.add('ring-2', 'ring-ring', 'ring-offset-2', 'ring-offset-background', 'bg-primary', 'text-primary-foreground');
                btn.classList.remove('bg-transparent');
            });
        });
    }

    // Auth check on protected pages
    const isProtected = document.body.hasAttribute('data-protected');
    if (isProtected) {
        const sessionStr = localStorage.getItem('routex_session');
        if (!sessionStr) {
            window.location.href = 'login.html';
            return;
        }

        const session = JSON.parse(sessionStr);
        if (Date.now() > session.expiresAt) {
            localStorage.removeItem('routex_session');
            window.location.href = 'login.html';
            return;
        }

        // Display user info in dashboard header
        const userNameDisplays = document.querySelectorAll('.user-name-display');
        userNameDisplays.forEach(el => {
            el.textContent = session.user.name;
        });
        const userEmailDisplays = document.querySelectorAll('.user-email-display');
        userEmailDisplays.forEach(el => {
            el.textContent = session.user.email;
        });

        // Logout
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                localStorage.removeItem('routex_session');
                window.location.href = 'login.html';
            });
        }
    }
});
