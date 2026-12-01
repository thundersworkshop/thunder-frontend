import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getAuth, setPersistence, browserSessionPersistence, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendEmailVerification, sendPasswordResetEmail, updatePassword, updateProfile, EmailAuthProvider, reauthenticateWithCredential } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyBP8B2KiK_EWxhLrRgeC6uxy1ItYQNbGC4",
    authDomain: "thunders-workshop.firebaseapp.com",
    projectId: "thunders-workshop",
    storageBucket: "thunders-workshop.firebasestorage.app",
    messagingSenderId: "41571220343",
    appId: "1:41571220343:web:ab370784eb0bb09810ff72",
    measurementId: "G-MBLS2GL06X"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

setPersistence(auth, browserSessionPersistence);
if (sessionStorage.getItem('thunder_internal_reload') === 'true') {
    sessionStorage.removeItem('thunder_internal_reload');
} else {
    signOut(auth);
}

const API_URL = 'https://thunder-backend-esf1.onrender.com/api';

window.customAlert = function(message, type = 'info') {
    const toast = document.getElementById('custom-toast');
    const msgEl = document.getElementById('toast-message');
    if(!toast || !msgEl) return alert(`[${type.toUpperCase()}] ${message}`); 
    
    toast.className = `toast-visible toast-${type}`;
    msgEl.innerHTML = message;
    
    setTimeout(() => { toast.className = 'toast-hidden'; }, 3500);
};

window.customConfirm = function(message) {
    return new Promise((resolve) => {
        const modal = document.getElementById('custom-confirm-modal');
        const msgEl = document.getElementById('confirm-message');
        const okBtn = document.getElementById('confirm-ok-btn');
        const cancelBtn = document.getElementById('confirm-cancel-btn');
        
        if(!modal || !msgEl) return resolve(confirm(message)); 
        
        msgEl.innerHTML = message;
        modal.style.display = 'flex';
        
        const handleOk = () => { cleanup(); resolve(true); };
        const handleCancel = () => { cleanup(); resolve(false); };
        
        const cleanup = () => {
            modal.style.display = 'none';
            okBtn.removeEventListener('click', handleOk);
            cancelBtn.removeEventListener('click', handleCancel);
        };
        
        okBtn.addEventListener('click', handleOk);
        cancelBtn.addEventListener('click', handleCancel);
    });
};

window.customPrompt = function({ title = 'Rename', message = '', inputLabel = 'New Name', defaultValue = '', requirePassword = false }) {
    return new Promise((resolve) => {
        const modal = document.getElementById('custom-prompt-modal');
        const form = document.getElementById('custom-prompt-form');
        const titleEl = document.getElementById('prompt-title');
        const msgEl = document.getElementById('prompt-message');
        const labelEl = document.getElementById('prompt-input-label');
        const inputEl = document.getElementById('prompt-input');
        const passGroup = document.getElementById('prompt-password-group');
        const passEl = document.getElementById('prompt-password');
        const cancelBtn = document.getElementById('prompt-cancel-btn');

        if (!modal || !form) return resolve(null);

        titleEl.innerText = title;
        msgEl.innerHTML = message;
        labelEl.innerText = inputLabel;
        inputEl.value = defaultValue;

        if (requirePassword) {
            passGroup.style.display = 'block';
            passEl.required = true;
            passEl.value = '';
        } else {
            passGroup.style.display = 'none';
            passEl.required = false;
            passEl.value = '';
        }

        modal.style.display = 'flex';
        setTimeout(() => {
            inputEl.focus();
            inputEl.select();
        }, 50);

        const cleanup = () => {
            modal.style.display = 'none';
            form.removeEventListener('submit', handleSubmit);
            cancelBtn.removeEventListener('click', handleCancel);
        };

        const handleSubmit = (e) => {
            e.preventDefault();
            const val = inputEl.value.trim();
            const pass = passEl.value.trim();
            cleanup();
            resolve({ value: val, password: pass });
        };

        const handleCancel = () => {
            cleanup();
            resolve(null);
        };

        form.addEventListener('submit', handleSubmit);
        cancelBtn.addEventListener('click', handleCancel);
    });
};

const blockText = (elementId) => {
    const el = document.getElementById(elementId);
    if(el) {
        el.addEventListener('input', function() {
            let val = this.value.replace(/[^0-9.]/g, '');
            const parts = val.split('.');
            if(parts.length > 2) {
                val = parts[0] + '.' + parts.slice(1).join('');
            }
            this.value = val;
        });
    }
};

blockText('amount');
blockText('edit-amount');
blockText('split-expense');
blockText('split-payment');
blockText('edit-split-expense');
blockText('edit-split-payment');

const safeSubmit = (formId, asyncLogic) => {
    const form = document.getElementById(formId);
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            if (form.dataset.submitting === 'true') return;
            form.dataset.submitting = 'true';

            const submitBtn = form.querySelector('button[type="submit"]');
            if (submitBtn) submitBtn.disabled = true;

            try {
                await asyncLogic(e);
            } catch (err) {
                customAlert(`${err.message}`, "error");
            } finally {
                form.dataset.submitting = 'false';
                if (submitBtn) submitBtn.disabled = false;
            }
        };
    }
};

const ALLOWED_EMAIL_DOMAINS = [
    'gmail.com', 'googlemail.com',
    'outlook.com', 'outlook.in', 'hotmail.com', 'hotmail.co.in', 'hotmail.co.uk', 'live.com', 'live.in', 'msn.com',
    'yahoo.com', 'yahoo.in', 'yahoo.co.in', 'yahoo.co.uk', 'ymail.com', 'rocketmail.com',
    'icloud.com', 'me.com', 'mac.com',
    'proton.me', 'protonmail.com', 'pm.me',
    'zoho.com', 'zohomail.in',
    'rediffmail.com', 'aol.com', 'gmx.com'
];

function validateTrustedEmail(email) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const emailRegex = /^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
        return { valid: false, error: "Invalid email format. Please enter a standard email address without '+' aliases." };
    }
    const domain = cleanEmail.split('@')[1] || '';
    const isWhitelisted = ALLOWED_EMAIL_DOMAINS.includes(domain);
    const isInstitutional = domain.endsWith('.ac.in') || domain.endsWith('.edu') || domain.endsWith('.edu.in') || domain.endsWith('.gov.in');

    if (!isWhitelisted && !isInstitutional) {
        return { 
            valid: false, 
            error: "Only official email providers (Gmail, Outlook, Yahoo, iCloud, Proton, Zoho, etc.) are allowed. Temp/disposable emails are strictly blocked." 
        };
    }
    return { valid: true, email: cleanEmail };
}

let logoutTimer;
function resetLogoutTimer() {
    clearTimeout(logoutTimer);
    if (auth.currentUser) {
        logoutTimer = setTimeout(() => {
            signOut(auth).then(() => {
                alert("For your security, you have been automatically logged out due to 5 minutes of inactivity.");
                window.location.reload();
            });
        }, 5 * 60 * 1000); 
    }
}

['mousemove', 'keydown', 'scroll', 'click', 'touchstart'].forEach(evt => {
    window.addEventListener(evt, resetLogoutTimer);
});

let isAdminUnlocked = false; 
let currentUserToken = null; 
let savedEditorPassword = '';
let savedOpeningBank = 0;

let masterTransactions = [];
let masterAuditLogs = [];
let currentFilteredData = []; 

let currentWeekStartDay = 1; 
window.customBanks = []; 
let selectedBankStatement = '';

function getBankName(b) {
    return b && b.includes('::') ? b.split('::')[0] : b;
}
function getBankBalance(b) {
    return b && b.includes('::') ? (Number(b.split('::')[1]) || 0) : 0;
}
function getPrimaryBankName() {
    return (window.customBanks && window.customBanks.length > 0) ? getBankName(window.customBanks[0]) : 'Bank Account';
}
function resolveAccount(acc) {
    if (acc === 'Bank Account' && window.customBanks && window.customBanks.length > 0) {
        return getPrimaryBankName();
    }
    return acc || '';
}
function getContraDestination(t) {
    if (!t) return '';
    let dest = '';
    if (t.toAccount) dest = t.toAccount;
    else if (t.type === 'Contra' && t.category) dest = t.category;
    else dest = t.account === 'Cash' ? getPrimaryBankName() : 'Cash';
    return resolveAccount(dest);
}

let currentPage = 1;
const rowsPerPage = 50;
const noPaginationViews = ['This Month', 'This Week', 'Category Month', 'All Month'];

let currentViews = { 'expense-section': 'This Month', 'cash-section': 'This Month', 'bank-section': 'This Month' };
let currentSorts = { 'expense-section': 'date-desc', 'cash-section': 'date-desc', 'bank-section': 'date-desc' };
let currentSubFilters = { 'expense-section': '', 'cash-section': '', 'bank-section': '' };

let categoryChartInst = null;
let cashflowChartInst = null;

let deepCleanTimer;
let timeLeft = 3600;

function getAuthHeaders(isJson = false) {
    const headers = { 'Authorization': `Bearer ${currentUserToken}` };
    if (isJson) headers['Content-Type'] = 'application/json';
    return headers;
}

function enforceDateRules() {
    const now = new Date();
    const localDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    const dateInput = document.getElementById('date');
    if (dateInput) { dateInput.max = localDate; if (!dateInput.value) dateInput.value = localDate; }
    const editDateInput = document.getElementById('edit-date');
    if (editDateInput) editDateInput.max = localDate;
    return localDate;
}

window.updateCommandBar = function(tabName) {
    const bar = document.getElementById('command-center-bar');
    const dashBtn = document.getElementById('cmd-dashboard-btn');
    const sortWrap = document.getElementById('cmd-sort-wrapper');
    const exportBtn = document.getElementById('cmd-export-btn');
    const searchBtn = document.getElementById('cmd-search-btn');
    if (!bar) return;

    if (tabName === 'dashboard-section') {
        bar.style.display = 'none';
        return;
    }

    bar.style.display = 'flex';
    if (dashBtn) dashBtn.style.display = 'flex';

    if (['entry-section', 'profile-section', 'settings-section'].includes(tabName)) {
        if (sortWrap) sortWrap.style.display = 'none';
        if (exportBtn) exportBtn.style.display = 'none';
        if (searchBtn) searchBtn.style.display = 'none';
    } else if (tabName === 'search-section') {
        if (sortWrap) sortWrap.style.display = 'none';
        if (exportBtn) exportBtn.style.display = 'flex';
        if (searchBtn) searchBtn.style.display = 'none';
    } else if (tabName === 'audit-section') {
        if (sortWrap) sortWrap.style.display = 'flex';
        if (exportBtn) exportBtn.style.display = 'flex';
        if (searchBtn) searchBtn.style.display = 'none';
    } else {
        if (sortWrap) sortWrap.style.display = 'flex';
        if (exportBtn) exportBtn.style.display = 'flex';
        if (searchBtn) searchBtn.style.display = 'flex';
    }
};

window.openTab = function(evt, tabName) {
    let tabContents = document.getElementsByClassName("tab-content");
    for (let i = 0; i < tabContents.length; i++) tabContents[i].classList.remove("active");
    
    let tabBtns = document.getElementsByClassName("tab-btn");
    for (let i = 0; i < tabBtns.length; i++) tabBtns[i].classList.remove("active");
    
    document.getElementById(tabName).classList.add("active");
    if (evt && evt.currentTarget) evt.currentTarget.classList.add("active");

    updateCommandBar(tabName);

    if (currentSorts[tabName]) {
        const globalSortEl = document.getElementById('global-sort');
        if(globalSortEl) globalSortEl.value = currentSorts[tabName];
    }

    if (tabName === 'search-section') {
        document.getElementById('pagination-controls').style.display = 'none';
        runUniversalSearch();
    } else if (tabName === 'dashboard-section') {
        document.getElementById('pagination-controls').style.display = 'none';
        renderDashboard();
    } else {
        processAndRenderTables();
    }
};

window.openBankStatement = function(evt, encodedBankName) {
    const bankName = decodeURIComponent(encodedBankName);
    selectedBankStatement = bankName;
    const titleEl = document.getElementById('bank-statement-title');
    if (titleEl) {
        titleEl.innerText = bankName === 'Bank Account' ? 'Bank Statement' : `${bankName} Statement`;
    }
    currentPage = 1;
    openTab(evt, 'bank-section');
    if (typeof toggleMobileMenu === 'function') toggleMobileMenu(true);
};

function renderBankNavLinks() {
    const container = document.getElementById('dynamic-bank-nav-links');
    if (!container) return;

    const banksToRender = (window.customBanks && window.customBanks.length > 0)
        ? window.customBanks.map(b => getBankName(b))
        : ['Bank Account'];

    const isBankTabActive = document.getElementById('bank-section')?.classList.contains('active');
    if (!selectedBankStatement || !banksToRender.includes(selectedBankStatement)) {
        selectedBankStatement = banksToRender[0];
    }

    const titleEl = document.getElementById('bank-statement-title');
    if (titleEl) {
        titleEl.innerText = selectedBankStatement === 'Bank Account' ? 'Bank Statement' : `${selectedBankStatement} Statement`;
    }

    container.innerHTML = '';
    banksToRender.forEach(bankName => {
        const label = bankName === 'Bank Account' ? 'Bank Statement' : `${bankName} Statement`;
        const activeClass = (isBankTabActive && selectedBankStatement === bankName) ? ' active' : '';
        const btn = document.createElement('button');
        btn.className = `tab-btn${activeClass}`;
        btn.innerHTML = `🏦 ${label}`;
        btn.onclick = (e) => openBankStatement(e, encodeURIComponent(bankName));
        container.appendChild(btn);
    });
}

window.changeGlobalSort = function(val) {
    let activeTab = 'expense-section'; 
    const activeTabEl = document.querySelector('.tab-content.active');
    if (activeTabEl) activeTab = activeTabEl.id;
    currentSorts[activeTab] = val;
    currentPage = 1;
    processAndRenderTables();
}

