declare const XLSX: any;

function escapeHtml(str: any): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const PermissionService = {
  isSpecializedAgent(email: string): boolean {
    const lowerEmail = email ? email.toLowerCase().trim() : '';
    return lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br';
  },

  isAdminRole(user: any): boolean {
    return user && user.type === 'admin' && user.role === 'admin' && !this.isSpecializedAgent(user.email);
  },

  canAccessCompany(user: any, companyName: string): boolean {
    if (!user || !companyName) return false;
    if (user.type === 'user') {
      return user.company?.toLowerCase().trim() === companyName.toLowerCase().trim();
    }
    if (this.isAdminRole(user)) {
      return true;
    }
    const lowerCompany = companyName.toLowerCase().trim();
    if (this.isSpecializedAgent(user.email)) {
      return lowerCompany === 'filtros brasil';
    }
    if (user.companiesPermitted) {
      const allowed = user.companiesPermitted
        .split(',')
        .map((c: string) => c.trim().toLowerCase())
        .filter(Boolean);
      return allowed.includes(lowerCompany);
    }
    return false;
  },

  canViewTicket(user: any, ticket: any, ticketContactCompany: string): boolean {
    if (!user || !ticket) return false;
    if (user.type === 'user') {
      return ticket.contactId === user.id;
    }
    if (this.isAdminRole(user)) {
      return true;
    }
    if (this.isSpecializedAgent(user.email)) {
      const isFiltrosBrasil = ticketContactCompany?.toLowerCase().trim() === 'filtros brasil';
      const isAssignedToSelf = ticket.agent === user.id;
      return isFiltrosBrasil && isAssignedToSelf;
    }
    return this.canAccessCompany(user, ticketContactCompany);
  },

  canEditTicket(user: any, ticket: any, ticketContactCompany: string): boolean {
    return this.canViewTicket(user, ticket, ticketContactCompany);
  },

  canDeleteTicket(user: any, ticket: any, ticketContactCompany: string): boolean {
    return this.isAdminRole(user);
  },

  canManageAgents(user: any): boolean {
    return this.isAdminRole(user);
  },

  canAccessSettings(user: any): boolean {
    if (!user) return false;
    if (user.type !== 'admin') return false;
    if (this.isSpecializedAgent(user.email)) return false;
    return user.role === 'admin';
  },

  canViewContacts(user: any): boolean {
    return user && user.type === 'admin';
  },

  canAssignTicket(user: any): boolean {
    return user && user.type === 'admin';
  }
};

const TMAX_LOGO_SVG = `
<svg viewBox="0 0 100 100" style="width:100%;height:100%" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M25 5 L48 20.3 L48 51.5 L25 36.2 Z" fill="#f97316" />
  <path d="M25 48.5 L48 63.8 L48 95 L25 79.7 Z" fill="#f97316" />
  <path d="M52 26 L80 50 L52 74 Z" fill="#f97316" />
</svg>
`;

let DB: any = {
  contacts: [],
  agents: [],
  groups: [],
  categories: [],
  categoriesByCompany: {},
  tickets: [],
  nextId: 1,
  brand: {},
  ticketFields: []
};

let currentUser: any = null;
let currentUserType: any = null;

const _originalFetch = window.fetch;
const fetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (currentUser && currentUser.email) {
    init = init || {};
    init.headers = init.headers || {};
    if (init.headers instanceof Headers) {
      init.headers.set('X-User-Email', currentUser.email);
      init.headers.set('X-User-Type', currentUserType || 'user');
    } else if (Array.isArray(init.headers)) {
      init.headers.push(['X-User-Email', currentUser.email]);
      init.headers.push(['X-User-Type', currentUserType || 'user']);
    } else {
      (init.headers as any)['X-User-Email'] = currentUser.email;
      (init.headers as any)['X-User-Type'] = currentUserType || 'user';
    }
  }
  return _originalFetch(input, init);
};

try {
  Object.defineProperty(window, 'fetch', {
    value: fetch,
    configurable: true,
    writable: true
  });
} catch (e) {
  console.warn('Could not redefine window.fetch, falling back to local shadowed fetch', e);
}
let activeAdminTicketId: number | null = null;
let activeUserTicketId: number | null = null;
let editingContactId: any = null;
let viewingContactId: any = null;
let userFilter = 'all';

let currentPage = 1;
const ticketsPerPage = 15;
let userTicketPage = 1;
const userTicketsPerPage = 5;
let contactPage = 1;
const contactsPerPage = 15;

let usersConfigCurrentPage = 1;
const usersConfigPerPage = 100;
let lastSelectedCompany = 'all';
const selectedUsersConfigIds = new Set<string>();

let ntAttachmentData: any = null;
let importFileData: any = null;
let feEditingIdx = -1;

let selectedFilesToUpload: File[] = [];
let attachmentsInitialized = false;

function initNewTicketAttachments() {
  selectedFilesToUpload = [];
  const previewEl = document.getElementById('nt-files-preview');
  if (previewEl) previewEl.innerHTML = '';

  const dropzone = document.getElementById('nt-dropzone');
  const fileInput = document.getElementById('nt-file-input') as HTMLInputElement;

  if (!dropzone || !fileInput) return;

  if (attachmentsInitialized) return;
  attachmentsInitialized = true;

  // Prevent default drag behaviors
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
    }, false);
  });

  // Highlight drop area when item is dragged over it
  ['dragenter', 'dragover'].forEach((eventName) => {
    dropzone.addEventListener(eventName, () => {
      dropzone.style.borderColor = 'var(--blue)';
      dropzone.style.background = 'rgba(59, 130, 246, 0.05)';
    }, false);
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    dropzone.addEventListener(eventName, () => {
      dropzone.style.borderColor = 'var(--border)';
      dropzone.style.background = 'var(--bg3)';
    }, false);
  });

  // Handle dropped files
  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (dt && dt.files) {
      handleSelectedFiles(dt.files);
    }
  });

  // Handle selected files via input
  fileInput.addEventListener('change', () => {
    if (fileInput.files) {
      handleSelectedFiles(fileInput.files);
    }
  });
}

const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv'];

function handleSelectedFiles(files: FileList) {
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();

    // Size limit: 20MB
    if (file.size > 20 * 1024 * 1024) {
      toast(`O arquivo "${file.name}" excede o limite de 20MB.`, 'error');
      continue;
    }

    // Format check
    if (!allowedExtensions.includes(ext)) {
      toast(`Formato de arquivo não permitido: ${ext}`, 'error');
      continue;
    }

    // Check duplicate
    if (selectedFilesToUpload.some(f => f.name === file.name && f.size === file.size)) {
      continue;
    }

    selectedFilesToUpload.push(file);
  }

  renderSelectedFilesPreview();
}

function renderSelectedFilesPreview() {
  const previewEl = document.getElementById('nt-files-preview');
  if (!previewEl) return;

  if (selectedFilesToUpload.length === 0) {
    previewEl.innerHTML = '';
    return;
  }

  previewEl.innerHTML = selectedFilesToUpload.map((file, index) => {
    const sizeStr = formatBytes(file.size);
    return `
      <div style="display: flex; align-items: center; justify-content: space-between; background: var(--bg2); border: 1px solid var(--border); border-radius: 6px; padding: 6px 12px; font-size: 13px;">
        <div style="display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1;">
          <span style="font-size: 16px;">📄</span>
          <span style="font-weight: 500; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${file.name}</span>
          <span style="color: var(--text3); font-size: 11px; flex-shrink: 0;">(${sizeStr})</span>
        </div>
        <button type="button" class="btn-icon" style="border: none; padding: 2px 6px; font-size: 11px; cursor: pointer; color: var(--red); display: inline-flex; align-items: center;" onclick="removeSelectedFile(${index})">Remover</button>
      </div>
    `;
  }).join('');
}

function removeSelectedFile(index: number) {
  selectedFilesToUpload.splice(index, 1);
  renderSelectedFilesPreview();
}

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

(window as any).removeSelectedFile = removeSelectedFile;

// --- COMMON HELPERS ---
function getInitials(n: string) {
  return (n || '?').split(' ').map(w => w[0] || '').join('').toUpperCase().slice(0, 2) || '?';
}

function colorFor(n: string) {
  const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#f97316'];
  let h = 0;
  for (let i = 0; i < (n || '').length; i++) h = (n.charCodeAt(i) + ((h << 5) - h));
  return colors[Math.abs(h) % colors.length];
}

function fmtDate(d: string) {
  if (!d) return '--';
  const dt = new Date(d);
  return dt.toLocaleDateString('pt-BR') + ' ' + dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function fmtDateShort(d: string) {
  if (!d) return '--';
  return new Date(d).toLocaleDateString('pt-BR');
}

function relTime(d: string) {
  if (!d) return '--';
  const diff = (Date.now() - new Date(d).getTime()) / 1000;
  if (diff < 60) return 'agora';
  if (diff < 3600) return 'há ' + Math.floor(diff / 60) + ' min';
  if (diff < 86400) return 'há ' + Math.floor(diff / 3600) + 'h';
  return 'há ' + Math.floor(diff / 86400) + ' dias';
}

function statusBadge(s: string) {
  const m: Record<string, string> = { open: 'ticket-badge-new', progress: 'ticket-badge-progress', closed: 'ticket-badge-closed', resolved: 'ticket-badge-resolved' };
  const l: Record<string, string> = { open: 'Novo', progress: 'Em andamento', closed: 'Encerrado', resolved: 'Resolvido' };
  return '<span class="' + (m[s] || 'ticket-badge-closed') + '">' + (l[s] || s) + '</span>';
}

function toast(msg: string, type = 'info') {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = (type === 'success' ? '✅ ' : type === 'error' ? '❌ ' : 'ℹ️ ') + msg;
  c.appendChild(t);
  setTimeout(() => { if (t.parentNode) t.parentNode.removeChild(t); }, 3500);
}

// --- DATABASE STATE SYNC ---
function loadDB(callback?: () => void) {
  fetch('/api/db')
    .then(res => res.json())
    .then(data => {
      DB = data;
      
      // 1. Perform migration for "1Tabeliao" -> "1º Tabelião" (In-memory only on load)
      if (DB && Array.isArray(DB.contacts)) {
        DB.contacts.forEach((c: any) => {
          if (c.company === '1Tabeliao') {
            c.company = '1º Tabelião';
          }
        });
      }

      // 2. Fallback check for DB.companies (In-memory only on load)
      if (!DB.companies || DB.companies.length === 0) {
        const uniqueComps = Array.from(new Set((DB.contacts || []).map((c: any) => c.company).filter(Boolean) as string[]));
        DB.companies = uniqueComps.map((name, i) => ({ id: 'comp-' + Math.random().toString(36).substr(2, 9), name }));
      }

      // Re-trigger layout paints
      applyBrand();
      applyLoginBrand();
      
      if (callback) {
        callback();
      } else {
        const sessionRestored = renderRestoredSession();
        if (!sessionRestored) {
          showScreen('screen-login');
        }
      }
    })
    .catch(err => {
      console.error('Failed to sync DB with backend:', err);
    });
}

function fastRestoreSession() {
  const cachedUser = localStorage.getItem('currentUser') || sessionStorage.getItem('currentUser');
  const cachedUserType = localStorage.getItem('currentUserType') || sessionStorage.getItem('currentUserType');
  
  if (cachedUser && cachedUserType) {
    try {
      currentUser = JSON.parse(cachedUser);
      currentUserType = cachedUserType;
      updateAppUserAvatars();
    } catch (e) {
      currentUser = null;
      currentUserType = null;
    }
  }
}

function renderRestoredSession() {
  if (!currentUser || !currentUserType) return false;
  
  const cachedAdminPage = localStorage.getItem('currentAdminPage') || sessionStorage.getItem('currentAdminPage');
  
  if (currentUserType === 'admin') {
    // Validate that agent still exists and has the same password (session expiration / user deletion)
    const agent = DB.agents.find((a: any) => a.email.toLowerCase() === currentUser.email.toLowerCase());
    if (!agent || agent.pass !== currentUser.pass) {
      logout();
      toast('Sessão expirada. Por favor, faça login novamente.', 'error');
      return false;
    }
    
    // Update local user reference with any backend updates
    currentUser = { ...agent };
    if (localStorage.getItem('currentUser')) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    } else {
      sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
    
    showScreen('screen-admin');
    applyBrand();
    const mn = document.getElementById('admin-menu-name');
    if (mn) mn.textContent = currentUser.name;
    applyRolePermissions();
    populateAdminSelects();
    
    const page = cachedAdminPage || 'page-tickets';
    const sidebarBtn = document.getElementById('sb-' + page.replace('page-', '')) || document.getElementById('sb-tickets');
    showAdminPage(page, sidebarBtn);
    
    if (currentUser.role === 'agent') {
      document.body.classList.add('role-agent');
    } else {
      document.body.classList.remove('role-agent');
    }
    renderAdminTickets();
    checkDeepLinkTicket();
    return true;
  } else if (currentUserType === 'user') {
    // Validate that contact still exists and has the same password
    const contact = DB.contacts.find((c: any) => c.email.toLowerCase() === currentUser.email.toLowerCase());
    if (!contact || contact.pass !== currentUser.pass) {
      logout();
      toast('Sessão expirada. Por favor, faça login novamente.', 'error');
      return false;
    }
    
    // Update local user reference with any backend updates
    currentUser = { ...contact };
    if (localStorage.getItem('currentUser')) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    } else {
      sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
    
    showScreen('screen-user');
    applyPortalBrand();
    const pun = document.getElementById('portal-username');
    if (pun) pun.textContent = currentUser.name;
    populateUserSelects();
    goToUserPage(1);
    checkDeepLinkTicket();
    return true;
  }
  return false;
}

function saveDB() {
  fetch('/api/db', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(DB)
  })
  .then(res => {
    if (!res.ok) throw new Error('Database sync failed');
    return res.json();
  })
  .then(() => {
    loadDBAndRefresh();
  })
  .catch(err => {
    console.error('Server sync failed:', err);
    toast('Erro ao sincronizar com o banco de dados principal.', 'error');
  });
}

// --- SCREEN HANDLING ---
function showScreen(id: string) {
  const screens = ['screen-loading', 'screen-login', 'screen-admin-login', 'screen-user', 'screen-admin', 'screen-forgot', 'screen-reset-password'];
  screens.forEach(s => {
    const el = document.getElementById(s);
    if (el) {
      if (s === id) {
        el.style.display = 'flex';
        el.classList.add('active');
      } else {
        el.style.display = 'none';
        el.classList.remove('active');
      }
    }
  });
}

function openModal(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.style.display = 'flex';
  }
  if (id === 'modal-new-ticket') {
    try { rebuildUserForm(); } catch (e) {}
    try { initNewTicketAttachments(); } catch (e) {}
    try { populateUserSelects(); } catch (e) {}
  }
  if (id === 'modal-new-agent') {
    try { populateAgentCompaniesCheckboxes('na-permitted-companies', ''); } catch (e) {}
  }
}

function closeModal(id: string) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

// --- LOGIN & AUTHENTICATION ---
function doLogin() {
  const emailEl = document.getElementById('login-email') as HTMLInputElement;
  const passEl = document.getElementById('login-pass') as HTMLInputElement;
  const email = emailEl?.value.trim() || '';
  const pass = passEl?.value || '';
  const errEl = document.getElementById('login-error');
  if (errEl) errEl.style.display = 'none';

  fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, pass })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      currentUser = DB.contacts.find((c: any) => c.email === email) || data.user;
      currentUserType = 'user';
      
      const rememberEl = document.getElementById('remember') as HTMLInputElement;
      const remember = rememberEl ? rememberEl.checked : false;
      
      if (remember) {
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        localStorage.setItem('currentUserType', currentUserType);
        sessionStorage.removeItem('currentUser');
        sessionStorage.removeItem('currentUserType');
      } else {
        sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        sessionStorage.setItem('currentUserType', currentUserType);
        localStorage.removeItem('currentUser');
        localStorage.removeItem('currentUserType');
      }
      
      const pun = document.getElementById('portal-username');
      if (pun) pun.textContent = currentUser.name;
      updateAppUserAvatars();
      applyPortalBrand();
      populateUserSelects();
      userFilter = 'all';
      showScreen('screen-user');
      renderUserTickets();
      checkDeepLinkTicket();
    } else {
      if (errEl) errEl.style.display = 'block';
    }
  })
  .catch(err => {
    console.error('Login error:', err);
    toast('Conexão recusada pelo servidor.', 'error');
  });
}

function doAdminLogin() {
  const emailEl = document.getElementById('admin-email') as HTMLInputElement;
  const passEl = document.getElementById('admin-pass') as HTMLInputElement;
  const email = emailEl?.value.trim() || '';
  const pass = passEl?.value || '';
  const errEl = document.getElementById('admin-login-error');
  if (errEl) errEl.style.display = 'none';

  fetch('/api/auth/admin-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, pass })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      currentUser = DB.agents.find((a: any) => a.email === email) || data.agent;
      currentUserType = 'admin';
      
      const rememberEl = document.getElementById('admin-remember') as HTMLInputElement;
      const remember = rememberEl ? rememberEl.checked : false;
      
      if (remember) {
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        localStorage.setItem('currentUserType', currentUserType);
        sessionStorage.removeItem('currentUser');
        sessionStorage.removeItem('currentUserType');
      } else {
        sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        sessionStorage.setItem('currentUserType', currentUserType);
        localStorage.removeItem('currentUser');
        localStorage.removeItem('currentUserType');
      }
      
      updateAppUserAvatars();
      showScreen('screen-admin');
      applyBrand();
      const mn = document.getElementById('admin-menu-name');
      if (mn) mn.textContent = currentUser.name;
      applyRolePermissions();
      populateAdminSelects();
      showAdminPage('page-tickets', document.getElementById('sb-tickets'));
      if (currentUser.role === 'agent') {
        document.body.classList.add('role-agent');
      } else {
        document.body.classList.remove('role-agent');
      }
      renderAdminTickets();
      checkDeepLinkTicket();
    } else {
      if (errEl) {
        errEl.textContent = '⚠️ ' + (data.error || 'E-mail ou senha inválidos.');
        errEl.style.display = 'block';
      }
    }
  })
  .catch(err => {
    console.error('Admin login error:', err);
    toast('Erro no servidor de autenticação.', 'error');
  });
}

function logout() {
  document.body.classList.remove('role-agent');
  currentUser = null;
  currentUserType = null;
  localStorage.removeItem('currentUser');
  localStorage.removeItem('currentUserType');
  localStorage.removeItem('currentAdminPage');
  sessionStorage.removeItem('currentUser');
  sessionStorage.removeItem('currentUserType');
  sessionStorage.removeItem('currentAdminPage');
  showScreen('screen-login');
  const le = document.getElementById('login-email') as HTMLInputElement;
  const lp = document.getElementById('login-pass') as HTMLInputElement;
  if (le) le.value = '';
  if (lp) lp.value = '';
  const errEl = document.getElementById('login-error');
  if (errEl) errEl.style.display = 'none';
}

let forgotPasswordType: 'client' | 'agent' = 'client';
let activeResetToken: string | null = null;

function showForgotPassword(type: 'client' | 'agent' = 'client') {
  forgotPasswordType = type;
  
  // Update text based on type
  const titleEl = document.getElementById('forgot-title');
  const descEl = document.getElementById('forgot-desc');
  if (titleEl) {
    titleEl.textContent = type === 'agent' ? 'Recuperação — Analista' : 'Recuperação — Cliente';
  }
  if (descEl) {
    descEl.textContent = type === 'agent' 
      ? 'Digite seu e-mail de analista cadastrado para obter o link.' 
      : 'Digite seu e-mail de cliente cadastrado para obter o link.';
  }

  // Pre-fill email if they already typed something on the login screen
  const prefilledEmail = type === 'agent' 
    ? (document.getElementById('admin-email') as HTMLInputElement)?.value.trim() || ''
    : (document.getElementById('login-email') as HTMLInputElement)?.value.trim() || '';

  const emailInput = document.getElementById('forgot-email') as HTMLInputElement;
  if (emailInput) {
    emailInput.value = prefilledEmail;
  }

  // Reset notifications & containers
  const errEl = document.getElementById('forgot-error');
  const succEl = document.getElementById('forgot-success');
  const formCont = document.getElementById('forgot-form-container');
  if (errEl) errEl.style.display = 'none';
  if (succEl) succEl.style.display = 'none';
  if (formCont) formCont.style.display = 'block';

  // Apply brand
  const b = DB.brand || {};
  const logoWrap = document.getElementById('forgot-logo-wrap');
  const brandName = document.getElementById('forgot-brand-name');
  if (logoWrap) {
    if (b.portalImage) {
      logoWrap.style.background = 'transparent';
      logoWrap.innerHTML = '<img src="' + b.portalImage + '" style="height:32px;max-width:100px;object-fit:contain" />';
    } else {
      logoWrap.style.background = 'transparent';
      logoWrap.innerHTML = TMAX_LOGO_SVG;
    }
  }
  if (brandName) brandName.textContent = b.portalName || 'HelpDesk - Tmax Tecnologia';
  
  showScreen('screen-forgot');
}

function goBackFromForgot() {
  if (forgotPasswordType === 'agent') {
    showScreen('screen-admin-login');
  } else {
    showScreen('screen-login');
  }
}

async function submitForgotPassword() {
  const emailInput = document.getElementById('forgot-email') as HTMLInputElement;
  const email = emailInput ? emailInput.value.trim() : '';

  const errEl = document.getElementById('forgot-error');
  const succEl = document.getElementById('forgot-success');
  const formCont = document.getElementById('forgot-form-container');

  if (errEl) errEl.style.display = 'none';
  if (succEl) succEl.style.display = 'none';

  if (!email) {
    if (errEl) {
      errEl.textContent = '⚠️ Por favor, digite seu endereço de e-mail.';
      errEl.style.display = 'block';
    }
    return;
  }

  try {
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    const data = await res.json();
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = '⚠️ ' + (data.error || 'Ocorreu um erro.');
        errEl.style.display = 'block';
      }
    } else {
      if (succEl) {
        succEl.textContent = '✅ ' + (data.message || 'Link de redefinição enviado com sucesso!');
        succEl.style.display = 'block';
      }
      if (formCont) {
        formCont.style.display = 'none';
      }
    }
  } catch (err) {
    console.error('Forgot password submission failed:', err);
    if (errEl) {
      errEl.textContent = '⚠️ Erro ao conectar ao servidor.';
      errEl.style.display = 'block';
    }
  }
}

// Password Reset execution functions
async function submitPasswordReset() {
  const passInput = document.getElementById('reset-pass') as HTMLInputElement;
  const passConfirmInput = document.getElementById('reset-pass-confirm') as HTMLInputElement;

  const pass = passInput ? passInput.value : '';
  const passConfirm = passConfirmInput ? passConfirmInput.value : '';

  const errEl = document.getElementById('reset-error');
  const succEl = document.getElementById('reset-success');
  const formCont = document.getElementById('reset-form-container');
  const doneCont = document.getElementById('reset-done-container');

  if (errEl) errEl.style.display = 'none';
  if (succEl) succEl.style.display = 'none';

  if (!pass || !passConfirm) {
    if (errEl) {
      errEl.textContent = '⚠️ Ambas as senhas são obrigatórias.';
      errEl.style.display = 'block';
    }
    return;
  }

  if (pass.length < 6) {
    if (errEl) {
      errEl.textContent = '⚠️ A senha deve conter pelo menos 6 caracteres.';
      errEl.style.display = 'block';
    }
    return;
  }

  if (pass !== passConfirm) {
    if (errEl) {
      errEl.textContent = '⚠️ As senhas digitadas não coincidem.';
      errEl.style.display = 'block';
    }
    return;
  }

  try {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: activeResetToken, newPassword: pass })
    });

    const data = await res.json();
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = '⚠️ ' + (data.error || 'Ocorreu um erro ao redefinir a senha.');
        errEl.style.display = 'block';
      }
    } else {
      if (succEl) {
        succEl.textContent = '✅ ' + (data.message || 'Sua senha foi alterada com sucesso!');
        succEl.style.display = 'block';
      }
      if (formCont) formCont.style.display = 'none';
      if (doneCont) doneCont.style.display = 'block';
    }
  } catch (err) {
    console.error('Password reset failed:', err);
    if (errEl) {
      errEl.textContent = '⚠️ Erro de conexão com o servidor.';
      errEl.style.display = 'block';
    }
  }
}

function goToLoginAfterReset() {
  // Clear the resetToken query param from URL
  window.history.replaceState({}, document.title, window.location.pathname);
  showScreen('screen-login');
}

// --- PORTAL CONFIGURATIONS & THEMES ---
function applyBrand() {
  const b = DB.brand || {};
  const icon = document.getElementById('admin-brand-icon');
  if (icon) {
    if (b.image) {
      icon.style.background = 'transparent';
      icon.innerHTML = '<img src="' + b.image + '" style="width:100%;height:100%;object-fit:cover;border-radius:8px" />';
    } else {
      icon.style.background = 'transparent';
      icon.innerHTML = TMAX_LOGO_SVG;
    }
  }
  const abn = document.getElementById('admin-brand-name');
  if (abn) abn.textContent = b.name || 'Tmax Tecnologia';

  document.title = b.name || b.portalName || 'HelpDesk - Tmax Tecnologia';
}

function applyPortalBrand() {
  const b = DB.brand || {};
  const loginWrap = document.getElementById('portal-logo-img-wrap-live');
  const loginName = document.getElementById('portal-brand-name-live');
  const userWrap = document.getElementById('user-logo-img-wrap-live');
  const userName = document.getElementById('user-brand-name-live');
  const resetLogoWrap = document.getElementById('reset-logo-wrap');
  const resetBrandName = document.getElementById('reset-brand-name');
  const forgotLogoWrap = document.getElementById('forgot-logo-wrap');
  const forgotBrandName = document.getElementById('forgot-brand-name');

  [loginWrap, userWrap, resetLogoWrap, forgotLogoWrap].forEach((wrap) => {
    if (!wrap) return;
    if (b.portalImage) {
      wrap.style.background = 'transparent';
      wrap.innerHTML = '<img src="' + b.portalImage + '" style="height:36px;max-width:120px;object-fit:contain" />';
    } else {
      wrap.style.background = 'transparent';
      wrap.innerHTML = TMAX_LOGO_SVG;
    }
  });

  const portalText = b.portalName || 'HelpDesk - Tmax Tecnologia';
  if (loginName) loginName.textContent = portalText;
  if (userName) userName.textContent = portalText;
  if (resetBrandName) resetBrandName.textContent = portalText;
  if (forgotBrandName) forgotBrandName.textContent = portalText;

  document.title = portalText;

  const adminLoginSubtitle = document.getElementById('admin-login-subtitle');
  if (adminLoginSubtitle) {
    adminLoginSubtitle.textContent = (b.name || 'Tmax Tecnologia') + ' — Acesso restrito';
  }
}

