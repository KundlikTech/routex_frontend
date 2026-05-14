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

    let currentSearch = '';
    let currentRoleFilter = 'all';
    let currentDeptFilter = 'all';

    const searchInput = document.getElementById('users-search');
    const roleFilterEl = document.getElementById('role-filter');
    const deptFilterEl = document.getElementById('dept-filter');
    const roleBadgesEl = document.getElementById('role-badges');
    const showingTextEl = document.getElementById('showing-text');

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearch = e.target.value.toLowerCase();
            renderUsers();
        });
    }

    if (roleFilterEl) {
        roleFilterEl.addEventListener('change', (e) => {
            currentRoleFilter = e.target.value;
            renderUsers();
        });
    }

    if (deptFilterEl) {
        deptFilterEl.addEventListener('change', (e) => {
            currentDeptFilter = e.target.value;
            renderUsers();
        });
    }

    function renderUsers() {
        const allUsers = window.Auth.listUsers();
        
        const projects = [...new Set(allUsers.map(u => u.project).filter(Boolean))].sort();
        if (deptFilterEl && deptFilterEl.options.length - 1 !== projects.length) {
            const currentVal = deptFilterEl.value;
            deptFilterEl.innerHTML = '<option value="all">All projects</option>' + 
                projects.map(d => `<option value="${d}">${d}</option>`).join('');
            deptFilterEl.value = projects.includes(currentVal) ? currentVal : 'all';
            if (!projects.includes(currentVal)) currentDeptFilter = 'all';
        }

        let filtered = allUsers;

        if (currentRoleFilter !== 'all') {
            filtered = filtered.filter(u => u.role === currentRoleFilter);
        }

        if (currentDeptFilter !== 'all') {
            filtered = filtered.filter(u => u.project === currentDeptFilter);
        }

        if (currentSearch) {
            filtered = filtered.filter(u => 
                u.name.toLowerCase().includes(currentSearch) ||
                u.email.toLowerCase().includes(currentSearch) ||
                u.empId.toLowerCase().includes(currentSearch) ||
                (u.project && u.project.toLowerCase().includes(currentSearch))
            );
        }
        
        const ROLES = {
            "employee": "Employee",
            "supervisor": "Supervisor",
            "mac_approver": "MAC Approver",
            "finance_approver": "Finance Approver",
            "admin": "Admin"
        };

        if (roleBadgesEl) {
            const roleCounts = { all: allUsers.length };
            Object.keys(ROLES).forEach(r => {
                roleCounts[r] = allUsers.filter(u => u.role === r).length;
            });

            const renderBadge = (key, label) => `
                <div class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer select-none ${currentRoleFilter === key ? 'border-transparent bg-primary text-primary-foreground hover:bg-primary/80' : 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80'}" data-role="${key}">
                    ${label} (${roleCounts[key] || 0})
                </div>
            `;

            roleBadgesEl.innerHTML = renderBadge('all', 'All') + Object.keys(ROLES).map(r => renderBadge(r, ROLES[r])).join('');
            
            roleBadgesEl.querySelectorAll('div[data-role]').forEach(b => {
                b.addEventListener('click', (e) => {
                    currentRoleFilter = e.target.getAttribute('data-role');
                    if (roleFilterEl) roleFilterEl.value = currentRoleFilter;
                    renderUsers();
                });
            });
        }

        if (showingTextEl) {
            showingTextEl.textContent = `Showing ${filtered.length} of ${allUsers.length} users`;
        }

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-muted-foreground">No users match your filters.</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(u => `
            <tr class="border-b transition-colors hover:bg-muted/50">
                <td class="p-4 align-middle font-medium">${u.name}</td>
                <td class="p-4 align-middle">${u.email}</td>
                <td class="p-4 align-middle">${u.empId}</td>
                <td class="p-4 align-middle">${ROLES[u.role] || u.role}</td>
                <td class="p-4 align-middle">${u.project}</td>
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
                window.showConfirmModal("Delete User", `Are you sure you want to delete user ${email}?`, () => {
                    window.Auth.deleteUser(id);
                    renderUsers();
                    showToast("User deleted successfully", "success");
                });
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
            fDept.value = user.project;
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
            showToast('Please fill out all required fields.','error');
            return;
        }
        
        const user = {
            id: fId.value,
            name: fName.value,
            email: fEmail.value,
            empId: fEmpId.value,
            project: fDept.value,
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