window.setView = function(tabId, viewName, btnElement) {
    currentViews[tabId] = viewName;
    currentSubFilters[tabId] = ''; 
    const container = btnElement.parentElement;
    container.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
    updateSubFilterUI(tabId, viewName);
    currentPage = 1;
    processAndRenderTables();
}

function updateSubFilterUI(tabId, viewName) {
    const container = document.getElementById(`sub-filter-container-${tabId}`);
    if (!container) return;
    
    if (viewName === 'Category' || viewName === 'Category Month') {
        let cats = [...new Set(
            masterTransactions
                .filter(t => t.type === 'Expense' || t.type === 'Partly Expense')
                .map(t => t.category)
                .filter(Boolean)
        )].sort();
        let catOptions = `<option value="">Select Category...</option>`;
        cats.forEach(c => catOptions += `<option value="${c}">${c}</option>`);
        container.innerHTML = `<select class="sub-filter-select" onchange="changeSubFilter('${tabId}', this.value)">${catOptions}</select>`;
        container.style.display = 'block';
    } 
    else if (viewName === 'All Month') {
        let validDates = masterTransactions.filter(t => t.date).map(t => t.date.substring(0, 7));
        let months = [...new Set(validDates)].sort().reverse();
        
        let monthOptions = `<option value="">Select Month...</option>`;
        months.forEach(m => {
            let dateObj = new Date(m + "-01");
            let label = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
            monthOptions += `<option value="${m}">${label}</option>`;
        });
        container.innerHTML = `<select class="sub-filter-select" onchange="changeSubFilter('${tabId}', this.value)">${monthOptions}</select>`;
        container.style.display = 'block';
    } 
    else {
        container.style.display = 'none';
        container.innerHTML = '';
    }
}

window.changeSubFilter = function(tabId, val) { currentSubFilters[tabId] = val; currentPage = 1; processAndRenderTables(); }

window.saveWeekStartDay = async function() { 
    const newDay = parseInt(document.getElementById('week-start-day').value);
    currentWeekStartDay = newDay;
    
    try {
        await fetch(`${API_URL}/settings`, { 
            method: 'POST', 
            headers: getAuthHeaders(true), 
            body: JSON.stringify({ weekStartDay: newDay }) 
        });
        customAlert("Preference saved securely!", "success");
        processAndRenderTables(); 
    } catch(e) {
        customAlert("Failed to save preference.", "error");
    }
}

function populateAccountDropdowns() {
    const accountEl = document.getElementById('account');
    const editAccountEl = document.getElementById('edit-account');
    const toAccountEl = document.getElementById('to-account');
    const editToAccountEl = document.getElementById('edit-to-account');
    
    let html = `<option value="">Select Account...</option><option value="Cash">Cash</option>`;
    let toHtml = `<option value="">Select Destination Account...</option><option value="Cash">Cash</option>`;
    
    if (!window.customBanks || window.customBanks.length === 0) {
        html += `<option value="Bank Account">Bank</option>`;
        toHtml += `<option value="Bank Account">Bank</option>`;
    } else {
        window.customBanks.forEach(b => {
            const name = getBankName(b);
            html += `<option value="${name}">${name}</option>`;
            toHtml += `<option value="${name}">${name}</option>`;
        });
    }
    
    if(accountEl) accountEl.innerHTML = html;
    if(editAccountEl) editAccountEl.innerHTML = html;
    if(toAccountEl) toAccountEl.innerHTML = toHtml;
    if(editToAccountEl) editToAccountEl.innerHTML = toHtml;
}

// -------------------------------------------------------------
// DYNAMIC MASTER BALANCES RENDERER
// -------------------------------------------------------------
function renderMasterBalancesUI(settings) {
    const container = document.getElementById('dynamic-balances-container');
    if (!container) return;
    
    const currentCash = settings?.openingCash || 0;
    
    let html = `
        <div class="flex-1" style="min-width: 140px; margin-bottom: 10px;">
            <label style="margin-top:0;">Cash (₹)</label>
            <input type="text" inputmode="decimal" id="opening-cash" value="${currentCash}" required>
        </div>
    `;

    if (!window.customBanks || window.customBanks.length === 0) {
        const currentBank = settings?.openingBank || 0;
        html += `
            <div class="flex-1" style="min-width: 140px; margin-bottom: 10px;">
                <label style="margin-top:0;">Bank Account (₹)</label>
                <input type="text" inputmode="decimal" id="opening-bank-default" value="${currentBank}" required>
            </div>
        `;
    } else {
        window.customBanks.forEach((b) => {
            const name = getBankName(b);
            const bal = getBankBalance(b);
            html += `
                <div class="flex-1" style="min-width: 140px; margin-bottom: 10px;">
                    <label style="margin-top:0;">${name} (₹)</label>
                    <input type="text" inputmode="decimal" class="dynamic-bank-input" data-bank-name="${name}" value="${bal}" required>
                </div>
            `;
        });
    }
    
    container.innerHTML = html;
    
    blockText('opening-cash');
    if(document.getElementById('opening-bank-default')) blockText('opening-bank-default');
    
    document.querySelectorAll('.dynamic-bank-input').forEach(el => {
        el.addEventListener('input', function() {
            let val = this.value.replace(/[^0-9.]/g, '');
            const parts = val.split('.');
            if(parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
            this.value = val;
        });
    });
}


async function loadData() {
    enforceDateRules(); 
    resetLogoutTimer(); 
    
    const statusEl = document.getElementById('server-status');
    if (statusEl) {
        statusEl.innerHTML = '🟡 Connecting...';
        statusEl.style.color = '#eab308';
        statusEl.style.background = 'rgba(234, 179, 8, 0.1)';
    }

    try {
        const txRes = await fetch(`${API_URL}/transactions`, { headers: getAuthHeaders() });
        masterTransactions = txRes.ok ? await txRes.json() : [];

        const auditRes = await fetch(`${API_URL}/audit`, { headers: getAuthHeaders() });
        masterAuditLogs = auditRes.ok ? await auditRes.json() : [];

        const catRes = await fetch(`${API_URL}/categories`, { headers: getAuthHeaders() });
        const categories = catRes.ok ? await catRes.json() : [];

        let settings = { openingCash: 0, openingBank: 0, weekStartDay: 1, customBanks: [] }; 
        const setRes = await fetch(`${API_URL}/settings`, { headers: getAuthHeaders() });
        if (setRes.ok) {
            const fetchedSettings = await setRes.json();
            if (fetchedSettings) settings = fetchedSettings;
        }

        try {
            savedEditorPassword = settings.editorPassword || '';
            savedOpeningBank = Number(settings.openingBank) || 0;
            window.customBanks = settings.customBanks || [];
            populateAccountDropdowns();
            renderBanksUI();
            renderBankNavLinks();
            renderMasterBalancesUI(settings);

            currentWeekStartDay = settings.weekStartDay !== undefined ? parseInt(settings.weekStartDay) : 1;
            const weekEl = document.getElementById('week-start-day');
            if (weekEl) weekEl.value = currentWeekStartDay;

            if (settings.profileUsername || settings.profileFullname || settings.profilePhone) {
                const dbUser = settings.profileUsername || document.getElementById('profile-username').innerText;
                const dbName = settings.profileFullname || document.getElementById('profile-fullname').innerText;
                const dbPhone = settings.profilePhone || document.getElementById('profile-phone').innerText;
                document.getElementById('profile-username').innerText = dbUser;
                document.getElementById('profile-fullname').innerText = dbName;
                document.getElementById('profile-phone').innerText = dbPhone;
                if (auth.currentUser) {
                    localStorage.setItem(`thunder_profile_${auth.currentUser.uid}`, `${dbUser} | ${dbName} | ${dbPhone}`);
                }
            }
        } catch(e) { console.warn("Settings UI Error:", e); }
        
        if (settings.deletionTimerStart) {
            const elapsedSeconds = Math.floor((Date.now() - new Date(settings.deletionTimerStart).getTime()) / 1000);
            timeLeft = 3600 - elapsedSeconds;
            if (timeLeft > 0) {
                startTimerUI();
            } else {
                executeDeepClean();
            }
        }

        try { calculateBalances(masterTransactions, settings); } catch(e) { console.error("Balance Error:", e); }
        try { renderCategories(categories); } catch(e) { console.error("Category Error:", e); }
        try { renderDashboard(); } catch(e) { console.error("Dashboard Error:", e); }
        
        try {
            const activeTab = document.querySelector('.tab-content.active');
            if (activeTab && activeTab.id === 'search-section') {
                runUniversalSearch();
            } else if (activeTab && activeTab.id !== 'dashboard-section') {
                processAndRenderTables();
            }
        } catch(e) { console.error("Table Error:", e); }

        if (txRes.ok && statusEl) {
            statusEl.innerHTML = '🟢 Connected';
            statusEl.style.color = '#10b981';
            statusEl.style.background = 'rgba(16, 185, 129, 0.1)';
        }
    } catch (error) {
        console.error("Critical Vault Network Error:", error);
        if (statusEl) {
            statusEl.innerHTML = '🔴 Offline / Error';
            statusEl.style.color = '#ef4444';
            statusEl.style.background = 'rgba(239, 68, 68, 0.1)';
        }
        customAlert("Data Load Failed: " + error.message, "error");
    }
}

let calculatedBankBalances = {};

function calculateBalances(transactions, settings) {
    let currentCash = (settings && settings.openingCash) ? Number(settings.openingCash) : 0;
    
    calculatedBankBalances = {};
    const banksToTrack = window.customBanks && window.customBanks.length > 0 
        ? window.customBanks.map(b => getBankName(b)) 
        : ['Bank Account'];
    
    if (window.customBanks && window.customBanks.length > 0) {
        window.customBanks.forEach(b => {
            calculatedBankBalances[getBankName(b)] = getBankBalance(b);
        });
    } else {
        calculatedBankBalances['Bank Account'] = (settings && settings.openingBank) ? Number(settings.openingBank) : 0;
    }

    transactions.forEach(t => {
        if (!t || !t.date) return; 
        const amt = Number(t.amount) || 0; 
        const acc = resolveAccount(t.account);        

        if (t.type === 'Receipt') { 
            if (acc === 'Cash') currentCash += amt; 
            else if (calculatedBankBalances[acc] !== undefined) calculatedBankBalances[acc] += amt; 
        } 
        else if (t.type === 'Expense' || t.type === 'Payment' || t.type === 'Partly Expense') { 
            if (acc === 'Cash') currentCash -= amt; 
            else if (calculatedBankBalances[acc] !== undefined) calculatedBankBalances[acc] -= amt; 
        } 
        else if (t.type === 'Contra') { 
            const dest = getContraDestination(t);
            if (acc === 'Cash') currentCash -= amt;
            else if (calculatedBankBalances[acc] !== undefined) calculatedBankBalances[acc] -= amt;
            if (dest === 'Cash') currentCash += amt;
            else if (calculatedBankBalances[dest] !== undefined) calculatedBankBalances[dest] += amt;
        }
    });

    let dashHtml = `
        <div class="balance-card cash-card">
            <p class="balance-title">Total Cash Balance</p>
            <p class="balance-amount">₹<span id="live-cash">${currentCash.toLocaleString('en-IN')}</span></p>
        </div>
    `;
    
    banksToTrack.forEach(bank => {
        const bal = calculatedBankBalances[bank] || 0;
        dashHtml += `
            <div class="balance-card bank-card">
                <p class="balance-title">Total ${bank} Balance</p>
                <p class="balance-amount">₹<span>${bal.toLocaleString('en-IN')}</span></p>
            </div>
        `;
    });
    
    dashHtml += `
        <div class="balance-card" style="background: linear-gradient(135deg, #f6d365 0%, #fda085 100%); color: white;">
            <p class="balance-title">Expenses This Month</p>
            <p class="balance-amount">₹<span id="dash-month-expense">0</span></p>
        </div>
    `;

    const container = document.getElementById('dynamic-balance-container');
    if (container) container.innerHTML = dashHtml;
}

function renderDashboard() {
    const catCanvas = document.getElementById('categoryChart');
    const flowCanvas = document.getElementById('cashflowChart');
    if (!catCanvas || !flowCanvas) return; 

    const isDark = document.body.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#f8fafc' : '#1e293b';
    const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    Chart.defaults.color = textColor;

    const today = new Date();
    const currentMonthStr = today.toISOString().substring(0, 7);

    let monthExpenses = 0;
    let catTotals = {};
    
    masterTransactions.forEach(t => {
        if (!t.date) return; 
        if ((t.type === 'Expense' || t.type === 'Partly Expense') && t.date.startsWith(currentMonthStr)) {
            let expensePortion = t.type === 'Partly Expense' ? Number(t.splitExpenseAmount || 0) : Number(t.amount);
            monthExpenses += expensePortion;
            catTotals[t.category] = (catTotals[t.category] || 0) + expensePortion;
        }
    });
    
    const expenseEl = document.getElementById('dash-month-expense');
    if (expenseEl) expenseEl.innerText = monthExpenses.toLocaleString('en-IN');

    if (categoryChartInst) categoryChartInst.destroy();
    categoryChartInst = new Chart(catCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: Object.keys(catTotals),
            datasets: [{
                data: Object.values(catTotals),
                backgroundColor: ['#ff0844', '#ffb199', '#4facfe', '#00f2fe', '#f6d365', '#fda085', '#a1c4fd', '#c2e9fb', '#667eea', '#764ba2'],
                borderWidth: 0
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, resizeDelay: 200, plugins: { legend: { position: 'right', labels: { boxWidth: 10, font: { family: 'Poppins', size: 10 } } } } }
    });

    let flowData = {};
    for (let i = 5; i >= 0; i--) {
        let d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        let label = d.toLocaleString('default', { month: 'short', year: '2-digit' });
        let year = d.getFullYear();
        let month = (d.getMonth() + 1).toString().padStart(2, '0');
        let key = `${year}-${month}`; 
        flowData[key] = { label: label, in: 0, out: 0 };
    }

    masterTransactions.forEach(t => {
        if (!t.date) return;
        let monthKey = t.date.substring(0, 7);
        if (flowData[monthKey]) {
            let amt = Number(t.amount);
            if (t.type === 'Receipt') flowData[monthKey].in += amt;
            if (t.type === 'Expense' || t.type === 'Payment' || t.type === 'Partly Expense') flowData[monthKey].out += amt; 
        }
    });

    const labels = Object.values(flowData).map(x => x.label);
    const dataIn = Object.values(flowData).map(x => x.in);
    const dataOut = Object.values(flowData).map(x => x.out);

    if (cashflowChartInst) cashflowChartInst.destroy();
    cashflowChartInst = new Chart(flowCanvas.getContext('2d'), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                { label: 'Money In', data: dataIn, backgroundColor: '#10b981', borderRadius: 4 },
                { label: 'Money Out', data: dataOut, backgroundColor: '#ef4444', borderRadius: 4 }
            ]
        },
        options: { 
            responsive: true, maintainAspectRatio: false, resizeDelay: 200,
            scales: { x: { grid: { display: false }, ticks: { font: { size: 10 } } }, y: { grid: { color: gridColor }, ticks: { font: { size: 10 } } } },
            plugins: { legend: { labels: { font: { family: 'Poppins', size: 10 } } } } 
        }
    });
}