function toggleTheme() {
  const isLight = document.body.classList.toggle('light-theme');
  const icon = isLight ? '☀️' : '🌙';
  ['theme-btn', 'theme-btn-user', 'theme-btn-login'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.textContent = icon;
  });
  localStorage.setItem('hd_theme', isLight ? 'light' : 'dark');
}

function loadTheme() {
  const t = localStorage.getItem('hd_theme');
  if (t === 'light') {
    document.body.classList.add('light-theme');
    ['theme-btn', 'theme-btn-user', 'theme-btn-login'].forEach(id => {
      const b = document.getElementById(id);
      if (b) b.textContent = '☀️';
    });
  }
}

// --- POPULATING DROPDOWNS ---
function populateUserSelects() {
  const el = document.getElementById('nt-cat');
  if (el) {
    let opts = [];
    if (currentUser) {
      const contact = DB.contacts.find((c: any) => c.id === currentUser.id);
      const userCompany = contact ? contact.company || '' : currentUser.company || '';
      if (userCompany && DB.categoriesByCompany && DB.categoriesByCompany[userCompany] && DB.categoriesByCompany[userCompany].length) {
        opts = DB.categoriesByCompany[userCompany];
      }
    }
    if (!opts.length) {
      opts = DB.categories || [];
    }
    el.innerHTML = opts.map((c: string) => '<option value="' + c + '">' + c + '</option>').join('');
  }
}

function populateAdminSelects() {
  let el: any;
  el = document.getElementById('nta-cat');
  if (el) el.innerHTML = DB.categories.map((c: string) => '<option value="' + c + '">' + c + '</option>').join('');
  el = document.getElementById('nt-cat');
  if (el) el.innerHTML = DB.categories.map((c: string) => '<option value="' + c + '">' + c + '</option>').join('');
  el = document.getElementById('nta-contact');
  if (el) el.innerHTML = DB.contacts.map((c: any) => '<option value="' + c.id + '">' + c.name + '</option>').join('');
  el = document.getElementById('nta-agent');
  if (el) el.innerHTML = '<option value="">Não atribuído</option>' + DB.agents.filter((a: any) => a.active !== false).map((a: any) => '<option value="' + a.id + '">' + a.name + '</option>').join('');
  el = document.getElementById('f-agent');
  if (el) el.innerHTML = '<option value="">Qualquer agente</option>' + DB.agents.map((a: any) => '<option value="' + a.id + '">' + a.name + (a.active === false ? ' (Desabilitado)' : '') + '</option>').join('');
  el = document.getElementById('ticket-filter-agent');
  if (el) el.innerHTML = '<option value="all">Todos os Agentes</option><option value="unassigned">Sem agente</option>' + DB.agents.map((a: any) => '<option value="' + a.id + '">' + a.name + (a.active === false ? ' (Desabilitado)' : '') + '</option>').join('');
  el = document.getElementById('ticket-filter-category');
  if (el) el.innerHTML = '<option value="all">Todas as Categorias</option>' + DB.categories.map((c: string) => '<option value="' + c + '">' + c + '</option>').join('');
  el = document.getElementById('na-group');
  if (el) el.innerHTML = DB.groups.map((g: string) => '<option>' + g + '</option>').join('');
}

// --- TICKET HANDLING (PORTAL CLIENT) ---
function filterUserTickets(f: string, btn: HTMLElement) {
  userFilter = f;
  userTicketPage = 1;
  document.querySelectorAll('#user-filter-tabs button').forEach((b: any) => {
    b.classList.remove('active');
  });
  if (btn) btn.classList.add('active');
  renderUserTickets();
}

function renderUserTickets() {
  const el = document.getElementById('user-ticket-list');
  if (!el) return;
  const all = DB.tickets.filter((t: any) => t.contactId === currentUser.id);
  const list = userFilter === 'all' ? all.filter((t: any) => t.status === 'open' || t.status === 'progress') : all.filter((t: any) => t.status === userFilter);
  list.sort((a: any, b: any) => new Date(b.created).getTime() - new Date(a.created).getTime());

  const spMap: Record<string, string> = { open: 'sp-open', progress: 'sp-progress', resolved: 'sp-resolved', closed: 'sp-closed' };
  const spLabel: Record<string, string> = { open: 'Aberto', progress: 'Em andamento', resolved: 'Resolvido', closed: 'Encerrado' };

  if (!list.length) {
    el.innerHTML = '<div style="text-align:center;padding:32px;color:#6b7280;font-size:14px">Nenhum chamado ativo.</div>';
    renderUserPagination(0);
    return;
  }

  renderUserPagination(list.length);
  const paged = list.slice((userTicketPage - 1) * userTicketsPerPage, userTicketPage * userTicketsPerPage);

  el.innerHTML = paged.map((t: any) => {
    const isDone = t.status === 'closed' || t.status === 'resolved';
    return '<div class="portal-ticket-premium" style="border-left:3px solid ' + (isDone ? 'rgba(107,114,128,.4)' : '#3b82f6') + '; ' + (isDone ? 'opacity:0.5;' : '') + '" onclick="openUserTicketDetail(' + t.id + ')">' +
      '<div style="flex:1;min-width:0">' +
        '<div style="font-size:14px;font-weight:600;color:var(--text);margin-bottom:3px">' + escapeHtml(t.title) + ' <span style="font-size:12px;color:var(--blue)">#' + t.id + '</span></div>' +
        '<div style="font-size:12px;color:var(--text3)">' + escapeHtml(t.cat) + ' &bull; ' + fmtDateShort(t.created) + '</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0">' +
        '<span class="status-pill ' + (spMap[t.status] || 'sp-open') + '">' + (spLabel[t.status] || t.status) + '</span>' +
        '<span style="font-size:18px;color:#d1d5db">&rsaquo;</span>' +
      '</div></div>';
  }).join('');
  updatePortalStats();
}

function openUserTicketDetail(id: number) {
  activeUserTicketId = id;
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;
  const spMap: Record<string, string> = { open: 'sp-open', progress: 'sp-progress', resolved: 'sp-resolved', closed: 'sp-closed' };
  const spLabel: Record<string, string> = { open: 'Aberto', progress: 'Em andamento', resolved: 'Resolvido', closed: 'Encerrado' };
  const agent = DB.agents.find((a: any) => a.id === t.agent);
  const isClosed = t.status === 'closed' || t.status === 'resolved';

  const repliesHtml = t.replies.map((r: any) => {
    const isUser = r.role === 'user';
    const bubbleClass = isUser ? 'reply-bubble' : 'reply-bubble agent';
    return '<div class="' + bubbleClass + '" style="border-radius:8px;padding:12px;margin-bottom:8px">' +
      '<div class="reply-author" style="margin-bottom:4px">' + (isUser ? '&#128100; Você' : '&#129309; ' + escapeHtml(r.author)) + ' &mdash; ' + fmtDate(r.date) + '</div>' +
      '<div class="reply-text">' + escapeHtml(r.text) + '</div></div>';
  }).join('') || '<div style="color:var(--text3);font-size:13px">Nenhuma resposta ainda.</div>';

  const commentBox = isClosed
    ? '<div style="background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:12px 14px;font-size:13px;color:var(--text3);text-align:center;margin-top:16px">&#128274; Chamado encerrado.</div>'
    : '<div style="margin-top:20px;border-top:1px solid var(--border);padding-top:16px">' +
        '<div style="font-size:13px;font-weight:600;color:var(--text);margin-bottom:10px">&#128172; Adicionar comentário</div>' +
        '<textarea id="user-comment-box" class="portal-input" style="min-height:80px" placeholder="Escreva aqui..."></textarea>' +
        '<div style="display:flex;justify-content:flex-end;margin-top:8px">' +
          '<button onclick="userAddComment(' + t.id + ')" class="btn btn-primary" style="padding:8px 20px;border-radius:8px">Enviar</button>' +
        '</div>' +
      '</div>';

  let attachmentsHtml = '';
  if (t.attachments && t.attachments.length > 0) {
    attachmentsHtml = '<div style="margin-top: 12px; margin-bottom: 16px;">' +
      '<div style="font-size: 11px; font-weight: 600; color: var(--text3); text-transform: uppercase; margin-bottom: 8px;">📎 Anexos (' + t.attachments.length + ')</div>' +
      '<div style="display: flex; flex-wrap: wrap; gap: 8px;">' +
      t.attachments.map((att: any) => {
        const sizeStr = formatBytes(att.tamanho || 0);
        return '<a href="' + att.caminhoArquivo + '" target="_blank" download="' + att.nomeOriginal + '" style="display: inline-flex; align-items: center; gap: 6px; background: var(--bg3); border: 1px solid var(--border); border-radius: 6px; padding: 6px 12px; font-size: 13px; color: var(--text); cursor: pointer; text-decoration: none;">' +
          '<span>📎</span>' +
          '<span style="font-weight: 500; text-decoration: underline;">' + att.nomeOriginal + '</span>' +
          '<span style="color: var(--text3); font-size: 11px;">(' + sizeStr + ')</span>' +
          '</a>';
      }).join('') +
      '</div></div>';
  }

  const html = '<div style="max-width:860px;margin:0 auto;padding:0 16px 16px;margin-top:12px">' +
    '<div class="portal-card">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:12px">' +
        '<div><div style="font-size:18px;font-weight:700;color:var(--text);margin-bottom:4px">' + escapeHtml(t.title) + '</div>' +
        '<div style="font-size:13px;color:var(--text3)">#' + t.id + ' &bull; ' + escapeHtml(t.cat) + ' &bull; ' + fmtDate(t.created) + '</div></div>' +
        '<span class="status-pill ' + (spMap[t.status] || 'sp-open') + '">' + (spLabel[t.status] || t.status) + '</span>' +
      '</div>' +
      '<div style="background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:14px;font-size:14px;color:var(--text);margin-bottom:16px">' + escapeHtml(t.desc) + '</div>' +
      attachmentsHtml +
      repliesHtml +
      commentBox +
      '<button onclick="showTicketList()" class="btn" style="margin-top:16px">Voltar</button>' +
    '</div>' +
  '</div>';

  const pc = document.getElementById('portal-container');
  if (pc) pc.innerHTML = html;
  const pwh = document.getElementById('user-ticket-pagination-wrap');
  if (pwh) pwh.style.display = 'none';
  const hero = document.getElementById('portal-hero-section');
  const tabs = document.getElementById('user-filter-tabs');
  if (hero) hero.style.display = 'none';
  if (tabs) tabs.style.display = 'none';
}

function userAddComment(id: number) {
  const box = document.getElementById('user-comment-box') as HTMLTextAreaElement;
  if (!box) return;
  const text = box.value.trim();
  if (!text) return;
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;

  t.replies.push({
    author: currentUser.name,
    role: 'user',
    text: text,
    date: new Date().toISOString()
  });
  t.updated = new Date().toISOString();
  saveDB();
  toast('Comentário enviado!', 'success');
  openUserTicketDetail(id);
}

function showTicketList() {
  activeUserTicketId = null;
  const pc = document.getElementById('portal-container');
  if (pc) {
    pc.innerHTML = '<div style="max-width:860px;margin:0 auto;padding:0 16px 16px">' +
      '<div style="background:var(--bg2);border:1px solid var(--border);border-radius:14px;margin-top:12px;overflow:hidden">' +
      '<div id="user-ticket-list"></div></div></div>';
  }
  const hero = document.getElementById('portal-hero-section');
  const tabs = document.getElementById('user-filter-tabs');
  if (hero) hero.style.display = '';
  if (tabs) tabs.style.display = '';
  renderUserTickets();
}

function updatePortalStats() {
  const my = DB.tickets.filter((t: any) => t.contactId === currentUser?.id);
  const oCount = my.filter((t: any) => t.status === 'open' || t.status === 'progress').length;
  const rCount = my.filter((t: any) => t.status === 'resolved' || t.status === 'closed').length;
  const t1 = document.getElementById('stat-total'); if (t1) t1.textContent = my.length.toString();
  const t2 = document.getElementById('stat-open'); if (t2) t2.textContent = oCount.toString();
  const t3 = document.getElementById('stat-resolved'); if (t3) t3.textContent = rCount.toString();
}

function renderUserPagination(total: number) {
  const el = document.getElementById('user-ticket-pagination');
  const pw = document.getElementById('user-ticket-pagination-wrap');
  if (!el) return;
  const totalPages = Math.ceil(total / userTicketsPerPage);
  if (totalPages <= 1) {
    el.innerHTML = '';
    if (pw) pw.style.display = 'none';
    return;
  }
  if (pw) pw.style.display = 'block';
  let html = '';
  html += '<button class="page-btn" onclick="goToUserPage(' + (userTicketPage - 1) + ')" ' + (userTicketPage === 1 ? 'disabled' : '') + '>&lsaquo;</button>';
  for (let i = 1; i <= totalPages; i++) {
    html += '<button class="page-btn' + (i === userTicketPage ? ' active' : '') + '" onclick="goToUserPage(' + i + ')">' + i + '</button>';
  }
  html += '<button class="page-btn" onclick="goToUserPage(' + (userTicketPage + 1) + ')" ' + (userTicketPage === totalPages ? 'disabled' : '') + '>&rsaquo;</button>';
  el.innerHTML = html;
}

function goToUserPage(p: number) {
  userTicketPage = p;
  renderUserTickets();
}

function submitTicket() {
  const title = (document.getElementById('nt-title') as HTMLInputElement).value.trim();
  const desc = (document.getElementById('nt-desc') as HTMLTextAreaElement).value.trim();
  if (!title || !desc) {
    toast('Por favor, preencha todos os campos obrigatórios.', 'error');
    return;
  }
  const cat = (document.getElementById('nt-cat') as HTMLSelectElement).value;
  const prio = '';

  const submitBtn = document.querySelector('#modal-new-ticket .btn-primary') as HTMLButtonElement;
  const originalText = submitBtn ? submitBtn.innerHTML : 'Abrir chamado';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Enviando...';
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('cat', cat || 'Outros');
  formData.append('desc', desc);
  formData.append('prio', prio);
  formData.append('contactId', currentUser.id);

  selectedFilesToUpload.forEach((file) => {
    formData.append('attachments', file);
  });

  fetch('/api/tickets/upload', {
    method: 'POST',
    body: formData,
  })
  .then(res => res.json())
  .then(data => {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
    if (data.error) {
      toast(data.error, 'error');
      return;
    }
    // Update local DB state
    DB = data.db;
    selectedFilesToUpload = [];
    const previewEl = document.getElementById('nt-files-preview');
    if (previewEl) previewEl.innerHTML = '';
    closeModal('modal-new-ticket');
    (document.getElementById('nt-title') as HTMLInputElement).value = '';
    (document.getElementById('nt-desc') as HTMLTextAreaElement).value = '';
    toast('Chamado aberto com sucesso!', 'success');
    renderUserTickets();
    renderAdminTickets();
  })
  .catch(err => {
    console.error('Error submitting ticket with attachments:', err);
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
    toast('Erro ao abrir o chamado.', 'error');
  });
}

function getTicketSlaStatusHtml(t: any) {
  const isDone = t.status === 'resolved' || t.status === 'closed';
  let badgeContent = '';

  if (isDone) {
    if (t.slaResolutionStatus === 'completed') {
      badgeContent = '<div style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:600; color:var(--green); background:rgba(16, 185, 129, 0.1); padding:2px 8px; border-radius:12px; margin-top:4px">' +
        '✅ SLA Atendido' +
        '</div>';
    } else if (t.slaResolutionStatus === 'violated') {
      badgeContent = '<div style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:600; color:var(--red); background:rgba(239, 68, 68, 0.1); padding:2px 8px; border-radius:12px; margin-top:4px">' +
        '❌ SLA Estourado' +
        '</div>';
    } else {
      badgeContent = '<div style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:600; color:var(--text3); background:var(--bg3); padding:2px 8px; border-radius:12px; margin-top:4px">' +
        '➖ SLA Padrão' +
        '</div>';
    }
  } else if (!t.firstRepliedAt && t.firstResponseDeadline) {
    const deadline = new Date(t.firstResponseDeadline).getTime();
    const now = Date.now();
    const diff = deadline - now;
    if (diff < 0) {
      badgeContent = '<div style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:600; color:var(--red); background:rgba(239, 68, 68, 0.1); padding:2px 8px; border-radius:12px; margin-top:4px">' +
        '⚠️ Resp. Estourada' +
        '</div>';
    } else {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      badgeContent = '<div style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:600; color:var(--orange); background:rgba(249, 115, 22, 0.1); padding:2px 8px; border-radius:12px; margin-top:4px">' +
        '⏳ Resp. em ' + hours + 'h ' + mins + 'm' +
        '</div>';
    }
  } else if (t.resolutionDeadline) {
    const deadline = new Date(t.resolutionDeadline).getTime();
    const now = Date.now();
    const diff = deadline - now;
    if (diff < 0) {
      badgeContent = '<div style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:600; color:var(--red); background:rgba(239, 68, 68, 0.1); padding:2px 8px; border-radius:12px; margin-top:4px">' +
        '⚠️ Sol. Estourada' +
        '</div>';
    } else {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      badgeContent = '<div style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:600; color:var(--green); background:rgba(16, 185, 129, 0.1); padding:2px 8px; border-radius:12px; margin-top:4px">' +
        '⏳ Sol. em ' + hours + 'h ' + mins + 'm' +
        '</div>';
    }
  }

  return '<div class="sla-timer" data-ticket-id="' + t.id + '" style="display:inline-block">' + badgeContent + '</div>';
}

// ===== ADMIN ACTIONS =====
function renderAdminTickets() {
  const el = document.getElementById('admin-ticket-list');
  const countLabel = document.getElementById('ticket-count-label');
  if (!el) return;

  // Populate company filter dynamically
  populateTicketCompanyFilter();

  const list = getFilteredTickets();
  if (countLabel) countLabel.textContent = list.length.toString();

  const totalPages = Math.ceil(list.length / ticketsPerPage);
  if (currentPage > totalPages) currentPage = 1;
  const paged = list.slice((currentPage - 1) * ticketsPerPage, currentPage * ticketsPerPage);

  renderPagination(list.length);

  // Show/hide the mass delete bar for administrators only
  const massBar = document.getElementById('admin-tickets-mass-bar');
  const isAdminUser = currentUserType === 'admin' && currentUser?.role === 'admin';
  if (massBar) {
    massBar.style.display = isAdminUser ? 'flex' : 'none';
  }
  const selectAllCheckbox = document.getElementById('admin-tickets-select-all') as HTMLInputElement;
  if (selectAllCheckbox) selectAllCheckbox.checked = false;
  const deleteBtn = document.getElementById('btn-delete-selected-tickets');
  if (deleteBtn) deleteBtn.style.display = 'none';

  if (!paged.length) {
    el.innerHTML = '<div style="text-align:center;padding:48px 24px;color:var(--text3)">Nenhum chamado encontrado.</div>';
    return;
  }

  el.innerHTML = paged.map((t) => {
    const contact = DB.contacts.find((c: any) => c.id === t.contactId) || { name: 'Desconhecido' };
    const agent = DB.agents.find((a: any) => a.id === t.agent) || { name: '--' };
    const isDone = t.status === 'resolved' || t.status === 'closed';
    const opacityStyle = isDone ? 'opacity:0.55; filter:grayscale(25%);' : '';

    const checkboxHtml = isAdminUser
      ? '<div style="margin-right:12px; display:flex; align-items:center" onclick="event.stopPropagation()">' +
          '<input type="checkbox" class="admin-ticket-row-checkbox" data-id="' + t.id + '" onchange="updateAdminTicketsMassDeleteButton()" style="cursor:pointer; width:16px; height:16px" />' +
        '</div>'
      : '';

    const deleteActionHtml = isAdminUser
      ? '<button class="btn btn-icon btn-sm" onclick="deleteSingleTicket(event, ' + t.id + ')" title="Apagar Ticket" style="color:var(--red); padding:4px 8px; font-size:12px; cursor:pointer; margin-top:6px; display:flex; align-items:center; gap:4px; border:1px solid rgba(239, 68, 68, 0.2); border-radius:6px; background:rgba(239, 68, 68, 0.05); text-transform:none">' +
          '🗑️ Apagar Ticket' +
        '</button>'
      : '';

    const agentsOptionsHtml = (DB.agents || []).filter((a: any) => a.active !== false || t.agent === a.id).map((a: any) => {
      return '<option value="' + a.id + '"' + (t.agent === a.id ? ' selected' : '') + '>' + escapeHtml(a.name) + (a.active === false ? ' (Desabilitado)' : '') + '</option>';
    }).join('');

    const agentSelectHtml = 
      '<div onclick="event.stopPropagation()" style="margin-top:4px">' +
        '<select onchange="inlineUpdateTicketAgent(' + t.id + ', this.value)" class="portal-input" style="width:140px;height:28px;font-size:11px;border-radius:6px;padding:0 4px;margin:0;background:var(--bg);color:var(--text);border:1px solid var(--border);cursor:pointer">' +
          '<option value="">-- Não atribuído --</option>' +
          agentsOptionsHtml +
        '</select>' +
      '</div>';

    const prioOptionsHtml = [
      { value: 'baixa', label: '🟢 Baixa' },
      { value: 'media', label: '🟡 Média' },
      { value: 'alta', label: '🟠 Alta' },
      { value: 'urgente', label: '🔴 Urgente' }
    ].map(opt => '<option value="' + opt.value + '"' + ((t.prio || '').toLowerCase() === opt.value ? ' selected' : '') + '>' + opt.label + '</option>').join('');

    const prioSelectHtml = 
      '<div onclick="event.stopPropagation()">' +
        '<select onchange="inlineUpdateTicketPrio(' + t.id + ', this.value)" class="portal-input" style="width:140px;height:28px;font-size:11px;border-radius:6px;padding:0 4px;margin:0;background:var(--bg);color:var(--text);border:1px solid var(--border);cursor:pointer;font-weight:600">' +
          prioOptionsHtml +
        '</select>' +
      '</div>';

    return '<div class="ticket-item" style="' + opacityStyle + '" onclick="openTicketDetail(' + t.id + ')">' +
      checkboxHtml +
      '<div class="ticket-body">' +
        '<div class="ticket-top">' + statusBadge(t.status) + '<span class="ticket-title">' + escapeHtml(t.title) + '</span> <span class="ticket-id">#' + t.id + '</span></div>' +
        '<div class="ticket-sub">' + escapeHtml(contact.name) + ' (' + escapeHtml(contact.company || 'Geral') + ') &bull; ' + relTime(t.created) + '</div>' +
        getTicketSlaStatusHtml(t) +
      '</div>' +
      '<div class="ticket-meta">' +
        prioSelectHtml +
        agentSelectHtml +
        deleteActionHtml +
      '</div></div>';
  }).join('');
}

function inlineUpdateTicketPrio(id: number, prioValue: string) {
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;
  const oldPrio = t.prio || 'baixa';
  t.prio = prioValue;
  t.updated = new Date().toISOString();

  const formatPrioName = (p: string) => {
    switch (p.toLowerCase()) {
      case 'baixa': return 'Baixa';
      case 'media': return 'Média';
      case 'alta': return 'Alta';
      case 'urgente': return 'Urgente';
      default: return p;
    }
  };

  const oldPrioLabel = formatPrioName(oldPrio);
  const newPrioLabel = formatPrioName(prioValue);

  t.replies.push({
    author: currentUser.name,
    role: 'agent',
    text: `⚡ O agente ${currentUser.name} alterou a criticidade de ${oldPrioLabel} para ${newPrioLabel}`,
    date: new Date().toISOString()
  });

  saveDB();
  toast('Criticidade do chamado atualizada!', 'success');
  renderAdminTickets();
}
(window as any).inlineUpdateTicketPrio = inlineUpdateTicketPrio;

function inlineUpdateTicketAgent(id: number, agentId: string) {
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;
  const oldAgentId = t.agent;
  t.agent = agentId;
  t.updated = new Date().toISOString();
  
  const oldAgent = DB.agents.find((a: any) => a.id === oldAgentId) || { name: 'Não atribuído' };
  const newAgent = DB.agents.find((a: any) => a.id === agentId) || { name: 'Não atribuído' };
  t.replies.push({
    author: currentUser.name,
    role: 'agent',
    text: `⚡ Alterou o técnico responsável de "${oldAgent.name}" para "${newAgent.name}"`,
    date: new Date().toISOString()
  });

  saveDB();
  toast('Técnico responsável atualizado!', 'success');
}
(window as any).inlineUpdateTicketAgent = inlineUpdateTicketAgent;

function getPrioBadge(prio: string) {
  const p = (prio || '').toLowerCase();
  if (p === 'urgente' || p === 'alta') {
    return '<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; font-size:11px; font-weight:600; border-radius:12px; background:rgba(239, 68, 68, 0.15); color:#f87171; border:1px solid rgba(239, 68, 68, 0.25)">🔴 Urgente</span>';
  } else if (p === 'media') {
    return '<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; font-size:11px; font-weight:600; border-radius:12px; background:rgba(234, 179, 8, 0.15); color:#facc15; border:1px solid rgba(234, 179, 8, 0.25)">🟡 Média</span>';
  } else if (p === 'baixa') {
    return '<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; font-size:11px; font-weight:600; border-radius:12px; background:rgba(34, 197, 94, 0.15); color:#4ade80; border:1px solid rgba(34, 197, 94, 0.25)">🟢 Baixa</span>';
  } else {
    return '<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; font-size:11px; font-weight:600; border-radius:12px; background:rgba(156, 163, 175, 0.15); color:#9ca3af; border:1px solid rgba(156, 163, 175, 0.25)">⚪ Não Definida</span>';
  }
}

