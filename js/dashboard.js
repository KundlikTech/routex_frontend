// dashboard.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') {
        console.error("store.js must be loaded before dashboard.js");
        return;
    }

    const sessionRaw = localStorage.getItem('routex_session');
    if (!sessionRaw) return;
    const session = JSON.parse(sessionRaw);
    const role = session.user.role;

    const isEmployee = role === "employee";
    const isApprover = role === "supervisor" || role === "mac_approver" || role === "finance_approver";
    const isAdmin = role === "admin";

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
    }

    function formatDate(isoString) {
        const date = new Date(isoString);
        return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    }

    function getStatusColor(status) {
        switch (status) {
            case "Approved":
            case "Paid": return "bg-success text-success-foreground border-transparent";
            case "Rejected": return "bg-destructive text-destructive-foreground border-transparent";
            case "Draft": return "bg-secondary text-secondary-foreground border-transparent";
            default: return "bg-warning text-warning-foreground border-transparent";
        }
    }

    // Determine what to show
    const submitBtn = document.getElementById('submit-claim-btn');
    if (submitBtn && !isEmployee) {
        submitBtn.style.display = 'none';
    }

    function renderDashboard() {
        const allClaims = window.Store.listClaims();
        const myClaims = allClaims.filter(c => c.employeeId === session.user.id);
        const queue = window.Store.queueForRole(role);
        const summary = window.Store.reportSummary();

        // 1. Render Stats Container
        const statsContainer = document.getElementById('stats-container');
        let statsHtml = '';

        const iconClasses = "h-5 w-5";
        const kpiCard = (icon, label, value) => `
            <div class="rounded-xl border bg-card text-card-foreground shadow-sm">
                <div class="p-5 flex items-center gap-4">
                    <div class="h-11 w-11 rounded-md bg-primary text-primary-foreground grid place-items-center shadow-sm">
                        ${icon}
                    </div>
                    <div>
                        <div class="text-xs text-muted-foreground">${label}</div>
                        <div class="text-xl font-bold">${value}</div>
                    </div>
                </div>
            </div>
        `;

        const InboxIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${iconClasses}"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`;
        const ClockIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${iconClasses}"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
        const WalletIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${iconClasses}"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>`;
        const ShieldIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${iconClasses}"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`;

        if (isEmployee) {
            const inProgress = myClaims.filter(c => !["Approved","Rejected","Paid"].includes(c.status)).length;
            const approved = myClaims.filter(c => c.status === "Approved" || c.status === "Paid");
            const approvedAmount = approved.reduce((s, c) => s + c.amount, 0);

            statsHtml += kpiCard(InboxIcon, "Total claims", myClaims.length);
            statsHtml += kpiCard(ClockIcon, "In progress", inProgress);
            statsHtml += kpiCard(ShieldIcon, "Approved", approved.length);
            statsHtml += kpiCard(WalletIcon, "Approved ₹", formatCurrency(approvedAmount));
        } else if (isApprover) {
            const overdue = queue.filter(c => new Date(c.slaDueAt).getTime() < Date.now()).length;
            const queueAmount = queue.reduce((s, c) => s + c.amount, 0);

            statsHtml += kpiCard(InboxIcon, "In your queue", queue.length);
            statsHtml += kpiCard(ClockIcon, "Overdue", overdue);
            statsHtml += kpiCard(WalletIcon, "Queue ₹", formatCurrency(queueAmount));
            statsHtml += kpiCard(ShieldIcon, "Total processed", summary.approvedCount);
        } else if (isAdmin) {
            const pending = Object.entries(summary.byStatus).filter(([k]) => !["Approved","Rejected","Paid"].includes(k)).reduce((s, [, n]) => s + n, 0);

            statsHtml += kpiCard(InboxIcon, "All claims", summary.count);
            statsHtml += kpiCard(ShieldIcon, "Approved", summary.approvedCount);
            statsHtml += kpiCard(WalletIcon, "Approved ₹", formatCurrency(summary.approvedAmount));
            statsHtml += kpiCard(ClockIcon, "Pending", pending);
        }

        if (statsContainer) statsContainer.innerHTML = statsHtml;

        // 2. Render Recent Claims Table
        const recentClaimsTitle = document.getElementById('recent-claims-title');
        const recentClaimsLink = document.getElementById('recent-claims-link');
        const recentClaimsHead = document.getElementById('recent-claims-head');
        const recentClaimsBody = document.getElementById('recent-claims-body');

        if (recentClaimsTitle && recentClaimsBody) {
            recentClaimsTitle.textContent = isApprover ? "Top of your queue" : isAdmin ? "Latest activity" : "Recent claims";
            
            if (recentClaimsLink) {
                recentClaimsLink.href = isApprover ? "queue.html" : isAdmin ? "admin_audit.html" : "claims.html";
            }

            let displayClaims = isApprover ? queue : isAdmin ? allClaims : myClaims;
            // Sort by latest for admin and employee, queue is already sorted by SLA
            if (!isApprover) {
                displayClaims = [...displayClaims].sort((a, b) => new Date(b.submittedAt || b.date) - new Date(a.submittedAt || a.date));
            }
            displayClaims = displayClaims.slice(0, 6);

            if (isEmployee) {
                recentClaimsHead.innerHTML = `
                    <tr class="border-b transition-colors hover:bg-muted/50">
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Date</th>
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Type</th>
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Amount</th>
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                        <th class="h-12 px-4 align-middle font-medium text-muted-foreground text-right">Actions</th>
                    </tr>
                `;
                if (displayClaims.length === 0) {
                    recentClaimsBody.innerHTML = `<tr><td colspan="5" class="p-10 text-center text-muted-foreground text-sm">Nothing here yet.</td></tr>`;
                } else {
                    recentClaimsBody.innerHTML = displayClaims.map(c => `
                        <tr class="border-b transition-colors hover:bg-muted/50 cursor-pointer" onclick="window.location.href='claim_detail.html?id=${c.id}'">
                            <td class="p-4 align-middle font-medium">${formatDate(c.date)}</td>
                            <td class="p-4 align-middle">${c.purpose || c.mode}</td>
                            <td class="p-4 align-middle font-medium">${formatCurrency(c.amount)}</td>
                            <td class="p-4 align-middle">
                                <div class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow ${getStatusColor(c.status)}">
                                    ${c.status}
                                </div>
                            </td>
                            <td class="p-4 align-middle text-right">
                                <a href="claim_detail.html?id=${c.id}" class="inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground h-8 w-8">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-external-link"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
                                </a>
                            </td>
                        </tr>
                    `).join('');
                }
            } else {
                recentClaimsHead.innerHTML = `
                    <tr class="border-b transition-colors hover:bg-muted/50">
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">ID</th>
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Employee</th>
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Route</th>
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Amount</th>
                        <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                        ${isApprover ? `<th class="h-12 px-4 text-right align-middle font-medium text-muted-foreground">SLA</th>` : ''}
                    </tr>
                `;
                if (displayClaims.length === 0) {
                    recentClaimsBody.innerHTML = `<tr><td colspan="${isApprover ? 6 : 5}" class="p-10 text-center text-muted-foreground text-sm">Nothing here yet.</td></tr>`;
                } else {
                    recentClaimsBody.innerHTML = displayClaims.map(c => {
                        const isBreached = c.slaDueAt && new Date(c.slaDueAt).getTime() < Date.now();
                        return `
                        <tr class="border-b transition-colors hover:bg-muted/50 cursor-pointer" onclick="window.location.href='claim_detail.html?id=${c.id}'">
                            <td class="p-4 align-middle font-mono text-xs">${c.id}</td>
                            <td class="p-4 align-middle text-sm truncate max-w-[150px]">${c.employeeName}</td>
                            <td class="p-4 align-middle text-sm text-muted-foreground truncate max-w-[200px]">${c.fromLocation} → ${c.toLocation}</td>
                            <td class="p-4 align-middle font-medium">${formatCurrency(c.amount)}</td>
                            <td class="p-4 align-middle">
                                <div class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow ${getStatusColor(c.status)}">
                                    ${c.status}
                                </div>
                            </td>
                            ${isApprover ? `
                                <td class="p-4 align-middle text-right">
                                    <span class="text-xs ${isBreached ? 'text-destructive font-bold' : 'text-muted-foreground'}">
                                        ${isBreached ? 'Breached' : formatDate(c.slaDueAt)}
                                    </span>
                                </td>
                            ` : ''}
                        </tr>
                    `}).join('');
                }
            }
        }
    }

    // Initial render
    renderDashboard();

    // Listen to changes from other tabs or actions
    window.addEventListener('routex:store', (e) => {
        if (e.detail === 'routex_claims') {
            renderDashboard();
        }
    });
});