window.prevPage = function() { if (currentPage > 1) { currentPage--; processAndRenderTables(); } }
window.nextPage = function() { currentPage++; processAndRenderTables(); }

function processAndRenderTables() {
    let activeTab = 'expense-section'; 
    const activeTabEl = document.querySelector('.tab-content.active');
    if (activeTabEl) activeTab = activeTabEl.id;

    const currentView = currentViews[activeTab] || 'All';
    const currentSort = currentSorts[activeTab] || 'date-desc';
    const subFilter = currentSubFilters[activeTab] || '';

    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const startDay = currentWeekStartDay;

    const primaryBank = getPrimaryBankName();
    const targetBank = selectedBankStatement || primaryBank;

    let filteredTx = masterTransactions.filter(t => {
        if (!t.date) return false; 
        const resolvedAcc = resolveAccount(t.account);

        if (activeTab === 'expense-section' && (t.type !== 'Expense' && t.type !== 'Partly Expense')) return false;
        if (activeTab === 'cash-section') {
            const isDirectCash = resolvedAcc === 'Cash';
            const isContraToCash = (t.type === 'Contra' && getContraDestination(t) === 'Cash');
            if (!isDirectCash && !isContraToCash) return false;
        }
        if (activeTab === 'bank-section') {
            const isDirectBank = resolvedAcc === targetBank;
            const isContraToBank = (t.type === 'Contra' && getContraDestination(t) === targetBank);
            if (!isDirectBank && !isContraToBank) return false;
        }

        const tDate = new Date(t.date);
        if (currentView === 'This Month' || currentView === 'Category Month') {
            if (tDate.getMonth() !== currentMonth || tDate.getFullYear() !== currentYear) return false;
        }
        if (currentView === 'This Week') {
            const current = new Date();
            const dayOfWeek = current.getDay();
            const offset = (dayOfWeek < startDay) ? (dayOfWeek - startDay + 7) : (dayOfWeek - startDay);
            const weekStart = new Date(current);
            weekStart.setDate(current.getDate() - offset);
            weekStart.setHours(0,0,0,0);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            weekEnd.setHours(23,59,59,999);
            if (tDate < weekStart || tDate > weekEnd) return false;
        }
        if (currentView === 'All Month' && subFilter !== '') {
            if (!t.date.startsWith(subFilter)) return false;
        }
        if ((currentView === 'Category' || currentView === 'Category Month') && subFilter !== '') {
            if (t.category !== subFilter) return false;
        }
        return true;
    });

    filteredTx.sort((a, b) => {
        if (currentSort === 'date-desc') return new Date(b.date || 0) - new Date(a.date || 0);
        if (currentSort === 'date-asc') return new Date(a.date || 0) - new Date(b.date || 0);
        if (currentSort === 'amount-desc') return (b.amount || 0) - (a.amount || 0);
        if (currentSort === 'amount-asc') return (a.amount || 0) - (b.amount || 0);
        
        const partA = a.particulars || '';
        const partB = b.particulars || '';
        if (currentSort === 'particulars-asc') return partA.localeCompare(partB);
        if (currentSort === 'particulars-desc') return partB.localeCompare(partA);
    });

    currentFilteredData = filteredTx;
    let pagedTx = filteredTx;
    const paginatedTabs = ['expense-section', 'cash-section', 'bank-section'];
    
    if (!paginatedTabs.includes(activeTab) || noPaginationViews.includes(currentView) || (currentView === 'All Month' && subFilter !== '') || (currentView === 'Category' && subFilter !== '')) {
        document.getElementById('pagination-controls').style.display = 'none';
    } else {
        document.getElementById('pagination-controls').style.display = 'flex';
        const maxPages = Math.ceil(filteredTx.length / rowsPerPage) || 1;
        if (currentPage > maxPages) currentPage = maxPages;
        document.getElementById('page-info').innerText = `Page ${currentPage} of ${maxPages}`;
        const startIndex = (currentPage - 1) * rowsPerPage;
        const endIndex = startIndex + rowsPerPage;
        pagedTx = filteredTx.slice(startIndex, endIndex);
    }

    let processedAuditLogs = [...masterAuditLogs];
    if (activeTab === 'audit-section') {
        processedAuditLogs.sort((a, b) => {
            const dateA = a.dateChanged ? new Date(a.dateChanged).getTime() : 0;
            const dateB = b.dateChanged ? new Date(b.dateChanged).getTime() : 0;
            if (currentSort === 'date-desc') return dateB - dateA;
            if (currentSort === 'date-asc') return dateA - dateB;
            
            const amtA = Number(a.originalData?.amount || 0);
            const amtB = Number(b.originalData?.amount || 0);
            if (currentSort === 'amount-desc') return amtB - amtA;
            if (currentSort === 'amount-asc') return amtA - amtB;
            
            const partA = a.originalData?.particulars || '';
            const partB = b.originalData?.particulars || '';
            if (currentSort === 'particulars-asc') return partA.localeCompare(partB);
            if (currentSort === 'particulars-desc') return partB.localeCompare(partA);
            return dateB - dateA; 
        });
    }

    renderTables(pagedTx, processedAuditLogs, activeTab);
}