function openTicketDetail(id: number) {
  activeAdminTicketId = id;
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;
  const contact = DB.contacts.find((c: any) => c.id === t.contactId) || { name: 'Desconhecido' };
  const repliesHtml = t.replies.map((r: any) => {
    return '<div class="reply-bubble ' + (r.role === 'agent' ? 'agent' : '') + '">' +
      '<div class="reply-author">' + escapeHtml(r.author) + ' &bull; ' + fmtDate(r.date) + '</div>' +
      '<div class="reply-text">' + escapeHtml(r.text) + '</div></div>';
  }).join('');

  document.getElementById('detail-ticket-title')!.innerHTML = statusBadge(t.status) + ' <span>#' + t.id + ' &mdash; ' + escapeHtml(t.title) + '</span>';
  document.getElementById('detail-actions')!.innerHTML =
    '<select id="detail-status" onchange="updateTicketStatus(' + t.id + ')" style="width:130px">' +
      '<option value="open"' + (t.status === 'open' ? ' selected' : '') + '>Aberto</option>' +
      '<option value="progress"' + (t.status === 'progress' ? ' selected' : '') + '>Em andamento</option>' +
      '<option value="resolved"' + (t.status === 'resolved' ? ' selected' : '') + '>Resolvido</option>' +
      '<option value="closed"' + (t.status === 'closed' ? ' selected' : '') + '>Encerrado</option>' +
    '</select>';

  let attachmentsHtml = '';
  if (t.attachments && t.attachments.length > 0) {
    attachmentsHtml = '<div style="margin-top: 12px; margin-bottom: 16px;">' +
      '<div style="font-size: 11px; font-weight: 600; color: var(--text3); text-transform: uppercase; margin-bottom: 8px;">📎 Anexos (' + t.attachments.length + ')</div>' +
      '<div style="display: flex; flex-wrap: wrap; gap: 8px;">' +
      t.attachments.map((att: any) => {
        const sizeStr = formatBytes(att.tamanho || 0);
        return '<a href="' + att.caminhoArquivo + '" target="_blank" download="' + att.nomeOriginal + '" style="display: inline-flex; align-items: center; gap: 6px; background: var(--bg2); border: 1px solid var(--border); border-radius: 6px; padding: 6px 12px; font-size: 13px; color: var(--text); cursor: pointer; text-decoration: none;">' +
          '<span>📎</span>' +
          '<span style="font-weight: 500; text-decoration: underline;">' + escapeHtml(att.nomeOriginal) + '</span>' +
          '<span style="color: var(--text3); font-size: 11px;">(' + sizeStr + ')</span>' +
          '</a>';
      }).join('') +
      '</div></div>';
  }

  document.getElementById('ticket-detail-main')!.innerHTML =
    '<div style="background:var(--bg3);border-radius:var(--radius);padding:14px;margin-bottom:16px">' +
      '<div style="font-size:12px;color:var(--text3);margin-bottom:4px">Descrição</div>' +
      '<div style="font-size:14px;color:var(--text)">' + escapeHtml(t.desc) + '</div>' +
    '</div>' +
    attachmentsHtml +
    '<div style="font-size:12px;font-weight:600;color:var(--text3);margin-bottom:10px">Conversas (' + t.replies.length + ')</div>' +
    repliesHtml +
    '<div style="margin-top:20px">' +
      '<textarea id="reply-text" placeholder="Digite sua resposta..."></textarea>' +
      '<button class="btn btn-green btn-sm" onclick="sendReply(' + t.id + ')" style="margin-top:8px">Responder</button>' +
    '</div>';

  const agentsOptions = (DB.agents || []).filter((a: any) => a.active !== false || t.agent === a.id).map((a: any) => {
    return '<option value="' + a.id + '"' + (t.agent === a.id ? ' selected' : '') + '>' + escapeHtml(a.name) + (a.active === false ? ' (Desabilitado)' : '') + '</option>';
  }).join('');

  // SLA Section HTML for detail sidebar
  let slaSidebarHtml = '';
  const isDone = t.status === 'resolved' || t.status === 'closed';

  let firstResponseText = '➖ Sem meta';
  let firstResponseColor = 'var(--text3)';
  if (t.firstResponseDeadline) {
    if (t.firstRepliedAt) {
      const repliedStr = fmtDate(t.firstRepliedAt);
      if (t.slaFirstResponseStatus === 'completed') {
        firstResponseText = `✅ Atendido em: ${repliedStr}`;
        firstResponseColor = 'var(--green)';
      } else {
        firstResponseText = `❌ Estourado em: ${repliedStr}`;
        firstResponseColor = 'var(--red)';
      }
    } else {
      const deadline = new Date(t.firstResponseDeadline).getTime();
      const diff = deadline - Date.now();
      if (diff < 0) {
        firstResponseText = `⚠️ Estourado! Limite era: ${fmtDate(t.firstResponseDeadline)}`;
        firstResponseColor = 'var(--red)';
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        firstResponseText = `⏳ Responder em ${hours}h ${mins}m (Limite: ${fmtDate(t.firstResponseDeadline)})`;
        firstResponseColor = 'var(--orange)';
      }
    }
  }

  let resolutionText = '➖ Sem meta';
  let resolutionColor = 'var(--text3)';
  if (t.resolutionDeadline) {
    if (isDone) {
      const resolvedAtStr = fmtDate(t.resolved || t.closed || new Date());
      if (t.slaResolutionStatus === 'completed') {
        resolutionText = `✅ Atendido em: ${resolvedAtStr}`;
        resolutionColor = 'var(--green)';
      } else {
        resolutionText = `❌ Estourado em: ${resolvedAtStr}`;
        resolutionColor = 'var(--red)';
      }
    } else {
      const deadline = new Date(t.resolutionDeadline).getTime();
      const diff = deadline - Date.now();
      if (diff < 0) {
        resolutionText = `⚠️ Estourado! Limite era: ${fmtDate(t.resolutionDeadline)}`;
        resolutionColor = 'var(--red)';
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        resolutionText = `⏳ Solucionar em ${hours}h ${mins}m (Limite: ${fmtDate(t.resolutionDeadline)})`;
        resolutionColor = 'var(--green)';
      }
    }
  }

  slaSidebarHtml =
    '<div class="detail-section" style="margin-bottom:20px; border-left: 3px solid var(--portal-color); padding-left: 10px;">' +
      '<div class="detail-section-title">⏱️ SLA Corporativo</div>' +
      '<div style="margin-bottom: 10px;">' +
        '<div style="font-size:11px; text-transform:uppercase; color:var(--text3)">Primeiro Atendimento</div>' +
        '<div id="sla-first-response-text" style="font-size:12px; font-weight:600; color:' + firstResponseColor + '; margin-top:2px">' + firstResponseText + '</div>' +
      '</div>' +
      '<div>' +
        '<div style="font-size:11px; text-transform:uppercase; color:var(--text3)">Solução do Chamado</div>' +
        '<div id="sla-resolution-text" style="font-size:12px; font-weight:600; color:' + resolutionColor + '; margin-top:2px">' + resolutionText + '</div>' +
      '</div>' +
    '</div>';

  document.getElementById('ticket-detail-sidebar')!.innerHTML =
    '<div class="detail-section" style="margin-bottom:20px">' +
      '<div class="detail-section-title">Solicitante</div>' +
      '<div style="font-size:14px;font-weight:600;color:var(--text)">' + escapeHtml(contact.name) + '</div>' +
      '<div style="font-size:12px;color:var(--text3)">' + escapeHtml(contact.email) + '</div>' +
      (contact.company ? '<div style="font-size:12px;color:var(--text3);margin-top:4px">🏢 ' + escapeHtml(contact.company) + '</div>' : '') +
    '</div>' +
    slaSidebarHtml +
    '<div class="detail-section" style="margin-bottom:20px">' +
      '<div class="detail-section-title">Criticidade</div>' +
      '<select id="detail-prio" onchange="updateTicketPriority(' + t.id + ')" class="portal-input" style="width:100%;height:38px;font-size:13px;border-radius:8px;padding:0 10px;margin-top:6px;background:var(--bg);color:var(--text);border:1px solid var(--border)">' +
        (!t.prio ? '<option value="" selected disabled>⚪ Não Definida</option>' : '') +
        '<option value="baixa"' + (t.prio === 'baixa' ? ' selected' : '') + '>🟢 Baixa</option>' +
        '<option value="media"' + (t.prio === 'media' ? ' selected' : '') + '>🟡 Média</option>' +
        '<option value="urgente"' + (t.prio === 'urgente' ? ' selected' : '') + '>🔴 Urgente</option>' +
      '</select>' +
    '</div>' +
    '<div class="detail-section">' +
      '<div class="detail-section-title">Técnico Responsável</div>' +
      '<select id="detail-agent" onchange="updateTicketAgent(' + t.id + ')" class="portal-input" style="width:100%;height:38px;font-size:13px;border-radius:8px;padding:0 10px;margin-top:6px;background:var(--bg);color:var(--text);border:1px solid var(--border)">' +
        '<option value="">-- Não atribuído --</option>' +
        agentsOptions +
      '</select>' +
    '</div>';

  showAdminPage('page-ticket-detail', null);
}

function updateTicketPriority(id: number) {
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;
  const prio = (document.getElementById('detail-prio') as HTMLSelectElement).value;
  const oldPrio = t.prio;
  t.prio = prio;
  t.updated = new Date().toISOString();

  // Register in history (replies / conversation logs)
  const map: Record<string, string> = { baixa: 'Baixa', media: 'Média', urgente: 'Urgente' };
  const oldPrioStr = map[oldPrio] || oldPrio || 'Não Definida';
  const newPrioStr = map[prio] || prio || 'Não Definida';
  t.replies.push({
    author: currentUser.name,
    role: 'agent',
    text: `⚡ Alterou a criticidade de "${oldPrioStr}" para "${newPrioStr}"`,
    date: new Date().toISOString()
  });

  saveDB();
  toast('Criticidade atualizada!', 'success');
  renderAdminTickets();
  openTicketDetail(id);
}

function updateTicketStatus(id: number) {
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;
  const status = (document.getElementById('detail-status') as HTMLSelectElement).value;
  t.status = status;
  t.updated = new Date().toISOString();
  saveDB();
  toast('Status atualizado!', 'success');
  renderAdminTickets();
}

function updateTicketAgent(id: number) {
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;
  const agentVal = (document.getElementById('detail-agent') as HTMLSelectElement).value;
  t.agent = agentVal;
  t.updated = new Date().toISOString();
  saveDB();
  toast('Técnico responsável atualizado!', 'success');
  renderAdminTickets();
}

function sendReply(id: number) {
  const replyEl = document.getElementById('reply-text') as HTMLTextAreaElement;
  const text = replyEl?.value.trim() || '';
  if (!text) return;
  const t = DB.tickets.find((x: any) => x.id === id);
  if (!t) return;

  t.replies.push({
    author: currentUser.name,
    role: 'agent',
    text,
    date: new Date().toISOString()
  });
  t.updated = new Date().toISOString();
  saveDB();
  replyEl.value = '';
  toast('Resposta enviada!', 'success');
  openTicketDetail(id);
}

// --- ADMIN SECTIONS ---
function populateContactCompanyFilter() {
  const select = document.getElementById('contact-filter-company') as HTMLSelectElement;
  if (!select) return;
  const currentVal = select.value || 'all';
  
  // Get unique companies from all contacts
  const uniqueCompanies = Array.from(new Set((DB.contacts || []).map((c: any) => c.company).filter(Boolean) as string[])).sort();
  
  let html = '<option value="all">Todas as Empresas</option>';
  html += uniqueCompanies.map((comp: string) => `<option value="${comp}">${comp}</option>`).join('');
  select.innerHTML = html;
  
  // Try to preserve current selection if it still exists
  if (uniqueCompanies.includes(currentVal) || currentVal === 'all') {
    select.value = currentVal;
  } else {
    select.value = 'all';
  }
}

function populateTicketCompanyFilter() {
  const select = document.getElementById('ticket-filter-company') as HTMLSelectElement;
  if (!select) return;
  const currentVal = select.value || 'all';
  
  // Get unique companies from all contacts
  const uniqueCompanies = Array.from(new Set((DB.contacts || []).map((c: any) => c.company).filter(Boolean) as string[])).sort();
  
  let html = '<option value="all">Todas as Empresas</option>';
  html += uniqueCompanies.map((comp: string) => `<option value="${comp}">${comp}</option>`).join('');
  select.innerHTML = html;
  
  // Try to preserve current selection if it still exists
  if (uniqueCompanies.includes(currentVal) || currentVal === 'all') {
    select.value = currentVal;
  } else {
    select.value = 'all';
  }
}

function onContactCheckChange() {
  // Placeholder to prevent ReferenceErrors on checking contact row check boxes
}

function renderContacts() {
  const tb = document.getElementById('contact-tbody');
  if (!tb) return;

  // Populate company filter options dynamically
  populateContactCompanyFilter();

  const filterCompany = (document.getElementById('contact-filter-company') as HTMLSelectElement)?.value || 'all';
  const isGrouped = (document.getElementById('contact-group-company') as HTMLInputElement)?.checked;

  let list = DB.contacts || [];

  // Filter contacts by selected company
  if (filterCompany !== 'all') {
    list = list.filter((c: any) => c.company === filterCompany);
  }

  // Update total count label
  const countLabel = document.getElementById('contact-count-label');
  if (countLabel) {
    countLabel.textContent = list.length.toString();
  }

  if (isGrouped) {
    // Group the filtered list by company
    const grouped: Record<string, any[]> = {};
    list.forEach((c: any) => {
      const comp = c.company || 'Sem Empresa';
      if (!grouped[comp]) grouped[comp] = [];
      grouped[comp].push(c);
    });

    let html = '';
    const sortedCompanies = Object.keys(grouped).sort((a, b) => {
      if (a === 'Sem Empresa') return 1;
      if (b === 'Sem Empresa') return -1;
      return a.localeCompare(b);
    });

    sortedCompanies.forEach((comp: string) => {
      // Add a visual division header row
      html += `<tr style="background:var(--bg3); font-weight:700;"><td colspan="7" style="padding:10px 14px; font-size:13px; color:var(--text); border-top:1px solid var(--border); border-bottom:1px solid var(--border)"><span style="margin-right:6px">🏢</span> ${comp.toUpperCase()} <span class="count-badge" style="background:var(--bg); color:var(--text2); margin-left:8px; font-size:11px; padding:2px 8px; border-radius:12px">${grouped[comp].length}</span></td></tr>`;
      
      // Add contacts for this group
      html += grouped[comp].map((c: any) => {
        return '<tr>' +
          '<td><input type="checkbox" class="contact-row-cb" data-id="' + c.id + '" onchange="onContactCheckChange()"></td>' +
          '<td>' + c.name + '</td>' +
          '<td>' + (c.title || '--') + '</td>' +
          '<td>' + (c.company || '--') + '</td>' +
          '<td>' + c.email + '</td>' +
          '<td>' + (c.phone || '--') + '</td>' +
          '<td>' +
            '<div style="display:flex; gap:8px">' +
              '<button class="btn btn-icon btn-sm" onclick="startEditContact(\'' + c.id + '\')" title="Editar">✏</button>' +
              '<button class="btn btn-icon btn-sm" onclick="sendResetPasswordEmail(\'' + c.email + '\')" title="Redefinir Senha e enviar e-mail">🔑</button>' +
              '<button class="btn btn-icon btn-sm" onclick="sendActivationEmail(\'' + c.email + '\')" title="Enviar E-mail de Ativação">✉️</button>' +
            '</div>' +
          '</td>' +
          '</tr>';
      }).join('');
    });
    tb.innerHTML = html;
  } else {
    // Normal flat list
    tb.innerHTML = list.map((c: any) => {
      return '<tr>' +
        '<td><input type="checkbox" class="contact-row-cb" data-id="' + c.id + '" onchange="onContactCheckChange()"></td>' +
        '<td>' + c.name + '</td>' +
        '<td>' + (c.title || '--') + '</td>' +
        '<td>' + (c.company || '--') + '</td>' +
        '<td>' + c.email + '</td>' +
        '<td>' + (c.phone || '--') + '</td>' +
        '<td>' +
          '<div style="display:flex; gap:8px">' +
            '<button class="btn btn-icon btn-sm" onclick="startEditContact(\'' + c.id + '\')" title="Editar">✏</button>' +
            '<button class="btn btn-icon btn-sm" onclick="sendResetPasswordEmail(\'' + c.email + '\')" title="Redefinir Senha e enviar e-mail">🔑</button>' +
            '<button class="btn btn-icon btn-sm" onclick="sendActivationEmail(\'' + c.email + '\')" title="Enviar E-mail de Ativação">✉️</button>' +
          '</div>' +
        '</td>' +
        '</tr>';
    }).join('');
  }
}

function triggerImportExcelClick() {
  const fileInput = document.getElementById('contact-import-excel-file') as HTMLInputElement;
  if (fileInput) fileInput.click();
}

function importExcelContacts(e: any) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt: any) => {
    try {
      const data = evt.target.result;
      const workbook = XLSX.read(data, { type: 'binary' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet);

      if (!rows || rows.length === 0) {
        toast('O arquivo Excel está vazio ou não possui registros.', 'error');
        return;
      }

      let importCount = 0;
      let updateCount = 0;

      for (const row of rows as any[]) {
        // Find matching keys in a case-insensitive manner
        const nameKey = Object.keys(row).find(k => k.trim().toLowerCase() === 'nome');
        const titleKey = Object.keys(row).find(k => k.trim().toLowerCase() === 'cargo');
        const companyKey = Object.keys(row).find(k => k.trim().toLowerCase() === 'empresa');
        const emailKey = Object.keys(row).find(k => k.trim().toLowerCase() === 'e-mail' || k.trim().toLowerCase() === 'email');
        const phoneKey = Object.keys(row).find(k => k.trim().toLowerCase() === 'ramal' || k.trim().toLowerCase() === 'telefone');

        const name = nameKey ? String(row[nameKey]).trim() : '';
        const title = titleKey ? String(row[titleKey]).trim() : '';
        const company = companyKey ? String(row[companyKey]).trim() : '';
        const email = emailKey ? String(row[emailKey]).trim() : '';
        const phone = phoneKey ? String(row[phoneKey]).trim() : '';

        if (!name || !email) {
          // Essential fields missing, skip this row
          continue;
        }

        const existingIdx = DB.contacts.findIndex((c: any) => c.email.toLowerCase() === email.toLowerCase());

        if (existingIdx > -1) {
          // Update existing contact
          DB.contacts[existingIdx].name = name;
          DB.contacts[existingIdx].title = title || DB.contacts[existingIdx].title;
          DB.contacts[existingIdx].company = company || DB.contacts[existingIdx].company;
          DB.contacts[existingIdx].phone = phone || DB.contacts[existingIdx].phone;
          updateCount++;
        } else {
          // Create new contact with standard seed password
          const newContact = {
            id: 'c_' + Date.now() + '_' + Math.floor(Math.random() * 1000000),
            name: name,
            title: title,
            company: company,
            email: email,
            phone: phone,
            pass: 'Fb@102030', // standard password used in seed contacts
            color: colorFor(name)
          };
          DB.contacts.push(newContact);
          importCount++;
        }
      }

      if (importCount > 0 || updateCount > 0) {
        saveDB(); // Persist changes to server
        toast(`Importação concluída! ${importCount} adicionados, ${updateCount} atualizados.`, 'success');
        renderContacts();
      } else {
        toast('Nenhum contato válido foi encontrado para importação (verifique se as colunas Nome e E-mail estão preenchidas).', 'error');
      }
    } catch (err: any) {
      console.error('Failed parsing Excel file:', err);
      toast('Falha ao processar arquivo Excel. Verifique a formatação.', 'error');
    }
    
    // Clear value to allow same file upload
    e.target.value = '';
  };

  reader.onerror = (err) => {
    console.error('File reading error:', err);
    toast('Erro ao ler o arquivo Excel.', 'error');
  };

  reader.readAsBinaryString(file);
}

function downloadExcelTemplate() {
  try {
    const headers = [["Nome", "Cargo", "Empresa", "E-mail", "Ramal"]];
    const data = [
      ["João Silva", "Analista Financeiro", "Filtros Brasil", "joao.silva@filtrosbrasil.com.br", "201"],
      ["Maria Santos", "Gerente de Suprimentos", "1º Tabelião", "maria.santos@tabeliao.com.br", "305"]
    ];
    const sheetData = [...headers, ...data];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Contatos");
    XLSX.writeFile(workbook, "modelo_importacao_contatos.xlsx");
    toast('Modelo Excel baixado com sucesso!', 'success');
  } catch (error: any) {
    console.error('Error generating Excel template:', error);
    toast('Erro ao baixar modelo do Excel.', 'error');
  }
}

let editingAgentId: any = null;

function startEditContact(id: string) {
  const contact = DB.contacts.find((c: any) => c.id === id);
  if (!contact) {
    toast('Contato não encontrado.', 'error');
    return;
  }
  editingContactId = id;
  
  const nameInput = document.getElementById('ec-name') as HTMLInputElement;
  const titleInput = document.getElementById('ec-title') as HTMLInputElement;
  const companyInput = document.getElementById('ec-company') as HTMLInputElement;
  const emailInput = document.getElementById('ec-email') as HTMLInputElement;
  const phoneInput = document.getElementById('ec-phone') as HTMLInputElement;

  if (nameInput) nameInput.value = contact.name || '';
  if (titleInput) titleInput.value = contact.title || '';
  if (companyInput) companyInput.value = contact.company || '';
  if (emailInput) emailInput.value = contact.email || '';
  if (phoneInput) phoneInput.value = contact.phone || '';

  openModal('modal-edit-contact');
}

function saveContactChanges() {
  if (!editingContactId) return;

  const nameInput = document.getElementById('ec-name') as HTMLInputElement;
  const titleInput = document.getElementById('ec-title') as HTMLInputElement;
  const companyInput = document.getElementById('ec-company') as HTMLInputElement;
  const emailInput = document.getElementById('ec-email') as HTMLInputElement;
  const phoneInput = document.getElementById('ec-phone') as HTMLInputElement;

  const name = nameInput ? nameInput.value.trim() : '';
  const email = emailInput ? emailInput.value.trim() : '';

  if (!name || !email) {
    toast('Nome e E-mail são obrigatórios.', 'error');
    return;
  }

  const idx = DB.contacts.findIndex((c: any) => c.id === editingContactId);
  if (idx === -1) {
    toast('Contato não encontrado.', 'error');
    return;
  }

  const emailExists = DB.contacts.some((c: any) => c.id !== editingContactId && c.email.toLowerCase() === email.toLowerCase());
  if (emailExists) {
    toast('Este e-mail já está em uso por outro contato.', 'error');
    return;
  }

  DB.contacts[idx].name = name;
  DB.contacts[idx].title = titleInput ? titleInput.value.trim() : '';
  DB.contacts[idx].company = companyInput ? companyInput.value.trim() : '';
  DB.contacts[idx].email = email;
  DB.contacts[idx].phone = phoneInput ? phoneInput.value.trim() : '';

  saveDB();
  closeModal('modal-edit-contact');
  toast('Contato atualizado com sucesso!', 'success');
  renderContacts();
}

function populateAgentCompaniesCheckboxes(containerId: string, selectedCompaniesStr: string) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const companiesList = DB.companies || [];
  const selectedList = selectedCompaniesStr ? selectedCompaniesStr.split(',').map((c: string) => c.trim()) : [];
  
  if (companiesList.length === 0) {
    container.innerHTML = '<span style="font-size:12px;color:var(--text3)">Nenhuma empresa cadastrada.</span>';
    return;
  }
  
  container.innerHTML = companiesList.map((c: any) => {
    const checked = selectedList.includes(c.name) ? 'checked' : '';
    return `
      <label style="display:flex; align-items:center; gap:8px; font-size:13px; color:var(--text); cursor:pointer">
        <input type="checkbox" value="${c.name}" class="${containerId}-checkbox" ${checked} style="cursor:pointer; width:16px; height:16px" />
        <span>${c.name}</span>
      </label>
    `;
  }).join('');
}

function getSelectedCompaniesFromCheckboxes(checkboxClass: string): string {
  const checkboxes = document.querySelectorAll('.' + checkboxClass + '-checkbox');
  const selected: string[] = [];
  checkboxes.forEach((cb: any) => {
    if (cb.checked) {
      selected.push(cb.value);
    }
  });
  return selected.join(',');
}

function startEditAgent(id: string) {
  const agent = DB.agents.find((a: any) => a.id === id);
  if (!agent) {
    toast('Agente não encontrado.', 'error');
    return;
  }
  editingAgentId = id;

  const nameInput = document.getElementById('ea-name') as HTMLInputElement;
  const emailInput = document.getElementById('ea-email') as HTMLInputElement;
  const roleInput = document.getElementById('ea-role') as HTMLSelectElement;
  const companyInput = document.getElementById('ea-company') as HTMLInputElement;
  const groupInput = document.getElementById('ea-group') as HTMLInputElement;

  if (nameInput) nameInput.value = agent.name || '';
  if (emailInput) emailInput.value = agent.email || '';
  if (roleInput) roleInput.value = agent.role || 'agent';
  if (companyInput) companyInput.value = agent.company || '';
  if (groupInput) groupInput.value = agent.group || '';

  populateAgentCompaniesCheckboxes('ea-permitted-companies', agent.companiesPermitted || '');

  openModal('modal-edit-agent');
}

