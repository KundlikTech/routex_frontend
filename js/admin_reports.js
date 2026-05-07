// admin_reports.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
    }

    function renderReports() {
        const summary = window.Store.reportSummary();
        const claims = window.Store.listClaims();

        document.getElementById('stat-total-claims').textContent = summary.count;
        document.getElementById('stat-total-amount').textContent = formatCurrency(summary.totalAmount);
        document.getElementById('stat-approved-amount').textContent = formatCurrency(summary.approvedAmount);

        const barsContainer = document.getElementById('status-bars-container');
        const max = Math.max(1, ...Object.values(summary.byStatus));

        barsContainer.innerHTML = Object.entries(summary.byStatus).map(([k, v]) => `
            <div>
                <div class="flex items-center justify-between text-sm mb-1">
                    <span>${k}</span><span class="font-medium">${v}</span>
                </div>
                <div class="h-2 rounded-full bg-muted overflow-hidden">
                    <div class="h-full bg-gradient-primary" style="width: ${(v / max) * 100}%"></div>
                </div>
            </div>
        `).join('');

        const exportBtn = document.getElementById('export-csv-btn');
        // clone to remove existing event listeners if renderReports is called multiple times
        const newBtn = exportBtn.cloneNode(true);
        exportBtn.parentNode.replaceChild(newBtn, exportBtn);
        
        newBtn.addEventListener('click', () => {
            const headers = ["id", "employee", "date", "from", "to", "mode", "bill", "amount", "status", "submittedAt"];
            const rows = claims.map(c => [c.id, c.employeeName, c.date, c.fromLocation, c.toLocation, c.mode, c.billNumber, c.amount, c.status, c.submittedAt]);
            const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
            
            const blob = new Blob([csv], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; 
            a.download = `routex-claims-${Date.now()}.csv`; 
            a.click();
            URL.revokeObjectURL(url);
        });
    }

    renderReports();

    window.addEventListener('routex:store', (e) => {
        if (e.detail === 'routex_claims') {
            renderReports();
        }
    });
});
