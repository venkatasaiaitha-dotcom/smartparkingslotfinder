/**
 * Admin Module - Unslopped Design
 * Clean KPI metrics, bay & facility inventory management, and technical sensor console
 */

const AdminModule = {
  stats: null,
  allSlots: [],
  allLocations: [],

  async init() {
    this.setupListeners();
  },

  setupListeners() {
    const locForm = document.getElementById('addLocationForm');
    if (locForm) {
      locForm.addEventListener('submit', (e) => this.handleAddLocation(e));
    }

    const slotForm = document.getElementById('addSlotForm');
    if (slotForm) {
      slotForm.addEventListener('submit', (e) => this.handleAddSlot(e));
    }
  },

  async loadAdminDashboard() {
    const container = document.getElementById('adminPanelContainer');
    if (!container) return;

    const user = API.getCurrentUser();
    if (!user || user.role !== 'admin') {
      container.innerHTML = `
        <div class="p-12 text-center surface-card max-w-md mx-auto">
          <h3 class="text-base font-semibold text-neutral-100">Administrator access required</h3>
          <p class="text-xs text-neutral-400 mt-2 mb-6">
            This console is protected by role-based access control. Please sign in with administrator credentials.
          </p>
          <div class="flex flex-col gap-2.5">
            <button 
              onclick="App.quickDemoLogin('admin@smartparking.com', 'admin123')" 
              class="px-4 py-2.5 bg-neutral-100 hover:bg-white text-neutral-950 font-medium text-xs rounded-md transition">
              Sign in as Demo Administrator
            </button>
            <button 
              onclick="App.openAuthModal('login')" 
              class="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium text-xs rounded-md border border-neutral-700">
              Sign in with existing credentials
            </button>
          </div>
        </div>
      `;
      return;
    }

    await this.renderAdminShell();
    await this.refreshAdminStats();
    await this.loadAdminLocations();
    await this.loadAdminSlots();
    await this.loadAdminBookings();
  },

  async renderAdminShell() {
    const container = document.getElementById('adminPanelContainer');
    container.innerHTML = `
      <!-- KPI Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6" id="adminKpis">
        <div class="surface-card p-4">
          <span class="text-xs text-neutral-500 block">Total revenue</span>
          <h3 class="text-xl font-medium text-neutral-100 font-mono mt-1" id="kpiRevenue">₹0</h3>
        </div>
        <div class="surface-card p-4">
          <span class="text-xs text-neutral-500 block">Occupancy</span>
          <h3 class="text-xl font-medium text-neutral-100 font-mono mt-1" id="kpiOccupancy">0%</h3>
        </div>
        <div class="surface-card p-4">
          <span class="text-xs text-neutral-500 block">Total bays</span>
          <h3 class="text-xl font-medium text-neutral-100 font-mono mt-1" id="kpiTotalSlots">0</h3>
        </div>
        <div class="surface-card p-4">
          <span class="text-xs text-neutral-500 block">Available</span>
          <h3 class="text-xl font-medium text-emerald-400 font-mono mt-1" id="kpiAvailable">0</h3>
        </div>
        <div class="surface-card p-4">
          <span class="text-xs text-neutral-500 block">Occupied</span>
          <h3 class="text-xl font-medium text-rose-400 font-mono mt-1" id="kpiOccupied">0</h3>
        </div>
        <div class="surface-card p-4">
          <span class="text-xs text-neutral-500 block">Reservations</span>
          <h3 class="text-xl font-medium text-neutral-100 font-mono mt-1" id="kpiBookings">0</h3>
        </div>
      </div>

      <!-- Action & Subtab Bar -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5 p-2 rounded-xl bg-neutral-900 border border-neutral-800">
        <div class="flex items-center gap-1">
          <button onclick="AdminModule.switchAdminSubtab('adminSlotsTab')" id="btnTabSlots" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-800 text-neutral-100 border border-neutral-700">
            Bays inventory
          </button>
          <button onclick="AdminModule.switchAdminSubtab('adminLocationsTab')" id="btnTabLocations" class="px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-400 hover:text-neutral-200">
            Facilities
          </button>
          <button onclick="AdminModule.switchAdminSubtab('adminBookingsTab')" id="btnTabBookings" class="px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-400 hover:text-neutral-200">
            All reservations
          </button>
          <button onclick="AdminModule.switchAdminSubtab('adminSimulatorTab')" id="btnTabSimulator" class="px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-400 hover:text-neutral-200">
            IoT sensor console
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button onclick="AdminModule.openAddSlotModal()" class="px-3 py-1.5 bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-medium rounded-lg">
            Add bay
          </button>
          <button onclick="AdminModule.openAddLocationModal()" class="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium rounded-lg border border-neutral-700">
            Add facility
          </button>
        </div>
      </div>

      <!-- Subtab 1: Manage Slots -->
      <div id="adminSlotsTab" class="admin-subtab">
        <div class="surface-card overflow-hidden">
          <div class="px-5 py-4 border-b border-neutral-800/80 flex items-center justify-between">
            <h4 class="font-medium text-neutral-100 text-sm">Parking bays inventory</h4>
            <span class="text-xs text-neutral-500">Live hardware sensor status and bay override</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-neutral-300">
              <thead class="bg-neutral-900/80 text-neutral-400 font-medium border-b border-neutral-800">
                <tr>
                  <th class="p-3 font-medium">Bay</th>
                  <th class="p-3 font-medium">Facility</th>
                  <th class="p-3 font-medium">Floor</th>
                  <th class="p-3 font-medium">Type</th>
                  <th class="p-3 font-medium">Rate</th>
                  <th class="p-3 font-medium">Status</th>
                  <th class="p-3 font-medium">Sensor</th>
                  <th class="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody id="adminSlotsTableBody" class="divide-y divide-neutral-800/60 font-mono">
                <tr><td colspan="8" class="p-6 text-center text-neutral-500 font-sans">Loading bays...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Subtab 2: Manage Locations -->
      <div id="adminLocationsTab" class="admin-subtab hidden">
        <div class="surface-card overflow-hidden">
          <div class="px-5 py-4 border-b border-neutral-800/80 flex items-center justify-between">
            <h4 class="font-medium text-neutral-100 text-sm">Parking facilities</h4>
            <span class="text-xs text-neutral-500">Geographic coordinates mapped to OpenStreetMap</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-neutral-300">
              <thead class="bg-neutral-900/80 text-neutral-400 font-medium border-b border-neutral-800">
                <tr>
                  <th class="p-3 font-medium">Code</th>
                  <th class="p-3 font-medium">Name</th>
                  <th class="p-3 font-medium">Address & city</th>
                  <th class="p-3 font-medium">Coordinates</th>
                  <th class="p-3 font-medium">Capacity</th>
                  <th class="p-3 font-medium">Base rate</th>
                  <th class="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody id="adminLocationsTableBody" class="divide-y divide-neutral-800/60">
                <tr><td colspan="7" class="p-6 text-center text-neutral-500">Loading facilities...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Subtab 3: All Bookings -->
      <div id="adminBookingsTab" class="admin-subtab hidden">
        <div class="surface-card overflow-hidden">
          <div class="px-5 py-4 border-b border-neutral-800/80 flex items-center justify-between">
            <h4 class="font-medium text-neutral-100 text-sm">All driver reservations</h4>
            <span class="text-xs text-neutral-500">System registry across all facilities</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-neutral-300">
              <thead class="bg-neutral-900/80 text-neutral-400 font-medium border-b border-neutral-800">
                <tr>
                  <th class="p-3 font-medium">Permit ID</th>
                  <th class="p-3 font-medium">Driver</th>
                  <th class="p-3 font-medium">Vehicle</th>
                  <th class="p-3 font-medium">Bay & facility</th>
                  <th class="p-3 font-medium">Amount</th>
                  <th class="p-3 font-medium">Status</th>
                  <th class="p-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody id="adminBookingsTableBody" class="divide-y divide-neutral-800/60 font-mono">
                <tr><td colspan="7" class="p-6 text-center text-neutral-500 font-sans">Loading reservations...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Subtab 4: IoT Sensor Console -->
      <div id="adminSimulatorTab" class="admin-subtab hidden">
        <div class="surface-card p-6 max-w-xl mx-auto">
          <div class="mb-4">
            <h4 class="font-medium text-neutral-100 text-sm">IoT Ultrasonic Sensor Console</h4>
            <p class="text-xs text-neutral-500 mt-0.5">Simulate embedded ground sensor events in real time.</p>
          </div>

          <div class="space-y-4">
            <div>
              <label class="block text-xs font-medium text-neutral-400 mb-1">Target parking bay</label>
              <select id="sensorSlotSelect" class="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200">
                <option value="">Select bay...</option>
              </select>
            </div>

            <div class="grid grid-cols-2 gap-3 pt-1">
              <button onclick="AdminModule.triggerSensor('car_arrived')" class="p-3.5 rounded-lg bg-neutral-900 hover:bg-neutral-800/80 border border-neutral-800 text-left transition">
                <div class="font-medium text-xs text-rose-400">Vehicle arrived</div>
                <div class="text-[11px] text-neutral-500 mt-1">Obstruction detected -> Occupied</div>
              </button>

              <button onclick="AdminModule.triggerSensor('car_departed')" class="p-3.5 rounded-lg bg-neutral-900 hover:bg-neutral-800/80 border border-neutral-800 text-left transition">
                <div class="font-medium text-xs text-emerald-400">Vehicle departed</div>
                <div class="text-[11px] text-neutral-500 mt-1">Beam clear -> Available</div>
              </button>
            </div>

            <div id="sensorLog" class="p-3 bg-neutral-950 rounded-lg font-mono text-[11px] text-neutral-400 border border-neutral-800 h-28 overflow-y-auto">
              [Sensor daemon online. Ready for hardware event simulation.]
            </div>
          </div>
        </div>
      </div>
    `;
  },

  switchAdminSubtab(tabId) {
    document.querySelectorAll('.admin-subtab').forEach((el) => el.classList.add('hidden'));
    const target = document.getElementById(tabId);
    if (target) target.classList.remove('hidden');

    ['btnTabSlots', 'btnTabLocations', 'btnTabBookings', 'btnTabSimulator'].forEach((b) => {
      const btn = document.getElementById(b);
      if (btn) {
        btn.className = 'px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-400 hover:text-neutral-200';
      }
    });

    const activeMap = {
      adminSlotsTab: 'btnTabSlots',
      adminLocationsTab: 'btnTabLocations',
      adminBookingsTab: 'btnTabBookings',
      adminSimulatorTab: 'btnTabSimulator',
    };

    const activeBtn = document.getElementById(activeMap[tabId]);
    if (activeBtn) {
      activeBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-800 text-neutral-100 border border-neutral-700';
    }
  },

  async refreshAdminStats() {
    try {
      const response = await API.admin.getStats();
      if (!response.success || !response.stats) return;

      const s = response.stats;
      document.getElementById('kpiRevenue').innerText = `₹${s.totalRevenue}`;
      document.getElementById('kpiOccupancy').innerText = `${s.occupancyRate}%`;
      document.getElementById('kpiTotalSlots').innerText = s.totalSlots;
      document.getElementById('kpiAvailable').innerText = s.availableSlots;
      document.getElementById('kpiOccupied').innerText = s.occupiedSlots;
      document.getElementById('kpiBookings').innerText = s.totalBookings;
    } catch (error) {
      console.error('Error fetching admin stats:', error);
    }
  },

  async loadAdminSlots() {
    try {
      const response = await API.slots.getAll();
      if (!response.success || !response.data) return;

      this.allSlots = response.data;
      const tbody = document.getElementById('adminSlotsTableBody');
      const sensorSelect = document.getElementById('sensorSlotSelect');

      if (sensorSelect) {
        sensorSelect.innerHTML =
          '<option value="">Select bay...</option>' +
          this.allSlots
            .map(
              (s) =>
                `<option value="${s._id}">${s.slotNumber} - ${s.location?.name || 'Lot'} [Current: ${s.status}]</option>`
            )
            .join('');
      }

      if (!tbody) return;

      tbody.innerHTML = this.allSlots
        .map((s) => {
          return `
            <tr class="hover:bg-neutral-800/30">
              <td class="p-3 font-semibold text-neutral-200">${s.slotNumber}</td>
              <td class="p-3 text-xs text-neutral-400 font-sans">${s.location?.name || 'N/A'}</td>
              <td class="p-3 text-xs text-neutral-500 font-sans">${s.floor}</td>
              <td class="p-3 text-xs capitalize text-neutral-300 font-sans">${s.vehicleType}</td>
              <td class="p-3 text-xs text-neutral-200">₹${s.hourlyRate}</td>
              <td class="p-3 font-sans">
                <span class="status-indicator status-badge ${s.status}">
                  <span class="status-dot ${s.status}"></span>
                  ${s.status}
                </span>
              </td>
              <td class="p-3 text-xs font-mono">
                ${
                  s.sensorStatus === 'detected'
                    ? '<span class="text-rose-400">Detected</span>'
                    : '<span class="text-emerald-400">Empty</span>'
                }
              </td>
              <td class="p-3 text-right font-sans">
                <div class="flex items-center justify-end gap-1.5">
                  <button 
                    onclick="AdminModule.toggleSlot('${s._id}')" 
                    title="Toggle bay status"
                    class="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 rounded text-xs">
                    Toggle
                  </button>
                  <button 
                    onclick="AdminModule.deleteSlot('${s._id}')" 
                    title="Delete bay"
                    class="px-2 py-1 bg-neutral-900 hover:bg-rose-950 text-neutral-400 hover:text-rose-300 border border-neutral-800 rounded text-xs">
                    <i class="fas fa-trash-alt"></i>
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');
    } catch (error) {
      console.error('Failed to load slots in admin:', error);
    }
  },

  async loadAdminLocations() {
    try {
      const response = await API.locations.getAll();
      if (!response.success || !response.data) return;

      this.allLocations = response.data;
      const tbody = document.getElementById('adminLocationsTableBody');
      if (!tbody) return;

      tbody.innerHTML = this.allLocations
        .map((loc) => {
          return `
            <tr class="hover:bg-neutral-800/30">
              <td class="p-3 font-mono text-neutral-300">${loc.code}</td>
              <td class="p-3 font-medium text-neutral-100">${loc.name}</td>
              <td class="p-3 text-xs text-neutral-400">${loc.address}, ${loc.city}</td>
              <td class="p-3 text-xs font-mono text-neutral-500">${loc.coordinates.lat.toFixed(4)}, ${loc.coordinates.lng.toFixed(4)}</td>
              <td class="p-3 text-xs text-neutral-300 font-mono">${loc.availableSlots} / ${loc.totalSlots}</td>
              <td class="p-3 text-xs font-mono text-neutral-200">₹${loc.baseRate}</td>
              <td class="p-3 text-right">
                <button 
                  onclick="AdminModule.deleteLocation('${loc._id}')" 
                  class="px-2 py-1 bg-neutral-900 hover:bg-rose-950 text-neutral-400 hover:text-rose-300 border border-neutral-800 rounded text-xs">
                  Delete
                </button>
              </td>
            </tr>
          `;
        })
        .join('');
    } catch (error) {
      console.error('Failed to load locations in admin:', error);
    }
  },

  async loadAdminBookings() {
    try {
      const response = await API.bookings.getAllAdmin();
      if (!response.success || !response.data) return;

      const bookings = response.data;
      const tbody = document.getElementById('adminBookingsTableBody');
      if (!tbody) return;

      tbody.innerHTML = bookings
        .map((b) => {
          return `
            <tr class="hover:bg-neutral-800/30">
              <td class="p-3 font-mono text-neutral-300">${b.bookingCode}</td>
              <td class="p-3 text-xs font-sans text-neutral-200">
                ${b.driverName}
                <span class="block text-neutral-500 text-[11px] font-mono">${b.driverPhone}</span>
              </td>
              <td class="p-3 font-mono text-neutral-200">${b.vehicleNumber}</td>
              <td class="p-3 text-xs font-sans text-neutral-300">
                Bay ${b.slot?.slotNumber || 'N/A'}
                <span class="block text-neutral-500 text-[11px]">${b.location?.name || ''}</span>
              </td>
              <td class="p-3 text-xs font-mono text-neutral-200">₹${b.totalAmount}</td>
              <td class="p-3 font-sans">
                <span class="status-indicator status-badge ${b.status}">
                  <span class="status-dot ${b.status}"></span>
                  ${b.status}
                </span>
              </td>
              <td class="p-3 text-right font-sans">
                ${
                  b.status === 'confirmed' || b.status === 'checked_in'
                    ? `<button 
                        onclick="BookingsModule.cancelBooking('${b._id}')" 
                        class="px-2 py-1 bg-neutral-900 hover:bg-rose-950 text-neutral-400 hover:text-rose-300 border border-neutral-800 rounded text-xs">
                        Cancel
                      </button>`
                    : '<span class="text-xs text-neutral-600">—</span>'
                }
              </td>
            </tr>
          `;
        })
        .join('');
    } catch (error) {
      console.error('Failed to load bookings in admin:', error);
    }
  },

  async toggleSlot(slotId) {
    try {
      const response = await API.slots.toggleStatus(slotId);
      if (response.success) {
        App.showToast(`Bay status toggled to: ${response.data.status}`, 'info');
        this.loadAdminSlots();
        this.refreshAdminStats();
      }
    } catch (error) {
      App.showToast(error.message || 'Failed to toggle slot', 'danger');
    }
  },

  async deleteSlot(slotId) {
    if (!confirm('Delete this parking slot?')) return;
    try {
      const response = await API.slots.delete(slotId);
      if (response.success) {
        App.showToast('Bay removed.', 'success');
        this.loadAdminSlots();
        this.refreshAdminStats();
      }
    } catch (error) {
      App.showToast(error.message || 'Failed to delete slot', 'danger');
    }
  },

  async deleteLocation(locId) {
    if (!confirm('Delete this facility and all its bays?')) return;
    try {
      const response = await API.locations.delete(locId);
      if (response.success) {
        App.showToast('Facility removed.', 'success');
        this.loadAdminLocations();
        this.loadAdminSlots();
        this.refreshAdminStats();
        MapModule.loadLocationsOnMap();
      }
    } catch (error) {
      App.showToast(error.message || 'Failed to delete location', 'danger');
    }
  },

  openAddSlotModal() {
    const select = document.getElementById('newSlotLocation');
    if (select) {
      select.innerHTML = this.allLocations
        .map((loc) => `<option value="${loc._id}">${loc.name} (${loc.code})</option>`)
        .join('');
    }
    const modal = new bootstrap.Modal(document.getElementById('addSlotModal'));
    modal.show();
  },

  async handleAddSlot(e) {
    e.preventDefault();
    try {
      const payload = {
        slotNumber: document.getElementById('newSlotNumber').value.trim().toUpperCase(),
        location: document.getElementById('newSlotLocation').value,
        floor: document.getElementById('newSlotFloor').value.trim() || 'Ground Level',
        vehicleType: document.getElementById('newSlotType').value,
        hourlyRate: Number(document.getElementById('newSlotRate').value) || 40,
        hasCharging: document.getElementById('newSlotCharging').checked,
        isAccessible: document.getElementById('newSlotAccessible').checked,
      };

      const response = await API.slots.create(payload);
      if (response.success) {
        App.showToast('Parking bay created.', 'success');
        bootstrap.Modal.getInstance(document.getElementById('addSlotModal')).hide();
        document.getElementById('addSlotForm').reset();
        this.loadAdminSlots();
        this.refreshAdminStats();
      }
    } catch (error) {
      App.showToast(error.message || 'Failed to create slot', 'danger');
    }
  },

  openAddLocationModal() {
    const modal = new bootstrap.Modal(document.getElementById('addLocationModal'));
    modal.show();
  },

  async handleAddLocation(e) {
    e.preventDefault();
    try {
      const payload = {
        name: document.getElementById('newLocName').value.trim(),
        code: document.getElementById('newLocCode').value.trim().toUpperCase(),
        address: document.getElementById('newLocAddress').value.trim(),
        city: document.getElementById('newLocCity').value.trim(),
        coordinates: {
          lat: Number(document.getElementById('newLocLat').value),
          lng: Number(document.getElementById('newLocLng').value),
        },
        baseRate: Number(document.getElementById('newLocRate').value) || 40,
        operatingHours: document.getElementById('newLocHours').value.trim() || '24/7',
        description: document.getElementById('newLocDesc').value.trim(),
      };

      const response = await API.locations.create(payload);
      if (response.success) {
        App.showToast('Facility registered.', 'success');
        bootstrap.Modal.getInstance(document.getElementById('addLocationModal')).hide();
        document.getElementById('addLocationForm').reset();
        this.loadAdminLocations();
        this.refreshAdminStats();
        MapModule.loadLocationsOnMap();
        SlotsModule.loadLocationDropdown();
      }
    } catch (error) {
      App.showToast(error.message || 'Failed to create location', 'danger');
    }
  },

  async triggerSensor(event) {
    const slotId = document.getElementById('sensorSlotSelect').value;
    if (!slotId) {
      App.showToast('Please select a target bay first.', 'warning');
      return;
    }

    try {
      const response = await API.admin.simulateSensor(slotId, event);
      if (response.success) {
        const log = document.getElementById('sensorLog');
        const timestamp = new Date().toLocaleTimeString();
        log.innerHTML = `[${timestamp}] SENSOR: ${event} -> Bay ${response.data.slotNumber} is ${response.data.status}<br/>` + log.innerHTML;
        App.showToast(`Sensor event: ${event}`, 'success');
        this.loadAdminSlots();
        this.refreshAdminStats();
        if (SlotsModule.currentLocationId) {
          SlotsModule.loadSlotsForLocation(SlotsModule.currentLocationId);
        }
      }
    } catch (error) {
      App.showToast(error.message || 'Sensor trigger failed', 'danger');
    }
  },
};

window.AdminModule = AdminModule;
