// claims_new.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const sessionRaw = localStorage.getItem('routex_session');
    if (!sessionRaw) return;
    const session = JSON.parse(sessionRaw);

    const form = document.getElementById('new-claim-form');
    const dateInput = document.getElementById('date');
    const modeInput = document.getElementById('mode');
    const fromInput = document.getElementById('from');
    const toInput = document.getElementById('to');
    const billInput = document.getElementById('bill');
    const amountInput = document.getElementById('amount');
    const purposeInput = document.getElementById('purpose');
    const filesInput = document.getElementById('files');
    const submitBtn = document.getElementById('submit-btn');

    // Attachments
    let attachments = [];
    const attachmentsList = document.getElementById('attachments-list');

    function renderAttachments() {
        if (attachments.length === 0) {
            attachmentsList.classList.add('hidden');
            return;
        }
        attachmentsList.classList.remove('hidden');
        attachmentsList.innerHTML = attachments.map((a, i) => `
            <li class="flex items-center justify-between rounded-md border bg-card px-3 py-2 text-sm">
                <span class="truncate">${a.name} <span class="text-muted-foreground">(${Math.round(a.size / 1024)} KB)</span></span>
                <button type="button" class="remove-file-btn inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground h-8 w-8" data-index="${i}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                </button>
            </li>
        `).join('');

        document.querySelectorAll('.remove-file-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.currentTarget.getAttribute('data-index'));
                attachments.splice(idx, 1);
                renderAttachments();
            });
        });
    }

    filesInput.addEventListener('change', async (e) => {
        const files = e.target.files;
        if (!files) return;
        const allowed = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
        
        for (const f of Array.from(files)) {
            if (!allowed.includes(f.type)) {
                showToast(`Unsupported file ${f.name}. Must be PDF or JPG/PNG.`, 'error');
                continue;
            }
            if (f.size > 5 * 1024 * 1024) {
                showToast(`File too large: ${f.name} exceeds 5 MB.`, 'error');
                continue;
            }
            
            const dataUrl = await new Promise((res) => {
                const r = new FileReader();
                r.onload = () => res(r.result);
                r.readAsDataURL(f);
            });
            attachments.push({ name: f.name, type: f.type, size: f.size, dataUrl });
        }
        renderAttachments();
    });

    // Duplicate Check
    const dupAlert = document.getElementById('dup-alert');
    const dupTitle = document.getElementById('dup-title');
    const dupDesc = document.getElementById('dup-desc');
    const dupIconWarn = document.getElementById('dup-icon-warn');
    const dupIconOk = document.getElementById('dup-icon-ok');

    let debounceTimer;

    function checkDup() {
        const date = dateInput.value;
        const amount = Number(amountInput.value);
        const billNumber = billInput.value;

        if (!date || !amount || (!billNumber && !amount)) {
            dupAlert.classList.add('hidden');
            return;
        }

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            const r = window.Store.checkDuplicate({
                employeeId: session.user.id,
                date,
                amount,
                billNumber
            });

            dupAlert.classList.remove('hidden');
            if (r.isDuplicate) {
                dupAlert.classList.add('text-destructive', 'border-destructive/50');
                dupAlert.classList.remove('border-success/40', 'bg-success/10');
                dupIconWarn.classList.remove('hidden');
                dupIconOk.classList.add('hidden');
                dupTitle.textContent = "Possible duplicate detected";
                dupDesc.textContent = r.reason;
            } else {
                dupAlert.classList.remove('text-destructive', 'border-destructive/50');
                dupAlert.classList.add('border-success/40', 'bg-success/10');
                dupIconWarn.classList.add('hidden');
                dupIconOk.classList.remove('hidden');
                dupTitle.textContent = "No duplicates found";
                dupDesc.textContent = "Looks unique. You can submit safely.";
            }
        }, 350);
    }

    dateInput.addEventListener('input', checkDup);
    amountInput.addEventListener('input', checkDup);
    billInput.addEventListener('input', checkDup);

    // Form Submit
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Basic validation
        let valid = true;
        if (attachments.length === 0) {
            showToast('Please attach a PDF or image of your bill.', 'error');
            valid = false;
        }

        if (!valid) return;

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-loader-2 mr-2 animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Submitting...';

        // Simulate network
        await new Promise(r => setTimeout(r, 400));

        const claim = window.Store.createClaim({
            employeeId: session.user.id,
            employeeName: session.user.name,
            date: dateInput.value,
            fromLocation: fromInput.value,
            toLocation: toInput.value,
            billNumber: billInput.value,
            amount: Number(amountInput.value),
            mode: modeInput.value,
            purpose: purposeInput.value,
            attachments
        });

        showToast(`Claim submitted! Reference: ${claim.id}`, 'success');
        window.location.href = `claim_detail.html?id=${claim.id}`;
    });
});