function saveAgentChanges() {
  if (!editingAgentId) return;

  const nameInput = document.getElementById('ea-name') as HTMLInputElement;
  const emailInput = document.getElementById('ea-email') as HTMLInputElement;
  const roleInput = document.getElementById('ea-role') as HTMLSelectElement;
  const companyInput = document.getElementById('ea-company') as HTMLInputElement;
  const groupInput = document.getElementById('ea-group') as HTMLInputElement;

  const name = nameInput ? nameInput.value.trim() : '';
  const email = emailInput ? emailInput.value.trim() : '';

  if (!name || !email) {
    toast('Nome e E-mail são obrigatórios.', 'error');
    return;
  }

  const idx = DB.agents.findIndex((a: any) => a.id === editingAgentId);
  if (idx === -1) {
    toast('Agente não encontrado.', 'error');
    return;
  }

  const emailExists = DB.agents.some((a: any) => a.id !== editingAgentId && a.email.toLowerCase() === email.toLowerCase());
  if (emailExists) {
    toast('Este e-mail já está em uso por outro agente.', 'error');
    return;
  }

  DB.agents[idx].name = name;
  DB.agents[idx].email = email;
  DB.agents[idx].role = roleInput ? roleInput.value : 'agent';
  DB.agents[idx].company = companyInput ? companyInput.value.trim() : '';
  DB.agents[idx].group = groupInput ? groupInput.value.trim() : '';
  
  const permitted = getSelectedCompaniesFromCheckboxes('ea-permitted-companies');
  DB.agents[idx].companiesPermitted = permitted;

  saveDB();
  closeModal('modal-edit-agent');
  toast('Agente atualizado com sucesso!', 'success');
  renderAgents();
}

