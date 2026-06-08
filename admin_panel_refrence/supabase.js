const SUPA_URL = 'https://aqygmbftdcbniahuvqvm.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFxeWdtYmZ0ZGNibmlhaHV2cXZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxMTg0MTksImV4cCI6MjA4ODY5NDQxOX0.SiIbmXfL63UgSZqCy09Jz7lOQ7PWjkDDFBfyGL2gDso';

const sb = window.supabase.createClient(SUPA_URL, SUPA_KEY);

function getAdmin() {
  const saved = localStorage.getItem('tm_admin');
  return saved ? JSON.parse(saved) : null;
}

function requireAuth() {
  const admin = getAdmin();
  if (!admin) {
    window.location.href = 'index.html';
    return null;
  }
  return admin;
}

function doLogout() {
  localStorage.removeItem('tm_admin');
  window.location.href = 'index.html';
}

function renderSidebar(activePage) {
  const admin = getAdmin();
  const pages = [
    { id: 'dashboard',     label: 'Dashboard',    icon: '' },
    { id: 'cancellations', label: 'Pembatalan',   icon: '' },
    { id: 'refunds',       label: 'Refund',       icon: '' },
    { id: 'admins',        label: 'Admin Users',  icon: '' },
  ];
  return `
    <div class="sidebar">
      <div class="sidebar-brand">
        <div class="sb-icon"></div>
        <div>
          <div class="sb-name">Tiket<span>Mu</span></div>
          <div class="sb-tag">Admin Panel</div>
        </div>
      </div>
      <nav class="sidebar-nav">
        ${pages.map(p => `
          <div class="nav-item ${p.id === activePage ? 'active' : ''}" onclick="window.location.href='${p.id}.html'">
            <span class="nav-icon">${p.icon}</span> ${p.label}
          </div>
        `).join('')}
      </nav>
      <div class="sidebar-footer">
        <div class="admin-info">
          <strong>${admin?.username || admin?.email || '—'}</strong>
          Administrator
        </div>
        <button class="btn-logout" onclick="doLogout()">Keluar</button>
      </div>
    </div>
  `;
}

function renderTopbar(title, badge) {
  return `
    <div class="topbar">
      <span class="topbar-title">${title}</span>
      <span class="topbar-badge">${badge}</span>
    </div>
  `;
}

let _t;
function toast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 't-' + type;
  el.style.display = 'block';
  clearTimeout(_t);
  _t = setTimeout(() => el.style.display = 'none', 3500);
}
