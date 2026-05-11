// admin_sla.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    let rules = window.Store.getSlaRules();
    const container = document.getElementById('sla-container');
    const saveBtn = document.getElementById('save-sla-btn');

    const ROLES = {
        "supervisor": "Supervisor",
        "mac_approver": "MAC Approver",
        "finance_approver": "Finance",
        "admin": "Admin"
    };

    function renderRules() {
        container.innerHTML = rules.map((r, i) => `
            <div class="rounded-xl border bg-card text-card-foreground shadow-sm">
                <div class="flex flex-col space-y-1.5 p-6">
                    <h3 class="font-semibold leading-none tracking-tight text-base">${r.stage}</h3>
                </div>
                <div class="p-6 pt-0 grid sm:grid-cols-3 gap-4">
                    <div class="space-y-1.5">
                        <label class="text-sm font-medium leading-none">SLA (hours)</label>
                        <input type="number" min="1" value="${r.hours}" data-index="${i}" data-field="hours" class="sla-input flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                    </div>
                    <div class="space-y-1.5">
                        <label class="text-sm font-medium leading-none">Reminder at (hours)</label>
                        <input type="number" min="1" value="${r.reminderHours}" data-index="${i}" data-field="reminderHours" class="sla-input flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                    </div>
                    <div class="space-y-1.5">
                        <label class="text-sm font-medium leading-none">Escalate to</label>
                        <select data-index="${i}" data-field="escalateTo" class="sla-select flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                            ${Object.entries(ROLES).map(([val, label]) => `<option value="${val}" ${r.escalateTo === val ? 'selected' : ''}>${label}</option>`).join('')}
                        </select>
                    </div>
                </div>
            </div>
        `).join('');

        document.querySelectorAll('.sla-input, .sla-select').forEach(el => {
            el.addEventListener('change', (e) => {
                const index = parseInt(e.target.getAttribute('data-index'));
                const field = e.target.getAttribute('data-field');
                let value = e.target.value;
                if (field === 'hours' || field === 'reminderHours') value = Number(value);
                rules[index][field] = value;
            });
        });
    }

    saveBtn.addEventListener('click', () => {
        window.Store.saveSlaRules(rules);
        showToast('SLA rules saved successfully', 'success');
    });

    renderRules();
});
