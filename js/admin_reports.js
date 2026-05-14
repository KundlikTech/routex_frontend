// admin_reports.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    let statusChartInstance = null;
    let amountChartInstance = null;

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
    }

    function renderReports() {
        const summary = window.Store.reportSummary();
        const claims = window.Store.listClaims();

        document.getElementById('stat-total-claims').textContent = summary.count;
        document.getElementById('stat-total-amount').textContent = formatCurrency(summary.totalAmount);
        document.getElementById('stat-approved-amount').textContent = formatCurrency(summary.approvedAmount);

        // Define status colors matching claim_detail
        const statusColors = {
            "Approved": "#22c55e",
            "Rejected": "#ef4444",
            "Duplicate": "#f97316",
            "Supervisor Review": "#facc15",
            "MAC Review": "#fb923c",
            "Finance Review": "#3b82f6",
            "Draft": "#6b7280",
            "Paid": "#059669"
        };

        const defaultColor = "#cbd5e1";

        // Chart 1: Claims by Status (Doughnut)
        const statusLabels = Object.keys(summary.byStatus);
        const statusData = Object.values(summary.byStatus);
        const statusBgColors = statusLabels.map(l => statusColors[l] || defaultColor);

        const statusCtx = document.getElementById('statusChart');
        if (statusCtx) {
            if (statusChartInstance) {
                statusChartInstance.data.labels = statusLabels;
                statusChartInstance.data.datasets[0].data = statusData;
                statusChartInstance.data.datasets[0].backgroundColor = statusBgColors;
                statusChartInstance.update();
            } else {
                statusChartInstance = new Chart(statusCtx, {
                    type: 'doughnut',
                    data: {
                        labels: statusLabels,
                        datasets: [{
                            data: statusData,
                            backgroundColor: statusBgColors,
                            borderWidth: 0
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                position: 'right',
                                labels: { font: { family: 'Inter', size: 12 } }
                            },
                            title: {
                                display: true,
                                text: 'Claims by Status',
                                font: { family: 'Inter', size: 16, weight: 'bold' }
                            }
                        }
                    }
                });
            }
        }

        // Chart 2: Amount by Mode of Transport (Bar)
        const amountByMode = {};
        claims.forEach(c => {
            if (!amountByMode[c.mode]) amountByMode[c.mode] = 0;
            amountByMode[c.mode] += c.amount;
        });

        const modeLabels = Object.keys(amountByMode);
        const modeData = Object.values(amountByMode);

        const amountCtx = document.getElementById('amountChart');
        if (amountCtx) {
            if (amountChartInstance) {
                amountChartInstance.data.labels = modeLabels;
                amountChartInstance.data.datasets[0].data = modeData;
                amountChartInstance.update();
            } else {
                amountChartInstance = new Chart(amountCtx, {
                    type: 'bar',
                    data: {
                        labels: modeLabels,
                        datasets: [{
                            label: 'Amount (₹)',
                            data: modeData,
                            backgroundColor: '#3b82f6',
                            borderRadius: 4
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { display: false },
                            title: {
                                display: true,
                                text: 'Amount by Transport Mode',
                                font: { family: 'Inter', size: 16, weight: 'bold' }
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                ticks: { font: { family: 'Inter' } }
                            },
                            x: {
                                ticks: { font: { family: 'Inter' } }
                            }
                        }
                    }
                });
            }
        }

        const exportBtn = document.getElementById('export-csv-btn');
        if (exportBtn) {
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
    }

    Chart.defaults.font.family = 'Inter, sans-serif';
    renderReports();

    window.addEventListener('routex:store', (e) => {
        if (e.detail === 'routex_claims') {
            renderReports();
        }
    });
});