window.exportTabToPDF = function() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('landscape'); 

    let activeTab = 'expense-section'; 
    const activeTabEl = document.querySelector('.tab-content.active');
    if (activeTabEl) activeTab = activeTabEl.id;

    if (['dashboard-section', 'entry-section', 'settings-section', 'profile-section'].includes(activeTab)) {
        return customAlert("Please navigate to a Ledger, Statement, or Search tab to export data.", "warning");
    }

    const primaryBank = getPrimaryBankName();
    const targetBank = selectedBankStatement || primaryBank;

    let tabTitle = "Ledger Export";
    if(activeTab === 'expense-section') tabTitle = "Expense Ledger";
    if(activeTab === 'cash-section') tabTitle = "Cash Statement";
    if(activeTab === 'bank-section') tabTitle = targetBank === 'Bank Account' ? "Bank Statement" : `${targetBank} Statement`;
    if(activeTab === 'audit-section') tabTitle = "Audit Trail Security Log";
    if(activeTab === 'search-section') tabTitle = "Custom Search Results";
    
    let view = currentViews[activeTab] || 'All Data';
    let sub = currentSubFilters[activeTab] || '';
    let periodText = view;
    
    if(view === 'This Month' || view === 'Category Month') {
        periodText = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    }
    if(sub) periodText += ` | ${sub}`;
    if(activeTab === 'search-section' || activeTab === 'audit-section') periodText = 'Custom Query';

    doc.setFontSize(20);
    doc.text(`Thunder Finance - ${tabTitle}`, 14, 20);
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Context Scope: ${periodText}`, 14, 28);
    doc.text(`Generated On: ${new Date().toLocaleString()}`, 14, 34);

    let head = [];
    let body = [];
    let foot = [];
    
    if (activeTab === 'expense-section') {
        head = [['Date', 'Particulars', 'Category', 'Account', 'Amount', 'Note']];
        let totalExp = 0;
        body = currentFilteredData.map(t => {
            const expAmt = t.type === 'Partly Expense' ? Number(t.splitExpenseAmount || 0) : Number(t.amount);
            totalExp += expAmt;
            return [t.date, t.particulars, t.category || '-', resolveAccount(t.account), `Rs. ${expAmt.toLocaleString('en-IN')}`, t.notes || '-'];
        });
        foot = [['', '', '', 'TOTAL EXPENSES:', `Rs. ${totalExp.toLocaleString('en-IN')}`, '']];
    } 
    else if (activeTab === 'cash-section' || activeTab === 'bank-section') {
        head = [['Date', 'Particulars', 'Type', 'Amount', 'Note']];
        let totalIn = 0;
        let totalOut = 0;
        body = currentFilteredData.map(t => {
            const resolvedAcc = resolveAccount(t.account);
            let isInc = false;
            if (activeTab === 'cash-section') {
                if (t.type === 'Receipt' && resolvedAcc === 'Cash') isInc = true;
                if (t.type === 'Contra' && getContraDestination(t) === 'Cash') isInc = true; 
            } else {
                if (t.type === 'Receipt' && resolvedAcc === targetBank) isInc = true;
                if (t.type === 'Contra' && getContraDestination(t) === targetBank) isInc = true; 
            }
            if (isInc) totalIn += Number(t.amount); else totalOut += Number(t.amount);
            let typeStr = isInc ? 'IN' : 'OUT';
            return [t.date, t.particulars, t.type, `Rs. ${t.amount.toLocaleString('en-IN')} (${typeStr})`, t.notes || '-'];
        });
        let net = totalIn - totalOut;
        foot = [['', '', 'NET TOTAL:', `IN: Rs.${totalIn.toLocaleString('en-IN')} | OUT: Rs.${totalOut.toLocaleString('en-IN')} | NET: Rs.${net.toLocaleString('en-IN')}`, '']];
    } 
    else if (activeTab === 'search-section') {
        head = [['Date', 'Particulars', 'Type', 'Account', 'Amount']];
        let searchIn = 0;
        let searchOut = 0;
        
        body = currentFilteredData.map(t => {
            let amt = Number(t.amount) || 0;
            if (t.type === 'Receipt') searchIn += amt;
            if (t.type === 'Expense' || t.type === 'Payment' || t.type === 'Partly Expense') searchOut += amt;
            const resolvedAcc = resolveAccount(t.account);
            const accDisplay = t.type === 'Contra' ? `${resolvedAcc} -> ${getContraDestination(t)}` : resolvedAcc;
            return [t.date, t.particulars, t.type, accDisplay, `Rs. ${t.amount.toLocaleString('en-IN')}`]
        });
        foot = [['', '', 'SEARCH TOTALS:', `IN: Rs. ${searchIn.toLocaleString('en-IN')}`, `OUT: Rs. ${searchOut.toLocaleString('en-IN')}`]];
    }
    else if (activeTab === 'audit-section') {
        head = [['Log Time', 'Action', 'Changed Fields']];
        body = masterAuditLogs.map(log => {
            const isRestored = log.action === 'RESTORED';
            const originalAction = log.newData ? 'MODIFIED' : 'DELETED';
            const actionStr = isRestored ? 'RESTORED' : originalAction;

            let timeStr = log.dateChanged || '';
            let localTime = 'Old Record';
            if (timeStr) {
                if (!timeStr.includes('Z') && !timeStr.includes('T')) timeStr += " UTC";
                localTime = new Date(timeStr).toLocaleString();
                if (localTime === 'Invalid Date') localTime = log.dateChanged;
            }
            
            const old = log.originalData || {};
            const newD = log.newData || {};
            let changeStr = '-';
            
            if (originalAction === 'MODIFIED' && log.newData) {
                let changes = [];
                if (old.date !== newD.date) changes.push(`Date: ${old.date} -> ${newD.date}`);
                if (old.type !== newD.type) changes.push(`Type: ${old.type} -> ${newD.type}`);
                if (old.particulars !== newD.particulars) changes.push(`Particulars: ${old.particulars} -> ${newD.particulars}`);
                if (Number(old.amount || 0) !== Number(newD.amount || 0)) changes.push(`Amt: Rs.${Number(old.amount || 0).toLocaleString('en-IN')} -> Rs.${Number(newD.amount || 0).toLocaleString('en-IN')}`);
                if ((old.category || '-') !== (newD.category || '-')) changes.push(`Cat: ${old.category || '-'} -> ${newD.category || '-'}`);
                if (old.account !== newD.account) changes.push(`Acc: ${old.account} -> ${newD.account}`);
                changeStr = changes.length > 0 ? changes.join(' | ') : 'No specific fields changed.';
            } else if (originalAction === 'DELETED') {
                changeStr = `DELETED: TYPE: ${old.type} | ${old.date} | ${old.particulars} | Rs.${Number(old.amount || 0).toLocaleString('en-IN')}`;
            }
            return [localTime, actionStr, changeStr];
        });
    }

    doc.autoTable({
        startY: 42,
        head: head,
        body: body,
        foot: foot,
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 10 },
        headStyles: { fillColor: [102, 126, 234] },
        footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' }
    });

    const fileName = `Thunder_${tabTitle.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`;
    if (window.Capacitor && window.Capacitor.isNativePlatform()) {
        try {
            const pdfBase64 = doc.output('datauristring').split(',')[1];
            window.Capacitor.Plugins.Filesystem.writeFile({
                path: fileName,
                data: pdfBase64,
                directory: 'DOCUMENTS'
            }).then(() => {
                customAlert("PDF saved to your phone's Documents folder!", "success");
            }).catch(e => {
                customAlert("Please run: npm install @capacitor/filesystem", "error");
            });
        } catch(e) { doc.save(fileName); }
    } else {
        doc.save(fileName);
    }
}

window.generateMasterPDF = function() {
    const start = document.getElementById('master-export-start').value;
    const end = document.getElementById('master-export-end').value;

    if (!start || !end) return customAlert("Please select both a Start Date and End Date.", "warning");
    if (start > end) return customAlert("Start Date cannot be after End Date.", "warning");

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('landscape');

    let exportData = masterTransactions.filter(t => t.date && t.date >= start && t.date <= end);
    exportData.sort((a, b) => new Date(a.date) - new Date(b.date));

    const expenseList = exportData.filter(t => t.type === 'Expense' || t.type === 'Partly Expense');
    const cashList = exportData.filter(t => resolveAccount(t.account) === 'Cash' || (t.type === 'Contra' && getContraDestination(t) === 'Cash'));

    const banksToExport = (window.customBanks && window.customBanks.length > 0)
        ? window.customBanks.map(b => getBankName(b))
        : ['Bank Account'];

    const auditList = masterAuditLogs.filter(log => {
        const origDate = log.originalData?.date || '';
        const newDate = log.newData?.date || '';
        if ((origDate >= start && origDate <= end) || (newDate >= start && newDate <= end)) return true;
        if (log.dateChanged) {
            const parsed = new Date(log.dateChanged);
            if (!isNaN(parsed)) {
                const logIso = parsed.toISOString().split('T')[0];
                if (logIso >= start && logIso <= end) return true;
            }
        }
        return false;
    });

    let totalExp = 0;
    const expBody = expenseList.map(t => {
        const amt = t.type === 'Partly Expense' ? Number(t.splitExpenseAmount || 0) : Number(t.amount || 0);
        totalExp += amt;
        return [t.date, t.particulars, t.category || '-', resolveAccount(t.account), `Rs. ${amt.toLocaleString('en-IN')}`, t.notes || '-'];
    });

    let cashIn = 0, cashOut = 0;
    const cashBody = cashList.map(t => {
        const amt = Number(t.amount) || 0;
        const resolvedAcc = resolveAccount(t.account);
        const isInc = (t.type === 'Receipt' && resolvedAcc === 'Cash') || (t.type === 'Contra' && getContraDestination(t) === 'Cash');
        if (isInc) cashIn += amt; else cashOut += amt;
        return [t.date, t.particulars, t.type, `Rs. ${amt.toLocaleString('en-IN')} (${isInc ? 'IN' : 'OUT'})`, t.notes || '-'];
    });

    const perBankReports = banksToExport.map(bankName => {
        const bList = exportData.filter(t => resolveAccount(t.account) === bankName || (t.type === 'Contra' && getContraDestination(t) === bankName));
        let bIn = 0, bOut = 0;
        const bBody = bList.map(t => {
            const amt = Number(t.amount) || 0;
            const resolvedAcc = resolveAccount(t.account);
            const isInc = (t.type === 'Receipt' && resolvedAcc === bankName) || (t.type === 'Contra' && getContraDestination(t) === bankName);
            if (isInc) bIn += amt; else bOut += amt;
            return [t.date, t.particulars, t.type, `Rs. ${amt.toLocaleString('en-IN')} (${isInc ? 'CR.' : 'DR.'})`, t.notes || '-'];
        });
        return { bankName, list: bList, body: bBody, totalIn: bIn, totalOut: bOut };
    });

    const auditBody = auditList.map(log => {
        const isRestored = log.action === 'RESTORED';
        const originalAction = log.newData ? 'MODIFIED' : 'DELETED';
        const actionStr = isRestored ? `${originalAction} (RESTORED)` : originalAction;

        let timeStr = log.dateChanged || '';
        let localTime = 'Recorded Log';
        if (timeStr) {
            if (!timeStr.includes('Z') && !timeStr.includes('T')) timeStr += " UTC";
            const d = new Date(timeStr);
            localTime = isNaN(d) ? log.dateChanged : d.toLocaleString();
        }

        const old = log.originalData || {};
        const newD = log.newData || {};
        let changeStr = '-';

        if (originalAction === 'MODIFIED' && log.newData) {
            let changes = [];
            if (old.date !== newD.date) changes.push(`Date: ${old.date} -> ${newD.date}`);
            if (old.type !== newD.type) changes.push(`Type: ${old.type} -> ${newD.type}`);
            if (old.particulars !== newD.particulars) changes.push(`Particulars: ${old.particulars} -> ${newD.particulars}`);
            if (Number(old.amount || 0) !== Number(newD.amount || 0)) changes.push(`Amt: Rs.${Number(old.amount || 0).toLocaleString('en-IN')} -> Rs.${Number(newD.amount || 0).toLocaleString('en-IN')}`);
            if ((old.category || '-') !== (newD.category || '-')) changes.push(`Cat: ${old.category || '-'} -> ${newD.category || '-'}`);
            if (old.account !== newD.account) changes.push(`Acc: ${old.account} -> ${newD.account}`);
            changeStr = changes.length > 0 ? changes.join(' | ') : 'Record re-saved without field diff.';
        } else {
            changeStr = `DELETED: [${old.type || '-'}] ${old.date || '-'} | ${old.particulars || '-'} | Rs.${Number(old.amount || 0).toLocaleString('en-IN')} (${old.account || '-'})`;
        }
        return [localTime, actionStr, changeStr];
    });

    const userDisplay = document.getElementById('profile-fullname')?.innerText || 'Authorized User';
    const userEmail = document.getElementById('profile-email')?.innerText || '';

    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42);
    doc.text(`THUNDER FINANCE - MASTER ARCHIVE REPORT`, 14, 18);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Account Holder: ${userDisplay} (${userEmail})`, 14, 25);
    doc.text(`Reporting Period: ${start} to ${end}   |   Generated On: ${new Date().toLocaleString()}`, 14, 31);

    const summaryRows = [
        ['Expense Ledger', `${expenseList.length}`, '-', `Rs. ${totalExp.toLocaleString('en-IN')}`, `Rs. -${totalExp.toLocaleString('en-IN')}`],
        ['Cash Statement', `${cashList.length}`, `Rs. ${cashIn.toLocaleString('en-IN')}`, `Rs. ${cashOut.toLocaleString('en-IN')}`, `Rs. ${(cashIn - cashOut).toLocaleString('en-IN')}`],
        ...perBankReports.map(r => [
            r.bankName === 'Bank Account' ? 'Bank Statement' : `${r.bankName} Statement`,
            `${r.list.length}`,
            `Rs. ${r.totalIn.toLocaleString('en-IN')}`,
            `Rs. ${r.totalOut.toLocaleString('en-IN')}`,
            `Rs. ${(r.totalIn - r.totalOut).toLocaleString('en-IN')}`
        ]),
        ['Audit Trail Log', `${auditList.length} Events`, '-', '-', 'Security Verified']
    ];

    doc.autoTable({
        startY: 36,
        head: [['Ledger Section', 'Records', 'Total Inflow / Credit', 'Total Outflow / Debit', 'Net Period Position']],
        body: summaryRows,
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 9 },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] }
    });

    const addSectionTitle = (title, rgbColor) => {
        let y = doc.lastAutoTable.finalY + 12;
        if (y > 175) {
            doc.addPage();
            y = 20;
        }
        doc.setFontSize(13);
        doc.setTextColor(rgbColor[0], rgbColor[1], rgbColor[2]);
        doc.text(title, 14, y);
        return y + 4;
    };

    let sectionNum = 1;
    let startY = addSectionTitle(`${sectionNum++}. EXPENSE LEDGER (${start} to ${end})`, [239, 68, 68]);
    doc.autoTable({
        startY: startY,
        head: [['Date', 'Particulars', 'Category', 'Account', 'Amount', 'Notes']],
        body: expBody.length ? expBody : [['-', 'No expense records in this period', '-', '-', '-', '-']],
        foot: [['', '', '', 'TOTAL EXPENSES:', `Rs. ${totalExp.toLocaleString('en-IN')}`, '']],
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 9 },
        headStyles: { fillColor: [239, 68, 68] },
        footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' }
    });

    startY = addSectionTitle(`${sectionNum++}. CASH STATEMENT (${start} to ${end})`, [16, 185, 129]);
    doc.autoTable({
        startY: startY,
        head: [['Date', 'Particulars', 'Transaction Type', 'Amount (IN / OUT)', 'Notes']],
        body: cashBody.length ? cashBody : [['-', 'No cash transactions in this period', '-', '-', '-']],
        foot: [['', '', 'CASH TOTALS:', `IN: Rs.${cashIn.toLocaleString('en-IN')}  |  OUT: Rs.${cashOut.toLocaleString('en-IN')}  |  NET: Rs.${(cashIn - cashOut).toLocaleString('en-IN')}`, '']],
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 9 },
        headStyles: { fillColor: [16, 185, 129] },
        footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' }
    });

    perBankReports.forEach(r => {
        const label = r.bankName === 'Bank Account' ? 'BANK STATEMENT' : `${r.bankName.toUpperCase()} STATEMENT`;
        startY = addSectionTitle(`${sectionNum++}. ${label} (${start} to ${end})`, [59, 130, 246]);
        doc.autoTable({
            startY: startY,
            head: [['Date', 'Particulars', 'Transaction Type', 'Amount (CR. / DR.)', 'Notes']],
            body: r.body.length ? r.body : [['-', `No transactions for ${r.bankName} in this period`, '-', '-', '-']],
            foot: [['', '', 'BANK TOTALS:', `CR: Rs.${r.totalIn.toLocaleString('en-IN')}  |  DR: Rs.${r.totalOut.toLocaleString('en-IN')}  |  NET: Rs.${(r.totalIn - r.totalOut).toLocaleString('en-IN')}`, '']],
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 9 },
            headStyles: { fillColor: [59, 130, 246] },
            footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' }
        });
    });

    startY = addSectionTitle(`${sectionNum++}. AUDIT TRAIL & SECURITY LOG (${start} to ${end})`, [99, 102, 241]);
    doc.autoTable({
        startY: startY,
        head: [['Timestamp', 'Status / Action', 'Detailed Modification / Deletion Record']],
        body: auditBody.length ? auditBody : [['-', 'CLEAN', 'No modifications or deletions recorded in this timeframe.']],
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 8.5 },
        headStyles: { fillColor: [99, 102, 241] }
    });

    const fileName = `Thunder_Master_Report_${start}_to_${end}.pdf`;
    if (window.Capacitor && window.Capacitor.isNativePlatform()) {
        try {
            const pdfBase64 = doc.output('datauristring').split(',')[1];
            window.Capacitor.Plugins.Filesystem.writeFile({
                path: fileName,
                data: pdfBase64,
                directory: 'DOCUMENTS'
            }).then(() => {
                customAlert("Master Report saved to your phone's Documents folder!", "success");
            }).catch(e => {
                customAlert("Please run: npm install @capacitor/filesystem", "error");
            });
        } catch(e) { doc.save(fileName); customAlert("Exported!", "success"); }
    } else {
        doc.save(fileName);
        customAlert("Complete Master Report with Per-Bank Statements & Audit Trail exported!", "success");
    }
};

window.cloneEntry = function(id) {
    const t = masterTransactions.find(x => x._id === id);
    if(!t) return;
    
    document.querySelector('[onclick*="entry-section"]').click();
    
    document.getElementById('type').value = t.type;
    document.getElementById('particulars').value = t.particulars;
    document.getElementById('amount').value = t.amount;
    document.getElementById('account').value = resolveAccount(t.account);
    document.getElementById('notes').value = t.notes || '';
    
    document.getElementById('type').dispatchEvent(new Event('change'));
    if(t.type === 'Expense' || t.type === 'Partly Expense') {
        document.getElementById('category').value = t.category || '';
    }
    if (t.type === 'Partly Expense') {
        document.getElementById('split-expense').value = t.splitExpenseAmount || 0;
        document.getElementById('split-payment').value = t.splitPaymentAmount || 0;
    }
    if (t.type === 'Contra') {
        document.getElementById('to-account').value = getContraDestination(t);
    }
}

