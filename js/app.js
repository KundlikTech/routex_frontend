document.addEventListener('DOMContentLoaded', () => {
    // Kundlik add ************************************************************
    // Toast Notification System
    window.showToast = function(message, type = 'info') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'fixed bottom-4 right-4 z-50 flex flex-col gap-2';
            document.body.appendChild(container);
        }
        
        const toast = document.createElement('div');
        // Define colors based on type
        const bgClass = type === 'error' ? 'bg-red-500 text-white border-red-600' : 
                        type === 'success' ? 'bg-green-500 text-white border-green-600' : 
                        type === 'warning' ? 'bg-orange-500 text-white border-orange-600' :
                        'bg-blue-500 text-white border-blue-600'; // info
        
        toast.className = `px-4 py-3 rounded-lg shadow-lg border transition-all duration-300 transform translate-y-4 opacity-0 flex items-center gap-3 ${bgClass}`;
        
        const icon = type === 'error' ? `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>` : 
                     type === 'success' ? `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>` : 
                     type === 'warning' ? `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>` :
                     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
                     
        toast.innerHTML = `${icon} <span class="text-sm font-medium">${message}</span>`;
        container.appendChild(toast);
        
        // Animate in
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                toast.classList.remove('translate-y-4', 'opacity-0');
            });
        });
        
        // Remove after 3s
        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-y-2');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };

    // Global Confirmation Modal
    window.showConfirmModal = function(title, message, onConfirm) {
        let modal = document.getElementById('global-confirm-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'global-confirm-modal';
            modal.className = 'fixed inset-0 z-[100] hidden bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 transition-opacity opacity-0 duration-200';
            modal.innerHTML = `
                <div class="fixed left-[50%] top-[50%] z-50 grid w-full max-w-md translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg sm:rounded-lg transition-all duration-200 scale-95 opacity-0" id="global-confirm-content">
                    <div class="flex flex-col space-y-1.5 text-center sm:text-left">
                        <h2 class="text-lg font-semibold leading-none tracking-tight" id="confirm-title"></h2>
                        <p class="text-sm text-muted-foreground mt-2" id="confirm-message"></p>
                    </div>
                    <div class="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-4">
                        <button type="button" id="confirm-cancel-btn" class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground border border-input bg-background h-10 px-4 py-2 mt-2 sm:mt-0">Cancel</button>
                        <button type="button" id="confirm-action-btn" class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">Confirm</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-message').textContent = message;

        const cancelBtn = document.getElementById('confirm-cancel-btn');
        const actionBtn = document.getElementById('confirm-action-btn');
        const content = document.getElementById('global-confirm-content');

        // Cleanup old listeners
        const newCancelBtn = cancelBtn.cloneNode(true);
        const newActionBtn = actionBtn.cloneNode(true);
        cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
        actionBtn.parentNode.replaceChild(newActionBtn, actionBtn);

        function closeModal() {
            modal.classList.remove('opacity-100');
            modal.classList.add('opacity-0');
            content.classList.remove('scale-100', 'opacity-100');
            content.classList.add('scale-95', 'opacity-0');
            setTimeout(() => {
                modal.classList.add('hidden');
            }, 200);
        }

        newCancelBtn.addEventListener('click', closeModal);
        newActionBtn.addEventListener('click', () => {
            closeModal();
            if (onConfirm) onConfirm();
        });

        // Show modal
        modal.classList.remove('hidden');
        // Trigger reflow
        void modal.offsetWidth;
        modal.classList.remove('opacity-0');
        modal.classList.add('opacity-100');
        content.classList.remove('scale-95', 'opacity-0');
        content.classList.add('scale-100', 'opacity-100');
    };
    // ************************************************************
    // Theme Management


    const themeToggleBtn = document.getElementById('theme-toggle');
    const htmlElement = document.documentElement;

    function getInitialTheme() {
        const storedTheme = localStorage.getItem('theme');
        if (storedTheme) {
            return storedTheme;
        }
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function applyTheme(theme) {
        if (theme === 'dark') {
            htmlElement.classList.add('dark');
        } else {
            htmlElement.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
        updateThemeIcon(theme);
    }

    function updateThemeIcon(theme) {
        if (!themeToggleBtn) return;
        const icon = themeToggleBtn.querySelector('i') || themeToggleBtn;
        if (theme === 'dark') {
            // using lucide icons via unpkg or just changing inner text as fallback
            themeToggleBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
        } else {
            themeToggleBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
        }
    }

    // Initialize Theme
    let currentTheme = getInitialTheme();
    applyTheme(currentTheme);

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
            applyTheme(currentTheme);
        });
    }

 

    // Dynamic Sidebar Navigation based on Role
    function renderSidebar() {
        const sessionRaw = localStorage.getItem('routex_session');
        if (!sessionRaw) return;
        const session = JSON.parse(sessionRaw);
        const role = session.user.role;

        const navs = document.querySelectorAll('aside nav');
        if (!navs.length) return;

        const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';

        const NAV_ITEMS = [
            { to: "dashboard.html", label: "Dashboard", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-home h-4 w-4"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`, roles: ["employee", "supervisor", "mac_approver", "finance_approver", "admin"] },
            { to: "claims_new.html", label: "New Claim", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-plus-circle h-4 w-4"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>`, roles: ["employee"] },
            { to: "claims.html", label: "My Claims", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-file-text h-4 w-4"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>`, roles: ["employee"] },
            { to: "queue.html", label: "Approval Queue", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-inbox h-4 w-4"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`, roles: ["supervisor", "mac_approver", "finance_approver"] },
            { to: "admin_users.html", label: "Users & Roles", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-users h-4 w-4"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`, roles: ["admin"] },
            { to: "admin_duplicates.html", label: "Duplicate Logs", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-shield-alert h-4 w-4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m12 8v4"/><path d="M12 16h.01"/></svg>`, roles: ["admin"] },
            { to: "admin_audit.html", label: "Audit Trail", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-scroll-text h-4 w-4"><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/></svg>`, roles: ["admin"] },
            { to: "admin_reports.html", label: "Reports", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-bar-chart-3 h-4 w-4"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`, roles: ["admin", "finance_approver"] },
            { to: "admin_sla.html", label: "SLA Rules", icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-timer h-4 w-4"><line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/></svg>`, roles: ["admin"] }
        ];

        const allowedItems = NAV_ITEMS.filter(item => item.roles.includes(role));

        navs.forEach(nav => {
            nav.innerHTML = allowedItems.map(item => {
                const isActive = currentPage === item.to || (currentPage === '' && item.to === 'dashboard.html');
                const activeClass = isActive
  ? "bg-white text-blue-700 font-semibold shadow-sm"
  : "text-white/90 hover:bg-white/15 hover:text-white";
                return `
                    <a href="${item.to}" class="flex items-center gap-3 rounded-lg px-2 py-2 transition-all duration-200 mt-1 ${activeClass}" title="${item.label}">
                        ${item.icon}
                        <span class="sidebar-label whitespace-nowrap overflow-hidden transition-all duration-200">${item.label}</span>
                    </a>
                `;
            }).join('');
        });
    }

    renderSidebar();

    // Sidebar Toggle Logic
    function initSidebarToggle() {
        const header = document.querySelector('header');
        const aside = document.querySelector('aside');
        
        if (header && aside) {
            const toggleBtn = document.createElement('button');
            toggleBtn.className = 'inline-flex h-10 w-10 mr-2 items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground';
            function updateIcon() {
                const isCollapsed = document.documentElement.classList.contains('sidebar-is-collapsed');
                if (isCollapsed) {
                    toggleBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevrons-right"><path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/></svg>`;
                } else {
                    toggleBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevrons-left"><path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/></svg>`;
                }
            }

            // Insert toggle button at the start of the header
            header.insertBefore(toggleBtn, header.firstChild);

            toggleBtn.addEventListener('click', () => {
                const htmlEl = document.documentElement;
                htmlEl.classList.toggle('sidebar-is-collapsed');
                aside.classList.toggle('sidebar-collapsed');
                // Save state
                localStorage.setItem('sidebar_collapsed', htmlEl.classList.contains('sidebar-is-collapsed'));
                updateIcon();
            });

            // Restore state (in addition to theme-init)
            if (localStorage.getItem('sidebar_collapsed') === 'true') {
                aside.classList.add('sidebar-collapsed');
            }
            updateIcon();
        }
    }
    
    initSidebarToggle();

    // Notification Bell Logic
    function initNotificationBell() {
        const userInfo = document.getElementById('header-user-info');
        if (!userInfo || !window.Store) return;

        const notifContainer = document.createElement('div');
        notifContainer.className = 'relative';
        notifContainer.innerHTML = `
            <button id="notif-btn" class="relative inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7"/>
                    <path d="M10 21a2 2 0 0 0 4 0"/>
                </svg>
                <span id="notif-count" class="hidden absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-xs text-white">0</span>
            </button>
            <div id="notif-dropdown" class="hidden absolute right-0 mt-2 w-80 rounded-md border border-input bg-background shadow-lg z-50">
                <div class="p-3 border-b flex justify-between items-center text-sm font-medium">
                    Notifications
                    <button id="notif-read-all" class="text-xs text-blue-600 hover:underline">Mark all read</button>
                </div>
                <div id="notif-list" class="max-h-60 overflow-y-auto"></div>
                <div class="p-2 border-t text-center text-sm text-muted-foreground">End of notifications</div>
            </div>
        `;

        // Insert before user info
        userInfo.parentNode.insertBefore(notifContainer, userInfo);

        const notifBtn = notifContainer.querySelector('#notif-btn');
        const notifDropdown = notifContainer.querySelector('#notif-dropdown');
        const notifList = notifContainer.querySelector('#notif-list');
        const notifCount = notifContainer.querySelector('#notif-count');
        const markAllBtn = notifContainer.querySelector('#notif-read-all');

        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notifDropdown.classList.toggle('hidden');
        });

        document.addEventListener('click', (e) => {
            if (!notifContainer.contains(e.target)) {
                notifDropdown.classList.add('hidden');
            }
        });

        markAllBtn.addEventListener('click', () => {
            if (window.Store && window.Store.markAllRead) {
                window.Store.markAllRead();
            }
        });

        function renderNotifications() {
            if (!window.Store || !window.Store.myNotifications) return;
            const notifs = window.Store.myNotifications();
            const unread = notifs.filter(n => !n.read).length;

            if (unread > 0) {
                notifCount.textContent = unread > 9 ? '9+' : unread;
                notifCount.classList.remove('hidden');
            } else {
                notifCount.classList.add('hidden');
            }

            if (notifs.length === 0) {
                notifList.innerHTML = `<div class="p-4 text-center text-sm text-muted-foreground">No notifications</div>`;
                return;
            }

            notifList.innerHTML = notifs.map(n => {
                const date = new Date(n.at).toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', month: 'short', day: 'numeric' });
                return `
                    <div class="p-3 text-sm hover:bg-accent cursor-pointer ${n.read ? 'opacity-70' : 'bg-muted/30 font-semibold'}" onclick="window.location.href='${n.link || '#'}'">
                        <div>${n.title}</div>
                        <div class="text-xs text-muted-foreground mt-1">${n.message}</div>
                        <div class="text-[10px] text-muted-foreground mt-1">${date}</div>
                    </div>
                `;
            }).join('');
        }

        renderNotifications();

        window.addEventListener('routex:store', (e) => {
            if (e.detail === 'routex_notifications') {
                renderNotifications();
            }
        });
    }

    initNotificationBell();
});