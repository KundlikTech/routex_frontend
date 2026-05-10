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
    const registerForm = document.getElementById('register-form');
    
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const empId = document.getElementById('empId').value.trim();
            const department = document.getElementById('department').value.trim();
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm-password').value;
            
            if (password !== confirmPassword) {
                alert('Passwords do not match.');
                return;
            }
            
            const submitBtn = registerForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            submitBtn.innerHTML = 'Registering...';
            submitBtn.disabled = true;
            
            setTimeout(() => {
                const user = {
                    id: `u${Date.now()}`,
                    name,
                    email,
                    empId,
                    department,
                    role: 'employee',
                    status: 'active',
                    password
                };
                upsertUser(user);
                
                window.location.href = `login.html?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`;
            }, 800);
        });
    }

    // If we're on the login page
    if (loginForm) {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('email')) {
            document.getElementById('email').value = urlParams.get('email');
        }
        if (urlParams.has('password')) {
            document.getElementById('password').value = urlParams.get('password');
            setTimeout(() => {
                const submitBtn = loginForm.querySelector('button[type="submit"]');
                if (submitBtn) submitBtn.click();
            }, 100);
        }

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

                // Generate OTP
                const otp = Math.floor(100000 + Math.random() * 900000).toString();
                
                submitBtn.innerHTML = 'Sending OTP...';
                
                // EmailJS Integration
                const templateParams = {
                    email: user.email,
                    passcode: otp,
                    time: new Date(Date.now() + 5 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };

                if (typeof emailjs !== 'undefined') {
                    emailjs.send('service_n3fzwmb', 'template_6j328qd', templateParams)
                        .then(function(response) {
                            console.log('OTP Email sent successfully!', response.status, response.text);
                            
                            // Store pending session and OTP
                            const pendingSession = {
                                user,
                                token: "mock_jwt_token_for_" + user.role,
                                expiresAt: Date.now() + 86400000,
                                otp
                            };
                            localStorage.setItem('routex_pending_session', JSON.stringify(pendingSession));
                            window.location.href = 'otp.html';
                        }, function(error) {
                            console.error('FAILED to send OTP email...', error);
                            alert('Failed to send OTP to email. Please check your network or EmailJS configuration.');
                            submitBtn.innerHTML = originalBtnText;
                            submitBtn.disabled = false;
                        });
                } else {
                    console.error("EmailJS not loaded.");
                    alert("Email sending service is unavailable.");
                    submitBtn.innerHTML = originalBtnText;
                    submitBtn.disabled = false;
                }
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

    // OTP Form Verification
    const otpForm = document.getElementById('otp-form');
    if (otpForm) {
        otpForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const otpInput = document.getElementById('otp').value.trim();
            const pendingStr = localStorage.getItem('routex_pending_session');
            
            if (!pendingStr) {
                alert('Session expired. Please login again.');
                window.location.href = 'login.html';
                return;
            }
            
            const submitBtn = otpForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            submitBtn.innerHTML = 'Verifying...';
            submitBtn.disabled = true;

            setTimeout(() => {
                const pendingSession = JSON.parse(pendingStr);
                
                if (otpInput !== pendingSession.otp) {
                    alert('Invalid OTP. Please try again.');
                    submitBtn.innerHTML = originalBtnText;
                    submitBtn.disabled = false;
                    return;
                }
                
                // OTP matches
                localStorage.removeItem('routex_pending_session');
                
                const session = {
                    user: pendingSession.user,
                    token: pendingSession.token,
                    expiresAt: pendingSession.expiresAt
                };
                
                localStorage.setItem('routex_session', JSON.stringify(session));
                window.location.href = 'dashboard.html';
            }, 800);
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