function renderTables(transactions, auditLogs, activeTab) {
    const seenTxIds = new Set();
    transactions = transactions.filter(t => t && t._id && !seenTxIds.has(t._id) && seenTxIds.add(t._id));

    const seenAuditIds = new Set();
    auditLogs = auditLogs.filter(l => l && l._id && !seenAuditIds.has(l._id) && seenAuditIds.add(l._id));

    document.getElementById('expense-table-body').innerHTML = '';
    document.getElementById('cash-table-body').innerHTML = '';
    document.getElementById('bank-table-body').innerHTML = '';
    document.getElementById('audit-table-body').innerHTML = '';
    
    let expenseTotal = 0;
    let cashIn = 0, cashOut = 0;
    let bankIn = 0, bankOut = 0;

    const primaryBank = getPrimaryBankName();
    const targetBank = selectedBankStatement || primaryBank;

    transactions.forEach(t => {
        const totalAmt = Number(t.amount);
        const resolvedAcc = resolveAccount(t.account);
        const destAcc = t.type === 'Contra' ? getContraDestination(t) : '';
        
        let editArgs = `'${t._id}', '${t.date}', '${t.type}', '${encodeURIComponent(t.particulars)}', '${t.amount}', '${t.category || ''}', '${encodeURIComponent(resolvedAcc)}', '${encodeURIComponent(t.notes || '')}', '${t.recordedBy || 'System'}', '${t.splitExpenseAmount || 0}', '${t.splitPaymentAmount || 0}', '${encodeURIComponent(destAcc)}'`;
        
        const editBtn = `<button class="edit-btn" onclick="openEditModal(${editArgs})">Edit</button>`;
        const cloneBtn = `<button class="secondary-btn" style="padding: 2px 6px; font-size: 10px; margin-right: 4px;" onclick="cloneEntry('${t._id}')" title="Clone Record">📋</button>`;
        const delBtn = isAdminUnlocked ? `<button class="del-btn" onclick="deleteEntry('${t._id}')">Delete</button>` : `<button class="del-btn" disabled style="opacity: 0.3; cursor:not-allowed;">Locked</button>`;
        const actionCell = `${cloneBtn} ${editBtn} ${delBtn}`;

        let displayNote = t.notes || '-';

        if (activeTab === 'expense-section' && (t.type === 'Expense' || t.type === 'Partly Expense')) {
            const expAmt = t.type === 'Partly Expense' ? Number(t.splitExpenseAmount || 0) : totalAmt;
            expenseTotal += expAmt;
            document.getElementById('expense-table-body').innerHTML += `<tr><td data-label="Date">${t.date}</td><td data-label="Particulars">${t.particulars}</td><td data-label="Category">${t.category || '-'}</td><td data-label="Account">${resolvedAcc}</td><td data-label="Amount" style="font-weight: bold;">₹${expAmt}</td><td data-label="Note">${displayNote}</td><td data-label="Action">${actionCell}</td></tr>`;
        }
        
        if (activeTab === 'cash-section') {
            const isDirectCash = resolvedAcc === 'Cash';
            const isContraToCash = (t.type === 'Contra' && destAcc === 'Cash');
            if (isDirectCash || isContraToCash) {
                let isCashIncrease = false;
                if (t.type === 'Receipt' && resolvedAcc === 'Cash') isCashIncrease = true;
                if (isContraToCash) isCashIncrease = true; 
                if (isCashIncrease) cashIn += totalAmt; else cashOut += totalAmt;

                let amtStyle = isCashIncrease ? 'color: #10b981;' : 'color: #ef4444;';
                const inOutBadge = isCashIncrease 
                    ? `<span style="background-color: rgba(16, 185, 129, 0.2); color: #059669; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 8px;">IN</span>`
                    : `<span style="background-color: rgba(239, 68, 68, 0.2); color: #ef4444; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 8px;">OUT</span>`;

                document.getElementById('cash-table-body').innerHTML += `<tr><td data-label="Date">${t.date}</td><td data-label="Particulars">${t.particulars}</td><td data-label="Type">${t.type}</td><td data-label="Amount" style="${amtStyle} font-weight: bold;">₹${totalAmt} ${inOutBadge}</td><td data-label="Note">${displayNote}</td><td data-label="Action">${actionCell}</td></tr>`;
            }
        }
        
        if (activeTab === 'bank-section') {
            const isDirectBank = resolvedAcc === targetBank;
            const isContraToBank = (t.type === 'Contra' && destAcc === targetBank);
            if (isDirectBank || isContraToBank) {
                let isBankIncrease = false;
                if (t.type === 'Receipt' && resolvedAcc === targetBank) isBankIncrease = true;
                if (isContraToBank) isBankIncrease = true; 
                if (isBankIncrease) bankIn += totalAmt; else bankOut += totalAmt;

                let bankAmtStyle = isBankIncrease ? 'color: #10b981;' : 'color: #ef4444;';
                const drCrBadge = isBankIncrease 
                    ? `<span style="background-color: rgba(16, 185, 129, 0.2); color: #059669; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 8px;">CR.</span>`
                    : `<span style="background-color: rgba(239, 68, 68, 0.2); color: #ef4444; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 8px;">DR.</span>`;

                document.getElementById('bank-table-body').innerHTML += `<tr><td data-label="Date">${t.date}</td><td data-label="Particulars">${t.particulars}</td><td data-label="Type">${t.type}</td><td data-label="Amount" style="${bankAmtStyle} font-weight: bold;">₹${totalAmt} ${drCrBadge}</td><td data-label="Note">${displayNote}</td><td data-label="Action">${actionCell}</td></tr>`;
            }
        }
    });

    if(activeTab === 'expense-section') {
        const foot = document.getElementById('expense-table-foot');
        if(foot) foot.innerHTML = `<tr><td colspan="4" style="text-align: right;">Total View Expenses:</td><td colspan="3" style="color: #ef4444;">₹${expenseTotal.toLocaleString('en-IN')}</td></tr>`;
    }
    if(activeTab === 'cash-section') {
        const netCash = cashIn - cashOut;
        const netColor = netCash >= 0 ? '#10b981' : '#ef4444';
        const foot = document.getElementById('cash-table-foot');
        if(foot) foot.innerHTML = `<tr><td colspan="3" style="text-align: right;">View Totals:</td><td colspan="3"><span style="color: #10b981;">IN: ₹${cashIn.toLocaleString('en-IN')}</span> &nbsp;|&nbsp; <span style="color: #ef4444;">OUT: ₹${cashOut.toLocaleString('en-IN')}</span> &nbsp;|&nbsp; <span style="color: ${netColor}; font-weight: 800;">NET: ₹${netCash.toLocaleString('en-IN')}</span></td></tr>`;
    }
    if(activeTab === 'bank-section') {
        const netBank = bankIn - bankOut;
        const netColor = netBank >= 0 ? '#10b981' : '#ef4444';
        const foot = document.getElementById('bank-table-foot');
        if(foot) foot.innerHTML = `<tr><td colspan="3" style="text-align: right;">View Totals:</td><td colspan="3"><span style="color: #10b981;">IN: ₹${bankIn.toLocaleString('en-IN')}</span> &nbsp;|&nbsp; <span style="color: #ef4444;">OUT: ₹${bankOut.toLocaleString('en-IN')}</span> &nbsp;|&nbsp; <span style="color: ${netColor}; font-weight: 800;">NET: ₹${netBank.toLocaleString('en-IN')}</span></td></tr>`;
    }

    if (activeTab === 'audit-section') {
        auditLogs.forEach(log => {
            const old = log.originalData || {};
            const newD = log.newData || {}; 
            
            const actionStr = log.action || 'UNKNOWN';
            const originalAction = log.newData ? 'MODIFIED' : 'DELETED';
            const isRestored = actionStr === 'RESTORED';

            let statusBadge = `<strong style="${isRestored ? 'color: #6366f1;' : ''}">${actionStr}</strong>`;
            let restoreBtn = isRestored 
                ? `<button class="secondary-btn" disabled style="opacity: 0.5; cursor: not-allowed;">Restored</button>`
                : `<button class="edit-btn" onclick="restoreEntry('${log._id}')">Restore</button>`;

            let timeStr = log.dateChanged || '';
            let localTime = 'Old Record';
            if (timeStr) {
                if (!timeStr.includes('Z') && !timeStr.includes('T')) timeStr += " UTC";
                localTime = new Date(timeStr).toLocaleString();
                if (localTime === 'Invalid Date') localTime = log.dateChanged; 
            }
            
            let details = '';
            
            if (originalAction === 'MODIFIED') {
                let changes = [];
                const diff = (label, o, n) => `
                    <div style="display: flex; align-items: center; margin-bottom: 6px; font-size: 13px; gap: 8px; flex-wrap: wrap;">
                        <span style="color: var(--text-sub); min-width: 80px; text-align: right; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">${label}</span>
                        <span style="background: rgba(239, 68, 68, 0.1); color: #ef4444; padding: 2px 6px; border-radius: 4px; text-decoration: line-through;">${o}</span>
                        <span style="color: #64748b; font-size: 12px;">➔</span>
                        <span style="background: rgba(16, 185, 129, 0.1); color: #10b981; padding: 2px 6px; border-radius: 4px; font-weight: 600;">${n}</span>
                    </div>`;
                
                if (old.date !== newD.date) changes.push(diff('Date', old.date || '-', newD.date || '-'));
                if (old.type !== newD.type) changes.push(diff('Type', old.type || '-', newD.type || '-'));
                if (old.particulars !== newD.particulars) changes.push(diff('Particulars', old.particulars || '-', newD.particulars || '-'));
                if (Number(old.amount || 0) !== Number(newD.amount || 0)) changes.push(diff('Amount', `₹${Number(old.amount || 0).toLocaleString('en-IN')}`, `₹${Number(newD.amount || 0).toLocaleString('en-IN')}`));
                if ((old.category || '-') !== (newD.category || '-')) changes.push(diff('Category', old.category || '-', newD.category || '-'));
                if (old.account !== newD.account) changes.push(diff('Account', old.account || '-', newD.account || '-'));

                details = changes.length > 0 
                    ? `<div style="border-left: 2px solid var(--border-color); padding-left: 10px; margin-top: 4px;">${changes.join('')}</div>` 
                    : `<span style="color: #64748b; font-style: italic;">No specific fields changed.</span>`;
            } 
            else if (originalAction === 'DELETED') {
                let delFields = [];
                const delF = (label, val) => `
                    <div style="display: flex; align-items: center; margin-bottom: 6px; font-size: 13px; gap: 8px; flex-wrap: wrap;">
                        <span style="color: var(--text-sub); min-width: 80px; text-align: right; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">${label}</span>
                        <span style="background: rgba(239, 68, 68, 0.1); color: #ef4444; padding: 2px 6px; border-radius: 4px;">${val}</span>
                    </div>`;
                
                delFields.push(delF('Type', old.type || '-')); 
                delFields.push(delF('Date', old.date || '-'));
                delFields.push(delF('Particulars', old.particulars || '-'));
                delFields.push(delF('Amount', `₹${Number(old.amount || 0).toLocaleString('en-IN')}`));
                delFields.push(delF('Account', old.account || '-'));
                
                details = `<div style="border-left: 2px solid #ef4444; padding-left: 10px; margin-top: 4px;">${delFields.join('')}</div>`;
            }
            
            document.getElementById('audit-table-body').innerHTML += `<tr><td data-label="Log Time">${localTime}</td><td data-label="Status">${statusBadge}</td><td data-label="Record Details">${details}</td><td data-label="Action">${restoreBtn}</td></tr>`;
        });
    }
}

window.runUniversalSearch = function() {
    const query = document.getElementById('uni-search').value.toLowerCase().trim();
    const type = document.getElementById('uni-type').value;
    const start = document.getElementById('uni-start').value;
    const end = document.getElementById('uni-end').value;
    const sort = document.getElementById('uni-sort').value;

    const tbody = document.getElementById('search-table-body');
    const tfoot = document.getElementById('search-table-foot');

    if (!query && !type && !start && !end) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 40px; color: #64748b;">Enter search criteria above to find records.</td></tr>`;
        if (tfoot) tfoot.innerHTML = '';
        currentFilteredData = [];
        return;
    }

    let results = masterTransactions.filter(t => {
        const resolvedAcc = resolveAccount(t.account);
        const destAcc = t.type === 'Contra' ? getContraDestination(t) : '';
        let matchesQuery = query === '' || 
            (t.particulars && t.particulars.toLowerCase().includes(query)) ||
            (t.notes && t.notes.toLowerCase().includes(query)) ||
            (t.category && t.category.toLowerCase().includes(query)) ||
            (resolvedAcc && resolvedAcc.toLowerCase().includes(query)) ||
            (destAcc && destAcc.toLowerCase().includes(query)) ||
            (t.amount && t.amount.toString().includes(query));

        let matchesType = type === '' || t.type === type;
        let matchesStart = start ? t.date >= start : true;
        let matchesEnd = end ? t.date <= end : true;
        return matchesQuery && matchesType && matchesStart && matchesEnd;
    });

    results.sort((a, b) => {
        if (sort === 'date-desc') return new Date(b.date) - new Date(a.date);
        if (sort === 'date-asc') return new Date(a.date) - new Date(b.date);
        if (sort === 'amount-desc') return b.amount - a.amount;
        if (sort === 'amount-asc') return a.amount - b.amount;
    });

    currentFilteredData = results;
    tbody.innerHTML = '';

    if(results.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 30px;">No matching records found.</td></tr>`;
        if (tfoot) tfoot.innerHTML = '';
        return;
    }

    let searchIn = 0;
    let searchOut = 0;

    results.forEach(t => {
        const amt = Number(t.amount) || 0;
        if (t.type === 'Receipt') searchIn += amt;
        else if (t.type === 'Expense' || t.type === 'Payment' || t.type === 'Partly Expense') searchOut += amt;

        const resolvedAcc = resolveAccount(t.account);
        const destAcc = t.type === 'Contra' ? getContraDestination(t) : '';
        let editArgs = `'${t._id}', '${t.date}', '${t.type}', '${encodeURIComponent(t.particulars)}', '${t.amount}', '${t.category || ''}', '${encodeURIComponent(resolvedAcc)}', '${encodeURIComponent(t.notes || '')}', '${t.recordedBy || 'System'}', '${t.splitExpenseAmount || 0}', '${t.splitPaymentAmount || 0}', '${encodeURIComponent(destAcc)}'`;

        const editBtn = `<button class="edit-btn" onclick="openEditModal(${editArgs})">Edit</button>`;
        const delBtn = isAdminUnlocked ? `<button class="del-btn" onclick="deleteEntry('${t._id}')">Delete</button>` : `<button class="del-btn" disabled style="opacity: 0.3; cursor:not-allowed;">Locked</button>`;
        const actionCell = `${editBtn} ${delBtn}`;
        let amtColor = t.type === 'Receipt' ? '#10b981' : ((t.type === 'Expense' || t.type === 'Payment' || t.type === 'Partly Expense') ? '#ef4444' : 'inherit');
        const accDisplay = t.type === 'Contra' ? `${resolvedAcc} ➔ ${destAcc}` : resolvedAcc;
        
        tbody.innerHTML += `<tr><td data-label="Date">${t.date}</td><td data-label="Particulars">${t.particulars}</td><td data-label="Type">${t.type}</td><td data-label="Account">${accDisplay}</td><td data-label="Amount" style="color: ${amtColor}; font-weight: bold;">₹${t.amount}</td><td data-label="Action">${actionCell}</td></tr>`;
    });

    if (tfoot) {
        tfoot.innerHTML = `<tr>
            <td colspan="4" style="text-align: right; font-weight: bold;">Search Totals:</td>
            <td colspan="2">
                <span style="color: #10b981;">IN: ₹${searchIn.toLocaleString('en-IN')}</span> &nbsp;|&nbsp; 
                <span style="color: #ef4444;">OUT: ₹${searchOut.toLocaleString('en-IN')}</span>
            </td>
        </tr>`;
    }
}