function renderAgents() {
  const tb = document.getElementById('agents-tbody');
  const countLabel = document.getElementById('agent-count-label');
  if (countLabel) countLabel.textContent = (DB.agents || []).length.toString();
  if (!tb) return;
  const list = DB.agents || [];
  tb.innerHTML = list.map((a: any) => {
    const isInactive = a.active === false;
    const rowStyle = isInactive ? ' style="opacity: 0.5;"' : '';
    const nameDisplay = a.name + (isInactive ? ' <span style="font-size: 11px; color: var(--red); font-weight: 600;">(Desabilitado)</span>' : '');
    const toggleBtn = isInactive
      ? '<button class="btn btn-icon btn-sm" onclick="toggleAgentActive(\'' + a.id + '\', true)" title="Habilitar Agente">✔️</button>'
      : '<button class="btn btn-icon btn-sm" onclick="toggleAgentActive(\'' + a.id + '\', false)" title="Desabilitar Agente">🚫</button>';

    return '<tr' + rowStyle + '>' +
      '<td>' + nameDisplay + '</td>' +
      '<td>' + a.email + '</td>' +
      '<td>' + (a.role === 'admin' ? 'Administrador' : 'Agente') + '</td>' +
      '<td>' + (a.company || '--') + '</td>' +
      '<td>' + (a.group || '--') + '</td>' +
      '<td>' +
        '<div style="display:flex; gap:8px">' +
          '<button class="btn btn-icon btn-sm" onclick="startEditAgent(\'' + a.id + '\')" title="Editar Agente">✏</button>' +
          toggleBtn +
          '<button class="btn btn-icon btn-sm" onclick="sendResetPasswordEmail(\'' + a.email + '\')" title="Redefinir Senha e enviar e-mail">🔑</button>' +
          '<button class="btn btn-icon btn-sm" onclick="sendActivationEmail(\'' + a.email + '\')" title="Enviar E-mail de Ativação">✉️</button>' +
          '<button class="btn btn-icon btn-sm" onclick="deleteAgent(\'' + a.id + '\')" title="Excluir Agente" style="color:var(--red)">🗑</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');
}

function saveNewAgent() {
  const nameInput = document.getElementById('na-name') as HTMLInputElement;
  const emailInput = document.getElementById('na-email') as HTMLInputElement;
  const passInput = document.getElementById('na-pass') as HTMLInputElement;
  const roleInput = document.getElementById('na-role') as HTMLSelectElement;
  const companyInput = document.getElementById('na-company') as HTMLInputElement;
  const groupInput = document.getElementById('na-group') as HTMLInputElement;

  const name = nameInput ? nameInput.value.trim() : '';
  const email = emailInput ? emailInput.value.trim() : '';
  const pass = passInput ? passInput.value.trim() : '';

  if (!name || !email || !pass) {
    toast('Nome, E-mail e Senha são obrigatórios.', 'error');
    return;
  }

  const emailExists = (DB.agents || []).some((a: any) => a.email.toLowerCase() === email.toLowerCase());
  if (emailExists) {
    toast('Este e-mail já está em uso.', 'error');
    return;
  }

  const newId = 'ag-' + Math.random().toString(36).substr(2, 9);
  const permitted = getSelectedCompaniesFromCheckboxes('na-permitted-companies');
  const newAgent = {
    id: newId,
    name,
    email,
    pass,
    role: roleInput ? roleInput.value : 'agent',
    company: companyInput ? companyInput.value.trim() : '',
    group: groupInput ? groupInput.value.trim() : '',
    companiesPermitted: permitted,
    lastSeen: ''
  };

  if (!DB.agents) DB.agents = [];
  DB.agents.push(newAgent);
  saveDB();
  closeModal('modal-new-agent');
  toast('Agente cadastrado com sucesso!', 'success');

  if (nameInput) nameInput.value = '';
  if (emailInput) emailInput.value = '';
  if (passInput) passInput.value = '';
  if (companyInput) companyInput.value = '';
  if (groupInput) groupInput.value = '';

  renderAgents();
}

async function deleteAgent(id: string) {
  if (confirm('Tem certeza que deseja excluir este agente?')) {
    try {
      toast('Excluindo agente...', 'info');
      const res = await fetch(`/api/agents/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Falha ao excluir o agente.', 'error');
      } else {
        toast('Agente excluído com sucesso!', 'success');
        const idx = (DB.agents || []).findIndex((a: any) => a.id === id);
        if (idx !== -1) {
          DB.agents.splice(idx, 1);
        }
        loadDBAndRefresh();
      }
    } catch (err) {
      console.error('Failed deleting agent:', err);
      toast('Erro de conexão ao excluir o agente.', 'error');
    }
  }
}

async function toggleAgentActive(id: string, active: boolean) {
  try {
    toast(active ? 'Habilitando agente...' : 'Desabilitando agente...', 'info');
    const res = await fetch(`/api/agents/${id}/toggle-active`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active })
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Falha ao alterar status do agente.', 'error');
    } else {
      toast(active ? 'Agente habilitado com sucesso!' : 'Agente desabilitado com sucesso!', 'success');
      const idx = (DB.agents || []).findIndex((a: any) => a.id === id);
      if (idx !== -1) {
        DB.agents[idx].active = active;
      }
      loadDBAndRefresh();
    }
  } catch (err) {
    console.error('Failed toggling agent active status:', err);
    toast('Erro de conexão ao alterar status do agente.', 'error');
  }
}
(window as any).toggleAgentActive = toggleAgentActive;

function renderGroups() {
  const el = document.getElementById('groups-list');
  if (!el) return;
  el.innerHTML = DB.groups.map((g: string, i: number) => {
    return '<div style="display:flex;align-items:center;justify-content:space-between;background:var(--bg3);padding:10px;margin-bottom:6px;border-radius:8px">' +
      '<span>' + g + '</span>' +
      '<button class="btn btn-icon btn-sm" onclick="deleteGroup(' + i + ')">🗑</button></div>';
  }).join('');
}

function renderCats() {
  const el = document.getElementById('cats-list');
  if (!el) return;
  el.innerHTML = DB.categories.map((c: string, i: number) => {
    return '<div style="display:flex;align-items:center;justify-content:space-between;background:var(--bg3);padding:10px;margin-bottom:6px;border-radius:8px">' +
      '<span>' + c + '</span>' +
      '<button class="btn btn-icon btn-sm" onclick="deleteCat(' + i + ')">🗑</button></div>';
  }).join('');
}

function renderReports() {
  const total = DB.tickets.length;
  const open = DB.tickets.filter((t: any) => t.status === 'open').length;
  const progress = DB.tickets.filter((t: any) => t.status === 'progress').length;
  const closed = DB.tickets.filter((t: any) => t.status === 'closed' || t.status === 'resolved').length;

  const rs = document.getElementById('report-stats');
  if (rs) {
    rs.innerHTML = '<div class="admin-stat-card">Total: ' + total + '</div>' +
      '<div class="admin-stat-card">Aberto: ' + open + '</div>' +
      '<div class="admin-stat-card">Andamento: ' + progress + '</div>' +
      '<div class="admin-stat-card">Encerrado: ' + closed + '</div>';
  }
}

function applyLoginBrand() {
  applyPortalBrand();
}

function rebuildUserForm() {
  // Empty configuration placeholder for custom user forms
}

function applyRolePermissions() {
  const canAccessSettings = PermissionService.canAccessSettings({
    email: currentUser ? currentUser.email : '',
    type: currentUserType,
    role: currentUser ? currentUser.role : 'agent'
  });

  const sbSettings = document.getElementById('sb-settings');
  const sbEmailTest = document.getElementById('sb-email-test');
  const submenu = document.getElementById('sidebar-settings-submenu');

  if (!canAccessSettings) {
    if (sbSettings) sbSettings.style.display = 'none';
    if (sbEmailTest) sbEmailTest.style.display = 'none';
    if (submenu) submenu.style.display = 'none';
  } else {
    if (sbSettings) sbSettings.style.display = 'flex';
    if (sbEmailTest) sbEmailTest.style.display = 'flex';
  }
}

function showAdminPage(pageId: string, btn: HTMLElement | null) {
  const canAccessSettings = PermissionService.canAccessSettings({
    email: currentUser ? currentUser.email : '',
    type: currentUserType,
    role: currentUser ? currentUser.role : 'agent'
  });

  const forbiddenPages = [
    'page-email-settings',
    'page-agents',
    'page-users-config',
    'page-companies-config',
    'page-layout-settings',
    'page-email-test',
    'page-sla-settings'
  ];

  if (!canAccessSettings && forbiddenPages.includes(pageId)) {
    toast('Acesso Negado. Você não tem permissão para acessar esta página de configurações.', 'error');
    const ticketsBtn = document.getElementById('sb-tickets');
    showAdminPage('page-tickets', ticketsBtn);
    return;
  }

  if (localStorage.getItem('currentUser')) {
    localStorage.setItem('currentAdminPage', pageId);
    sessionStorage.removeItem('currentAdminPage');
  } else {
    sessionStorage.setItem('currentAdminPage', pageId);
    localStorage.removeItem('currentAdminPage');
  }
  if (pageId !== 'page-ticket-detail') {
    activeAdminTicketId = null;
  }
  document.querySelectorAll('.page').forEach((p: any) => {
    p.classList.remove('active');
    p.style.display = 'none';
  });
  const activePage = document.getElementById(pageId);
  if (activePage) {
    activePage.classList.add('active');
    activePage.style.display = 'flex';
  }

  document.querySelectorAll('.sidebar-btn').forEach((b: any) => {
    b.classList.remove('active');
  });
  if (btn) btn.classList.add('active');

  if (pageId === 'page-tickets') {
    renderAdminTickets();
  } else if (pageId === 'page-contacts') {
    renderContacts();
  } else if (pageId === 'page-email-test') {
    populateTestEmailCats();
  } else if (pageId === 'page-email-settings') {
    loadNotificationSettings();
  } else if (pageId === 'page-agents') {
    renderAgents();
  } else if (pageId === 'page-users-config') {
    renderUsersConfig();
  } else if (pageId === 'page-companies-config') {
    renderCompaniesConfig();
  } else if (pageId === 'page-layout-settings') {
    loadBrandSettings();
  } else if (pageId === 'page-powerbi') {
    populatePbiFilters();
    updatePowerBI();
  } else if (pageId === 'page-sla-settings') {
    renderSlaSettings();
  }
}

function populateUserConfigCompanyFilter() {
  const filterSelect = document.getElementById('user-config-filter-company') as HTMLSelectElement;
  if (!filterSelect) return;
  const currentVal = filterSelect.value || 'all';
  const companies = DB.companies || [];
  
  let optionsHtml = '<option value="all">Todas as Empresas</option>';
  optionsHtml += companies.map((c: any) => `<option value="${c.name}">${c.name}</option>`).join('');
  filterSelect.innerHTML = optionsHtml;
  if (Array.from(filterSelect.options).some(opt => opt.value === currentVal)) {
    filterSelect.value = currentVal;
  } else {
    filterSelect.value = 'all';
  }
}

// --- CADASTRO DE CLIENTES / USUÁRIOS ---
function renderUsersConfig() {
  populateUserConfigCompanyFilter();
  const filterSelect = document.getElementById('user-config-filter-company') as HTMLSelectElement;
  const selectedCompany = filterSelect ? filterSelect.value : 'all';

  // If filter company has changed, reset current page to 1 and clear selections
  if (selectedCompany !== lastSelectedCompany) {
    usersConfigCurrentPage = 1;
    lastSelectedCompany = selectedCompany;
    selectedUsersConfigIds.clear();
  }

  const tb = document.getElementById('users-config-tbody');
  const countLabel = document.getElementById('user-config-count-label');
  let list = DB.contacts || [];

  if (selectedCompany && selectedCompany !== 'all') {
    list = list.filter((u: any) => u.company === selectedCompany);
  }

  const totalUsers = list.length;
  if (countLabel) countLabel.textContent = totalUsers.toString();
  if (!tb) return;

  const totalPages = Math.ceil(totalUsers / usersConfigPerPage) || 1;

  // Keep current page within boundaries
  if (usersConfigCurrentPage > totalPages) {
    usersConfigCurrentPage = totalPages;
  }
  if (usersConfigCurrentPage < 1) {
    usersConfigCurrentPage = 1;
  }

  const startIndex = (usersConfigCurrentPage - 1) * usersConfigPerPage;
  const endIndex = Math.min(startIndex + usersConfigPerPage, totalUsers);

  const paginatedList = list.slice(startIndex, endIndex);

  // Set header checkbox state based on whether all rendered items on current page are checked
  const selectAllCheckbox = document.getElementById('user-config-select-all') as HTMLInputElement;
  if (selectAllCheckbox) {
    const allCurrentPageChecked = paginatedList.length > 0 && paginatedList.every((u: any) => selectedUsersConfigIds.has(u.id));
    selectAllCheckbox.checked = allCurrentPageChecked;
  }

  // Render the page
  tb.innerHTML = paginatedList.map((u: any) => {
    const isChecked = selectedUsersConfigIds.has(u.id) ? 'checked' : '';
    return '<tr>' +
      '<td style="text-align:center"><input type="checkbox" class="user-config-row-checkbox" data-id="' + u.id + '" data-email="' + u.email + '" data-company="' + (u.company || '') + '" onchange="onUserConfigRowCheckChange(this)" style="cursor:pointer; width:16px; height:16px" ' + isChecked + ' /></td>' +
      '<td style="font-weight:600; color:var(--text)">' + u.name + '</td>' +
      '<td>' + u.email + '</td>' +
      '<td>' + (u.title || '--') + '</td>' +
      '<td><span style="font-size:12px; font-weight:bold; background:var(--blue-bg); color:var(--blue); padding:2px 8px; border-radius:12px">' + (u.company || '--') + '</span></td>' +
      '<td>' + (u.phone || '--') + '</td>' +
      '<td>' +
        '<div style="display:flex; gap:8px">' +
          '<button class="btn btn-icon btn-sm" onclick="startEditContact(\'' + u.id + '\')" title="Editar" style="padding:6px; cursor:pointer">✏️</button>' +
          '<button class="btn btn-icon btn-sm" onclick="sendResetPasswordEmail(\'' + u.email + '\')" title="Redefinir Senha e enviar e-mail" style="padding:6px; cursor:pointer">🔑</button>' +
          '<button class="btn btn-icon btn-sm" onclick="sendActivationEmail(\'' + u.email + '\')" title="Enviar E-mail de Ativação" style="padding:6px; cursor:pointer">✉️</button>' +
          '<button class="btn btn-icon btn-sm" onclick="deleteContact(\'' + u.id + '\')" title="Excluir" style="color:var(--red); padding:6px; cursor:pointer">🗑️</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');

  // Update pagination info label
  const infoLabel = document.getElementById('users-config-pagination-info');
  if (infoLabel) {
    if (totalUsers === 0) {
      infoLabel.textContent = 'Exibindo 0 de 0 usuários';
    } else {
      infoLabel.textContent = `Exibindo ${startIndex + 1}–${endIndex} de ${totalUsers} usuários`;
    }
  }

  // Update page indicator label
  const pageIndicator = document.getElementById('users-config-page-indicator');
  if (pageIndicator) {
    pageIndicator.textContent = `Página ${usersConfigCurrentPage} de ${totalPages}`;
  }

  // Toggle prev/next button states
  const btnPrev = document.getElementById('users-config-btn-prev') as HTMLButtonElement;
  if (btnPrev) {
    if (usersConfigCurrentPage === 1) {
      btnPrev.setAttribute('disabled', 'true');
      btnPrev.style.opacity = '0.5';
      btnPrev.style.cursor = 'not-allowed';
    } else {
      btnPrev.removeAttribute('disabled');
      btnPrev.style.opacity = '1';
      btnPrev.style.cursor = 'pointer';
    }
  }

  const btnNext = document.getElementById('users-config-btn-next') as HTMLButtonElement;
  if (btnNext) {
    if (usersConfigCurrentPage === totalPages) {
      btnNext.setAttribute('disabled', 'true');
      btnNext.style.opacity = '0.5';
      btnNext.style.cursor = 'not-allowed';
    } else {
      btnNext.removeAttribute('disabled');
      btnNext.style.opacity = '1';
      btnNext.style.cursor = 'pointer';
    }
  }

  // Show/hide 'Apagar Selecionados' button based on admin status
  const deleteBtn = document.getElementById('btn-delete-selected-users') as HTMLButtonElement;
  if (deleteBtn) {
    const isAdmin = currentUserType === 'admin' && currentUser?.role === 'admin';
    deleteBtn.style.display = isAdmin ? 'flex' : 'none';
  }

  // Update mass activation display and delete selected button state
  updateUserConfigMassActionButton();

  populateNcCompanySelect();
}

function populateNcCompanySelect() {
  const select = document.getElementById('nc-company-select') as HTMLSelectElement;
  if (!select) return;
  const companies = DB.companies || [];
  select.innerHTML = companies.map((c: any) => `<option value="${c.name}">${c.name}</option>`).join('');
}

function saveNewContact() {
  const nameInput = document.getElementById('nc-name') as HTMLInputElement;
  const emailInput = document.getElementById('nc-email') as HTMLInputElement;
  const titleInput = document.getElementById('nc-title') as HTMLInputElement;
  const companySelect = document.getElementById('nc-company-select') as HTMLSelectElement;
  const phoneInput = document.getElementById('nc-phone') as HTMLInputElement;

  const name = nameInput ? nameInput.value.trim() : '';
  const email = emailInput ? emailInput.value.trim() : '';
  const pass = Math.random().toString(36).substring(2, 12);
  const title = titleInput ? titleInput.value.trim() : '';
  const company = companySelect ? companySelect.value : '';
  const phone = phoneInput ? phoneInput.value.trim() : '';

  if (!name || !email || !company) {
    toast('Nome, E-mail e Empresa são obrigatórios.', 'error');
    return;
  }

  if (!DB.contacts) DB.contacts = [];

  const emailExists = DB.contacts.some((c: any) => c.email.toLowerCase() === email.toLowerCase());
  if (emailExists) {
    toast('Este e-mail já está cadastrado.', 'error');
    return;
  }

  const newId = 'co-' + Math.random().toString(36).substr(2, 9);
  const newContact = {
    id: newId,
    name,
    email,
    pass,
    title,
    company,
    phone
  };

  DB.contacts.push(newContact);
  saveDB();
  closeModal('modal-new-contact');
  toast('Cliente cadastrado com sucesso!', 'success');

  // Automatically trigger account activation email
  sendActivationEmail(email);

  // Limpar campos
  if (nameInput) nameInput.value = '';
  if (emailInput) emailInput.value = '';
  if (titleInput) titleInput.value = '';
  if (phoneInput) phoneInput.value = '';

  renderContacts();
  renderUsersConfig();
}

function deleteContact(id: string) {
  if (confirm('Tem certeza que deseja excluir este cliente? Ele não conseguirá mais efetuar login no portal.')) {
    const idx = (DB.contacts || []).findIndex((c: any) => c.id === id);
    if (idx !== -1) {
      DB.contacts.splice(idx, 1);
      selectedUsersConfigIds.delete(id); // Clear from multi-selection
      saveDB();
      toast('Cliente excluído com sucesso!', 'success');
      renderContacts();
      if (document.getElementById('page-users-config')?.style.display !== 'none') {
        renderUsersConfig();
      }
    }
  }
}

// --- CADASTRO DE EMPRESAS ---
let editingCompanyId: string | null = null;

function renderCompaniesConfig() {
  const tb = document.getElementById('companies-config-tbody');
  const countLabel = document.getElementById('company-config-count-label');
  const list = DB.companies || [];
  if (countLabel) countLabel.textContent = list.length.toString();
  if (!tb) return;

  tb.innerHTML = list.map((c: any) => {
    return '<tr>' +
      '<td style="font-weight:600; color:var(--text)">' + c.name + '</td>' +
      '<td>' +
        '<div style="display:flex; gap:8px;">' +
          '<button class="btn btn-outline btn-sm" onclick="editCompany(\'' + c.id + '\')" title="Editar" style="cursor:pointer; display:flex; align-items:center; gap:4px; padding:6px 12px">✏️ Editar</button>' +
          '<button class="btn btn-outline btn-sm" onclick="deleteCompany(\'' + c.id + '\')" title="Excluir" style="color:var(--red); cursor:pointer; display:flex; align-items:center; gap:4px; padding:6px 12px">🗑️ Excluir</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');
}

function renderCompanyCategoriesCheckboxes(selectedCats: string[] = []) {
  const container = document.getElementById('ncp-cats-container');
  if (!container) return;
  const cats = DB.categories || [];
  
  if (cats.length === 0) {
    container.innerHTML = '<div style="font-size:12px; color:var(--text3); text-align:center; padding:10px;">Nenhuma categoria cadastrada no sistema.</div>';
    return;
  }
  
  container.innerHTML = cats.map((cat: string) => {
    const isChecked = selectedCats.includes(cat) ? 'checked' : '';
    return `
      <label style="display:flex; align-items:center; gap:8px; font-size:13px; color:var(--text); cursor:pointer; padding:4px 0;">
        <input type="checkbox" class="ncp-cat-checkbox" value="${cat}" ${isChecked} onchange="updateSelectAllCatsCheckboxState()" style="cursor:pointer;" />
        <span>${cat}</span>
      </label>
    `;
  }).join('');
  
  updateSelectAllCatsCheckboxState();
}

function updateSelectAllCatsCheckboxState() {
  const checkboxes = document.querySelectorAll('.ncp-cat-checkbox') as NodeListOf<HTMLInputElement>;
  const selectAll = document.getElementById('ncp-select-all-cats') as HTMLInputElement;
  if (!selectAll || checkboxes.length === 0) return;
  
  const allChecked = Array.from(checkboxes).every(cb => cb.checked);
  selectAll.checked = allChecked;
}

function toggleSelectAllCompanyCats(source: HTMLInputElement) {
  const checkboxes = document.querySelectorAll('.ncp-cat-checkbox') as NodeListOf<HTMLInputElement>;
  checkboxes.forEach(cb => {
    cb.checked = source.checked;
  });
}

function openNewCompanyModal() {
  editingCompanyId = null;
  
  const titleEl = document.getElementById('modal-company-title');
  if (titleEl) titleEl.textContent = 'Cadastrar Nova Empresa';
  
  const btnEl = document.getElementById('btn-save-company');
  if (btnEl) btnEl.textContent = 'Cadastrar Empresa';
  
  const nameInput = document.getElementById('ncp-name') as HTMLInputElement;
  if (nameInput) nameInput.value = '';
  
  const selectAllInput = document.getElementById('ncp-select-all-cats') as HTMLInputElement;
  if (selectAllInput) selectAllInput.checked = false;
  
  renderCompanyCategoriesCheckboxes([]);
  openModal('modal-new-company');
}

function editCompany(id: string) {
  const comp = DB.companies.find((c: any) => c.id === id);
  if (!comp) {
    toast('Empresa não encontrada.', 'error');
    return;
  }
  
  editingCompanyId = id;
  
  const titleEl = document.getElementById('modal-company-title');
  if (titleEl) titleEl.textContent = 'Editar Empresa';
  
  const btnEl = document.getElementById('btn-save-company');
  if (btnEl) btnEl.textContent = 'Salvar Alterações';
  
  const nameInput = document.getElementById('ncp-name') as HTMLInputElement;
  if (nameInput) nameInput.value = comp.name;
  
  // Get currently allowed categories for this company
  if (!DB.categoriesByCompany) DB.categoriesByCompany = {};
  const selectedCats = DB.categoriesByCompany[comp.name] || [];
  
  renderCompanyCategoriesCheckboxes(selectedCats);
  openModal('modal-new-company');
}

function saveNewCompany() {
  const nameInput = document.getElementById('ncp-name') as HTMLInputElement;
  const name = nameInput ? nameInput.value.trim() : '';

  if (!name) {
    toast('O nome da empresa é obrigatório.', 'error');
    return;
  }

  if (!DB.companies) DB.companies = [];

  // Check unique name constraint (excluding the company we are currently editing)
  const exists = DB.companies.some((c: any) => c.id !== editingCompanyId && c.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    toast('Esta empresa já está cadastrada.', 'error');
    return;
  }

  // Get checked categories
  const checkboxes = document.querySelectorAll('.ncp-cat-checkbox') as NodeListOf<HTMLInputElement>;
  const allowedCats = Array.from(checkboxes)
    .filter(cb => cb.checked)
    .map(cb => cb.value);

  if (editingCompanyId) {
    // Editing existing company
    const comp = DB.companies.find((c: any) => c.id === editingCompanyId);
    if (comp) {
      const oldName = comp.name;
      comp.name = name;
      
      // Update categories mapping
      if (!DB.categoriesByCompany) DB.categoriesByCompany = {};
      
      // Delete old mapping if the name changed to avoid stale entries
      if (oldName !== name) {
        delete DB.categoriesByCompany[oldName];
      }
      DB.categoriesByCompany[name] = allowedCats;
      
      // Also update any contact or agent who had the old company name to the new one!
      if (oldName !== name) {
        (DB.contacts || []).forEach((c: any) => {
          if (c.company === oldName) c.company = name;
        });
        (DB.agents || []).forEach((a: any) => {
          if (a.company === oldName) a.company = name;
        });
      }
      
      toast('Empresa atualizada com sucesso!', 'success');
    }
  } else {
    // Creating new company
    const newId = 'cp-' + Math.random().toString(36).substr(2, 9);
    const newCompany = {
      id: newId,
      name: name
    };
    DB.companies.push(newCompany);
    
    // Save mapping
    if (!DB.categoriesByCompany) DB.categoriesByCompany = {};
    DB.categoriesByCompany[name] = allowedCats;
    
    toast('Empresa cadastrada com sucesso!', 'success');
  }

  saveDB();
  closeModal('modal-new-company');

  if (nameInput) nameInput.value = '';
  editingCompanyId = null;

  renderCompaniesConfig();
}

function deleteCompany(id: string) {
  if (confirm('Tem certeza que deseja excluir esta empresa? Isso não removerá contatos, mas eles perderão o vínculo.')) {
    const idx = (DB.companies || []).findIndex((c: any) => c.id === id);
    if (idx !== -1) {
      DB.companies.splice(idx, 1);
      saveDB();
      toast('Empresa excluída com sucesso!', 'success');
      renderCompaniesConfig();
    }
  }
}

// --- DEMONSTRATIVO POWER BI ---
function populatePbiFilters() {
  const select = document.getElementById('pbi-filter-company') as HTMLSelectElement;
  if (!select) return;
  const currentVal = select.value;
  const companies = DB.companies || [];
  select.innerHTML = '<option value="all">Todas as Empresas</option>' +
    companies.map((c: any) => `<option value="${c.name}">${c.name}</option>`).join('');
  if (currentVal) select.value = currentVal;
}

function onPbiPeriodChange() {
  const select = document.getElementById('pbi-filter-period') as HTMLSelectElement;
  const customDiv = document.getElementById('pbi-custom-range');
  if (!select || !customDiv) return;

  if (select.value === 'custom') {
    customDiv.style.display = 'flex';
  } else {
    customDiv.style.display = 'none';
  }
  updatePowerBI();
}

function updatePowerBI() {
  const companyFilter = (document.getElementById('pbi-filter-company') as HTMLSelectElement)?.value || 'all';
  const periodFilter = (document.getElementById('pbi-filter-period') as HTMLSelectElement)?.value || 'all';
  const dateStartVal = (document.getElementById('pbi-date-start') as HTMLInputElement)?.value;
  const dateEndVal = (document.getElementById('pbi-date-end') as HTMLInputElement)?.value;

  let filtered = DB.tickets || [];

  // 1. Filter by Company
  if (companyFilter !== 'all') {
    filtered = filtered.filter((t: any) => {
      const contact = (DB.contacts || []).find((c: any) => c.id === t.contactId);
      return (contact && contact.company === companyFilter) || (t.company === companyFilter);
    });
  }

  // 2. Filter by Date Period
  const now = new Date();
  if (periodFilter === 'weekly') {
    const limit = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'biweekly') {
    const limit = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'monthly') {
    const limit = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'custom' && dateStartVal && dateEndVal) {
    const start = new Date(dateStartVal + 'T00:00:00');
    const end = new Date(dateEndVal + 'T23:59:59');
    filtered = filtered.filter((t: any) => {
      const d = new Date(t.created);
      return d >= start && d <= end;
    });
  }

  // 3. Compute KPI Metrics
  const total = filtered.length;
  const resolved = filtered.filter((t: any) => t.status === 'resolved' || t.status === 'closed').length;
  const pending = total - resolved;
  const rate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  const nowMs = Date.now();
  const slaFirstEligible = filtered.filter((t: any) => t.firstResponseDeadline);
  const slaFirstCompliedCount = slaFirstEligible.filter((t: any) => t.slaFirstResponseStatus === 'completed').length;
  const slaFirstViolatedCount = slaFirstEligible.filter((t: any) => {
    if (t.slaFirstResponseStatus === 'violated') return true;
    if (!t.firstRepliedAt && new Date(t.firstResponseDeadline).getTime() < nowMs) return true;
    return false;
  }).length;
  const totalSlaFirstEvaluated = slaFirstCompliedCount + slaFirstViolatedCount;
  const slaFirstRate = totalSlaFirstEvaluated > 0 ? Math.round((slaFirstCompliedCount / totalSlaFirstEvaluated) * 100) : 100;

  const slaResEligible = filtered.filter((t: any) => t.resolutionDeadline);
  const slaResCompliedCount = slaResEligible.filter((t: any) => t.slaResolutionStatus === 'completed').length;
  const slaResViolatedCount = slaResEligible.filter((t: any) => {
    if (t.slaResolutionStatus === 'violated') return true;
    const isDone = t.status === 'resolved' || t.status === 'closed';
    if (!isDone && new Date(t.resolutionDeadline).getTime() < nowMs) return true;
    return false;
  }).length;
  const totalSlaResEvaluated = slaResCompliedCount + slaResViolatedCount;
  const slaResRate = totalSlaResEvaluated > 0 ? Math.round((slaResCompliedCount / totalSlaResEvaluated) * 100) : 100;

  // 4. Update KPI UI elements
  const elTotal = document.getElementById('pbi-kpi-total');
  const elResolved = document.getElementById('pbi-kpi-resolved');
  const elPending = document.getElementById('pbi-kpi-pending');
  const elRate = document.getElementById('pbi-kpi-rate');
  const elSlaFirst = document.getElementById('pbi-kpi-sla-first');
  const elSlaResolution = document.getElementById('pbi-kpi-sla-resolution');

  if (elTotal) elTotal.textContent = total.toString();
  if (elResolved) elResolved.textContent = resolved.toString();
  if (elPending) elPending.textContent = pending.toString();
  if (elRate) elRate.textContent = rate.toString() + '%';
  if (elSlaFirst) elSlaFirst.textContent = slaFirstRate + '%';
  if (elSlaResolution) elSlaResolution.textContent = slaResRate + '%';

  // 5. Render Status Distribution Chart
  renderPbiChartStatus(filtered);

  // 6. Render Category Volume Chart
  renderPbiChartCategory(filtered);

  // 7. Render Report Table
  renderPbiTable(filtered);
}

function exportPbiPDF() {
  const companyFilter = (document.getElementById('pbi-filter-company') as HTMLSelectElement)?.value || 'all';
  const periodFilter = (document.getElementById('pbi-filter-period') as HTMLSelectElement)?.value || 'all';
  const dateStartVal = (document.getElementById('pbi-date-start') as HTMLInputElement)?.value;
  const dateEndVal = (document.getElementById('pbi-date-end') as HTMLInputElement)?.value;

  let filtered = DB.tickets || [];

  // Filter company
  if (companyFilter !== 'all') {
    filtered = filtered.filter((t: any) => {
      const contact = (DB.contacts || []).find((c: any) => c.id === t.contactId);
      return (contact && contact.company === companyFilter) || (t.company === companyFilter);
    });
  }

  // Filter period
  const now = new Date();
  if (periodFilter === 'weekly') {
    const limit = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'biweekly') {
    const limit = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'monthly') {
    const limit = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'custom' && dateStartVal && dateEndVal) {
    const start = new Date(dateStartVal + 'T00:00:00');
    const end = new Date(dateEndVal + 'T23:59:59');
    filtered = filtered.filter((t: any) => {
      const d = new Date(t.created);
      return d >= start && d <= end;
    });
  }

  const total = filtered.length;
  const resolved = filtered.filter((t: any) => t.status === 'resolved' || t.status === 'closed').length;
  const pending = total - resolved;
  const rate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  // Status counts
  const counts = {
    open: filtered.filter((t: any) => t.status === 'open').length,
    progress: filtered.filter((t: any) => t.status === 'progress').length,
    resolved: filtered.filter((t: any) => t.status === 'resolved').length,
    closed: filtered.filter((t: any) => t.status === 'closed').length,
  };

  // Category map
  const catMap: Record<string, number> = {};
  filtered.forEach((t: any) => {
    const cat = t.cat || 'Sem Categoria';
    catMap[cat] = (catMap[cat] || 0) + 1;
  });
  const sortedCats = Object.keys(catMap).map(name => ({
    name,
    count: catMap[name]
  })).sort((a: any, b: any) => b.count - a.count).slice(0, 8);

  const filterText = `Empresa: ${companyFilter === 'all' ? 'Todas' : companyFilter} | Período: ${
    periodFilter === 'all' ? 'Todo' : 
    periodFilter === 'weekly' ? 'Semanal' : 
    periodFilter === 'biweekly' ? 'Quinzenal' : 
    periodFilter === 'monthly' ? 'Mensal' : `Personalizado (${dateStartVal} a ${dateEndVal})`
  }`;

  const brandLogo = DB.brand && DB.brand.image
    ? `<img src="${DB.brand.image}" style="max-height:45px; max-width:120px; object-fit:contain" />`
    : TMAX_LOGO_SVG;

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Por favor, permita popups para exportar o PDF.');
    return;
  }

  const ticketRows = filtered.map((t: any) => {
    const contact = (DB.contacts || []).find((c: any) => c.id === t.contactId);
    const companyName = (contact ? contact.company : '') || t.company || 'Sem Empresa';
    const clientName = contact ? contact.name : t.creator || 'Anônimo';
    const statusText = t.status === 'open' ? 'Aberto' : t.status === 'progress' ? 'Em Andamento' : t.status === 'resolved' ? 'Resolvido' : 'Encerrado';
    return `
      <tr style="border-bottom:1px solid #e2e8f0">
        <td style="padding:8px; font-weight:bold; color:#0284c7">#${t.id}</td>
        <td style="padding:8px">${clientName}</td>
        <td style="padding:8px">${companyName}</td>
        <td style="padding:8px; font-weight:500">${t.title}</td>
        <td style="padding:8px; color:#475569">${t.cat || 'Sem Categoria'}</td>
        <td style="padding:8px; color:#475569">${new Date(t.created).toLocaleDateString('pt-BR')}</td>
        <td style="padding:8px; font-weight:600">${statusText}</td>
      </tr>
    `;
  }).join('');

  const statusRows = [
    { label: 'Aberto', count: counts.open, color: '#3b82f6' },
    { label: 'Em Andamento', count: counts.progress, color: '#f59e0b' },
    { label: 'Resolvido', count: counts.resolved, color: '#10b981' },
    { label: 'Encerrado', count: counts.closed, color: '#6b7280' }
  ].map(s => {
    const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
    return `
      <div style="margin-bottom:8px">
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:2px">
          <span>${s.label}</span>
          <strong>${s.count} (${pct}%)</strong>
        </div>
        <div style="background:#e2e8f0; height:8px; border-radius:4px; overflow:hidden">
          <div style="background:${s.color}; height:100%; width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  const catRows = sortedCats.map(c => {
    const pct = total > 0 ? Math.round((c.count / total) * 100) : 0;
    return `
      <div style="margin-bottom:8px">
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:2px">
          <span>${c.name}</span>
          <strong>${c.count} (${pct}%)</strong>
        </div>
        <div style="background:#e2e8f0; height:8px; border-radius:4px; overflow:hidden">
          <div style="background:#8b5cf6; height:100%; width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>Relatório Gerencial - Tmax Desk</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 40px; line-height: 1.5; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
        .logo { max-width: 120px; height: 45px; display: flex; align-items: center; justify-content: flex-end; }
        .title-block h1 { margin: 0; font-size: 24px; color: #0f172a; font-weight: 800; }
        .title-block p { margin: 4px 0 0; font-size: 13px; color: #64748b; }
        .meta-info { font-size: 12px; color: #64748b; margin-bottom: 20px; background: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; }
        .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 30px; }
        .kpi-card { border: 1px solid #e2e8f0; padding: 16px; border-radius: 10px; text-align: center; background: #f8fafc; }
        .kpi-title { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px; }
        .kpi-value { font-size: 26px; font-weight: 800; margin-top: 6px; color: #0f172a; }
        .charts { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 30px; }
        .chart-box { border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; background: #fff; }
        .chart-title { font-weight: 700; font-size: 14px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 12px; }
        .table-section { margin-top: 30px; }
        .table-title { font-weight: 700; font-size: 14px; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; text-align: left; }
        th { background: #f1f5f9; padding: 10px; font-weight: 700; color: #475569; }
        td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
        .footer { text-align: center; font-size: 11px; color: #94a3b8; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 15px; }
        @media print {
          body { margin: 20px; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="title-block">
          <h1>Relatório Gerencial - Tmax Desk</h1>
          <p>Demonstrativo de Indicadores e Atividades</p>
        </div>
        <div class="logo">
          ${brandLogo}
        </div>
      </div>

      <div class="meta-info">
        <strong>Filtros Ativos:</strong> ${filterText}<br/>
        <strong>Data de Emissão:</strong> ${new Date().toLocaleString('pt-BR')}
      </div>

      <div class="kpis">
        <div class="kpi-card">
          <div class="kpi-title">Total Chamados</div>
          <div class="kpi-value" style="color: #3b82f6">${total}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-title">Resolvidos / Fechados</div>
          <div class="kpi-value" style="color: #10b981">${resolved}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-title">Em Aberto / Andamento</div>
          <div class="kpi-value" style="color: #f59e0b">${pending}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-title">Taxa Resolução</div>
          <div class="kpi-value" style="color: #8b5cf6">${rate}%</div>
        </div>
      </div>

      <div class="charts">
        <div class="chart-box">
          <div class="chart-title">Distribuição por Status</div>
          ${statusRows}
        </div>
        <div class="chart-box">
          <div class="chart-title">Chamados por Categoria</div>
          ${catRows || '<div style="color:#64748b; font-size:12px">Sem categorias cadastradas.</div>'}
        </div>
      </div>

      <div class="table-section">
        <div class="table-title">Lista de Chamados Filtrados (${filtered.length})</div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Solicitante</th>
              <th>Empresa</th>
              <th>Título</th>
              <th>Categoria</th>
              <th>Data Criação</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${ticketRows || '<tr><td colspan="7" style="text-align:center">Nenhum chamado listado.</td></tr>'}
          </tbody>
        </table>
      </div>

      <div class="footer">
        Tmax Desk © ${new Date().getFullYear()} — Relatório Gerencial Automatizado
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 500);
        };
      </scrip' + 't>
    </body>
    </html>
  `);
  printWindow.document.close();
}

function exportPbiXLSX() {
  const companyFilter = (document.getElementById('pbi-filter-company') as HTMLSelectElement)?.value || 'all';
  const periodFilter = (document.getElementById('pbi-filter-period') as HTMLSelectElement)?.value || 'all';
  const dateStartVal = (document.getElementById('pbi-date-start') as HTMLInputElement)?.value;
  const dateEndVal = (document.getElementById('pbi-date-end') as HTMLInputElement)?.value;

  let filtered = DB.tickets || [];

  // Filter company
  if (companyFilter !== 'all') {
    filtered = filtered.filter((t: any) => {
      const contact = (DB.contacts || []).find((c: any) => c.id === t.contactId);
      return (contact && contact.company === companyFilter) || (t.company === companyFilter);
    });
  }

  // Filter period
  const now = new Date();
  if (periodFilter === 'weekly') {
    const limit = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'biweekly') {
    const limit = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'monthly') {
    const limit = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'custom' && dateStartVal && dateEndVal) {
    const start = new Date(dateStartVal + 'T00:00:00');
    const end = new Date(dateEndVal + 'T23:59:59');
    filtered = filtered.filter((t: any) => {
      const d = new Date(t.created);
      return d >= start && d <= end;
    });
  }

  if (filtered.length === 0) {
    alert('Nenhum dado encontrado para exportação.');
    return;
  }

  // Map to structure optimized for Power BI
  const pbiData = filtered.map((t: any) => {
    const contact = (DB.contacts || []).find((c: any) => c.id === t.contactId);
    const companyName = (contact ? contact.company : '') || t.company || 'Sem Empresa';
    const clientName = contact ? contact.name : t.creator || 'Anônimo';
    const clientEmail = contact ? contact.email : '';
    const statusText = t.status === 'open' ? 'Aberto' : t.status === 'progress' ? 'Em Andamento' : t.status === 'resolved' ? 'Resolvido' : 'Encerrado';
    
    // Find assigned agent
    const agent = (DB.agents || []).find((a: any) => a.id === t.agentId);
    const agentName = agent ? agent.name : 'Não Atribuído';

    return {
      'ID Chamado': t.id,
      'Solicitante': clientName,
      'E-mail': clientEmail,
      'Empresa': companyName,
      'Título': t.title,
      'Descrição': t.desc || '',
      'Categoria': t.cat || 'Sem Categoria',
      'Grupo Responsável': t.group || 'Sem Grupo',
      'Analista': agentName,
      'Data Criação': new Date(t.created).toISOString().substring(0, 10),
      'Hora Criação': new Date(t.created).toLocaleTimeString('pt-BR'),
      'Status': statusText,
      'Prioridade': t.priority || 'Média',
      'Data Resolução': t.resolvedAt ? new Date(t.resolvedAt).toISOString().substring(0, 10) : ''
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(pbiData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Dados_TmaxDesk");

  XLSX.writeFile(workbook, `TmaxDesk_Export_PBI_\${new Date().toISOString().substring(0, 10)}.xlsx`);
}

function renderPbiChartStatus(tickets: any[]) {
  const chartEl = document.getElementById('pbi-chart-status');
  if (!chartEl) return;

  if (tickets.length === 0) {
    chartEl.innerHTML = '<div style="color:var(--text3); text-align:center; padding:20px; font-size:13px">Sem dados de status no período.</div>';
    return;
  }

  const counts = {
    open: tickets.filter((t: any) => t.status === 'open').length,
    progress: tickets.filter((t: any) => t.status === 'progress').length,
    resolved: tickets.filter((t: any) => t.status === 'resolved').length,
    closed: tickets.filter((t: any) => t.status === 'closed').length,
  };

  const total = tickets.length;
  const statuses = [
    { label: 'Aberto', count: counts.open, color: '#3b82f6' },
    { label: 'Em Andamento', count: counts.progress, color: '#f59e0b' },
    { label: 'Resolvido', count: counts.resolved, color: '#10b981' },
    { label: 'Encerrado', count: counts.closed, color: '#6b7280' },
  ];

  chartEl.innerHTML = statuses.map(s => {
    const pct = total > 0 ? (s.count / total) * 100 : 0;
    return `
      <div style="font-size:13px">
        <div style="display:flex; justify-content:space-between; margin-bottom:4px">
          <span style="color:var(--text2); font-weight:500">${s.label}</span>
          <span style="color:var(--text); font-weight:600">${s.count} (${Math.round(pct)}%)</span>
        </div>
        <div style="background:var(--bg3); height:10px; border-radius:10px; overflow:hidden">
          <div style="background:${s.color}; height:100%; width:${pct}%; border-radius:10px; transition:width 0.3s ease"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderPbiChartCategory(tickets: any[]) {
  const chartEl = document.getElementById('pbi-chart-category');
  if (!chartEl) return;

  if (tickets.length === 0) {
    chartEl.innerHTML = '<div style="color:var(--text3); text-align:center; padding:20px; font-size:13px">Sem dados de categoria no período.</div>';
    return;
  }

  const catMap: Record<string, number> = {};
  tickets.forEach((t: any) => {
    const cat = t.cat || 'Sem Categoria';
    catMap[cat] = (catMap[cat] || 0) + 1;
  });

  const sortedCats = Object.keys(catMap).map(name => ({
    name,
    count: catMap[name]
  })).sort((a, b) => b.count - a.count).slice(0, 5);

  const maxCount = sortedCats.length > 0 ? sortedCats[0].count : 1;

  chartEl.innerHTML = sortedCats.map(c => {
    const pct = (c.count / maxCount) * 100;
    return `
      <div style="font-size:13px">
        <div style="display:flex; justify-content:space-between; margin-bottom:4px">
          <span style="color:var(--text2); font-weight:500; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:70%">${c.name}</span>
          <span style="color:var(--text); font-weight:600">${c.count}</span>
        </div>
        <div style="background:var(--bg3); height:10px; border-radius:10px; overflow:hidden">
          <div style="background:#8b5cf6; height:100%; width:${pct}%; border-radius:10px; transition:width 0.3s ease"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderPbiTable(tickets: any[]) {
  const tb = document.getElementById('pbi-tickets-tbody');
  if (!tb) return;

  if (tickets.length === 0) {
    tb.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px; color:var(--text3)">Nenhum chamado encontrado para os filtros selecionados.</td></tr>';
    return;
  }

  const sorted = [...tickets].sort((a: any, b: any) => new Date(b.created).getTime() - new Date(a.created).getTime());

  const spLabel: Record<string, string> = { open: 'Aberto', progress: 'Em andamento', resolved: 'Resolvido', closed: 'Encerrado' };
  const spColor: Record<string, string> = { open: '#3b82f6', progress: '#f59e0b', resolved: '#10b981', closed: '#6b7280' };

  tb.innerHTML = sorted.slice(0, 25).map((t: any) => {
    const contact = (DB.contacts || []).find((c: any) => c.id === t.contactId);
    const company = (contact ? contact.company : '') || t.company || 'Sem Empresa';
    const statusText = spLabel[t.status] || t.status;
    const statusBg = spColor[t.status] || '#6b7280';
    const clientName = contact ? contact.name : t.creator || 'Anônimo';

    return `
      <tr>
        <td style="padding:10px; font-weight:bold; color:var(--blue)">#${t.id}</td>
        <td style="padding:10px; color:var(--text2)">${clientName}</td>
        <td style="padding:10px; color:var(--text2)">${company}</td>
        <td style="padding:10px; color:var(--text2); font-weight:500">${t.title}</td>
        <td style="padding:10px; color:var(--text3)">${t.cat || 'Sem Categoria'}</td>
        <td style="padding:10px; color:var(--text3)">${fmtDateShort(t.created)}</td>
        <td style="padding:10px">
          <span style="display:inline-block; font-size:11px; font-weight:bold; color:#fff; background:${statusBg}; padding:3px 8px; border-radius:12px; text-transform:uppercase">${statusText}</span>
        </td>
      </tr>
    `;
  }).join('');
}

function populateTestEmailCats() {
  const el = document.getElementById('test-email-cat') as HTMLSelectElement;
  if (!el) return;
  el.innerHTML = (DB.categories || [])
    .map((c: string) => '<option value="' + c + '">' + c + '</option>')
    .join('');
}

function toggleSettingsSubmenu(btn: HTMLElement) {
  const sub = document.getElementById('sidebar-settings-submenu');
  if (sub) {
    if (sub.style.display === 'none' || !sub.style.display) {
      sub.style.display = 'flex';
      btn.classList.add('active');
    } else {
      sub.style.display = 'none';
      btn.classList.remove('active');
    }
  }
}

async function loadNotificationSettings() {
  try {
    toast('Carregando configurações...', 'info');
    const res = await fetch('/api/settings/email');
    if (!res.ok) throw new Error('Falha ao carregar as configurações do servidor.');
    const settings = await res.json();

    // Populate checkbox states
    (document.getElementById('sett-evt-created') as HTMLInputElement).checked = settings ? settings.evtCreated !== false : true;
    (document.getElementById('sett-evt-reply') as HTMLInputElement).checked = settings ? settings.evtReply !== false : true;
    (document.getElementById('sett-evt-closed') as HTMLInputElement).checked = settings ? settings.evtClosed !== false : true;

    // Populate Sender/Admin Email
    (document.getElementById('sett-admin-email') as HTMLInputElement).value = settings?.adminEmail || 'ticket.consultoria@tmax.com.br';

    // Populate templates
    (document.getElementById('sett-tpl-created-subject') as HTMLInputElement).value = settings?.tplCreatedSubject || 'Chamado #{ticket} recebido com sucesso!';
    (document.getElementById('sett-tpl-created-body') as HTMLTextAreaElement).value = settings?.tplCreatedBody || 'Olá {nome},\n\nSeu chamado #{ticket} foi registrado em nosso sistema.\n\n📅 Data de abertura: {data} às {hora}\n\n📝 Assunto: {assunto}\n\nEm breve nossa equipe entrará em contato.\n\nAtenciosamente,\n\nSuporte Técnico';

    (document.getElementById('sett-tpl-reply-subject') as HTMLInputElement).value = settings?.tplReplySubject || 'Nova resposta no chamado #{ticket}';
    (document.getElementById('sett-tpl-reply-body') as HTMLTextAreaElement).value = settings?.tplReplyBody || 'Olá {nome},\n\nVocê recebeu uma nova resposta no seu chamado #{ticket}.\n\n💬 Resposta do suporte:\n\n{resposta}\n\nPara visualizar ou responder, acesse o portal.\n\nAtenciosamente,\n\nSuporte Técnico';

    (document.getElementById('sett-tpl-resolved-subject') as HTMLInputElement).value = settings?.tplResolvedSubject || 'Chamado #{ticket} resolvido!';
    (document.getElementById('sett-tpl-resolved-body') as HTMLTextAreaElement).value = settings?.tplResolvedBody || 'Olá {nome},\n\nSeu chamado #{ticket} foi resolvido com sucesso! ✅\n\nFicamos à disposição para qualquer dúvida.\n\nPrecisando, é só nos chamar!\n\nAtenciosamente,\n\nSuporte Técnico';

    toast('Configurações carregadas com sucesso!', 'success');
  } catch (error: any) {
    console.error('Error loading notification settings:', error);
    toast(error.message || 'Erro ao carregar configurações de e-mail.', 'error');
  }
}

async function saveNotificationSettings() {
  try {
    toast('Salvando configurações...', 'info');

    const adminEmail = (document.getElementById('sett-admin-email') as HTMLInputElement).value.trim();
    if (!adminEmail) {
      toast('O e-mail do remetente oficial é obrigatório.', 'error');
      return;
    }

    const payload = {
      evtCreated: (document.getElementById('sett-evt-created') as HTMLInputElement).checked,
      evtReply: (document.getElementById('sett-evt-reply') as HTMLInputElement).checked,
      evtClosed: (document.getElementById('sett-evt-closed') as HTMLInputElement).checked,
      adminEmail,
      tplCreatedSubject: (document.getElementById('sett-tpl-created-subject') as HTMLInputElement).value.trim(),
      tplCreatedBody: (document.getElementById('sett-tpl-created-body') as HTMLTextAreaElement).value.trim(),
      tplReplySubject: (document.getElementById('sett-tpl-reply-subject') as HTMLInputElement).value.trim(),
      tplReplyBody: (document.getElementById('sett-tpl-reply-body') as HTMLTextAreaElement).value.trim(),
      tplResolvedSubject: (document.getElementById('sett-tpl-resolved-subject') as HTMLInputElement).value.trim(),
      tplResolvedBody: (document.getElementById('sett-tpl-resolved-body') as HTMLTextAreaElement).value.trim(),
    };

    const res = await fetch('/api/settings/email', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Falha ao salvar as configurações.');
    }

    toast('Configurações salvas com sucesso! 🎉', 'success');
  } catch (error: any) {
    console.error('Error saving notification settings:', error);
    toast(error.message || 'Erro ao salvar configurações de e-mail.', 'error');
  }
}

async function triggerSettingsTestEmail() {
  const destEmail = (document.getElementById('sett-test-email-dest') as HTMLInputElement).value.trim();
  const resCard = document.getElementById('sett-test-success');
  const errCard = document.getElementById('sett-test-error');
  const resDetails = document.getElementById('sett-test-success-details');
  const errDetails = document.getElementById('sett-test-error-details');

  if (resCard) resCard.style.display = 'none';
  if (errCard) errCard.style.display = 'none';

  if (!destEmail) {
    toast('Insira o e-mail do destinatário para o teste.', 'error');
    return;
  }

  toast('Enviando e-mail de teste...', 'info');

  try {
    const res = await fetch('/api/settings/email/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: destEmail })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Erro na requisição de teste');
    }

    if (data.success) {
      toast('E-mail de teste disparado com sucesso!', 'success');
      if (resCard) {
        resCard.style.display = 'block';
        if (resDetails) {
          resDetails.innerHTML = `<strong>Transporte utilizado:</strong> ${data.isEthereal ? 'Ethereal (Simulado/Preview)' : 'SMTP Customizado'}<br/>` +
            (data.previewUrl ? `<a href="${data.previewUrl}" target="_blank" style="color:#22c55e;text-decoration:underline;font-weight:bold;margin-top:4px;display:inline-block">Clique aqui para visualizar o e-mail no Ethereal Mail</a>` : '');
        }
      }
    } else {
      throw new Error(data.error || 'O serviço de e-mail retornou falha.');
    }
  } catch (error: any) {
    console.error('Error triggering settings test email:', error);
    toast('Falha ao enviar e-mail de teste.', 'error');
    if (errCard) {
      errCard.style.display = 'block';
      if (errDetails) {
        errDetails.textContent = error.message || 'Erro desconhecido.';
      }
    }
  }
}

function triggerTestEmail() {
  const nameEl = document.getElementById('test-email-name') as HTMLInputElement;
  const emailEl = document.getElementById('test-email-to') as HTMLInputElement;
  const catEl = document.getElementById('test-email-cat') as HTMLSelectElement;
  const titleEl = document.getElementById('test-email-title') as HTMLInputElement;
  const descEl = document.getElementById('test-email-desc') as HTMLTextAreaElement;

  const name = nameEl?.value.trim() || '';
  const email = emailEl?.value.trim() || '';
  const cat = catEl?.value || '';
  const title = titleEl?.value.trim() || '';
  const desc = descEl?.value.trim() || '';

  const resCard = document.getElementById('test-email-result-card');
  const errCard = document.getElementById('test-email-error-card');
  if (resCard) resCard.style.display = 'none';
  if (errCard) errCard.style.display = 'none';

  if (!name || !email || !title || !desc) {
    toast('Por favor, preencha todos os campos obrigatórios.', 'error');
    return;
  }

  toast('Disparando e-mail de teste...', 'info');

  fetch('/api/tickets/test-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, cat, title, desc })
  })
  .then(res => {
    if (!res.ok) {
      return res.json().then(data => { throw new Error(data.error || 'Erro na requisição'); });
    }
    return res.json();
  })
  .then(data => {
    if (data.success) {
      if (data.emailResult && !data.emailResult.success) {
        // Chamado criado, mas e-mail falhou
        toast('Chamado criado, mas o disparo do e-mail falhou!', 'error');
        
        if (resCard) {
          resCard.style.display = 'block';
          const detailsEl = document.getElementById('test-email-result-details');
          if (detailsEl) {
            detailsEl.innerHTML = '<strong>Chamado ID:</strong> #' + data.ticket.id + '<br>' +
                                  '<strong>Assunto:</strong> ' + data.ticket.title + '<br>' +
                                  '<strong>Destinatário:</strong> ' + email + '<br>' +
                                  '<strong>Status do Envio:</strong> <span style="color:#ef4444; font-weight:700">Falhou (veja o motivo abaixo)</span>';
          }
          const btnWrap = document.getElementById('test-email-preview-btn-wrap');
          if (btnWrap) {
            btnWrap.innerHTML = '<span style="font-size:12px; color:#ef4444; font-weight:500">O chamado foi salvo com sucesso no banco de dados, mas o servidor SMTP rejeitou o envio do e-mail.</span>';
          }
        }

        if (errCard) {
          errCard.style.display = 'block';
          const detailsEl = document.getElementById('test-email-error-details');
          if (detailsEl) {
            let errorMsg = data.emailResult.error || 'Erro desconhecido';
            if (errorMsg.includes('535 5.7.139') || errorMsg.includes('SmtpClientAuthentication is disabled')) {
              errorMsg = `<div style="line-height:1.6">` +
                         `<p style="font-size:14px; font-weight:700; color:#f87171; margin-bottom:10px">🚨 SMTP AUTH Desabilitado no Tenant do Microsoft 365</p>` +
                         `<p style="margin-bottom:12px">O e-mail <strong>ticket.consultoria@tmax.com.br</strong> pertence ao Microsoft 365 (Exchange Online). Mesmo que você tenha ativado o "SMTP autenticado" nas configurações do usuário individual, o erro indica que a autenticação SMTP está <strong>bloqueada a nível de Organização (Tenant)</strong> ou por <strong>Padrões de Segurança (Security Defaults)</strong>.</p>` +
                         `<p style="font-weight:700; color:#fff; margin-bottom:6px">Como habilitar a nível de Organização (Tenant):</p>` +
                         `<ol style="padding-left:20px; margin-bottom:15px; display:flex; flex-direction:column; gap:4px">` +
                           `<li>Acesse o <strong>Painel do Administrador do Microsoft 365</strong> (<a href="https://admin.microsoft.com" target="_blank" style="color:#60a5fa; text-decoration:underline">admin.microsoft.com</a>) com uma conta de Administrador Global.</li>` +
                           `<li>No menu lateral, clique em <strong>Configurações</strong> (Settings) &gt; <strong>Configurações da Organização</strong> (Org Settings).</li>` +
                           `<li>Na aba <strong>Serviços</strong> (Services), procure e clique em <strong>Autenticação Moderna</strong> (Modern Authentication).</li>` +
                           `<li>Marque a opção <strong>"Ativar SMTP autenticado"</strong> (Turn on authenticated SMTP) e salve. Isso habilita o protocolo globalmente no seu tenant da Microsoft.</li>` +
                         `</ol>` +
                         `<p style="font-weight:700; color:#fff; margin-bottom:6px">Como habilitar via PowerShell (Alternativa rápida):</p>` +
                         `<p style="margin-bottom:12px; font-size:12px">Abra o PowerShell como Admin, conecte-se ao Exchange Online e rode o comando abaixo:</p>` +
                         `<code style="background:#1e293b; padding:8px; border-radius:6px; display:block; margin-bottom:15px; color:#38bdf8; font-family:monospace; font-size:11px; overflow-x:auto; white-space:pre">Connect-ExchangeOnline\nSet-TransportConfig -SmtpClientAuthenticationDisabled $false</code>` +
                         `<p style="font-weight:700; color:#fff; margin-bottom:6px">Importante sobre os Padrões de Segurança (Security Defaults):</p>` +
                         `<p style="margin-bottom:12px">Se a sua organização utiliza as "Configurações de Segurança Padrão" (Security Defaults) da Microsoft ou Políticas de Acesso Condicional restritivas, a autenticação básica (incluindo SMTP) é bloqueada de forma irreversível. Para contornar:</p>` +
                         `<ul style="padding-left:20px; margin-bottom:15px; display:flex; flex-direction:column; gap:4px">` +
                           `<li>Você pode criar uma política de <strong>Acesso Condicional</strong> excluindo a conta <code>ticket.consultoria@tmax.com.br</code> do bloqueio de clientes de autenticação legada.</li>` +
                           `<li>Ou utilizar um serviço de SMTP Relay específico (como SendGrid, Mailgun, Amazon SES) para disparar e-mails utilizando seu domínio sem as restrições rígidas do Outlook 365.</li>` +
                         `</ul>` +
                         `<p style="font-size:11px; opacity:0.8">Mensagem técnica detalhada recebida do servidor da Microsoft:<br>` +
                         `<code style="background:#1e293b; padding:4px 8px; border-radius:4px; display:block; margin-top:4px; color:#f43f5e; font-family:monospace; word-break:break-all">${errorMsg}</code></p>` +
                         `</div>`;
            } else if (errorMsg.includes('535') || errorMsg.includes('Authentication failed') || errorMsg.includes('Invalid login')) {
              errorMsg = `<div style="line-height:1.6">` +
                         `<p style="font-size:14px; font-weight:700; color:#f87171; margin-bottom:10px">🚨 Falha de Autenticação SMTP (Usuário ou Senha incorretos)</p>` +
                         `<p style="margin-bottom:8px">O servidor SMTP recusou as credenciais fornecidas. Verifique se as variáveis <code>SMTP_USER</code> e <code>SMTP_PASS</code> no arquivo de configuração estão corretas.</p>` +
                         `<p style="font-size:11px; opacity:0.8">Mensagem técnica detalhada:<br>` +
                         `<code style="background:#1e293b; padding:4px 8px; border-radius:4px; display:block; margin-top:4px; color:#f43f5e; font-family:monospace">${errorMsg}</code></p>` +
                         `</div>`;
            } else if (errorMsg.includes('ENOTFOUND') || errorMsg.includes('EAI_AGAIN')) {
              errorMsg = `<div style="line-height:1.6">` +
                         `<p style="font-size:14px; font-weight:700; color:#f87171; margin-bottom:10px">🚨 Servidor SMTP Não Encontrado</p>` +
                         `<p style="margin-bottom:8px">Não foi possível resolver o endereço do servidor SMTP informado no <code>SMTP_HOST</code>. Verifique se digitou corretamente o host (Ex: smtp.office365.com ou smtp.gmail.com).</p>` +
                         `<p style="font-size:11px; opacity:0.8">Mensagem técnica detalhada:<br>` +
                         `<code style="background:#1e293b; padding:4px 8px; border-radius:4px; display:block; margin-top:4px; color:#f43f5e; font-family:monospace">${errorMsg}</code></p>` +
                         `</div>`;
            } else if (errorMsg.includes('ETIMEDOUT') || errorMsg.includes('timeout')) {
              errorMsg = `<div style="line-height:1.6">` +
                         `<p style="font-size:14px; font-weight:700; color:#f87171; margin-bottom:10px">🚨 Tempo Limite Excedido (Connection Timeout)</p>` +
                         `<p style="margin-bottom:8px">A conexão com o servidor SMTP expirou. Isso costuma acontecer devido a bloqueio de portas de rede (como a porta 25, 465 ou 587) ou configuração incompatível de segurança (SSL/TLS).</p>` +
                         `<p style="font-size:11px; opacity:0.8">Mensagem técnica detalhada:<br>` +
                         `<code style="background:#1e293b; padding:4px 8px; border-radius:4px; display:block; margin-top:4px; color:#f43f5e; font-family:monospace">${errorMsg}</code></p>` +
                         `</div>`;
            } else {
              errorMsg = `<p style="font-size:14px; font-weight:700; color:#f87171">🚨 Erro de SMTP Inesperado</p>` +
                         `<p style="font-size:13px; margin-top:6px">${errorMsg}</p>`;
            }
            detailsEl.innerHTML = errorMsg;
          }
        }
      } else {
        // Envio com sucesso total
        toast('Chamado de teste criado e e-mail disparado!', 'success');
        if (resCard) {
          resCard.style.display = 'block';
          const detailsEl = document.getElementById('test-email-result-details');
          if (detailsEl) {
            let details = '<strong>Chamado ID:</strong> #' + data.ticket.id + '<br>' +
                          '<strong>Assunto:</strong> ' + data.ticket.title + '<br>' +
                          '<strong>Destinatário:</strong> ' + email + '<br>';
            if (data.emailResult.smtpType === 'ethereal') {
              details += '<strong>Provedor:</strong> Ethereal Mail (Dynamic Test Account)<br>' +
                         '<strong>Mensagem ID:</strong> ' + data.emailResult.messageId;
            } else {
              details += '<strong>Provedor:</strong> Servidor SMTP Customizado<br>' +
                         '<strong>Mensagem ID:</strong> ' + (data.emailResult.messageId || 'N/A');
            }
            detailsEl.innerHTML = details;
          }

          const btnWrap = document.getElementById('test-email-preview-btn-wrap');
          if (btnWrap) {
            if (data.emailResult.previewUrl) {
              btnWrap.innerHTML = '<a href="' + data.emailResult.previewUrl + '" target="_blank" style="display:inline-block; background:#22c55e; color:#fff; padding:10px 18px; border-radius:8px; text-decoration:none; font-weight:600; font-size:13px">📧 Visualizar E-mail Enviado (Ethereal)</a>';
            } else {
              btnWrap.innerHTML = '<span style="font-size:12px; color:var(--text3)">E-mail enviado via SMTP real do cliente. Verifique a caixa de entrada do destinatário.</span>';
            }
          }
        }
      }
      // Clear fields
      if (titleEl) titleEl.value = '';
      if (descEl) descEl.value = '';
      // Reload backend database snapshot to show the newly created ticket on the ticket lists
      loadDB();
    } else {
      throw new Error(data.error || 'Falha desconhecida.');
    }
  })
  .catch(err => {
    console.error('Test email failed:', err);
    toast('Falha ao disparar e-mail de teste.', 'error');
    if (errCard) {
      errCard.style.display = 'block';
      const detailsEl = document.getElementById('test-email-error-details');
      if (detailsEl) {
        detailsEl.innerHTML = '<p style="font-size:14px; font-weight:700; color:#f87171">🚨 Falha Inesperada na Requisição</p><p style="margin-top:6px">' + (err.message || String(err)) + '</p>';
      }
    }
  });
}

function getFilteredTickets() {
  let list = DB.tickets || [];
  
  // 1. Filter by Company
  const filterCompanySelect = document.getElementById('ticket-filter-company') as HTMLSelectElement;
  const filterCompany = filterCompanySelect ? filterCompanySelect.value : 'all';
  if (filterCompany !== 'all') {
    list = list.filter((t: any) => {
      const contact = DB.contacts.find((c: any) => c.id === t.contactId);
      return contact && contact.company === filterCompany;
    });
  }

  // 2. Filter by Status
  const filterStatusSelect = document.getElementById('ticket-filter-status') as HTMLSelectElement;
  const filterStatus = filterStatusSelect ? filterStatusSelect.value : 'default';
  if (filterStatus === 'default') {
    list = list.filter((t: any) => t.status === 'open' || t.status === 'progress');
  } else if (filterStatus !== 'all') {
    list = list.filter((t: any) => t.status === filterStatus);
  }

  // 3. Filter by Agent
  const filterAgentSelect = document.getElementById('ticket-filter-agent') as HTMLSelectElement;
  const filterAgent = filterAgentSelect ? filterAgentSelect.value : 'all';
  if (filterAgent === 'unassigned') {
    list = list.filter((t: any) => !t.agent);
  } else if (filterAgent !== 'all') {
    list = list.filter((t: any) => t.agent === filterAgent);
  }

  // 4. Filter by Category
  const filterCatSelect = document.getElementById('ticket-filter-category') as HTMLSelectElement;
  const filterCat = filterCatSelect ? filterCatSelect.value : 'all';
  if (filterCat !== 'all') {
    list = list.filter((t: any) => t.cat === filterCat);
  }

  // 5. Filter by Criticality
  const filterCriticalitySelect = document.getElementById('ticket-filter-criticality') as HTMLSelectElement;
  const filterCriticality = filterCriticalitySelect ? filterCriticalitySelect.value : 'all';
  if (filterCriticality !== 'all') {
    list = list.filter((t: any) => (t.prio || '').toLowerCase() === filterCriticality.toLowerCase());
  }

  // 6. Filter by Search Query
  const filterSearchInput = document.getElementById('ticket-filter-search') as HTMLInputElement;
  const query = filterSearchInput ? filterSearchInput.value.trim().toLowerCase() : '';
  if (query) {
    list = list.filter((t: any) => {
      const contact = DB.contacts.find((c: any) => c.id === t.contactId) || { name: '' };
      const idStr = '#' + t.id;
      return (
        t.title.toLowerCase().includes(query) ||
        (t.desc || '').toLowerCase().includes(query) ||
        idStr.includes(query) ||
        String(t.id).includes(query) ||
        contact.name.toLowerCase().includes(query)
      );
    });
  }

  return list;
}

function renderPagination(total: number) {
  // Optional admin level ticket list pagination
}

function prioDot(prio: string) {
  const cls = prio === 'baixa' ? 'prio-baixa' : prio === 'media' ? 'prio-media' : 'prio-alta';
  return '<span class="prio-dot ' + cls + '" style="display:inline-block;width:8px;height:8px;border-radius:50%"></span>';
}

// --- DRAG & DROP FOR ATTACHMENT ---
function handleNtDrop(e: any) {
  e.preventDefault();
  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
    processNtFile(e.dataTransfer.files[0]);
  }
}

function handleNtFile(input: any) {
  if (input.files && input.files[0]) {
    processNtFile(input.files[0]);
  }
}

function processNtFile(file: File) {
  if (file.size > 5 * 1024 * 1024) {
    toast('Imagem muito grande. Max. 5MB.', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e: any) => {
    ntAttachmentData = { data: e.target.result, name: file.name, size: Math.round(file.size / 1024) + 'KB' };
    const prev = document.getElementById('nt-preview');
    const img = document.getElementById('nt-preview-img') as HTMLImageElement;
    const dz = document.getElementById('nt-dropzone');
    if (prev) prev.style.display = 'block';
    if (img) img.src = e.target.result;
    if (dz) dz.style.display = 'none';
  };
  reader.readAsDataURL(file);
}

function removeNtAttachment() {
  ntAttachmentData = null;
  const prev = document.getElementById('nt-preview');
  const dz = document.getElementById('nt-dropzone');
  if (prev) prev.style.display = 'none';
  if (dz) dz.style.display = 'block';
}

// --- BRAND LAYOUT SETTINGS & PASSWORD RESET EMAIL ---
let uploadedBrandLogoBase64: string | null = null;
let uploadedBrandPortalLogoBase64: string | null = null;

async function sendResetPasswordEmail(email: string) {
  const contact = (DB.contacts || []).find((c: any) => c.email.toLowerCase() === email.toLowerCase());
  const agent = (DB.agents || []).find((a: any) => a.email.toLowerCase() === email.toLowerCase());
  const name = contact ? contact.name : (agent ? agent.name : email);

  const nameEl = document.getElementById('admin-reset-user-name');
  if (nameEl) nameEl.textContent = name;
  const emailInput = document.getElementById('admin-reset-user-email') as HTMLInputElement;
  if (emailInput) emailInput.value = email;

  const passNew = document.getElementById('admin-reset-pass-new') as HTMLInputElement;
  if (passNew) passNew.value = '';
  const passConfirm = document.getElementById('admin-reset-pass-confirm') as HTMLInputElement;
  if (passConfirm) passConfirm.value = '';
  const errEl = document.getElementById('admin-reset-pass-error');
  if (errEl) {
    errEl.textContent = '';
    errEl.style.display = 'none';
  }

  openModal('modal-admin-reset-password');
}

async function submitAdminResetPassword(event: Event) {
  event.preventDefault();
  const email = (document.getElementById('admin-reset-user-email') as HTMLInputElement).value;
  const newPassword = (document.getElementById('admin-reset-pass-new') as HTMLInputElement).value;
  const confirmPassword = (document.getElementById('admin-reset-pass-confirm') as HTMLInputElement).value;
  const errEl = document.getElementById('admin-reset-pass-error');

  if (errEl) {
    errEl.textContent = '';
    errEl.style.display = 'none';
  }

  if (!newPassword || !confirmPassword) {
    if (errEl) {
      errEl.textContent = 'Preencha todos os campos.';
      errEl.style.display = 'block';
    }
    return;
  }

  if (newPassword !== confirmPassword) {
    if (errEl) {
      errEl.textContent = 'As senhas não coincidem.';
      errEl.style.display = 'block';
    }
    return;
  }

  if (newPassword.length < 6) {
    if (errEl) {
      errEl.textContent = 'A nova senha deve ter pelo menos 6 caracteres.';
      errEl.style.display = 'block';
    }
    return;
  }

  try {
    toast('Salvando nova senha e enviando e-mail...', 'info');
    const res = await fetch('/api/auth/admin-reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, newPassword })
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Falha ao redefinir a senha.', 'error');
      if (errEl) {
        errEl.textContent = data.error || 'Falha ao redefinir a senha.';
        errEl.style.display = 'block';
      }
    } else {
      toast('Senha redefinida com sucesso! E-mail enviado.', 'success');
      closeModal('modal-admin-reset-password');
      // Update local state if the user/agent is in the currently loaded DB
      if (DB.contacts) {
        const c = DB.contacts.find((x: any) => x.email.toLowerCase() === email.toLowerCase());
        if (c) {
          c.pass = '***';
        }
      }
      if (DB.agents) {
        const a = DB.agents.find((x: any) => x.email.toLowerCase() === email.toLowerCase());
        if (a) {
          a.pass = '***';
        }
      }
    }
  } catch (err) {
    console.error('Failed resetting user password:', err);
    toast('Erro de conexão ao redefinir a senha.', 'error');
  }
}

async function sendActivationEmail(email: string) {
  try {
    toast('Enviando e-mail de ativação...', 'info');
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, isActivation: true })
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Falha ao enviar e-mail de ativação.', 'error');
    } else {
      toast('E-mail de ativação enviado com sucesso!', 'success');
    }
  } catch (err) {
    console.error('Failed sending activation email:', err);
    toast('Erro de conexão ao enviar e-mail.', 'error');
  }
}

function loadBrandSettings() {
  const b = DB.brand || {};
  uploadedBrandLogoBase64 = b.image || null;
  uploadedBrandPortalLogoBase64 = b.portalImage || null;

  const nameInput = document.getElementById('brand-name-input') as HTMLInputElement;
  const portalNameInput = document.getElementById('brand-portal-name-input') as HTMLInputElement;

  if (nameInput) nameInput.value = b.name || '';
  if (portalNameInput) portalNameInput.value = b.portalName || '';

  const preview1 = document.getElementById('brand-logo-preview-container');
  const preview2 = document.getElementById('brand-portal-logo-preview-container');

  if (preview1) {
    if (uploadedBrandLogoBase64) {
      preview1.innerHTML = '<img src="' + uploadedBrandLogoBase64 + '" style="max-width:100%; max-height:100%; object-fit:contain" />';
    } else {
      preview1.innerHTML = TMAX_LOGO_SVG;
    }
  }

  if (preview2) {
    if (uploadedBrandPortalLogoBase64) {
      preview2.innerHTML = '<img src="' + uploadedBrandPortalLogoBase64 + '" style="max-width:100%; max-height:100%; object-fit:contain" />';
    } else {
      preview2.innerHTML = TMAX_LOGO_SVG;
    }
  }
}

function handleBrandLogoUpload(e: any) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt: any) => {
    uploadedBrandLogoBase64 = evt.target.result;
    const preview = document.getElementById('brand-logo-preview-container');
    if (preview) {
      preview.innerHTML = '<img src="' + uploadedBrandLogoBase64 + '" style="max-width:100%; max-height:100%; object-fit:contain" />';
    }
  };
  reader.readAsDataURL(file);
}

function handleBrandPortalLogoUpload(e: any) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt: any) => {
    uploadedBrandPortalLogoBase64 = evt.target.result;
    const preview = document.getElementById('brand-portal-logo-preview-container');
    if (preview) {
      preview.innerHTML = '<img src="' + uploadedBrandPortalLogoBase64 + '" style="max-width:100%; max-height:100%; object-fit:contain" />';
    }
  };
  reader.readAsDataURL(file);
}

function saveBrandSettings() {
  const nameVal = (document.getElementById('brand-name-input') as HTMLInputElement)?.value.trim() || '';
  const portalNameVal = (document.getElementById('brand-portal-name-input') as HTMLInputElement)?.value.trim() || '';

  if (!DB.brand) DB.brand = {};
  DB.brand.name = nameVal;
  DB.brand.portalName = portalNameVal;
  DB.brand.image = uploadedBrandLogoBase64;
  DB.brand.portalImage = uploadedBrandPortalLogoBase64;

  saveDB();
  applyBrand();
  applyPortalBrand();
  toast('Configurações de Layout salvas com sucesso!', 'success');
  showAdminPage('page-tickets', document.getElementById('sb-tickets'));
}

function restoreBrandDefaults() {
  if (confirm('Deseja realmente restaurar os padrões visuais da Tmax Tecnologia?')) {
    DB.brand = {
      name: '',
      portalName: '',
      image: null,
      portalImage: null
    };
    uploadedBrandLogoBase64 = null;
    uploadedBrandPortalLogoBase64 = null;
    
    // Clear inputs
    const nameInput = document.getElementById('brand-name-input') as HTMLInputElement;
    const portalNameInput = document.getElementById('brand-portal-name-input') as HTMLInputElement;
    if (nameInput) nameInput.value = '';
    if (portalNameInput) portalNameInput.value = '';

    // Clear previews
    const preview1 = document.getElementById('brand-logo-preview-container');
    const preview2 = document.getElementById('brand-portal-logo-preview-container');
    if (preview1) preview1.innerHTML = TMAX_LOGO_SVG;
    if (preview2) preview2.innerHTML = TMAX_LOGO_SVG;

    saveDB();
    applyBrand();
    applyPortalBrand();
    toast('Layout restaurado para os padrões com sucesso!', 'success');
  }
}

let lastRefresh = 0;
function loadDBAndRefresh() {
  if (Date.now() - lastRefresh < 2000) return; // Throttling to 2 seconds
  lastRefresh = Date.now();
  loadDB(() => {
    const activeScreen = document.querySelector('.screen.active') || document.querySelector('.screen[style*="block"]');
    const isUserPortal = activeScreen?.id === 'screen-portal' || activeScreen?.id === 'screen-user';
    const isAdminPortal = activeScreen?.id === 'screen-admin';
    
    if (isAdminPortal) {
      const activePage = document.querySelector('.page.active');
      if (activePage) {
        if (activePage.id === 'page-tickets') {
          renderAdminTickets();
        } else if (activePage.id === 'page-agents') {
          renderAgents();
        } else if (activePage.id === 'page-contacts') {
          renderContacts();
        } else if (activePage.id === 'page-users-config') {
          renderUsersConfig();
        }
      }
      if (activeAdminTicketId !== null) {
        openTicketDetail(activeAdminTicketId);
      }
    } else if (isUserPortal) {
      renderUserTickets();
      if (activeUserTicketId !== null) {
        openUserTicketDetail(activeUserTicketId);
      }
    }
  });
}

function setupEventSource() {
  const source = new EventSource('/api/events');
  source.onmessage = (event) => {
    if (event.data === 'db_updated') {
      console.log('[SSE] Database updated, reloading...');
      loadDBAndRefresh();
    }
  };
  
  source.onerror = (err) => {
    console.warn('[SSE] Connection offline or restarting, reconnecting in 5s...');
    source.close();
    setTimeout(setupEventSource, 5000);
  };
}

// --- INITIAL LOADING ---
document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  setupEventSource();
  startSessionTimeoutMonitor();
  
  // 1. Restore session in memory immediately (fast-phase)
  fastRestoreSession();
  
  // 2. Show loading screen
  showScreen('screen-loading');
  
  // 3. Load DB and restore session
  loadDB(() => {
    // Detect password reset token
    const params = new URLSearchParams(window.location.search);
    const resetToken = params.get('resetToken');
    if (resetToken) {
      activeResetToken = resetToken;
      
      // Reset inputs & states of reset-password screen
      const passInput = document.getElementById('reset-pass') as HTMLInputElement;
      const passConfirmInput = document.getElementById('reset-pass-confirm') as HTMLInputElement;
      if (passInput) passInput.value = '';
      if (passConfirmInput) passConfirmInput.value = '';

      const errEl = document.getElementById('reset-error');
      const succEl = document.getElementById('reset-success');
      const formCont = document.getElementById('reset-form-container');
      const doneCont = document.getElementById('reset-done-container');

      if (errEl) errEl.style.display = 'none';
      if (succEl) succEl.style.display = 'none';
      if (formCont) formCont.style.display = 'block';
      if (doneCont) doneCont.style.display = 'none';

      showScreen('screen-reset-password');
    } else {
      const sessionRestored = renderRestoredSession();
      if (!sessionRestored) {
        showScreen('screen-login');
      }
    }
  });
});

