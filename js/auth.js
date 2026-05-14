
// ================================
// USER STORAGE
// ================================

const USERS_KEY = "routex_users";

function getInitialUsers() {
    return [
        { id: "1", name: "Ramesh", email: "employee@tcs.com", empId: "100001", project: "IT", role: "employee", password: "employee@1234" },
        { id: "2", name: "Priya", email: "supervisor@tcs.com", empId: "100002", project: "IT", role: "supervisor", password: "supervisor@1234" },
        { id: "3", name: "Milind", email: "mac@tcs.com", empId: "100003", project: "Finance", role: "mac_approver", password: "mac@1234" },
        { id: "4", name: "Pratham", email: "finance@tcs.com", empId: "100004", project: "Finance", role: "finance_approver", password: "finance@1234" },
        { id: "5", name: "Admin", email: "admin@tcs.com", empId: "100005", project: "Admin", role: "admin", password: "admin@1234" }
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
    const users = listUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) {
        // Preserve existing password when no new one is provided
        const oldPassword = users[idx].password;
        users[idx] = { ...users[idx], ...user };
        if (!user.password) users[idx].password = oldPassword;
    } else {
        users.push(user);
    }
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// ✅ EXPOSE AUTH GLOBALLY
window.Auth = {
    listUsers,
    upsertUser,
    deleteUser: function(id) {
        const users = listUsers().filter(u => u.id !== id);
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
};

// ================================
// MAIN
// ================================

document.addEventListener("DOMContentLoaded", () => {

    // ============================
// AUTH CHECK + LOGOUT
// ============================

const isProtected = document.body.hasAttribute("data-protected");

if (isProtected) {

    const sessionStr = localStorage.getItem("routex_session");

    // Redirect if not logged in
    if (!sessionStr) {
        window.location.href = "login.html";
        return;
    }

    const session = JSON.parse(sessionStr);

    // Session expired
    if (Date.now() > session.expiresAt) {
        localStorage.removeItem("routex_session");
        window.location.href = "login.html";
        return;
    }

    // ✅ Show user info (if used in UI)
    document.querySelectorAll(".user-name-display").forEach(el => {
        el.textContent = session.user.name;
    });

    document.querySelectorAll(".user-email-display").forEach(el => {
        el.textContent = session.user.email;
    });

    // ✅ LOGOUT BUTTON FIX
    const logoutBtn = document.getElementById("logout-btn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            e.preventDefault();
            window.showConfirmModal("Logout", "Are you sure you want to log out of your account?", () => {
                localStorage.removeItem("routex_session");
                window.location.href = "login.html";
            });
        });
    }
}

    // ============================
    // REGISTER PAGE
    // ============================

    const registerForm = document.getElementById("register-form");

    if (registerForm) {
        // ============================
// LIVE VALIDATION (REGISTER)
// ============================

// Helper functions
function showError(input, message) {
    const error = document.getElementById(input.id + "-error");
    input.classList.add("border-red-500");

    if (error) {
        error.textContent = message;
        error.classList.remove("hidden");
    }
}

function clearError(input) {
    const error = document.getElementById(input.id + "-error");
    input.classList.remove("border-red-500");

    if (error) {
        error.textContent = "";
        error.classList.add("hidden");
    }
}

// Password rule toggler
function toggleRule(el, valid, text) {
    if (!el) return;
    el.textContent = (valid ? "✅ " : "❌ ") + text;
    el.classList.toggle("text-green-500", valid);
    el.classList.toggle("text-red-500", !valid);
}

// Inputs
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const empIdInput = document.getElementById("empId");
const projectInput = document.getElementById("project");
const passwordInput = document.getElementById("password");
const confirmInput = document.getElementById("confirm-password");

// Password rule elements
const ruleLength = document.getElementById("rule-length");
const ruleUpper = document.getElementById("rule-uppercase");
const ruleNumber = document.getElementById("rule-number");
const ruleSpecial = document.getElementById("rule-special");

//Changes by Srushti

const passwordRulesBox = document.getElementById("password-rules");
// ✅ Show rules when clicked
passwordInput.addEventListener("focus", () => {
    passwordRulesBox.classList.remove("hidden");
});

// ✅ Hide if empty
passwordInput.addEventListener("blur", () => {
    if (!passwordInput.value) {
        passwordRulesBox.classList.add("hidden");
    }
});



// ✅ Name Srushti
nameInput.addEventListener("input", () => {
    const val = nameInput.value;

    if (val.length < 6) {
        showError(nameInput, "Minimum 6 characters");
    } else if (val.length > 25) {
        showError(nameInput, "Maximum 25 characters allowed");
    } else if (/\d/.test(val)) {
        showError(nameInput, "Numbers not allowed");
    } else {
        clearError(nameInput);
    }
});

//chnages by Srushti ends here

// ✅ Email
emailInput.addEventListener("input", () => {
    const val = emailInput.value;

    if (!val.includes("@")) {
        showError(emailInput, "Must contain @");
    } else if (!val.includes(".")) {
        showError(emailInput, "Must contain domain (.com)");
    } else {
        clearError(emailInput);
    }
});

// ✅ Employee ID
empIdInput.addEventListener("input", () => {
    const val = empIdInput.value;

    if (!/^\d*$/.test(val)) {
        showError(empIdInput, "Only numbers allowed");
    } else if (val.length < 6) {
        showError(empIdInput, "Must be 6 digits");
    } else if (val === "000000") {
        showError(empIdInput, "Cannot be all zeros");
    } else {
        clearError(empIdInput);
    }
});

// ✅ Project
projectInput.addEventListener("input", () => {
    projectInput.value.length < 2
        ? showError(projectInput, "Minimum 2 characters")
        : clearError(projectInput);
});

// ✅ PASSWORD LIVE CHECK ✅
passwordInput.addEventListener("input", () => {

    const val = passwordInput.value;

    const isLength = val.length >= 8;
    const hasUpper = /[A-Z]/.test(val);
    const hasNumber = /\d/.test(val);
    const hasSpecial = /[@$!%*?&]/.test(val);

    toggleRule(ruleLength, isLength, "Minimum 8 characters");
    toggleRule(ruleUpper, hasUpper, "1 uppercase letter");
    toggleRule(ruleNumber, hasNumber, "1 number");
    toggleRule(ruleSpecial, hasSpecial, "1 special character");

    if (isLength && hasUpper && hasNumber && hasSpecial) {
        clearError(passwordInput);
    } else {
        showError(passwordInput, "");
    }
});

// ✅ Confirm Password
confirmInput.addEventListener("input", () => {

    if (!passwordInput.value) {
        showError(confirmInput, "Enter password first");
    } else if (confirmInput.value !== passwordInput.value) {
        showError(confirmInput, "Passwords do not match");
    } else {
        clearError(confirmInput);
    }
});

        registerForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const name = document.getElementById("name").value.trim();
            const email = document.getElementById("email").value.trim();
            const empId = document.getElementById("empId").value.trim();
            const project = document.getElementById("project").value.trim();
            const password = document.getElementById("password").value;

            // Basic validation
            if (!name || !email || !empId || !project || !password) {
                showToast("All fields required",'error');
                return;
            }

            // Save user
            upsertUser({
                id: "u" + Date.now(),
                name,
                email,
                empId,
                project,
                role: "employee",
                password
            });

            // ✅ Save email for prefill
            localStorage.setItem("just_registered_email", email);

            // Redirect
            window.location.href = "login.html";
        });
    }

    // ============================
    // LOGIN PAGE
    // ============================

    const loginForm = document.getElementById("login-form");

    if (loginForm) {

        const emailInput = document.getElementById("email");
        const passwordInput = document.getElementById("password");

        // ✅ FIX 1: Prefill from register
        const storedEmail = localStorage.getItem("just_registered_email");

        if (storedEmail) {
            emailInput.value = storedEmail;
            passwordInput.value = "";
            localStorage.removeItem("just_registered_email");
        }

        // ============================
        // LOGIN SUBMIT
        // ============================

        loginForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const emailVal = emailInput.value.trim();
            const passwordVal = passwordInput.value;

            const users = listUsers();

            const user = users.find(
                u => u.email.toLowerCase() === emailVal.toLowerCase()
            );

            if (!user) {
                showToast("User not found",'error');
                return;
            }

            if (user.password !== passwordVal) {
                showToast("Invalid password",'error');
                return;
            }

            // ✅ Create session
            const session = {
                user,
                token: "mock_jwt_" + user.role,
                expiresAt: Date.now() + 86400000
            };

            localStorage.setItem("routex_session", JSON.stringify(session));

            // ✅ Redirect to dashboard
            window.location.href = "dashboard.html";
        });

        // ============================ 
