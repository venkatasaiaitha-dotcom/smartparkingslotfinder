/**
 * Main Application Orchestrator - Unslopped Design
 * Tab routing, session state, clean auth modal handling, and notifications
 */

const App = {
  activeTab: 'mapTab',

  init() {
    this.initTheme();
    this.updateUserNavState();
    this.setupGlobalListeners();

    MapModule.init();
    SlotsModule.init();
    BookingsModule.init();
    AdminModule.init();
    ApiTesterModule.init();

    this.startLiveClock();
  },

  initTheme() {
    const savedTheme = localStorage.getItem('smart_parking_theme') || 'default';
    this.setTheme(savedTheme, false);
  },

  setTheme(themeName, showToast = true) {
    const validThemes = ['default', 'light', 'emerald', 'amber', 'violet'];
    if (!validThemes.includes(themeName)) themeName = 'default';

    document.documentElement.setAttribute('data-theme', themeName);
    localStorage.setItem('smart_parking_theme', themeName);

    const labels = {
      default: 'Obsidian',
      light: 'Studio Light',
      emerald: 'Emerald',
      amber: 'Bronze',
      violet: 'Violet',
    };

    const labelEl = document.getElementById('currentThemeLabel');
    if (labelEl) {
      labelEl.innerText = labels[themeName] || 'Theme';
    }

    document.querySelectorAll('[data-theme-option]').forEach((el) => {
      if (el.getAttribute('data-theme-option') === themeName) {
        el.classList.add('bg-neutral-800', 'font-semibold');
      } else {
        el.classList.remove('bg-neutral-800', 'font-semibold');
      }
    });

    if (showToast) {
      this.showToast(`Theme switched to ${labels[themeName]}`, 'info');
    }
  },

  startLiveClock() {
    const clockEl = document.getElementById('liveClock');
    if (!clockEl) return;
    const updateTime = () => {
      const now = new Date();
      clockEl.innerText = now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    };
    updateTime();
    setInterval(updateTime, 1000);
  },

  setupGlobalListeners() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
      registerForm.addEventListener('submit', (e) => this.handleRegister(e));
    }
  },

  switchTab(tabId) {
    this.activeTab = tabId;

    document.querySelectorAll('.tab-content-section').forEach((sec) => {
      sec.classList.add('hidden');
    });

    const target = document.getElementById(tabId);
    if (target) {
      target.classList.remove('hidden');
    }

    document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
      btn.classList.remove('active');
      btn.removeAttribute('data-active');
    });

    const activeNavBtn = document.querySelector(`[data-tab-target="${tabId}"]`);
    if (activeNavBtn) {
      activeNavBtn.classList.add('active');
      activeNavBtn.setAttribute('data-active', 'true');
    }

    if (tabId === 'mapTab') {
      setTimeout(() => MapModule.refreshMap(), 150);
    } else if (tabId === 'slotsTab') {
      if (SlotsModule.currentLocationId) {
        SlotsModule.loadSlotsForLocation(SlotsModule.currentLocationId);
      }
    } else if (tabId === 'bookingsTab') {
      BookingsModule.loadMyBookings();
    } else if (tabId === 'adminTab') {
      AdminModule.loadAdminDashboard();
    } else if (tabId === 'apiTesterTab') {
      ApiTesterModule.renderTesterUI();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  updateUserNavState() {
    const user = API.getCurrentUser();
    const guestNav = document.getElementById('navGuestActions');
    const userNav = document.getElementById('navUserActions');
    const userNameEl = document.getElementById('navUserName');
    const userRoleEl = document.getElementById('navUserRole');
    const adminTabBtn = document.getElementById('navBtnAdmin');

    if (user && API.getToken()) {
      if (guestNav) guestNav.classList.add('hidden');
      if (userNav) userNav.classList.remove('hidden');
      if (userNameEl) userNameEl.innerText = user.name;

      if (userRoleEl) {
        if (user.role === 'admin') {
          userRoleEl.innerText = 'Admin';
          userRoleEl.className = 'text-[10px] px-1.5 py-0.5 rounded font-mono text-neutral-300 bg-neutral-800 border border-neutral-700';
        } else {
          userRoleEl.innerText = 'Driver';
          userRoleEl.className = 'text-[10px] px-1.5 py-0.5 rounded font-mono text-neutral-300 bg-neutral-800 border border-neutral-700';
        }
      }

      if (adminTabBtn) {
        if (user.role === 'admin') {
          adminTabBtn.classList.remove('hidden');
        }
      }
    } else {
      if (guestNav) guestNav.classList.remove('hidden');
      if (userNav) userNav.classList.add('hidden');
    }
  },

  openAuthModal(mode = 'login') {
    const loginTab = document.getElementById('tabAuthLogin');
    const registerTab = document.getElementById('tabAuthRegister');
    const loginPane = document.getElementById('authLoginPane');
    const registerPane = document.getElementById('authRegisterPane');

    if (mode === 'login') {
      loginTab.classList.add('border-neutral-200', 'text-neutral-100');
      loginTab.classList.remove('border-transparent', 'text-neutral-500');
      registerTab.classList.add('border-transparent', 'text-neutral-500');
      registerTab.classList.remove('border-neutral-200', 'text-neutral-100');
      loginPane.classList.remove('hidden');
      registerPane.classList.add('hidden');
    } else {
      registerTab.classList.add('border-neutral-200', 'text-neutral-100');
      registerTab.classList.remove('border-transparent', 'text-neutral-500');
      loginTab.classList.add('border-transparent', 'text-neutral-500');
      loginTab.classList.remove('border-neutral-200', 'text-neutral-100');
      registerPane.classList.remove('hidden');
      loginPane.classList.add('hidden');
    }

    const modal = new bootstrap.Modal(document.getElementById('authModal'));
    modal.show();
  },

  async handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPassword').value;
    const btn = document.getElementById('btnLoginSubmit');

    btn.disabled = true;
    btn.innerHTML = `<i class="fas fa-circle-notch fa-spin"></i>`;

    try {
      const response = await API.auth.login(email, pass);
      if (response.success) {
        bootstrap.Modal.getInstance(document.getElementById('authModal')).hide();
        this.showToast(`Signed in as ${response.user.name}.`, 'success');
        this.updateUserNavState();
        if (this.activeTab === 'adminTab' && response.user.role === 'admin') {
          AdminModule.loadAdminDashboard();
        } else if (this.activeTab === 'bookingsTab') {
          BookingsModule.loadMyBookings();
        }
      }
    } catch (error) {
      this.showToast(error.message || 'Login failed', 'danger');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `Sign in`;
    }
  },

  async handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const phone = document.getElementById('regPhone').value.trim();
    const role = document.getElementById('regRole').value;
    const btn = document.getElementById('btnRegSubmit');

    btn.disabled = true;
    btn.innerHTML = `<i class="fas fa-circle-notch fa-spin"></i>`;

    try {
      const response = await API.auth.register({ name, email, password, phone, role });
      if (response.success) {
        bootstrap.Modal.getInstance(document.getElementById('authModal')).hide();
        this.showToast(`Account created. Signed in as ${response.user.name}.`, 'success');
        this.updateUserNavState();
      }
    } catch (error) {
      this.showToast(error.message || 'Registration failed', 'danger');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `Create account`;
    }
  },

  async quickDemoLogin(email, password) {
    try {
      const response = await API.auth.login(email, password);
      if (response.success) {
        this.showToast(`Signed in as ${response.user.name}.`, 'success');
        this.updateUserNavState();

        const authModalEl = document.getElementById('authModal');
        const modalInstance = bootstrap.Modal.getInstance(authModalEl);
        if (modalInstance) modalInstance.hide();

        if (response.user.role === 'admin') {
          this.switchTab('adminTab');
        } else {
          this.switchTab('slotsTab');
        }
      }
    } catch (error) {
      this.showToast(error.message || 'Demo login failed', 'danger');
    }
  },

  logout() {
    API.auth.logout();
    this.updateUserNavState();
    this.showToast('Signed out.', 'info');
    this.switchTab('mapTab');
  },

  async reseedDemoData() {
    if (!confirm('Reset database to default seed state?')) {
      return;
    }

    try {
      const response = await API.reseed();
      if (response.success) {
        this.showToast('Database reset to defaults.', 'success');
        MapModule.loadLocationsOnMap();
        SlotsModule.loadLocationDropdown();
        if (this.activeTab === 'adminTab') {
          AdminModule.loadAdminDashboard();
        }
      }
    } catch (error) {
      this.showToast('Failed to reset: ' + error.message, 'danger');
    }
  },

  showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) return;

    const toastId = 'toast-' + Date.now();
    const toastHtml = `
      <div id="${toastId}" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-neutral-900 border border-neutral-700 shadow-lg text-xs text-neutral-200 mb-2 transition-all transform translate-y-1 opacity-0 pointer-events-auto" role="alert">
        <span class="w-1.5 h-1.5 rounded-full ${type === 'success' ? 'bg-emerald-400' : type === 'danger' ? 'bg-rose-400' : 'bg-blue-400'}"></span>
        <div class="font-normal flex-1">${message}</div>
        <button onclick="document.getElementById('${toastId}').remove()" class="text-neutral-500 hover:text-neutral-300 text-xs ml-2">
          &times;
        </button>
      </div>
    `;

    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    const toastEl = document.getElementById(toastId);

    setTimeout(() => {
      toastEl.classList.remove('translate-y-1', 'opacity-0');
    }, 20);

    setTimeout(() => {
      if (toastEl) {
        toastEl.classList.add('opacity-0', 'translate-y-1');
        setTimeout(() => toastEl.remove(), 250);
      }
    }, 4000);
  },
};

window.App = App;

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