// Expose critical functions globally
(window as any).doLogin = doLogin;
(window as any).doAdminLogin = doAdminLogin;
(window as any).logout = logout;
(window as any).showForgotPassword = showForgotPassword;
(window as any).toggleTheme = toggleTheme;
(window as any).openModal = openModal;
(window as any).closeModal = closeModal;
(window as any).submitTicket = submitTicket;
(window as any).userAddComment = userAddComment;
(window as any).showTicketList = showTicketList;
(window as any).openUserTicketDetail = openUserTicketDetail;
(window as any).goToUserPage = goToUserPage;
(window as any).filterUserTickets = filterUserTickets;
(window as any).updateTicketStatus = updateTicketStatus;
(window as any).sendReply = sendReply;
(window as any).showAdminPage = showAdminPage;
(window as any).openTicketDetail = openTicketDetail;
(window as any).showScreen = showScreen;
(window as any).triggerTestEmail = triggerTestEmail;
(window as any).toggleSettingsSubmenu = toggleSettingsSubmenu;
(window as any).loadNotificationSettings = loadNotificationSettings;
(window as any).saveNotificationSettings = saveNotificationSettings;
(window as any).triggerSettingsTestEmail = triggerSettingsTestEmail;
(window as any).triggerImportExcelClick = triggerImportExcelClick;
(window as any).importExcelContacts = importExcelContacts;
(window as any).downloadExcelTemplate = downloadExcelTemplate;
(window as any).onContactCheckChange = onContactCheckChange;
(window as any).renderContacts = renderContacts;
(window as any).startEditContact = startEditContact;
(window as any).saveContactChanges = saveContactChanges;
(window as any).startEditAgent = startEditAgent;
(window as any).saveAgentChanges = saveAgentChanges;
(window as any).updateTicketAgent = updateTicketAgent;
(window as any).renderAdminTickets = renderAdminTickets;
(window as any).saveNewAgent = saveNewAgent;
(window as any).deleteAgent = deleteAgent;
(window as any).renderAgents = renderAgents;
(window as any).renderUsersConfig = renderUsersConfig;
(window as any).saveNewContact = saveNewContact;
(window as any).deleteContact = deleteContact;
(window as any).renderCompaniesConfig = renderCompaniesConfig;
(window as any).saveNewCompany = saveNewCompany;
(window as any).deleteCompany = deleteCompany;
(window as any).openNewCompanyModal = openNewCompanyModal;
(window as any).editCompany = editCompany;
(window as any).toggleSelectAllCompanyCats = toggleSelectAllCompanyCats;
(window as any).updateSelectAllCatsCheckboxState = updateSelectAllCatsCheckboxState;
(window as any).renderCompanyCategoriesCheckboxes = renderCompanyCategoriesCheckboxes;
(window as any).onPbiPeriodChange = onPbiPeriodChange;
(window as any).updatePowerBI = updatePowerBI;
(window as any).exportPbiPDF = exportPbiPDF;
(window as any).exportPbiXLSX = exportPbiXLSX;
(window as any).goBackFromForgot = goBackFromForgot;
(window as any).submitForgotPassword = submitForgotPassword;
(window as any).submitPasswordReset = submitPasswordReset;
(window as any).goToLoginAfterReset = goToLoginAfterReset;