window.clearUniversalSearch = function() {
    document.getElementById('uni-search').value = '';
    document.getElementById('uni-type').value = '';
    document.getElementById('uni-start').value = '';
    document.getElementById('uni-end').value = '';
    document.getElementById('uni-sort').value = 'date-desc';
    runUniversalSearch();
}

// -------------------------------------------------------------
// CATEGORY MANAGEMENT (WITH CUSTOM PROMPT MODAL)
// -------------------------------------------------------------
function renderCategories(categories) {
    const categoryDropdown = document.getElementById('category');
    const categoryTable = document.getElementById('category-table-body');
    
    if (categoryDropdown) {
        categoryDropdown.innerHTML = '<option value="" disabled selected>Select a Category...</option>';
        categories.forEach(cat => {
            if(cat && cat.name) categoryDropdown.innerHTML += `<option value="${cat.name}">${cat.name}</option>`;
        });
    }
    
    if (categoryTable) {
        categoryTable.innerHTML = '';
        categories.forEach(cat => {
            if(cat && cat.name) {
                const editBtn = `<button class="secondary-btn" onclick="editCategory('${cat._id}', '${cat.name}')">Edit</button>`;
                const delBtn = `<button class="del-btn" onclick="deleteCategory('${cat._id}')">Delete</button>`;
                
                categoryTable.innerHTML += `<tr>
                    <td data-label="Category">${cat.name}</td>
                    <td data-label="Action">${editBtn}${delBtn}</td>
                </tr>`;
            }
        });
    }
}

