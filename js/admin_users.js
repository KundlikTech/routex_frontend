// admin_users.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Auth === 'undefined' || typeof window.Store === 'undefined') return;

    const tbody = document.getElementById('users-table-body');
    const modal = document.getElementById('user-modal');
    
    // form inputs
    const fId = document.getElementById('f-id');
    const fName = document.getElementById('f-name');
    const fEmail = document.getElementById('f-email');
    const fEmpId = document.getElementById('f-empid');
    const fDept = document.getElementById('f-dept');
    const fRole = document.getElementById('f-role');
    const fPassword = document.getElementById('f-password');
    const fPwLabel = document.getElementById('f-pw-label');
    const modalTitle = document.getElementById('modal-title');

    function renderUsers() {
        const users = window.Auth.listUsers();
        
        const ROLES = {
            "employee": "Employee",
            "supervisor": "Supervisor",
            "mac_approver": "MAC Approver",
            "finance_approver": "Finance",
            "admin": "Admin"
        };

        if (users.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-muted-foreground">No users found.</td></tr>`;
            return;
        }

        tbody.innerHTML = users.map(u => `
            <tr class="border-b transition-colors hover:bg-muted/50">
                <td class="p-4 align-middle font-medium">${u.name}</td>
                <td class="p-4 align-middle">${u.email}</td>
                <td class="p-4 align-middle">${u.empId}</td>
                <td class="p-4 align-middle">${ROLES[u.role] || u.role}</td>
                <td class="p-4 align-middle">${u.department}</td>
                <td class="p-4 align-middle text-right">
                    <button class="btn-edit inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground h-8 w-8" data-id="${u.id}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-pencil pointer-events-none"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                    </button>
                    <button class="btn-del inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground h-8 w-8" data-id="${u.id}" data-email="${u.email}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-trash-2 text-destructive pointer-events-none"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                    </button>
                </td>
            </tr>
        `).join('');

        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                const u = window.Auth.listUsers().find(x => x.id === id);
                if (u) openModal(u);
            });
        });

        document.querySelectorAll('.btn-del').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                const email = e.target.getAttribute('data-email');
                if (confirm(`Delete user ${email}?`)) {
                    window.Auth.deleteUser(id);
                    renderUsers();
                }
            });
        });
    }

    function openModal(user = null) {
        if (user) {
            modalTitle.textContent = "Edit User";
            fId.value = user.id;
            fName.value = user.name;
            fEmail.value = user.email;
            fEmpId.value = user.empId;
            fDept.value = user.department;
            fRole.value = user.role;
            fPassword.value = '';
            fPwLabel.textContent = "New password (optional)";
            fPassword.required = false;
        } else {
            modalTitle.textContent = "Add User";
            fId.value = `u${Date.now()}`;
            fName.value = '';
            fEmail.value = '';
            fEmpId.value = '';
            fDept.value = '';
            fRole.value = 'employee';
            fPassword.value = 'password';
            fPwLabel.textContent = "Password";
            fPassword.required = true;
        }
        modal.classList.remove('hidden');
    }

    function closeModal() {
        modal.classList.add('hidden');
    }

    document.getElementById('add-user-btn').addEventListener('click', () => openModal());
    document.getElementById('modal-cancel').addEventListener('click', closeModal);

    document.getElementById('modal-save').addEventListener('click', () => {
        if (!fName.value || !fEmail.value || !fEmpId.value || !fDept.value) {
            alert('Please fill out all required fields.');
            return;
        }
        
        const user = {
            id: fId.value,
            name: fName.value,
            email: fEmail.value,
            empId: fEmpId.value,
            department: fDept.value,
            role: fRole.value
        };
        if (fPassword.value) {
            user.password = fPassword.value;
        }

        window.Auth.upsertUser(user);
        closeModal();
        renderUsers();
    });

    renderUsers();
});