// Expose new brand settings and reset functions
(window as any).sendResetPasswordEmail = sendResetPasswordEmail;
(window as any).submitAdminResetPassword = submitAdminResetPassword;
(window as any).sendActivationEmail = sendActivationEmail;
(window as any).loadBrandSettings = loadBrandSettings;
(window as any).handleBrandLogoUpload = handleBrandLogoUpload;
(window as any).handleBrandPortalLogoUpload = handleBrandPortalLogoUpload;
(window as any).saveBrandSettings = saveBrandSettings;
(window as any).restoreBrandDefaults = restoreBrandDefaults;

// --- ENHANCEMENT 1: ADMIN TICKET DELETION ---
async function deleteSingleTicket(event: Event, id: number) {
  event.stopPropagation();
  if (!confirm('Tem certeza que deseja apagar o ticket #' + id + '? Esta ação é irreversível.')) {
    return;
  }
  try {
    toast('Apagando ticket...', 'info');
    const res = await fetch('/api/tickets/' + id, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Falha ao apagar o ticket.', 'error');
    } else {
      const idx = DB.tickets.findIndex((x: any) => x.id === id);
      if (idx !== -1) {
        DB.tickets.splice(idx, 1);
        saveDB();
      }
      toast('Ticket apagado com sucesso!', 'success');
      renderAdminTickets();
    }
  } catch (err) {
    console.error('Error deleting ticket:', err);
    toast('Erro de conexão ao apagar o ticket.', 'error');
  }
}

function toggleSelectAllAdminTickets(masterCheckbox: HTMLInputElement) {
  const checkboxes = document.querySelectorAll('.admin-ticket-row-checkbox') as NodeListOf<HTMLInputElement>;
  checkboxes.forEach((cb) => {
    cb.checked = masterCheckbox.checked;
  });
  updateAdminTicketsMassDeleteButton();
}

function updateAdminTicketsMassDeleteButton() {
  const checked = document.querySelectorAll('.admin-ticket-row-checkbox:checked') as NodeListOf<HTMLInputElement>;
  const deleteBtn = document.getElementById('btn-delete-selected-tickets');
  if (deleteBtn) {
    deleteBtn.style.display = checked.length > 0 ? 'flex' : 'none';
  }
}

async function deleteSelectedAdminTickets(event: Event) {
  event.stopPropagation();
  const checked = document.querySelectorAll('.admin-ticket-row-checkbox:checked') as NodeListOf<HTMLInputElement>;
  const ids = Array.from(checked).map(cb => parseInt(cb.getAttribute('data-id') || ''));
  if (ids.length === 0) return;

  if (!confirm('Tem certeza que deseja apagar os ' + ids.length + ' chamados selecionados? Esta ação é irreversível.')) {
    return;
  }

  try {
    toast('Apagando chamados selecionados...', 'info');
    const res = await fetch('/api/tickets/bulk-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids })
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Falha ao apagar chamados.', 'error');
    } else {
      // Filter out of local DB state
      DB.tickets = DB.tickets.filter((t: any) => !ids.includes(t.id));
      saveDB();
      toast('Chamados apagados com sucesso!', 'success');
      renderAdminTickets();
    }
  } catch (err) {
    console.error('Error in bulk deleting tickets:', err);
    toast('Erro de conexão ao apagar chamados.', 'error');
  }
}

// --- ENHANCEMENT 3: MASS ACTIVATION FOR USERS ---
function toggleSelectAllUsers(masterCheckbox: HTMLInputElement) {
  const checkboxes = document.querySelectorAll('.user-config-row-checkbox') as NodeListOf<HTMLInputElement>;
  checkboxes.forEach((cb) => {
    cb.checked = masterCheckbox.checked;
    const id = cb.getAttribute('data-id');
    if (id) {
      if (masterCheckbox.checked) {
        selectedUsersConfigIds.add(id);
      } else {
        selectedUsersConfigIds.delete(id);
      }
    }
  });
  updateUserConfigMassActionButton();
}

function onUserConfigRowCheckChange(cb: HTMLInputElement) {
  const id = cb.getAttribute('data-id');
  if (id) {
    if (cb.checked) {
      selectedUsersConfigIds.add(id);
    } else {
      selectedUsersConfigIds.delete(id);
    }
  }

  // Check if all rendered checkboxes are selected
  const checkboxes = document.querySelectorAll('.user-config-row-checkbox') as NodeListOf<HTMLInputElement>;
  const allChecked = Array.from(checkboxes).every(c => c.checked);
  const selectAllCheckbox = document.getElementById('user-config-select-all') as HTMLInputElement;
  if (selectAllCheckbox) {
    selectAllCheckbox.checked = checkboxes.length > 0 && allChecked;
  }

  updateUserConfigMassActionButton();
}

function updateUserConfigMassActionButton() {
  const massActionsDiv = document.getElementById('user-config-mass-actions');
  if (massActionsDiv) {
    massActionsDiv.style.display = selectedUsersConfigIds.size > 0 ? 'flex' : 'none';
  }

  const deleteBtn = document.getElementById('btn-delete-selected-users') as HTMLButtonElement;
  if (deleteBtn) {
    if (selectedUsersConfigIds.size > 0) {
      deleteBtn.removeAttribute('disabled');
      deleteBtn.style.opacity = '1';
      deleteBtn.style.cursor = 'pointer';
    } else {
      deleteBtn.setAttribute('disabled', 'true');
      deleteBtn.style.opacity = '0.5';
      deleteBtn.style.cursor = 'not-allowed';
    }
  }
}

async function sendMassActivationEmails() {
  if (selectedUsersConfigIds.size === 0) return;

  const users = (DB.contacts || [])
    .filter((c: any) => selectedUsersConfigIds.has(c.id))
    .map((c: any) => ({
      email: c.email || '',
      company: c.company || ''
    }));

  if (users.length === 0) return;

  // Validate if all belong to the same company
  const firstCompany = users[0].company;
  const allSameCompany = users.every(u => u.company === firstCompany);

  if (!allSameCompany) {
    alert('Os usuários selecionados pertencem a empresas diferentes. O envio em massa é permitido apenas para usuários da mesma empresa.');
    return;
  }

  if (!confirm('Deseja enviar o e-mail de ativação para os ' + users.length + ' usuários da empresa "' + (firstCompany || 'Geral') + '"?')) {
    return;
  }

  try {
    toast('Disparando e-mails de ativação em massa...', 'info');
    let successCount = 0;
    for (const u of users) {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: u.email, isActivation: true })
      });
      if (res.ok) {
        successCount++;
      }
    }
    toast('Disparo concluído: ' + successCount + ' de ' + users.length + ' e-mails enviados!', 'success');
    renderUsersConfig();
  } catch (err) {
    console.error('Error in bulk activation emails:', err);
    toast('Erro de conexão ao processar ativação em massa.', 'error');
  }
}

function changeUsersConfigPage(offset: number) {
  const filterSelect = document.getElementById('user-config-filter-company') as HTMLSelectElement;
  const selectedCompany = filterSelect ? filterSelect.value : 'all';
  let list = DB.contacts || [];
  if (selectedCompany && selectedCompany !== 'all') {
    list = list.filter((u: any) => u.company === selectedCompany);
  }

  const totalPages = Math.ceil(list.length / usersConfigPerPage) || 1;
  const newPage = usersConfigCurrentPage + offset;
  if (newPage >= 1 && newPage <= totalPages) {
    usersConfigCurrentPage = newPage;
    renderUsersConfig();
  }
}

function deleteSelectedUsers() {
  if (selectedUsersConfigIds.size === 0) {
    alert('Por favor, selecione pelo menos um usuário para apagar.');
    return;
  }

  const isAdmin = currentUserType === 'admin' && currentUser?.role === 'admin';
  if (!isAdmin) {
    alert('Apenas administradores podem executar esta ação.');
    return;
  }

  if (confirm(`Tem certeza que deseja excluir definitivamente os ${selectedUsersConfigIds.size} usuários selecionados? Esta ação não pode ser desfeita.`)) {
    let deletedCount = 0;
    selectedUsersConfigIds.forEach((id) => {
      const idx = (DB.contacts || []).findIndex((c: any) => c.id === id);
      if (idx !== -1) {
        DB.contacts.splice(idx, 1);
        deletedCount++;
      }
    });

    if (deletedCount > 0) {
      selectedUsersConfigIds.clear();
      saveDB();
      toast(`${deletedCount} usuário(s) excluído(s) com sucesso!`, 'success');
      
      // Reset page to 1 if we're on an empty page now
      const filterSelect = document.getElementById('user-config-filter-company') as HTMLSelectElement;
      const selectedCompany = filterSelect ? filterSelect.value : 'all';
      let list = DB.contacts || [];
      if (selectedCompany && selectedCompany !== 'all') {
        list = list.filter((u: any) => u.company === selectedCompany);
      }
      const totalPages = Math.ceil(list.length / usersConfigPerPage) || 1;
      if (usersConfigCurrentPage > totalPages) {
        usersConfigCurrentPage = totalPages;
      }

      renderContacts();
      renderUsersConfig();
    }
  }
}

(window as any).deleteSingleTicket = deleteSingleTicket;
(window as any).toggleSelectAllAdminTickets = toggleSelectAllAdminTickets;
(window as any).updateAdminTicketsMassDeleteButton = updateAdminTicketsMassDeleteButton;
(window as any).deleteSelectedAdminTickets = deleteSelectedAdminTickets;
(window as any).toggleSelectAllUsers = toggleSelectAllUsers;
(window as any).onUserConfigRowCheckChange = onUserConfigRowCheckChange;
(window as any).updateUserConfigMassActionButton = updateUserConfigMassActionButton;
(window as any).sendMassActivationEmails = sendMassActivationEmails;
(window as any).changeUsersConfigPage = changeUsersConfigPage;
(window as any).deleteSelectedUsers = deleteSelectedUsers;

// --- ENHANCEMENT 4: POWER BI EMAIL SENDING ---
let isPbiFileAvailable = false;

async function openSendPbiEmailModal() {
  const toInput = document.getElementById('pbi-email-to') as HTMLInputElement;
  const subjInput = document.getElementById('pbi-email-subject') as HTMLInputElement;
  const msgInput = document.getElementById('pbi-email-message') as HTMLTextAreaElement;
  const formatSelect = document.getElementById('pbi-email-format') as HTMLSelectElement;
  const warningDiv = document.getElementById('pbi-pbix-warning');

  if (toInput) toInput.value = currentUser?.email || '';
  if (subjInput) subjInput.value = 'Relatório Gerencial de Indicadores - Tmax Desk';
  if (msgInput) msgInput.value = 'Olá, segue anexo o demonstrativo de indicadores do Tmax Desk.';
  if (formatSelect) formatSelect.value = 'pdf';
  if (warningDiv) warningDiv.style.display = 'none';

  try {
    const res = await fetch('/api/powerbi/check-pbix');
    const data = await res.json();
    isPbiFileAvailable = !!data.available;
  } catch (err) {
    isPbiFileAvailable = false;
  }

  openModal('modal-send-pbi-email');
}

function onPbiFormatChange() {
  const formatSelect = document.getElementById('pbi-email-format') as HTMLSelectElement;
  const warningDiv = document.getElementById('pbi-pbix-warning');
  if (!formatSelect) return;

  if (formatSelect.value === 'pbix' && !isPbiFileAvailable) {
    if (warningDiv) warningDiv.style.display = 'block';
    formatSelect.value = 'pdf';
    toast('Formato PBIX indisponível. Limitado a PDF.', 'info');
  } else {
    if (warningDiv) warningDiv.style.display = 'none';
  }
}

async function submitSendPbiEmail() {
  const to = (document.getElementById('pbi-email-to') as HTMLInputElement)?.value;
  const subject = (document.getElementById('pbi-email-subject') as HTMLInputElement)?.value;
  const bodyText = (document.getElementById('pbi-email-message') as HTMLTextAreaElement)?.value || '';
  const format = (document.getElementById('pbi-email-format') as HTMLSelectElement)?.value || 'pdf';

  if (!to || !subject) {
    toast('Destinatário e Assunto são obrigatórios.', 'error');
    return;
  }

  // Get current active filters
  const companyFilter = (document.getElementById('pbi-filter-company') as HTMLSelectElement)?.value || 'all';
  const periodFilter = (document.getElementById('pbi-filter-period') as HTMLSelectElement)?.value || 'all';
  const dateStartVal = (document.getElementById('pbi-date-start') as HTMLInputElement)?.value;
  const dateEndVal = (document.getElementById('pbi-date-end') as HTMLInputElement)?.value;

  // Filter tickets exactly as in PDF export
  let filtered = DB.tickets || [];
  if (companyFilter !== 'all') {
    filtered = filtered.filter((t: any) => {
      const contact = (DB.contacts || []).find((c: any) => c.id === t.contactId);
      return (contact && contact.company === companyFilter) || (t.company === companyFilter);
    });
  }

  const now = new Date();
  if (periodFilter === 'weekly') {
    const limit = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'biweekly') {
    const limit = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'monthly') {
    const limit = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    filtered = filtered.filter((t: any) => new Date(t.created) >= limit);
  } else if (periodFilter === 'custom' && dateStartVal && dateEndVal) {
    const start = new Date(dateStartVal + 'T00:00:00');
    const end = new Date(dateEndVal + 'T23:59:59');
    filtered = filtered.filter((t: any) => {
      const d = new Date(t.created);
      return d >= start && d <= end;
    });
  }

  // Map to simple fields for payload transmission
  const mappedTickets = filtered.map((t: any) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    created: t.created
  }));

  try {
    toast('Enviando e-mail...', 'info');
    const res = await fetch('/api/powerbi/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        subject,
        bodyText,
        format,
        filters: { company: companyFilter, period: periodFilter, start: dateStartVal, end: dateEndVal },
        tickets: mappedTickets
      })
    });
    
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Falha ao enviar e-mail.', 'error');
    } else {
      closeModal('modal-send-pbi-email');
      toast('E-mail enviado com sucesso!', 'success');
    }
  } catch (err) {
    console.error('Error submitting send PBI email:', err);
    toast('Erro de conexão ao enviar e-mail.', 'error');
  }
}

(window as any).openSendPbiEmailModal = openSendPbiEmailModal;
(window as any).onPbiFormatChange = onPbiFormatChange;
(window as any).submitSendPbiEmail = submitSendPbiEmail;

// --- USER DROPDOWN & PROFILE MANAGEMENT ---

function toggleUserDropdown(event: Event) {
  event.stopPropagation();
  const dropdown = document.getElementById('user-dropdown');
  if (!dropdown) return;

  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  dropdown.style.top = `${rect.bottom + window.scrollY + 6}px`;
  dropdown.style.left = `${rect.right - 240 + window.scrollX}px`;

  if (dropdown.style.display === 'none') {
    // Populate details
    const nameEl = document.getElementById('dropdown-user-name');
    const emailEl = document.getElementById('dropdown-user-email');

    if (nameEl) nameEl.textContent = currentUser?.name || 'Usuário';
    if (emailEl) emailEl.textContent = currentUser?.email || '';

    updateAppUserAvatars();
    dropdown.style.display = 'block';
  } else {
    dropdown.style.display = 'none';
  }
}

function updateAppUserAvatars() {
  if (!currentUser) return;
  const initials = getInitials(currentUser.name) || '?';
  const color = currentUser.color || '#10b981';

  // Admin Avatar update
  const adminAv = document.getElementById('admin-avatar');
  if (adminAv) {
    if (currentUser.avatar) {
      adminAv.innerHTML = `<img src="${currentUser.avatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" referrerPolicy="no-referrer" />`;
    } else {
      adminAv.textContent = initials;
      adminAv.style.background = color;
    }
  }

  // Portal Avatar (pill dot) update
  const portalDot = document.getElementById('portal-user-dot');
  if (portalDot) {
    if (currentUser.avatar) {
      portalDot.innerHTML = `<img src="${currentUser.avatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" referrerPolicy="no-referrer" />`;
    } else {
      portalDot.textContent = initials.charAt(0);
      portalDot.style.background = color;
    }
  }

  // Dropdown Avatar update
  const dropdownAv = document.getElementById('dropdown-user-avatar');
  if (dropdownAv) {
    if (currentUser.avatar) {
      dropdownAv.innerHTML = `<img src="${currentUser.avatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" referrerPolicy="no-referrer" />`;
    } else {
      dropdownAv.textContent = initials;
      dropdownAv.style.background = color;
    }
  }

  // Profile Modal Avatar update
  const profileAv = document.getElementById('profile-modal-avatar');
  if (profileAv) {
    if (currentUser.avatar) {
      profileAv.innerHTML = `<img src="${currentUser.avatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" referrerPolicy="no-referrer" />`;
    } else {
      profileAv.textContent = initials;
      profileAv.style.background = color;
    }
  }
}

function openProfileModal() {
  // Close dropdown
  const dropdown = document.getElementById('user-dropdown');
  if (dropdown) dropdown.style.display = 'none';

  if (!currentUser) return;

  const profileModal = document.getElementById('modal-profile-details');
  if (profileModal) {
    const nameEl = document.getElementById('profile-modal-name');
    const emailEl = document.getElementById('profile-modal-email');
    const badgeEl = document.getElementById('profile-modal-role-badge');

    if (nameEl) nameEl.textContent = currentUser.name;
    if (emailEl) emailEl.textContent = currentUser.email;
    if (badgeEl) {
      badgeEl.textContent = currentUserType === 'admin' 
        ? (currentUser.role === 'admin' ? 'Administrador' : 'Agente / Técnico') 
        : 'Cliente';
    }

    updateAppUserAvatars();
    profileModal.style.display = 'flex';
  }
}

function openChangePasswordModal() {
  // Close dropdown
  const dropdown = document.getElementById('user-dropdown');
  if (dropdown) dropdown.style.display = 'none';

  const modal = document.getElementById('modal-change-password');
  if (modal) {
    // Clear fields
    const currInput = document.getElementById('change-pass-current') as HTMLInputElement;
    const newInput = document.getElementById('change-pass-new') as HTMLInputElement;
    const confirmInput = document.getElementById('change-pass-confirm') as HTMLInputElement;
    const errEl = document.getElementById('change-pass-error');
    const succEl = document.getElementById('change-pass-success');

    if (currInput) currInput.value = '';
    if (newInput) newInput.value = '';
    if (confirmInput) confirmInput.value = '';
    if (errEl) errEl.style.display = 'none';
    if (succEl) succEl.style.display = 'none';

    modal.style.display = 'flex';
  }
}

async function submitChangePassword(event: Event) {
  event.preventDefault();
  const currInput = (document.getElementById('change-pass-current') as HTMLInputElement)?.value;
  const newInput = (document.getElementById('change-pass-new') as HTMLInputElement)?.value;
  const confirmInput = (document.getElementById('change-pass-confirm') as HTMLInputElement)?.value;
  const errEl = document.getElementById('change-pass-error');
  const succEl = document.getElementById('change-pass-success');

  if (errEl) errEl.style.display = 'none';
  if (succEl) succEl.style.display = 'none';

  if (newInput !== confirmInput) {
    if (errEl) {
      errEl.textContent = 'A nova senha e a confirmação não coincidem.';
      errEl.style.display = 'block';
    }
    return;
  }

  try {
    const res = await fetch('/api/profile/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: currentUser?.id,
        userType: currentUserType,
        currentPass: currInput,
        newPass: newInput
      })
    });

    const data = await res.json();
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = data.error || 'Erro ao alterar a senha.';
        errEl.style.display = 'block';
      }
    } else {
      if (succEl) {
        succEl.style.display = 'block';
      }
      // Update locally
      if (currentUser) {
        currentUser.pass = newInput;
        syncCurrentUserToDBList();
      }
      setTimeout(() => {
        closeModal('modal-change-password');
      }, 1500);
    }
  } catch (err) {
    console.error('Password change error:', err);
    if (errEl) {
      errEl.textContent = 'Erro de conexão ao servidor.';
      errEl.style.display = 'block';
    }
  }
}

