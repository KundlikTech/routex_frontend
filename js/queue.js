// queue.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const sessionRaw = localStorage.getItem('routex_session');
    if (!sessionRaw) return;
    const session = JSON.parse(sessionRaw);

    const tbody = document.getElementById('queue-table-body');

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
    }

    let currentQuery = '';

    const searchInput = document.getElementById('queue-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentQuery = e.target.value.toLowerCase();
            renderQueue();
        });
    }

    function renderQueue() {
        let queue = window.Store.queueForRole(session.user.role);

        if (currentQuery) {
            queue = queue.filter(c => 
                c.id.toLowerCase().includes(currentQuery) ||
                c.employeeName.toLowerCase().includes(currentQuery) ||
                (c.swon && c.swon.toLowerCase().includes(currentQuery)) ||
                c.date.includes(currentQuery)
            );
        }

        if (queue.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center py-10 text-muted-foreground">No claims in your queue.</td></tr>`;
            return;
        }

        tbody.innerHTML = queue.map(c => {
            const isBreached = new Date(c.slaDueAt).getTime() < Date.now();
            return `
                <tr class="border-b transition-colors hover:bg-muted/50 cursor-pointer" onclick="window.location.href='claim_detail.html?id=${c.id}'">
                    <td class="p-4 align-middle font-mono text-xs">${c.id}</td>
                    <td class="p-4 align-middle">
                        <div class="font-medium">${c.employeeName}</div>
                        ${c.duplicateFlag ? `<div class="text-[10px] text-destructive flex items-center mt-1"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-alert-triangle mr-1"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg> Duplicate Flag</div>` : ''}
                    </td>
                    <td class="p-4 align-middle text-muted-foreground">${c.swon || 'SWON-1249'}</td>
                    <td class="p-4 align-middle">${c.date}</td>
                    <td class="p-4 align-middle text-right font-medium">${formatCurrency(c.amount)}</td>
                    <td class="p-4 align-middle">
                        <div class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${isBreached ? 'border-destructive/50 text-destructive bg-destructive/10' : 'border-primary/50 text-primary'}">
                            ${isBreached ? 'Breached' : new Date(c.slaDueAt).toLocaleString()}
                        </div>
                    </td>
                    <td class="p-4 align-middle text-right">
                        <button class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 hover:bg-accent hover:text-accent-foreground h-8 px-3">
                            Review
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderQueue();

    window.addEventListener('routex:store', (e) => {
        if (e.detail === 'routex_claims') {
            renderQueue();
        }
    });
});
