
(function () {
  'use strict';

  /* ─────────────────────────────────────────
     CONFIG (injected from Liquid section settings)
  ───────────────────────────────────────── */
  var CFG = window.OZEV_CONFIG || {};
  var API_URL        = (CFG.apiUrl        || 'https://techtron-ozev-api.onrender.com').replace(/\/$/, '');
  var EMPTY_TEXT     = CFG.emptyStateText || 'No installer registrations yet.';
  var DELETE_CONFIRM = CFG.deleteConfirm  || 'Delete this installer registration? This cannot be undone.';
  var LOADING_TEXT   = CFG.loadingText    || 'Loading registrations…';

  /* ─────────────────────────────────────────
     TOKEN HELPERS
  ───────────────────────────────────────── */
  function getToken()  { return localStorage.getItem('adminToken'); }
  function setToken(t) { localStorage.setItem('adminToken', t); }
  function clearToken(){ localStorage.removeItem('adminToken'); }

  /* ─────────────────────────────────────────
     DOM REFERENCES
  ───────────────────────────────────────── */
  var loginSection  = document.getElementById('loginSection');
  var dashSection   = document.getElementById('dashSection');
  var logoutBtn     = document.getElementById('logoutBtn');
  var loginBtn      = document.getElementById('loginBtn');
  var emailInput    = document.getElementById('ozev-email');
  var passwordInput = document.getElementById('ozev-password');
  var loginMsgEl    = document.getElementById('loginMsg');
  var listMsgEl     = document.getElementById('listMsg');
  var installerList = document.getElementById('installerList');
  var countPill     = document.getElementById('countPill');

  /* ─────────────────────────────────────────
     UI STATE
  ───────────────────────────────────────── */
  function showDash() {
    loginSection.style.display  = 'none';
    dashSection.style.display   = 'block';
    logoutBtn.style.display     = 'flex';
  }

  function showLogin() {
    loginSection.style.display  = 'block';
    dashSection.style.display   = 'none';
    logoutBtn.style.display     = 'none';
    installerList.innerHTML     = '';
    countPill.textContent       = '0';
    listMsgEl.textContent       = '';
    loginMsgEl.textContent      = '';
    emailInput.value            = '';
    passwordInput.value         = '';
  }

  function setLoginMsg(msg, color) {
    loginMsgEl.innerHTML = msg
      ? '<span style="color:' + color + '">' + msg + '</span>'
      : '';
  }

  function setListMsg(msg) {
    listMsgEl.textContent = msg;
  }

  /* ─────────────────────────────────────────
     LOGIN
  ───────────────────────────────────────── */
  if (loginBtn) {
    loginBtn.addEventListener('click', async function () {
      var email    = emailInput.value.trim();
      var password = passwordInput.value.trim();

      if (!email || !password) {
        setLoginMsg('Please enter email and password.', '#b45309');
        return;
      }

      var originalLabel = loginBtn.textContent;
      loginBtn.textContent = 'Signing in…';
      loginBtn.classList.add('loading');

      try {
        var res  = await fetch(API_URL + '/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, password: password })
        });
        var data = await res.json();

        if (!res.ok) {
          setLoginMsg(data.error || 'Login failed', '#ef4444');
          return;
        }

        setToken(data.token);
        setLoginMsg('', '');
        showDash();
        loadInstallers();

      } catch (err) {
        setLoginMsg('Server error. Try again.', '#ef4444');
        console.error('[OZEV] Login error:', err);
      } finally {
        loginBtn.textContent = originalLabel;
        loginBtn.classList.remove('loading');
      }
    });
  }

  /* ─────────────────────────────────────────
     LOGOUT
  ───────────────────────────────────────── */
  if (logoutBtn) {
    logoutBtn.addEventListener('click', function () {
      clearToken();
      showLogin();
    });
  }

  /* ─────────────────────────────────────────
     LOAD INSTALLERS
  ───────────────────────────────────────── */
  async function loadInstallers() {
    var token = getToken();
    if (!token) { showLogin(); return; }

    setListMsg(LOADING_TEXT);

    try {
      var res = await fetch(API_URL + '/api/admin/installers', {
        headers: { 'Authorization': 'Bearer ' + token }
      });

      if (res.status === 401) { clearToken(); showLogin(); return; }

      var data = await res.json();
      setListMsg('');
      renderInstallers(data);

    } catch (err) {
      setListMsg('Failed to load installers.');
      console.error('[OZEV] Load error:', err);
    }
  }

  /* ─────────────────────────────────────────
     RENDER CARDS
  ───────────────────────────────────────── */
  function renderInstallers(data) {
    countPill.textContent = data.length;

    if (!Array.isArray(data) || data.length === 0) {
      installerList.innerHTML = '<div class="empty-state">' + EMPTY_TEXT + '</div>';
      return;
    }

    installerList.innerHTML = '';

    data.forEach(function (ins, i) {
      var isApproved = ins.status === 'approved';
      var card = document.createElement('div');
      card.className = 'installer-card';
      card.style.animationDelay = (i * 40) + 'ms';
      card.dataset.firestoreId  = ins.firestoreId || '';

      var svgCheck  = '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>';
      var svgTrash  = '<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>';

      card.innerHTML = [
        '<div class="card-top">',
          '<div>',
            '<div class="card-name">'    + esc(ins.fullName    || 'Unknown') + '</div>',
            '<div class="card-company">' + esc(ins.companyName || '—')       + '</div>',
          '</div>',
          '<span class="status-badge ' + (isApproved ? 'approved' : 'pending') + '">',
            isApproved ? 'Approved' : 'Pending',
          '</span>',
        '</div>',
        '<div class="card-grid">',
          '<div class="card-field">Email: <span>'    + esc(ins.contactEmail || ins.email || '—') + '</span></div>',
          '<div class="card-field">Phone: <span>'    + esc(ins.contactPhone || ins.phone || '—') + '</span></div>',
          '<div class="card-field">City: <span>'     + esc(ins.city     || '—') + '</span></div>',
          '<div class="card-field">Postcode: <span>' + esc(ins.postcode || '—') + '</span></div>',
        '</div>',
        '<div class="card-actions">',
          '<button class="btn-approve" data-id="' + esc(ins.firestoreId) + '" ' + (isApproved ? 'disabled' : '') + '>',
            svgCheck,
            isApproved ? ' Approved' : ' Approve',
          '</button>',
          '<button class="btn-delete" data-id="' + esc(ins.firestoreId) + '">',
            svgTrash,
            ' Delete',
          '</button>',
        '</div>'
      ].join('');

      installerList.appendChild(card);
    });

    /* Delegate click events */
    installerList.addEventListener('click', handleCardClick);
  }

  /* ─────────────────────────────────────────
     EVENT DELEGATION
  ───────────────────────────────────────── */
  function handleCardClick(e) {
    var approveBtn = e.target.closest('.btn-approve');
    var deleteBtn  = e.target.closest('.btn-delete');

    if (approveBtn && !approveBtn.disabled) {
      approveInstaller(approveBtn.dataset.id, approveBtn);
    }

    if (deleteBtn && !deleteBtn.disabled) {
      deleteInstaller(deleteBtn.dataset.id, deleteBtn);
    }
  }

  /* ─────────────────────────────────────────
     APPROVE
  ───────────────────────────────────────── */
  async function approveInstaller(id, btn) {
    var token = getToken();
    if (!token) { showLogin(); return; }

    btn.disabled = true;
    btn.innerHTML = svgCheckInline() + ' Approving…';

    try {
      var res  = await fetch(API_URL + '/api/admin/installers/' + id + '/approve', {
        method: 'PATCH',
        headers: { 'Authorization': 'Bearer ' + token }
      });
      var data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to approve');
        btn.disabled = false;
        btn.innerHTML = svgCheckInline() + ' Approve';
        return;
      }

      var card = btn.closest('.installer-card');
      var badge = card.querySelector('.status-badge');
      badge.className   = 'status-badge approved';
      badge.textContent = 'Approved';
      btn.innerHTML     = svgCheckInline() + ' Approved';

    } catch (err) {
      alert('Server error. Try again.');
      btn.disabled = false;
      console.error('[OZEV] Approve error:', err);
    }
  }

  /* ─────────────────────────────────────────
     DELETE
  ───────────────────────────────────────── */
  async function deleteInstaller(id, btn) {
    var token = getToken();
    if (!token) { showLogin(); return; }
    if (!confirm(DELETE_CONFIRM)) return;

    btn.disabled = true;
    btn.innerHTML = svgTrashInline() + ' Deleting…';

    try {
      var res  = await fetch(API_URL + '/api/admin/installers/' + id, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + token }
      });
      var data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to delete');
        btn.disabled = false;
        btn.innerHTML = svgTrashInline() + ' Delete';
        return;
      }

      var card = btn.closest('.installer-card');
      card.style.transition = 'opacity .25s, transform .25s';
      card.style.opacity    = '0';
      card.style.transform  = 'translateX(-10px)';

      setTimeout(function () {
        card.remove();
        var remaining = document.querySelectorAll('.installer-card').length;
        countPill.textContent = remaining;
        if (remaining === 0) {
          installerList.innerHTML = '<div class="empty-state">' + EMPTY_TEXT + '</div>';
        }
      }, 260);

    } catch (err) {
      alert('Server error. Try again.');
      btn.disabled = false;
      console.error('[OZEV] Delete error:', err);
    }
  }

  /* ─────────────────────────────────────────
     HELPERS
  ───────────────────────────────────────── */
  function esc(str) {
    return String(str)
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;')
      .replace(/'/g,  '&#39;');
  }

  function svgCheckInline() {
    return '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>';
  }

  function svgTrashInline() {
    return '<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
  }

  /* ─────────────────────────────────────────
     BOOT — auto-load if token exists
  ───────────────────────────────────────── */
  if (getToken()) {
    showDash();
    loadInstallers();
  }

})();
