// claims.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const sessionRaw = localStorage.getItem('routex_session');
    if (!sessionRaw) return;
    const session = JSON.parse(sessionRaw);

    const qInput = document.getElementById('filter-q');
    const statusSelect = document.getElementById('filter-status');
    const fromInput = document.getElementById('filter-from');
    const toInput = document.getElementById('filter-to');
    const tbody = document.getElementById('claims-table-body');

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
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

    function renderTable() {
        const q = qInput.value.toLowerCase();
        const status = statusSelect.value;
        const from = fromInput.value;
        const to = toInput.value;

        let allClaims = window.Store.listClaims();
        let myClaims = allClaims.filter(c => c.employeeId === session.user.id);

        let filtered = myClaims.filter(c => {
            if (status !== "All" && c.status !== status) return false;
            if (q && ![c.id, c.billNumber, c.fromLocation, c.toLocation, c.purpose].join(" ").toLowerCase().includes(q)) return false;
            if (from && c.date < from) return false;
            if (to && c.date > to) return false;
            return true;
        });

        // Simplified Pagination: just render all for now, or slice top 50
        filtered = filtered.slice(0, 50);

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-muted-foreground">No claims match your filters.</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(c => `
            <tr class="border-b transition-colors hover:bg-muted/50 cursor-pointer" onclick="window.location.href='claim_detail.html?id=${c.id}'">
                <td class="p-4 align-middle font-mono text-xs">${c.id}</td>
                <td class="p-4 align-middle">${c.date}</td>
                <td class="p-4 align-middle max-w-[260px] truncate">${c.fromLocation} → ${c.toLocation}</td>
                <td class="p-4 align-middle">${c.mode}</td>
                <td class="p-4 align-middle text-right font-medium">${formatCurrency(c.amount)}</td>
                <td class="p-4 align-middle">
                    <div class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow ${getStatusColor(c.status)}">
                        ${c.status}
                    </div>
                </td>
            </tr>
        `).join('');
    }

    qInput.addEventListener('input', renderTable);
    statusSelect.addEventListener('change', renderTable);
    fromInput.addEventListener('input', renderTable);
    toInput.addEventListener('input', renderTable);

    window.addEventListener('routex:store', (e) => {
        if (e.detail === 'routex_claims') {
            renderTable();
        }
    });

    renderTable();
});