window.editCategory = async function(id, oldName) {
    const result = await customPrompt({
        title: 'Rename Category',
        message: `Enter a new name for category "<strong>${oldName}</strong>". All existing entries under this category will update automatically.`,
        inputLabel: 'New Category Name',
        defaultValue: oldName,
        requirePassword: false
    });

    if (!result || !result.value || result.value === oldName) return;
    
    try {
        const res = await fetch(`${API_URL}/categories/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(true),
            body: JSON.stringify({ name: result.value })
        });
        const data = await res.json();
        
        if (res.ok) {
            customAlert(`Category renamed to ${result.value}`, "success");
            loadData();
        } else {
            customAlert(data.error || "Failed to rename.", "error");
        }
    } catch (e) {
        customAlert("Network error.", "error");
    }
}

window.deleteCategory = async function(id) {
    if (await customConfirm("Are you sure you want to delete this category?")) { 
        try {
            const res = await fetch(`${API_URL}/categories/${id}`, { method: 'DELETE', headers: getAuthHeaders() }); 
            const data = await res.json();
            
            if (!res.ok) {
                return customAlert(data.error || "Failed to delete category.", "error");
            }
            
            loadData(); 
            customAlert("Category deleted.", "success");
        } catch (e) {
            customAlert("Network error.", "error");
        }
    }
}

safeSubmit('category-form', async () => {
    const catNameInput = document.getElementById('new-category-name');
    const catName = catNameInput.value.trim();
    
    const dropdown = document.getElementById('category');
    let isDuplicate = false;
    if (dropdown) {
        Array.from(dropdown.options).forEach(opt => {
            if (opt.value.toLowerCase() === catName.toLowerCase()) isDuplicate = true;
        });
    }

    if (isDuplicate) throw new Error("Category already exists!");

    const res = await fetch(`${API_URL}/categories`, { 
        method: 'POST', headers: getAuthHeaders(true), body: JSON.stringify({ name: catName }) 
    });

    let data;
    try { data = await res.json(); } catch(e) { throw new Error("Invalid Server Response"); }
    
    if (!res.ok) throw new Error(data.error || "Failed to add category.");

    catNameInput.value = '';
    await loadData(); 
    customAlert("Category added!", "success");
});

// -------------------------------------------------------------
// MULTI-BANK LOGIC (LEGACY DATA SAFE)
// -------------------------------------------------------------
function renderBanksUI() {
    const bankTable = document.getElementById('manage-banks-table-body');
    if (!bankTable) return;
    
    bankTable.innerHTML = '';
    
    if (!window.customBanks || window.customBanks.length === 0) {
        bankTable.innerHTML = `<tr><td colspan="2" style="text-align: center; padding: 20px; color: #64748b; font-style: italic;">No custom banks added yet. Default "Bank Account" is active.</td></tr>`;
        return;
    }
    
    window.customBanks.forEach((b, index) => {
        const name = getBankName(b);
        const editBtn = `<button class="secondary-btn" onclick="editBank('${name}')">Edit</button>`;
        const delBtn = `<button class="del-btn" onclick="deleteBank('${name}')">Delete</button>`;
        
        bankTable.innerHTML += `<tr>
            <td data-label="Bank Name" style="font-weight: 600; color: var(--text-main);">Bank number ${index + 1}: <span style="color: #38bdf8;">${name}</span></td>
            <td data-label="Action">${editBtn} ${delBtn}</td>
        </tr>`;
    });
}

safeSubmit('bank-form', async () => {
    const bankNameInput = document.getElementById('new-bank-name');
    const newBankName = bankNameInput.value.trim();
    
    if (!window.customBanks) window.customBanks = [];
    if (window.customBanks.length >= 10) throw new Error("Maximum of 10 custom bank accounts allowed.");
    
    if (newBankName.toLowerCase() === 'cash') throw new Error("Cannot name a bank 'Cash'.");
    
    const isDuplicate = window.customBanks.some(b => getBankName(b).toLowerCase() === newBankName.toLowerCase());
    if (isDuplicate) throw new Error("Bank name already exists.");

    // Carry over existing openingBank balance if this is the user's very first custom bank
    const initialBal = window.customBanks.length === 0 ? savedOpeningBank : 0;
    const newBankStr = newBankName + "::" + initialBal;
    const updatedBanks = [...window.customBanks, newBankStr];

    const res = await fetch(`${API_URL}/settings`, { 
        method: 'POST', headers: getAuthHeaders(true), body: JSON.stringify({ customBanks: updatedBanks }) 
    });

    if (!res.ok) throw new Error("Failed to save bank.");

    bankNameInput.value = '';
    window.customBanks = updatedBanks;
    populateAccountDropdowns();
    renderBanksUI();
    renderBankNavLinks();
    loadData();
    customAlert("Bank account added successfully!", "success");
});

window.deleteBank = async function(bankName) {
    if (!window.customBanks || window.customBanks.length <= 1) {
        return customAlert("At least 1 bank account is required. You can rename it instead.", "error");
    }

    const inUse = masterTransactions.some(t => resolveAccount(t.account) === bankName || (t.type === 'Contra' && getContraDestination(t) === bankName));
    if (inUse) {
        return customAlert(`Cannot delete "${bankName}". You must delete or move all transactions inside this bank first.`, "error");
    }

    if (await customConfirm(`Are you sure you want to permanently remove "${bankName}"?`)) { 
        const updatedBanks = window.customBanks.filter(b => getBankName(b) !== bankName);
        try {
            const res = await fetch(`${API_URL}/settings`, { 
                method: 'POST', headers: getAuthHeaders(true), body: JSON.stringify({ customBanks: updatedBanks }) 
            });
            if (!res.ok) throw new Error("Server error.");
            
            if (selectedBankStatement === bankName) selectedBankStatement = '';
            window.customBanks = updatedBanks;
            populateAccountDropdowns();
            renderBanksUI();
            renderBankNavLinks();
            loadData();
            customAlert("Bank removed.", "success");
        } catch(e) { customAlert("Failed to delete bank.", "error"); }
    }
}

window.editBank = async function(oldName) {
    const result = await customPrompt({
        title: `Rename Bank "${oldName}"`,
        message: `Enter a new name for <strong>${oldName}</strong>. All historical transactions linked to this bank will update automatically.`,
        inputLabel: 'New Bank Name',
        defaultValue: oldName,
        requirePassword: false
    });

    if (!result || !result.value || result.value === oldName) return;
    const finalName = result.value;

    if (finalName.toLowerCase() === 'cash') return customAlert("Cannot name a bank 'Cash'.", "error");
    if (window.customBanks.some(b => getBankName(b).toLowerCase() === finalName.toLowerCase())) return customAlert("Bank name already exists.", "error");

    customAlert("Updating bank name...", "info");

    try {
        const txsToUpdate = masterTransactions.filter(t => t.account === oldName || (t.type === 'Contra' && getContraDestination(t) === oldName));
        for(let t of txsToUpdate) {
            const updatedPayload = { ...t };
            if (updatedPayload.account === oldName) updatedPayload.account = finalName;
            if (updatedPayload.type === 'Contra' && getContraDestination(t) === oldName) {
                updatedPayload.toAccount = finalName;
                updatedPayload.category = finalName;
            }

            const txRes = await fetch(`${API_URL}/transactions/${t._id}`, { 
                method: 'PUT', 
                headers: getAuthHeaders(true), 
                body: JSON.stringify({ 
                    isRestore: true,
                    editorPassword: savedEditorPassword,
                    updatedData: updatedPayload 
                }) 
            });
            if (!txRes.ok) {
                const errData = await txRes.json().catch(() => ({}));
                throw new Error(errData.error || "Failed to update historical transactions.");
            }
        }

        let updatedBanks = [...window.customBanks];
        const index = updatedBanks.findIndex(b => getBankName(b) === oldName);
        const oldBalance = getBankBalance(updatedBanks[index]);
        updatedBanks[index] = finalName + "::" + oldBalance;
        
        const setRes = await fetch(`${API_URL}/settings`, { 
            method: 'POST', headers: getAuthHeaders(true), body: JSON.stringify({ customBanks: updatedBanks }) 
        });
        if (!setRes.ok) throw new Error("Failed to save bank name.");
        
        if (selectedBankStatement === oldName) selectedBankStatement = finalName;
        window.customBanks = updatedBanks;
        populateAccountDropdowns();
        renderBanksUI();
        renderBankNavLinks();
        await loadData();
        customAlert("Bank renamed and all records updated successfully!", "success");
    } catch(e) {
        customAlert(e.message || "Failed to rename bank.", "error");
    }
}


// -------------------------------------------------------------
// TRANSACTION FORM LOGIC (SPLIT + CONTRA TO-ACCOUNT)
// -------------------------------------------------------------
window.toggleSplitFields = function(mode) {
    const isEntry = mode === 'entry';
    const type = document.getElementById(isEntry ? 'type' : 'edit-type').value;
    const splitContainer = document.getElementById(isEntry ? 'split-amounts-container' : 'edit-split-amounts-container');
    const contraContainer = document.getElementById(isEntry ? 'contra-to-container' : 'edit-contra-to-container');
    const toAccountSelect = document.getElementById(isEntry ? 'to-account' : 'edit-to-account');
    const accountLabel = document.getElementById(isEntry ? 'account-label' : 'edit-account-label');
    const catSelect = document.getElementById(isEntry ? 'category' : 'edit-category');

    // Handle Split fields
    if (type === 'Partly Expense') {
        if (splitContainer) splitContainer.style.display = 'flex';
        catSelect.disabled = false;
        catSelect.required = true;
    } else {
        if (splitContainer) splitContainer.style.display = 'none';
        if (type === 'Receipt' || type === 'Contra' || type === 'Payment') { 
            catSelect.disabled = true; catSelect.required = false; catSelect.value = ''; 
        } else { 
            catSelect.disabled = false; catSelect.required = true; 
        }
    }

    // Handle Contra destination account field
    if (type === 'Contra') {
        if (contraContainer) contraContainer.style.display = 'block';
        if (toAccountSelect) toAccountSelect.required = true;
        if (accountLabel) accountLabel.innerText = 'From Account';
    } else {
        if (contraContainer) contraContainer.style.display = 'none';
        if (toAccountSelect) { toAccountSelect.required = false; toAccountSelect.value = ''; }
        if (accountLabel) accountLabel.innerText = isEntry ? 'Account' : 'Ledger';
    }
};

safeSubmit('entry-form', async () => {
    const localDate = enforceDateRules();
    if (document.getElementById('date').value > localDate) throw new Error("Future/post-dated transactions are not allowed!");

    let recordedByName = 'System';
    if (auth.currentUser && auth.currentUser.displayName) {
        recordedByName = auth.currentUser.displayName.split(' | ')[0];
    }

    const type = document.getElementById('type').value;
    const newAmount = Number(document.getElementById('amount').value);
    const fromAccount = document.getElementById('account').value;
    if(isNaN(newAmount) || newAmount <= 0) throw new Error("Please enter a valid total amount.");

    const newEntry = {
        date: document.getElementById('date').value,
        type: type,
        particulars: document.getElementById('particulars').value,
        amount: newAmount,
        category: document.getElementById('category').value,
        account: fromAccount,
        notes: document.getElementById('notes').value,
        recordedBy: recordedByName
    };
    
    if (type === 'Contra') {
        const toAccount = document.getElementById('to-account').value;
        if (!toAccount) throw new Error("Please select a Destination Account for this Contra transfer.");
        if (toAccount === fromAccount) throw new Error("From Account and To Account cannot be the same.");
        newEntry.toAccount = toAccount;
        newEntry.category = toAccount;
    }

    if (type === 'Partly Expense') {
        const expPortion = Number(document.getElementById('split-expense').value) || 0;
        const payPortion = Number(document.getElementById('split-payment').value) || 0;
        
        if (expPortion + payPortion !== newAmount) {
            throw new Error(`Math Mismatch! Your Expense (₹${expPortion}) + Payment (₹${payPortion}) equals ₹${expPortion + payPortion}, but the Total Amount above is ₹${newAmount}.`);
        }
        
        newEntry.isSplit = true;
        newEntry.splitExpenseAmount = expPortion;
        newEntry.splitPaymentAmount = payPortion;
    }
    
    customAlert("Saving transaction...", "info");
    
    const res = await fetch(`${API_URL}/transactions`, { method: 'POST', headers: getAuthHeaders(true), body: JSON.stringify(newEntry) });
    if(!res.ok) throw new Error("Failed to save to server.");
    
    document.getElementById('entry-form').reset();
    document.getElementById('split-amounts-container').style.display = 'none';
    document.getElementById('contra-to-container').style.display = 'none';
    const accLabel = document.getElementById('account-label');
    if (accLabel) accLabel.innerText = 'Account';
    
    const catSelect = document.getElementById('category');
    catSelect.disabled = false;
    catSelect.required = true;
    enforceDateRules(); 
    await loadData();
    customAlert("Transaction added successfully!", "success");
});

window.openEditModal = function(id, date, type, particulars, amount, category, account, notes, recordedBy, splitExp = 0, splitPay = 0, toAccount = '') {
    document.getElementById('edit-id').value = id;
    document.getElementById('edit-date').value = date;
    document.getElementById('edit-type').value = type;
    document.getElementById('edit-particulars').value = decodeURIComponent(particulars);
    document.getElementById('edit-amount').value = amount;
    document.getElementById('edit-account').value = decodeURIComponent(account);
    
    const decodedNotes = decodeURIComponent(notes);
    document.getElementById('edit-notes').value = decodedNotes === '-' ? '' : decodedNotes;
    
    const catDropdown = document.getElementById('edit-category');
    catDropdown.innerHTML = document.getElementById('category').innerHTML;
    
    toggleSplitFields('edit');

    if (type !== 'Receipt' && type !== 'Contra' && type !== 'Payment') { 
        catDropdown.value = category; 
    }
    
    if (type === 'Partly Expense') {
        document.getElementById('edit-split-expense').value = splitExp;
        document.getElementById('edit-split-payment').value = splitPay;
    }

    if (type === 'Contra') {
        document.getElementById('edit-to-account').value = decodeURIComponent(toAccount || '');
    }
    
    enforceDateRules(); 
    document.getElementById('edit-modal').style.display = 'flex';
}

window.closeEditModal = function() {
    document.getElementById('edit-modal').style.display = 'none';
    document.getElementById('edit-form').reset();
    document.getElementById('edit-split-amounts-container').style.display = 'none';
    document.getElementById('edit-contra-to-container').style.display = 'none';
    const editPassInput = document.getElementById('auth-editor-pass');
    if (editPassInput) editPassInput.value = '';
}

safeSubmit('edit-form', async () => {
    const localDate = enforceDateRules();
    if (document.getElementById('edit-date').value > localDate) throw new Error("Future/post-dated transactions are not allowed!");

    const id = document.getElementById('edit-id').value;
    const newDate = document.getElementById('edit-date').value;
    const newType = document.getElementById('edit-type').value;
    const newParticulars = document.getElementById('edit-particulars').value.trim();
    const newAmount = Number(document.getElementById('edit-amount').value);
    const newCategory = document.getElementById('edit-category').value;
    const newAccount = document.getElementById('edit-account').value;
    const newNotes = document.getElementById('edit-notes').value.trim();

    if(isNaN(newAmount) || newAmount <= 0) throw new Error("Please enter a valid numeric amount.");

    let recordedByName = 'System';
    if (auth.currentUser && auth.currentUser.displayName) {
        recordedByName = auth.currentUser.displayName.split(' | ')[0];
    }

    const updatedData = {
        date: newDate, type: newType, particulars: newParticulars,
        amount: newAmount, category: newCategory, account: newAccount,
        notes: newNotes, recordedBy: recordedByName 
    };

    if (newType === 'Contra') {
        const toAcc = document.getElementById('edit-to-account').value;
        if (!toAcc) throw new Error("Please select a Destination Account for this Contra transfer.");
        if (toAcc === newAccount) throw new Error("From Account and To Account cannot be the same.");
        updatedData.toAccount = toAcc;
        updatedData.category = toAcc;
    } else {
        updatedData.toAccount = '';
    }

    if (newType === 'Partly Expense') {
        const expPortion = Number(document.getElementById('edit-split-expense').value) || 0;
        const payPortion = Number(document.getElementById('edit-split-payment').value) || 0;
        
        if (expPortion + payPortion !== newAmount) {
            throw new Error(`Math Mismatch! Your Expense (₹${expPortion}) + Payment (₹${payPortion}) equals ₹${expPortion + payPortion}, but the Total Amount above is ₹${newAmount}.`);
        }
        updatedData.isSplit = true;
        updatedData.splitExpenseAmount = expPortion;
        updatedData.splitPaymentAmount = payPortion;
    } else {
        updatedData.isSplit = false;
        updatedData.splitExpenseAmount = 0;
        updatedData.splitPaymentAmount = 0;
    }
    
    const editorPassword = document.getElementById('auth-editor-pass').value.trim();
    if(!editorPassword) throw new Error("Editor Password is required.");
    
    customAlert("Updating record...", "info");
    const res = await fetch(`${API_URL}/transactions/${id}`, { 
        method: 'PUT', headers: getAuthHeaders(true), body: JSON.stringify({ editorPassword, updatedData }) 
    });
    
    let data;
    try { data = await res.json(); } catch(e) { throw new Error("Server returned an invalid response."); }

    if (res.ok) { 
        customAlert("Transaction updated successfully!", "success"); 
        closeEditModal(); 
        loadData(); 
    } else { 
        throw new Error(data.error || "Authentication failed. Did you save your Editor Password?"); 
    }
});

safeSubmit('editor-creds-form', async () => {
    const editorPassword = document.getElementById('set-editor-pass').value.trim();
    if(!editorPassword) throw new Error("Please enter a password.");

    const res = await fetch(`${API_URL}/settings`, { 
        method: 'POST', headers: getAuthHeaders(true), body: JSON.stringify({ editorPassword }) 
    });
    
    if(!res.ok) throw new Error("Failed to save password to server.");
    savedEditorPassword = editorPassword;
    customAlert("Editor Password Saved Successfully!", "success");
});

window.deleteEntry = async function(id) {
    if (!isAdminUnlocked) return customAlert("Security Block: Please log in via the Settings tab to delete records.", "error");
    if (await customConfirm("Are you sure you want to move this record to the Audit Trail?")) { 
        customAlert("Deleting...", "info");
        try {
            const res = await fetch(`${API_URL}/transactions/${id}`, { method: 'DELETE', headers: { 'admin-access': 'true', 'Authorization': `Bearer ${currentUserToken}` } }); 
            if (!res.ok) throw new Error("Failed to delete record.");
            loadData();
            customAlert("Moved to Audit Trail.", "success");
        } catch(e) {
            customAlert(e.message, "error");
        }
    }
}

window.restoreEntry = async function(logId) {
    if (!(await customConfirm("Restore this record back to its exact original state?"))) return;

    const log = masterAuditLogs.find(l => l._id === logId);
    if (!log) return customAlert("Error: Log data not found.", "error");

    const old = log.originalData;
    const txId = log.transactionId || old._id; 
    
    customAlert("Restoring...", "info");

    try {
        const baseAction = log.action.replace(' (RESTORED)', '');

        if (baseAction === 'MODIFIED') {
            const res = await fetch(`${API_URL}/transactions/${txId}`, {
                method: 'PUT',
                headers: getAuthHeaders(true),
                body: JSON.stringify({ 
                    isRestore: true, 
                    updatedData: {
                        date: old.date, type: old.type, particulars: old.particulars,
                        amount: Number(old.amount), category: old.category,
                        account: old.account, toAccount: old.toAccount || '',
                        notes: old.notes,
                        isSplit: old.isSplit || false,
                        splitExpenseAmount: old.splitExpenseAmount || 0,
                        splitPaymentAmount: old.splitPaymentAmount || 0
                    }
                })
            });
            const data = await res.json();
            if(!res.ok) throw new Error(data.error || "Server rejected the modification request.");
        } 
        else if (baseAction === 'DELETED') {
            const res = await fetch(`${API_URL}/transactions`, {
                method: 'POST',
                headers: getAuthHeaders(true),
                body: JSON.stringify({
                    date: old.date, type: old.type, particulars: old.particulars,
                    amount: Number(old.amount), category: old.category,
                    account: old.account, toAccount: old.toAccount || '',
                    notes: old.notes,
                    isSplit: old.isSplit || false,
                    splitExpenseAmount: old.splitExpenseAmount || 0,
                    splitPaymentAmount: old.splitPaymentAmount || 0
                })
            });
            const data = await res.json();
            if(!res.ok) throw new Error(data.error || "Server rejected the recreation request.");
        }

        try {
            await fetch(`${API_URL}/audit-status/${logId}`, { method: 'PUT', headers: getAuthHeaders() });
            log.action = 'RESTORED'; 
        } catch(e) { console.error(e); }
        
        loadData(); 
        customAlert("Record successfully restored!", "success");

    } catch (error) {
        customAlert("Restore failed: " + error.message, "error");
    }
};


safeSubmit('balance-form', async () => {
    const openingCash = Number(document.getElementById('opening-cash').value);
    let openingBank = 0;
    let updatedBanks = [...(window.customBanks || [])];

    if (!window.customBanks || window.customBanks.length === 0) {
        openingBank = Number(document.getElementById('opening-bank-default').value);
    } else {
        const inputs = document.querySelectorAll('.dynamic-bank-input');
        updatedBanks = Array.from(inputs).map(input => {
            return input.getAttribute('data-bank-name') + "::" + (Number(input.value) || 0);
        });
    }

    const res = await fetch(`${API_URL}/settings`, { 
        method: 'POST', headers: getAuthHeaders(true), 
        body: JSON.stringify({ openingCash, openingBank, customBanks: updatedBanks, isAdminOverride: isAdminUnlocked }) 
    });
    if(!res.ok) throw new Error("Failed to save balances.");
    window.customBanks = updatedBanks;
    loadData(); 
    customAlert("Opening Balances Updated!", "success");
});

// -------------------------------------------------------------
// FIREBASE AUTHENTICATION & PROFILE BACKUP LOGIC
// -------------------------------------------------------------

onAuthStateChanged(auth, async (user) => {
    if (user) {
        if (!user.emailVerified) {
            currentUserToken = null;
            document.getElementById('global-login-wall').style.display = 'flex';
            document.querySelector('.app-window').style.display = 'none';
            return;
        }

        currentUserToken = await user.getIdToken();
        document.getElementById('global-login-wall').style.display = 'none';
        document.querySelector('.app-window').style.display = 'flex'; 
        
        let rawDisplay = user.displayName || '';
        const backupKey = `thunder_profile_${user.uid}`;

        if (!rawDisplay.includes(' | ')) {
            const savedBackup = localStorage.getItem(backupKey);
            if (savedBackup && savedBackup.includes(' | ')) {
                rawDisplay = savedBackup;
                await updateProfile(user, { displayName: rawDisplay });
            } else {
                const defaultUser = user.email ? user.email.split('@')[0] : 'User';
                const defaultName = rawDisplay || 'N/A';
                rawDisplay = `${defaultUser} | ${defaultName} | N/A`;
            }
        } else {
            localStorage.setItem(backupKey, rawDisplay);
        }

        const userDetails = rawDisplay.split(' | ');
        document.getElementById('profile-username').innerText = userDetails[0] || 'N/A';
        document.getElementById('profile-fullname').innerText = userDetails[1] || 'N/A';
        document.getElementById('profile-phone').innerText = userDetails[2] || 'N/A';
        document.getElementById('profile-email').innerText = user.email || 'N/A';
        
        await loadData();
    } else {
        currentUserToken = null;
        document.getElementById('global-login-wall').style.display = 'flex';
        document.querySelector('.app-window').style.display = 'none';
    }
});

// SIGN UP FORM
const formSignup = document.getElementById('form-signup');
if (formSignup) {
    formSignup.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fullname = document.getElementById('signup-fullname').value.trim();
        const phone = document.getElementById('signup-phone').value.trim();
        const username = document.getElementById('signup-username').value.trim();
        const rawEmail = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value;
        const confirmPass = document.getElementById('signup-password-confirm').value;
        
        const btn = document.getElementById('btn-signup');
        const errorEl = document.getElementById('error-signup');

        const emailCheck = validateTrustedEmail(rawEmail);
        if (!emailCheck.valid) {
            errorEl.innerText = emailCheck.error;
            errorEl.style.display = 'block';
            return;
        }
        const email = emailCheck.email;

        if (!/^\d{10}$/.test(phone)) {
            errorEl.innerText = "Phone number must be exactly 10 digits.";
            errorEl.style.display = 'block';
            return;
        }
        
        if (password !== confirmPass) {
            errorEl.innerText = "Passwords do not match!";
            errorEl.style.display = 'block';
            return;
        }

        btn.innerText = "Creating Account...";
        btn.disabled = true;
        errorEl.style.display = 'none';

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const combinedProfile = `${username} | ${fullname} | ${phone}`;
            localStorage.setItem(`thunder_profile_${userCredential.user.uid}`, combinedProfile);

            await updateProfile(userCredential.user, { 
                displayName: combinedProfile 
            });

            await sendEmailVerification(userCredential.user);
            await signOut(auth);
            
            customAlert("Account created! 📩 Please check your inbox to verify your email.", "success");
            document.getElementById('form-signup').reset();
            toggleAuth('login');
        } catch (error) {
            if (error.code === 'auth/email-already-in-use') {
                try {
                    const tempCred = await signInWithEmailAndPassword(auth, email, password);
                    if (!tempCred.user.emailVerified) {
                        await sendEmailVerification(tempCred.user);
                        await signOut(auth);
                        customAlert("🚨 Email exists but is unverified. A NEW link has been sent to your inbox!", "warning");
                        toggleAuth('login');
                    } else {
                        await signOut(auth);
                        customAlert("Account already exists and is verified. Please log in.", "info");
                        toggleAuth('login');
                    }
                    return; 
                } catch (silentErr) {
                    errorEl.innerText = "Email already in use. Please log in.";
                    errorEl.style.display = 'block';
                    btn.innerText = "Create Account";
                    btn.disabled = false;
                    return;
                }
            }
            let cleanMessage = "An error occurred. Please try again.";
            if (error.code === 'auth/weak-password') cleanMessage = "Password should be at least 6 characters.";
            if (error.code === 'auth/invalid-email') cleanMessage = "Invalid email format.";
            errorEl.innerText = cleanMessage;
            errorEl.style.display = 'block';
        } finally {
            btn.innerText = "Create Account";
            btn.disabled = false;
        }
    });
}

// LOG IN FORM
const formLogin = document.getElementById('form-login');
if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rawEmail = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const btn = document.getElementById('btn-login');
        const errorEl = document.getElementById('error-login');

        const emailCheck = validateTrustedEmail(rawEmail);
        if (!emailCheck.valid) {
            errorEl.innerText = emailCheck.error;
            errorEl.style.display = 'block';
            return;
        }
        const email = emailCheck.email;
        
        btn.innerText = "Authenticating...";
        btn.disabled = true;
        errorEl.style.display = 'none';

        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            if (!userCredential.user.emailVerified) {
                await sendEmailVerification(userCredential.user);
                await signOut(auth);
                customAlert("🚨 Email not verified. A NEW link has been sent to your inbox.", "warning");
                btn.innerText = "Access Vault";
                btn.disabled = false;
                return;
            }
            btn.innerText = "Access Vault";
            btn.disabled = false;
            customAlert("Welcome back!", "success");
        } catch (error) {
            errorEl.innerText = "Incorrect email or password.";
            errorEl.style.display = 'block';
            btn.innerText = "Access Vault";
            btn.disabled = false;
        }
    });
}

// FORGOT PASSWORD HANDLER
const btnForgotPass = document.getElementById('btn-forgot-password');
if (btnForgotPass) {
    btnForgotPass.addEventListener('click', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const errorEl = document.getElementById('error-login');

        if (!email) {
            errorEl.style.color = '#f59e0b';
            errorEl.innerText = "Please enter your Registered Email Address in the box above first, then click Forgot Password.";
            errorEl.style.display = 'block';
            return;
        }

        if (btnForgotPass.dataset.submitting === 'true') return;
        btnForgotPass.dataset.submitting = 'true';

        try {
            btnForgotPass.innerText = "Sending Secure Link...";
            errorEl.style.display = 'none';
            await sendPasswordResetEmail(auth, email);
            errorEl.style.color = '#10b981';
            errorEl.innerText = "✅ Password reset link sent to your inbox!";
            errorEl.style.display = 'block';
        } catch (err) {
            errorEl.style.color = '#ef4444';
            errorEl.innerText = err.message;
            errorEl.style.display = 'block';
        } finally {
            btnForgotPass.innerText = "Forgot Password?";
            setTimeout(() => { btnForgotPass.dataset.submitting = 'false'; }, 3000);
        }
    });
}

window.globalLogout = function() {
    signOut(auth).then(() => { window.location.reload(); });
};

safeSubmit('settings-auth-form', async () => {
    const rawEmail = document.getElementById('settings-email').value.trim();
    const pass = document.getElementById('settings-password').value;
    const errorEl = document.getElementById('settings-auth-error');
    const btn = document.getElementById('settings-auth-form').querySelector('button');

    const emailCheck = validateTrustedEmail(rawEmail);
    if (!emailCheck.valid) {
        errorEl.innerText = emailCheck.error;
        errorEl.style.display = 'block';
        return;
    }
    const email = emailCheck.email;
    
    if (auth.currentUser && email !== auth.currentUser.email.toLowerCase()) {
        errorEl.innerText = "Access Denied: Incorrect Email or Password.";
        errorEl.style.display = 'block';
        return;
    }
    
    btn.innerText = "Verifying...";
    errorEl.style.display = 'none';
    
    try {
        await signInWithEmailAndPassword(auth, email, pass);
        isAdminUnlocked = true;
        document.getElementById('admin-login-box').style.display = 'none';
        document.getElementById('admin-zone').style.display = 'block';
        document.getElementById('audit-tab-btn').style.display = 'inline-block';
        
        document.getElementById('settings-auth-form').reset();
        customAlert("Admin settings unlocked.", "success");
        processAndRenderTables(); 
    } catch (error) {
        errorEl.innerText = "Access Denied: Incorrect Email or Password.";
        errorEl.style.display = 'block';
    } finally {
        btn.innerText = "Unlock Settings";
    }
});

window.logoutAdmin = function() {
    isAdminUnlocked = false;
    document.getElementById('admin-zone').style.display = 'none';
    document.getElementById('audit-tab-btn').style.display = 'none';
    document.getElementById('admin-login-box').style.display = 'block';
    
    customAlert("Admin settings locked.", "info");
    const settingsTabBtn = document.querySelector('button[onclick*="settings-section"]');
    if(settingsTabBtn) openTab({ currentTarget: settingsTabBtn }, 'settings-section');
};

// ==========================================
// CRITICAL OPERATIONS
// ==========================================
function startTimerUI() {
    document.getElementById('initiate-clean-btn').style.display = 'none';
    document.getElementById('deep-clean-confirm-input').disabled = true;
    document.getElementById('timer-container').style.display = 'block';
    updateTimerUI();
    deepCleanTimer = setInterval(() => {
        timeLeft--;
        updateTimerUI();
        if (timeLeft <= 0) { clearInterval(deepCleanTimer); executeDeepClean(); }
    }, 1000);
}

function updateTimerUI() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    document.getElementById('countdown-display').innerText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

async function executeDeepClean() {
    try {
        const res = await fetch(`${API_URL}/deep-clean`, { method: 'POST', headers: getAuthHeaders(true), body: JSON.stringify({ userId: auth.currentUser.uid }) });
        if(res.ok) {
            customAlert('Your data has been completely wiped.', "success");
            auth.signOut().then(() => location.reload());
        }
    } catch (err) { console.error('Clean failed:', err); }
}

document.getElementById('factory-reset-btn').addEventListener('click', async () => {
    const confirmText = document.getElementById('reset-confirm-input').value;
    if (confirmText !== 'CLEAR-BALANCES') return customAlert('Type CLEAR-BALANCES exactly.', "warning");
    try {
        const res = await fetch(`${API_URL}/reset-balances`, { method: 'POST', headers: getAuthHeaders(true), body: JSON.stringify({ userId: auth.currentUser.uid }) });
        if(res.ok) { document.getElementById('reset-confirm-input').value = ''; location.reload(); }
    } catch (err) { console.error('Reset failed:', err); }
});

document.getElementById('initiate-clean-btn').addEventListener('click', async () => {
    const confirmText = document.getElementById('deep-clean-confirm-input').value;
    if (confirmText !== 'DELETE-MY-DATA') return customAlert('Type DELETE-MY-DATA exactly.', "warning");
    await fetch(`${API_URL}/schedule-clean`, { method: 'POST', headers: getAuthHeaders() });
    timeLeft = 3600; startTimerUI(); customAlert("Data wipe scheduled.", "info");
});

document.getElementById('cancel-clean-btn').addEventListener('click', async () => {
    clearInterval(deepCleanTimer);
    await fetch(`${API_URL}/cancel-clean`, { method: 'POST', headers: getAuthHeaders() });
    document.getElementById('initiate-clean-btn').style.display = 'inline-block';
    document.getElementById('deep-clean-confirm-input').disabled = false;
    document.getElementById('deep-clean-confirm-input').value = '';
    document.getElementById('timer-container').style.display = 'none';
    customAlert('Deep clean safely cancelled.', "success");
});

// ==========================================
// PROFILE LOGIC
// ==========================================
safeSubmit('update-profile-form', async () => {
    const btn = document.getElementById('update-profile-form').querySelector('button');
    const newUsernameEl = document.getElementById('update-username');
    const newUsernameInput = newUsernameEl ? newUsernameEl.value.trim() : '';
    const newNameInput = document.getElementById('update-fullname').value.trim();
    const newPhoneInput = document.getElementById('update-phone').value.trim();
    
    if (!newUsernameInput && !newNameInput && !newPhoneInput) {
        throw new Error("Enter a username, full name, or phone number to update.");
    }

    if (newPhoneInput && !/^\d{10}$/.test(newPhoneInput)) {
        throw new Error("Phone number must be exactly 10 digits.");
    }

    btn.innerText = "Saving...";
    try {
        let currentUsername = document.getElementById('profile-username').innerText;
        let currentName = document.getElementById('profile-fullname').innerText;
        let currentPhone = document.getElementById('profile-phone').innerText;

        const finalUsername = newUsernameInput || (currentUsername !== '...' ? currentUsername : 'User');
        const finalName = newNameInput || (currentName !== '...' ? currentName : 'N/A');
        const finalPhone = newPhoneInput || (currentPhone !== '...' ? currentPhone : 'N/A');
        const combinedProfile = `${finalUsername} | ${finalName} | ${finalPhone}`;
        
        localStorage.setItem(`thunder_profile_${auth.currentUser.uid}`, combinedProfile);
        await updateProfile(auth.currentUser, { displayName: combinedProfile });
        await fetch(`${API_URL}/settings`, {
            method: 'POST',
            headers: getAuthHeaders(true),
            body: JSON.stringify({
                profileUsername: finalUsername,
                profileFullname: finalName,
                profilePhone: finalPhone
            })
        });

        document.getElementById('profile-username').innerText = finalUsername;
        document.getElementById('profile-fullname').innerText = finalName;
        document.getElementById('profile-phone').innerText = finalPhone;
        document.getElementById('update-profile-form').reset();
        customAlert("Profile details updated permanently!", "success");
    } finally {
        btn.innerText = "Save Details";
    }
});

safeSubmit('change-password-form', async () => {
    const oldPass = document.getElementById('old-password').value;
    const newPass = document.getElementById('new-password').value;
    const confirmPass = document.getElementById('confirm-new-password').value;
    const btn = document.getElementById('change-password-form').querySelector('button');

    if (newPass !== confirmPass) throw new Error("New passwords do not match!");
    
    btn.innerText = "Verifying...";
    try {
        const credential = EmailAuthProvider.credential(auth.currentUser.email, oldPass);
        await reauthenticateWithCredential(auth.currentUser, credential);
        await updatePassword(auth.currentUser, newPass);
        customAlert("Password updated securely!", "success");
        document.getElementById('change-password-form').reset();
    } finally { btn.innerText = "Update Password"; }
});

// ==========================================
// IN-APP CONTACT SYSTEM
// ==========================================
window.openContactModal = function() {
    const phoneInput = document.getElementById('contact-phone');
    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    
    if (auth.currentUser && auth.currentUser.emailVerified) {
        const uiFullname = document.getElementById('profile-fullname')?.innerText || 'User';
        const uiPhone = document.getElementById('profile-phone')?.innerText || 'N/A';

        nameInput.value = (uiFullname !== '...' && uiFullname !== 'N/A') ? uiFullname : '';
        phoneInput.value = (uiPhone !== '...' && uiPhone !== 'N/A') ? uiPhone : '';
        emailInput.value = auth.currentUser.email;

        [phoneInput, nameInput, emailInput].forEach(f => {
            if (f) {
                f.readOnly = true;
                f.style.opacity = '0.65';
                f.style.cursor = 'not-allowed';
            }
        });
    } else {
        [phoneInput, nameInput, emailInput].forEach(f => {
            if (f) {
                f.value = '';
                f.readOnly = false;
                f.style.opacity = '1';
                f.style.cursor = 'text';
            }
        });
    }
    
    document.getElementById('contact-modal').style.display = 'flex';
    if (window.innerWidth <= 768 && typeof toggleMobileMenu === 'function') toggleMobileMenu(true);
};

window.closeContactModal = function() {
    document.getElementById('contact-modal').style.display = 'none';
    document.getElementById('contact-form').reset();
};

safeSubmit('contact-form', async () => {
    const rawEmail = document.getElementById('contact-email').value.trim();
    const emailCheck = validateTrustedEmail(rawEmail);
    if (!emailCheck.valid) throw new Error(emailCheck.error);

    const phoneVal = document.getElementById('contact-phone').value.trim();
    if (!/^\d{10}$/.test(phoneVal)) throw new Error("Phone number must be exactly 10 digits.");

    const btn = document.getElementById('contact-submit-btn');
    btn.innerText = "Sending...";

    const nameVal = document.getElementById('contact-name').value.trim();
    
    let extractedUsername = 'User';
    if (auth.currentUser && auth.currentUser.displayName) {
        const parts = auth.currentUser.displayName.split(' | ');
        if (parts[0] && parts[0] !== '...' && parts[0] !== 'N/A') {
            extractedUsername = parts[0];
        }
    }

    let formattedName = nameVal;
    let userStatusTag = 'Login Wall / Guest';

    if (auth.currentUser && auth.currentUser.emailVerified) {
        formattedName = `${nameVal} (@${extractedUsername} | 📞 ${phoneVal})`;
        userStatusTag = 'Verified Vault User';
    } else {
        formattedName = `${nameVal} (📞 ${phoneVal} - Guest)`;
    }

    const payload = {
        name: formattedName,
        email: emailCheck.email,
        subject: document.getElementById('contact-subject').value.trim(),
        message: document.getElementById('contact-message').value.trim(),
        userStatus: userStatusTag
    };

    try {
        const res = await fetch(`${API_URL}/support`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to send message.");
        
        customAlert("Message sent! Support will review your query shortly.", "success");
        closeContactModal();
    } finally {
        btn.innerText = "Send Message";
    }
});