// QUICK LOGIN BUTTONS (FIXED) 
// ============================

const quickBtns = document.querySelectorAll(".quick-login-btn");
quickBtns.forEach(btn => {
    btn.addEventListener("click", () => {

        const email = btn.getAttribute("data-email");

        // ✅ Fill ONLY email
        emailInput.value = email;

        // ✅ Clear password so user enters manually
        passwordInput.value = "";

        // UI highlight logic (same as your code)
        quickBtns.forEach(b => {
            b.classList.remove(
                "ring-2",
                "ring-ring",
                "ring-offset-2",
                "ring-offset-background",
                "bg-primary",
                "text-primary-foreground"
            );
            b.classList.add("bg-transparent");
        });

        btn.classList.add(
            "ring-2",
            "ring-ring",
            "ring-offset-2",
            "ring-offset-background",
            "bg-primary",
            "text-primary-foreground"
        );

        btn.classList.remove("bg-transparent");
    });
});
    }

});

// Show/Hide Password Toggle for Login
document.addEventListener('DOMContentLoaded', () => {
    const togglePassword = document.getElementById('toggle-password');
    const passwordInput = document.getElementById('password');
    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            if (type === 'text') {
                togglePassword.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye-off"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';
            } else {
                togglePassword.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
            }
        });
    }
});