function triggerAvatarUpload() {
  const fileInput = document.getElementById('avatar-file-input');
  if (fileInput) fileInput.click();
}

async function uploadAvatarFile(event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.files || input.files.length === 0) return;

  const file = input.files[0];
  const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    toast('Apenas formatos JPG, PNG e WEBP são aceitos.', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('avatar', file);
  formData.append('userId', currentUser?.id);
  formData.append('userType', currentUserType);

  try {
    toast('Carregando foto de perfil...', 'info');
    const res = await fetch('/api/profile/upload-avatar', {
      method: 'POST',
      body: formData
    });

    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Falha ao enviar foto.', 'error');
    } else {
      if (currentUser) {
        currentUser.avatar = data.avatarUrl;
        syncCurrentUserToDBList();
        updateAppUserAvatars();
      }
      toast('Foto de perfil atualizada!', 'success');
      // Close dropdown
      const dropdown = document.getElementById('user-dropdown');
      if (dropdown) dropdown.style.display = 'none';
    }
  } catch (err) {
    console.error('Avatar upload error:', err);
    toast('Erro de conexão ao carregar foto.', 'error');
  } finally {
    input.value = ''; // Reset input
  }
}

function syncCurrentUserToDBList() {
  if (!currentUser) return;
  if (currentUserType === 'user') {
    const contactIdx = DB.contacts.findIndex((c: any) => c.id === currentUser.id);
    if (contactIdx !== -1) {
      DB.contacts[contactIdx] = { ...DB.contacts[contactIdx], ...currentUser };
    }
  } else if (currentUserType === 'admin') {
    const agentIdx = DB.agents.findIndex((a: any) => a.id === currentUser.id);
    if (agentIdx !== -1) {
      DB.agents[agentIdx] = { ...DB.agents[agentIdx], ...currentUser };
    }
  }
}

// Global click event to close user dropdown when clicking outside
document.addEventListener('click', (e) => {
  const dropdown = document.getElementById('user-dropdown');
  if (dropdown && dropdown.style.display === 'block') {
    const target = e.target as HTMLElement;
    const isClickInside = dropdown.contains(target) || 
                          target.closest('#admin-avatar') || 
                          target.closest('.portal-user-pill') ||
                          target.closest('.portal-topbar-btn');
    if (!isClickInside) {
      dropdown.style.display = 'none';
    }
  }
});

(window as any).toggleUserDropdown = toggleUserDropdown;
(window as any).openProfileModal = openProfileModal;
(window as any).openChangePasswordModal = openChangePasswordModal;
(window as any).submitChangePassword = submitChangePassword;
(window as any).triggerAvatarUpload = triggerAvatarUpload;
(window as any).uploadAvatarFile = uploadAvatarFile;

function checkDeepLinkTicket() {
  const params = new URLSearchParams(window.location.search);
  let ticketIdParam = params.get('ticketId');
  if (!ticketIdParam) {
    const pathParts = window.location.pathname.split('/');
    const ticketsIdx = pathParts.indexOf('tickets');
    if (ticketsIdx !== -1 && pathParts[ticketsIdx + 1]) {
      ticketIdParam = pathParts[ticketsIdx + 1];
    }
  }

  if (ticketIdParam) {
    const tId = parseInt(ticketIdParam);
    if (!isNaN(tId)) {
      if (currentUserType === 'admin') {
        showAdminPage('page-ticket-detail', null);
        openTicketDetail(tId);
      } else if (currentUserType === 'user') {
        openUserTicketDetail(tId);
      }
    }
  }
}

(window as any).checkDeepLinkTicket = checkDeepLinkTicket;

// --- AGENT CREATE TICKET MODAL ACTIONS ---
let agentFilesToUpload: File[] = [];
let agentAttachmentsInitialized = false;

function initAgentNewTicketAttachments() {
  agentFilesToUpload = [];
  const previewEl = document.getElementById('ant-files-preview');
  if (previewEl) previewEl.innerHTML = '';

  const dropzone = document.getElementById('ant-dropzone');
  const fileInput = document.getElementById('ant-file-input') as HTMLInputElement;

  if (!dropzone || !fileInput) return;

  if (agentAttachmentsInitialized) return;
  agentAttachmentsInitialized = true;

  // Prevent default drag behaviors
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
    }, false);
  });

  // Highlight drop area when item is dragged over it
  ['dragenter', 'dragover'].forEach((eventName) => {
    dropzone.addEventListener(eventName, () => {
      dropzone.style.borderColor = 'var(--blue)';
      dropzone.style.background = 'rgba(59, 130, 246, 0.05)';
    }, false);
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    dropzone.addEventListener(eventName, () => {
      dropzone.style.borderColor = 'var(--border)';
      dropzone.style.background = 'var(--bg3)';
    }, false);
  });

  // Handle dropped files
  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (dt && dt.files) {
      handleAgentSelectedFiles(dt.files);
    }
  });

  // Handle selected files via input
  fileInput.addEventListener('change', () => {
    if (fileInput.files) {
      handleAgentSelectedFiles(fileInput.files);
    }
  });
}

function handleAgentSelectedFiles(files: FileList) {
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();

    // Size limit: 20MB
    if (file.size > 20 * 1024 * 1024) {
      toast(`O arquivo "${file.name}" excede o limite de 20MB.`, 'error');
      continue;
    }

    // Format check
    if (!allowedExtensions.includes(ext)) {
      toast(`Formato de arquivo não permitido: ${ext}`, 'error');
      continue;
    }

    // Check duplicate
    if (agentFilesToUpload.some(f => f.name === file.name && f.size === file.size)) {
      continue;
    }

    agentFilesToUpload.push(file);
  }

  renderAgentSelectedFilesPreview();
}

function renderAgentSelectedFilesPreview() {
  const previewEl = document.getElementById('ant-files-preview');
  if (!previewEl) return;

  if (agentFilesToUpload.length === 0) {
    previewEl.innerHTML = '';
    return;
  }

  previewEl.innerHTML = agentFilesToUpload.map((file, index) => {
    const sizeStr = formatBytes(file.size);
    return `
      <div style="display: flex; align-items: center; justify-content: space-between; background: var(--bg2); border: 1px solid var(--border); border-radius: 6px; padding: 6px 12px; font-size: 13px;">
        <div style="display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1;">
          <span style="font-size: 16px;">📄</span>
          <span style="font-weight: 500; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${file.name}</span>
          <span style="color: var(--text3); font-size: 11px; flex-shrink: 0;">(${sizeStr})</span>
        </div>
        <button type="button" class="btn-icon" style="border: none; padding: 2px 6px; font-size: 11px; cursor: pointer; color: var(--red); display: inline-flex; align-items: center;" onclick="removeAgentSelectedFile(${index})">Remover</button>
      </div>
    `;
  }).join('');
}

function removeAgentSelectedFile(index: number) {
  agentFilesToUpload.splice(index, 1);
  renderAgentSelectedFilesPreview();
}

function populateAgentNewTicketForm() {
  const compSelect = document.getElementById('ant-company') as HTMLSelectElement;
  if (!compSelect) return;

  const uniqueCompanies = Array.from(new Set((DB.contacts || []).map((c: any) => c.company).filter(Boolean) as string[])).sort();
  compSelect.innerHTML = '<option value="">Selecione uma empresa...</option>' + 
    uniqueCompanies.map((c: string) => `<option value="${c}">${c}</option>`).join('');

  const contactSelect = document.getElementById('ant-contact') as HTMLSelectElement;
  if (contactSelect) {
    contactSelect.innerHTML = '<option value="">Selecione uma empresa primeiro...</option>';
  }

  const catSelect = document.getElementById('ant-cat') as HTMLSelectElement;
  if (catSelect) {
    catSelect.innerHTML = '<option value="">Selecione uma empresa primeiro...</option>';
  }
}

function onAgentNewTicketCompanyChange() {
  const compSelect = document.getElementById('ant-company') as HTMLSelectElement;
  const contactSelect = document.getElementById('ant-contact') as HTMLSelectElement;
  const catSelect = document.getElementById('ant-cat') as HTMLSelectElement;

  if (!compSelect || !contactSelect || !catSelect) return;

  const company = compSelect.value;
  if (!company) {
    contactSelect.innerHTML = '<option value="">Selecione uma empresa primeiro...</option>';
    catSelect.innerHTML = '<option value="">Selecione uma empresa primeiro...</option>';
    return;
  }

  const filteredContacts = (DB.contacts || []).filter((c: any) => c.company === company).sort((a: any, b: any) => a.name.localeCompare(b.name));
  contactSelect.innerHTML = '<option value="">Selecione um usuário...</option>' +
    filteredContacts.map((c: any) => `<option value="${c.id}">${c.name} (${c.email})</option>`).join('');

  let cats = [];
  if (DB.categoriesByCompany && DB.categoriesByCompany[company] && DB.categoriesByCompany[company].length) {
    cats = DB.categoriesByCompany[company];
  } else {
    cats = DB.categories || [];
  }
  catSelect.innerHTML = '<option value="">Selecione uma categoria...</option>' +
    cats.map((c: string) => `<option value="${c}">${c}</option>`).join('');
}

function openAgentCreateTicketModal() {
  (document.getElementById('ant-title') as HTMLInputElement).value = '';
  (document.getElementById('ant-desc') as HTMLTextAreaElement).value = '';
  (document.getElementById('ant-prio') as HTMLSelectElement).value = 'baixa';
  (document.getElementById('ant-status') as HTMLSelectElement).value = 'open';

  populateAgentNewTicketForm();
  initAgentNewTicketAttachments();
  openModal('modal-agent-new-ticket');
}

function submitAgentTicket() {
  const company = (document.getElementById('ant-company') as HTMLSelectElement).value;
  const contactId = (document.getElementById('ant-contact') as HTMLSelectElement).value;
  const cat = (document.getElementById('ant-cat') as HTMLSelectElement).value;
  const title = (document.getElementById('ant-title') as HTMLInputElement).value.trim();
  const desc = (document.getElementById('ant-desc') as HTMLTextAreaElement).value.trim();
  const prio = (document.getElementById('ant-prio') as HTMLSelectElement).value;
  const status = (document.getElementById('ant-status') as HTMLSelectElement).value;

  if (!company || !contactId || !cat || !title || !desc || !prio || !status) {
    toast('Por favor, preencha todos os campos obrigatórios.', 'error');
    return;
  }

  const submitBtn = document.querySelector('#modal-agent-new-ticket .btn-primary') as HTMLButtonElement;
  const originalText = submitBtn ? submitBtn.innerHTML : 'Criar chamado';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Enviando...';
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('cat', cat);
  formData.append('desc', desc);
  formData.append('prio', prio);
  formData.append('status', status);
  formData.append('contactId', contactId);

  agentFilesToUpload.forEach((file) => {
    formData.append('attachments', file);
  });

  fetch('/api/tickets/upload', {
    method: 'POST',
    body: formData,
  })
  .then(res => res.json())
  .then(data => {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
    if (data.error) {
      toast(data.error, 'error');
      return;
    }
    
    DB = data.db;
    agentFilesToUpload = [];
    const previewEl = document.getElementById('ant-files-preview');
    if (previewEl) previewEl.innerHTML = '';
    
    closeModal('modal-agent-new-ticket');
    toast('Chamado criado com sucesso em nome do usuário!', 'success');
    renderAdminTickets();
  })
  .catch(err => {
    console.error('Error submitting ticket by agent:', err);
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
    toast('Erro ao criar o chamado.', 'error');
  });
}

(window as any).removeAgentSelectedFile = removeAgentSelectedFile;
(window as any).onAgentNewTicketCompanyChange = onAgentNewTicketCompanyChange;
(window as any).openAgentCreateTicketModal = openAgentCreateTicketModal;
(window as any).submitAgentTicket = submitAgentTicket;

// --- CONFIGURAÇÃO DE SLA (CRUD) ---
let editingSlaId: string | null = null;

function renderSlaSettings() {
  const tb = document.getElementById('sla-config-tbody');
  const countLabel = document.getElementById('sla-config-count-label');
  const list = DB.slas || [];
  if (countLabel) countLabel.textContent = list.length.toString();
  if (!tb) return;

  if (list.length === 0) {
    tb.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text3); padding:16px;">Nenhuma regra de SLA cadastrada.</td></tr>';
    return;
  }

  tb.innerHTML = list.map((s: any) => {
    const company = s.companyId ? (DB.companies?.find((c: any) => c.id === s.companyId)?.name || 'Empresa Removida') : '🟢 GLOBAL / PADRÃO';
    const prioLabel = s.prio === 'baixa' ? 'Baixa' : s.prio === 'media' ? 'Média' : s.prio === 'alta' ? 'Alta' : 'Urgente';
    const firstResponseFormatted = s.firstResponseTime ? `${s.firstResponseTime} min (${Math.round(s.firstResponseTime / 60 * 10) / 10}h)` : '--';
    const resolutionFormatted = s.resolutionTime ? `${s.resolutionTime} min (${Math.round(s.resolutionTime / 60 * 10) / 10}h)` : '--';
    const statusLabel = s.active ? '<span style="color:var(--green); font-weight:600">Ativo</span>' : '<span style="color:var(--text3)">Inativo</span>';

    return '<tr>' +
      '<td style="font-weight:600; color:var(--text)">' + escapeHtml(company) + '</td>' +
      '<td>' + prioLabel + '</td>' +
      '<td>' + firstResponseFormatted + '</td>' +
      '<td>' + resolutionFormatted + '</td>' +
      '<td>' + statusLabel + '</td>' +
      '<td>' +
        '<div style="display:flex; gap:8px;">' +
          '<button class="btn btn-outline btn-sm" onclick="openEditSlaModal(\'' + s.id + '\')" title="Editar" style="cursor:pointer; display:flex; align-items:center; gap:4px; padding:6px 12px">✏️ Editar</button>' +
          '<button class="btn btn-outline btn-sm" onclick="deleteSla(\'' + s.id + '\')" title="Excluir" style="color:var(--red); cursor:pointer; display:flex; align-items:center; gap:4px; padding:6px 12px">🗑️ Excluir</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');
}

function openNewSlaModal() {
  editingSlaId = null;
  const titleEl = document.getElementById('sla-modal-title');
  if (titleEl) titleEl.textContent = '⏱️ Nova Regra de SLA';

  const companySelect = document.getElementById('sla-company') as HTMLSelectElement;
  if (companySelect) {
    const companies = DB.companies || [];
    let options = '<option value="">GLOBAL / PADRÃO</option>';
    options += companies.map((c: any) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    companySelect.innerHTML = options;
    companySelect.value = '';
  }

  (document.getElementById('sla-prio') as HTMLSelectElement).value = 'baixa';
  (document.getElementById('sla-first-response') as HTMLInputElement).value = '';
  (document.getElementById('sla-resolution') as HTMLInputElement).value = '';
  (document.getElementById('sla-active') as HTMLInputElement).checked = true;

  openModal('modal-new-sla');
}

function openEditSlaModal(id: string) {
  const s = DB.slas?.find((x: any) => x.id === id);
  if (!s) return;

  editingSlaId = id;
  const titleEl = document.getElementById('sla-modal-title');
  if (titleEl) titleEl.textContent = '⏱️ Editar Regra de SLA';

  const companySelect = document.getElementById('sla-company') as HTMLSelectElement;
  if (companySelect) {
    const companies = DB.companies || [];
    let options = '<option value="">GLOBAL / PADRÃO</option>';
    options += companies.map((c: any) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    companySelect.innerHTML = options;
    companySelect.value = s.companyId || '';
  }

  (document.getElementById('sla-prio') as HTMLSelectElement).value = s.prio || 'baixa';
  (document.getElementById('sla-first-response') as HTMLInputElement).value = s.firstResponseTime ? s.firstResponseTime.toString() : '';
  (document.getElementById('sla-resolution') as HTMLInputElement).value = s.resolutionTime ? s.resolutionTime.toString() : '';
  (document.getElementById('sla-active') as HTMLInputElement).checked = s.active !== false;

  openModal('modal-new-sla');
}

function saveSlaChanges() {
  const companyId = (document.getElementById('sla-company') as HTMLSelectElement).value || null;
  const prio = (document.getElementById('sla-prio') as HTMLSelectElement).value;
  const firstResponseTime = parseInt((document.getElementById('sla-first-response') as HTMLInputElement).value) || 0;
  const resolutionTime = parseInt((document.getElementById('sla-resolution') as HTMLInputElement).value) || 0;
  const active = (document.getElementById('sla-active') as HTMLInputElement).checked;

  if (firstResponseTime <= 0 || resolutionTime <= 0) {
    toast('Por favor, insira valores válidos para os tempos de SLA.', 'error');
    return;
  }

  if (!DB.slas) DB.slas = [];

  if (editingSlaId) {
    const idx = DB.slas.findIndex((s: any) => s.id === editingSlaId);
    if (idx !== -1) {
      DB.slas[idx] = {
        ...DB.slas[idx],
        companyId,
        prio,
        firstResponseTime,
        resolutionTime,
        active,
        updatedAt: new Date().toISOString()
      };
    }
  } else {
    const duplicate = DB.slas.find((s: any) => s.companyId === companyId && s.prio === prio);
    if (duplicate) {
      toast('Já existe uma regra de SLA configurada para esta empresa e prioridade.', 'error');
      return;
    }

    DB.slas.push({
      id: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
      companyId,
      prio,
      firstResponseTime,
      resolutionTime,
      active,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }

  closeModal('modal-new-sla');
  saveDB();
  toast('Regra de SLA salva com sucesso!', 'success');
  renderSlaSettings();
}

function deleteSla(id: string) {
  if (!confirm('Deseja realmente excluir esta regra de SLA?')) return;
  DB.slas = (DB.slas || []).filter((s: any) => s.id !== id);
  saveDB();
  toast('Regra de SLA excluída!', 'success');
  renderSlaSettings();
}

(window as any).renderSlaSettings = renderSlaSettings;
(window as any).openNewSlaModal = openNewSlaModal;
(window as any).openEditSlaModal = openEditSlaModal;
(window as any).saveSlaChanges = saveSlaChanges;
(window as any).deleteSla = deleteSla;

// Tick SLA countdowns in-place every 30 seconds to update lists and detail view without re-rendering the whole page
function updateSlaTimersOnScreen() {
  const elements = document.querySelectorAll('.sla-timer');
  if (elements.length === 0 && !document.getElementById('sla-first-response-text') && !document.getElementById('sla-resolution-text')) return;
  
  const ticketsMap = new Map((DB.tickets || []).map((t: any) => [String(t.id), t]));
  
  elements.forEach((el: any) => {
    const ticketId = el.getAttribute('data-ticket-id');
    const ticket = ticketsMap.get(String(ticketId));
    if (ticket) {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = getTicketSlaStatusHtml(ticket);
      const innerContent = tempDiv.querySelector('.sla-timer')?.innerHTML;
      if (innerContent !== undefined) {
        el.innerHTML = innerContent;
      }
    }
  });

  // Update active ticket detail sidebar if visible
  const firstResponseEl = document.getElementById('sla-first-response-text');
  const resolutionEl = document.getElementById('sla-resolution-text');
  if ((firstResponseEl || resolutionEl) && activeAdminTicketId) {
    const t: any = ticketsMap.get(String(activeAdminTicketId));
    if (t) {
      const isDone = t.status === 'resolved' || t.status === 'closed';
      
      if (firstResponseEl && t.firstResponseDeadline) {
        if (t.firstRepliedAt) {
          const repliedAtStr = fmtDate(t.firstRepliedAt);
          if (t.slaResponseStatus === 'completed') {
            firstResponseEl.textContent = `✅ Atendido em: ${repliedAtStr}`;
            firstResponseEl.style.color = 'var(--green)';
          } else {
            firstResponseEl.textContent = `❌ Estourado em: ${repliedAtStr}`;
            firstResponseEl.style.color = 'var(--red)';
          }
        } else {
          const deadline = new Date(t.firstResponseDeadline).getTime();
          const diff = deadline - Date.now();
          if (diff < 0) {
            firstResponseEl.textContent = `⚠️ Estourado! Limite era: ${fmtDate(t.firstResponseDeadline)}`;
            firstResponseEl.style.color = 'var(--red)';
          } else {
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            firstResponseEl.textContent = `⏳ Responder em ${hours}h ${mins}m (Limite: ${fmtDate(t.firstResponseDeadline)})`;
            firstResponseEl.style.color = 'var(--orange)';
          }
        }
      }

      if (resolutionEl && t.resolutionDeadline) {
        if (isDone) {
          const resolvedAtStr = fmtDate(t.resolved || t.closed || new Date());
          if (t.slaResolutionStatus === 'completed') {
            resolutionEl.textContent = `✅ Atendido em: ${resolvedAtStr}`;
            resolutionEl.style.color = 'var(--green)';
          } else {
            resolutionEl.textContent = `❌ Estourado em: ${resolvedAtStr}`;
            resolutionEl.style.color = 'var(--red)';
          }
        } else {
          const deadline = new Date(t.resolutionDeadline).getTime();
          const diff = deadline - Date.now();
          if (diff < 0) {
            resolutionEl.textContent = `⚠️ Estourado! Limite era: ${fmtDate(t.resolutionDeadline)}`;
            resolutionEl.style.color = 'var(--red)';
          } else {
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            resolutionEl.textContent = `⏳ Solucionar em ${hours}h ${mins}m (Limite: ${fmtDate(t.resolutionDeadline)})`;
            resolutionEl.style.color = 'var(--green)';
          }
        }
      }
    }
  }
}

// Tick SLA every 30 seconds
setInterval(updateSlaTimersOnScreen, 30000);

// --- SESSION TIMEOUT SYSTEM ---
let lastActivityTime = Date.now();
let sessionCheckInterval: any = null;
let modalCountdownInterval: any = null;
let isTimeoutModalOpen = false;

function resetInactivityTimer() {
  lastActivityTime = Date.now();
}

function startSessionTimeoutMonitor() {
  if (sessionCheckInterval) clearInterval(sessionCheckInterval);
  
  // Track activity events passive to be performant
  const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click', 'focus'];
  activityEvents.forEach(evt => {
    document.addEventListener(evt, () => {
      if (!isTimeoutModalOpen) {
        resetInactivityTimer();
      }
    }, { passive: true });
  });

  sessionCheckInterval = setInterval(() => {
    // Only check inactivity if a user is currently logged in
    if (!currentUser) {
      if (isTimeoutModalOpen) {
        closeTimeoutModal();
      }
      return;
    }

    const elapsed = Date.now() - lastActivityTime;
    const INACTIVITY_LIMIT = 20 * 60 * 1000; // 20 minutes
    
    if (elapsed >= INACTIVITY_LIMIT) {
      if (!isTimeoutModalOpen) {
        showTimeoutModal();
      }
    }
  }, 5000); // Check every 5 seconds
}

function showTimeoutModal() {
  isTimeoutModalOpen = true;
  
  let modalEl = document.getElementById('modal-session-timeout');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.id = 'modal-session-timeout';
    modalEl.className = 'modal-overlay';
    modalEl.style.zIndex = '999999';
    
    modalEl.innerHTML = `
      <div class="modal" style="max-width: 420px; text-align: center; border: 1px solid var(--border); box-shadow: 0 10px 25px rgba(0,0,0,0.3); background: var(--bg2); padding: 24px; border-radius: 12px; position: relative;">
        <div class="modal-title" style="font-weight: 800; font-size: 18px; color: var(--text); margin-bottom: 16px;">⏱️ Sessão Expirando por Inatividade</div>
        <div style="font-size: 14px; color: var(--text2); line-height: 1.6; margin-bottom: 24px;">
          Sua sessão expirará em <strong id="session-timeout-countdown" style="color: var(--portal-color, #f97316); font-size: 15px;">60</strong> segundos devido à inatividade.
        </div>
        <div class="modal-footer" style="justify-content: center; gap: 12px; margin-top: 0; display: flex;">
          <button class="portal-btn-new" id="btn-timeout-continue" style="background: linear-gradient(135deg, #3b82f6, #6366f1); color: #fff; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 13px;">
            Continuar conectado
          </button>
          <button class="btn btn-sm" id="btn-timeout-logout" style="background: var(--bg3); border: 1px solid var(--border); color: var(--text2); padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 13px;">
            Sair agora
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modalEl);
    
    document.getElementById('btn-timeout-continue')?.addEventListener('click', () => {
      closeTimeoutModal();
      resetInactivityTimer();
    });
    
    document.getElementById('btn-timeout-logout')?.addEventListener('click', () => {
      closeTimeoutModal();
      performInactivityLogout();
    });
  }
  
  modalEl.style.display = 'flex';
  
  let secondsRemaining = 60;
  const countdownEl = document.getElementById('session-timeout-countdown');
  if (countdownEl) countdownEl.textContent = secondsRemaining.toString();
  
  if (modalCountdownInterval) clearInterval(modalCountdownInterval);
  modalCountdownInterval = setInterval(() => {
    secondsRemaining--;
    if (countdownEl) countdownEl.textContent = secondsRemaining.toString();
    
    if (secondsRemaining <= 0) {
      clearInterval(modalCountdownInterval);
      closeTimeoutModal();
      performInactivityLogout();
    }
  }, 1000);
}

function closeTimeoutModal() {
  isTimeoutModalOpen = false;
  if (modalCountdownInterval) clearInterval(modalCountdownInterval);
  const modalEl = document.getElementById('modal-session-timeout');
  if (modalEl) {
    modalEl.style.display = 'none';
  }
}

function performInactivityLogout() {
  fetch('/api/auth/logout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-User-Email': currentUser?.email || '',
      'X-User-Type': currentUserType || ''
    },
    body: JSON.stringify({ reason: 'Logout automático por inatividade' })
  })
  .catch(err => {
    console.error('Error in backend logout:', err);
  })
  .finally(() => {
    logout();
    toast('Sua sessão expirou por inatividade.', 'info');
  });
}

