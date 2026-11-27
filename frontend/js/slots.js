/**
 * Slots Module - Unslopped Design
 * Manages Bay Listing, Filter Controls, Real-Time Availability & Architectural Grid
 */

const SlotsModule = {
  currentLocationId: null,
  locationsList: [],
  allSlots: [],

  async init() {
    await this.loadLocationDropdown();
    this.setupEventListeners();
  },

  setupEventListeners() {
    const locSelect = document.getElementById('slotLocationFilter');
    if (locSelect) {
      locSelect.addEventListener('change', (e) => {
        this.currentLocationId = e.target.value;
        this.loadSlotsForLocation(this.currentLocationId);
      });
    }

    const typeFilter = document.getElementById('slotVehicleTypeFilter');
    const statusFilter = document.getElementById('slotStatusFilter');
    const floorFilter = document.getElementById('slotFloorFilter');

    [typeFilter, statusFilter, floorFilter].forEach((el) => {
      if (el) {
        el.addEventListener('change', () => this.filterAndRenderSlots());
      }
    });
  },

  async loadLocationDropdown() {
    try {
      const response = await API.locations.getAll();
      if (!response.success || !response.data) return;

      this.locationsList = response.data;
      const select = document.getElementById('slotLocationFilter');
      if (!select) return;

      select.innerHTML = this.locationsList
        .map(
          (loc) =>
            `<option value="${loc._id}">${loc.name} (${loc.availableSlots} free of ${loc.totalSlots})</option>`
        )
        .join('');

      if (this.locationsList.length > 0) {
        if (!this.currentLocationId) {
          this.currentLocationId = this.locationsList[0]._id;
        }
        select.value = this.currentLocationId;
        await this.loadSlotsForLocation(this.currentLocationId);
      }
    } catch (error) {
      console.error('Failed to load locations dropdown:', error);
    }
  },

  async loadSlotsForLocation(locationId) {
    if (!locationId) return;
    this.currentLocationId = locationId;

    const grid = document.getElementById('slotsGrid');
    if (grid) {
      grid.innerHTML = `
        <div class="col-span-full py-16 text-center text-neutral-400">
          <i class="fas fa-circle-notch fa-spin text-xl mb-3 text-neutral-500"></i>
          <p class="text-sm">Loading parking bays...</p>
        </div>
      `;
    }

    try {
      const [locResponse, slotsResponse] = await Promise.all([
        API.locations.getById(locationId),
        API.slots.getAll({ location: locationId }),
      ]);

      if (locResponse.success) {
        this.renderLocationInfo(locResponse.data);
      }

      if (slotsResponse.success) {
        this.allSlots = slotsResponse.data;
        this.updateFloorFilterOptions();
        this.filterAndRenderSlots();
      }
    } catch (error) {
      console.error('Error fetching slots:', error);
      if (grid) {
        grid.innerHTML = `
          <div class="col-span-full py-12 text-center text-rose-400">
            <p class="text-sm font-medium">Unable to load parking bays. Please refresh.</p>
          </div>
        `;
      }
    }
  },

  renderLocationInfo(loc) {
    const banner = document.getElementById('locationInfoBanner');
    if (!banner) return;

    banner.innerHTML = `
      <div class="surface-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div class="flex items-center gap-2.5">
            <h3 class="text-lg font-semibold text-neutral-100">${loc.name}</h3>
            <span class="px-2 py-0.5 rounded text-xs font-mono text-neutral-400 bg-neutral-800/80 border border-neutral-700/60">
              ${loc.code}
            </span>
          </div>
          <p class="text-xs text-neutral-400 mt-1">
            <i class="fas fa-location-dot text-neutral-500 mr-1.5"></i>${loc.address}, ${loc.city}
            <span class="mx-2 text-neutral-600">/</span>
            <i class="fas fa-clock text-neutral-500 mr-1.5"></i>${loc.operatingHours || '24/7'}
          </p>
          <div class="flex flex-wrap gap-1.5 mt-3">
            ${(loc.amenities || [])
              .map(
                (a) =>
                  `<span class="text-[11px] px-2 py-0.5 bg-neutral-900 text-neutral-300 rounded border border-neutral-800">${a}</span>`
              )
              .join('')}
          </div>
        </div>

        <div class="flex items-center gap-6 bg-neutral-900/90 px-5 py-3.5 rounded-xl border border-neutral-800">
          <div class="text-left">
            <span class="text-[11px] text-neutral-500 block">Available</span>
            <span class="text-2xl font-semibold text-emerald-400 font-mono">${loc.availableSlots || 0}</span>
          </div>
          <div class="h-8 w-px bg-neutral-800"></div>
          <div class="text-left">
            <span class="text-[11px] text-neutral-500 block">Occupied</span>
            <span class="text-2xl font-semibold text-rose-400 font-mono">${loc.occupiedSlots || 0}</span>
          </div>
          <div class="h-8 w-px bg-neutral-800"></div>
          <div class="text-left">
            <span class="text-[11px] text-neutral-500 block">Hourly rate</span>
            <span class="text-2xl font-semibold text-neutral-100 font-mono">₹${loc.baseRate}</span>
          </div>
        </div>
      </div>
    `;
  },

  updateFloorFilterOptions() {
    const floorSelect = document.getElementById('slotFloorFilter');
    if (!floorSelect) return;

    const floors = Array.from(new Set(this.allSlots.map((s) => s.floor))).sort();
    const currentVal = floorSelect.value;

    floorSelect.innerHTML =
      '<option value="">All floors</option>' +
      floors.map((f) => `<option value="${f}">${f}</option>`).join('');

    if (floors.includes(currentVal)) {
      floorSelect.value = currentVal;
    }
  },

  filterAndRenderSlots() {
    const typeFilter = document.getElementById('slotVehicleTypeFilter')?.value || '';
    const statusFilter = document.getElementById('slotStatusFilter')?.value || '';
    const floorFilter = document.getElementById('slotFloorFilter')?.value || '';

    let filtered = [...this.allSlots];

    if (typeFilter) {
      filtered = filtered.filter((s) => s.vehicleType === typeFilter);
    }
    if (statusFilter) {
      filtered = filtered.filter((s) => s.status === statusFilter);
    }
    if (floorFilter) {
      filtered = filtered.filter((s) => s.floor === floorFilter);
    }

    const grid = document.getElementById('slotsGrid');
    if (!grid) return;

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full py-16 text-center text-neutral-500">
          <p class="text-sm font-medium text-neutral-300">No bays matching current filters</p>
          <p class="text-xs text-neutral-500 mt-1">Try resetting the vehicle type or status filter.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map((slot) => this.renderSlotCard(slot)).join('');
  },

  renderSlotCard(slot) {
    const vehicleIcon = {
      car: 'fa-car',
      bike: 'fa-motorcycle',
      suv: 'fa-truck-pickup',
      ev: 'fa-bolt',
      accessible: 'fa-wheelchair',
    }[slot.vehicleType] || 'fa-car';

    const statusLabels = {
      available: 'Available',
      reserved: 'Reserved',
      occupied: 'Occupied',
      maintenance: 'Maintenance',
    };

    const isAvailable = slot.status === 'available';
    const clickAttr = isAvailable
      ? `onclick="BookingsModule.openBookingModal('${slot._id}')"`
      : '';

    return `
      <div 
        ${clickAttr}
        class="parking-slot-card status-${slot.status}"
        title="${isAvailable ? 'Click to reserve this bay' : `Bay is currently ${slot.status}`}"
      >
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-7 h-7 rounded bg-neutral-900 border border-neutral-800 flex items-center justify-center text-xs text-neutral-400">
              <i class="fas ${vehicleIcon}"></i>
            </div>
            <div>
              <h4 class="text-sm font-medium text-neutral-100 font-mono tracking-tight">${slot.slotNumber}</h4>
              <span class="text-[11px] text-neutral-500 block leading-tight">${slot.floor}</span>
            </div>
          </div>

          <span class="status-indicator status-badge ${slot.status}">
            <span class="status-dot ${slot.status}"></span>
            ${statusLabels[slot.status] || slot.status}
          </span>
        </div>

        <div class="my-2 flex flex-wrap gap-1.5 items-center">
          ${
            slot.hasCharging
              ? `<span class="text-[11px] px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-neutral-800"><i class="fas fa-bolt text-amber-400 mr-1"></i>EV</span>`
              : ''
          }
          ${
            slot.isAccessible
              ? `<span class="text-[11px] px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-neutral-800"><i class="fas fa-wheelchair text-blue-400 mr-1"></i>Priority</span>`
              : ''
          }
          <span class="text-[11px] px-2 py-0.5 rounded bg-neutral-900 text-neutral-400 border border-neutral-800 capitalize">
            ${slot.vehicleType}
          </span>
        </div>

        <div class="pt-2.5 border-t border-neutral-800/80 flex items-center justify-between mt-auto">
          <div>
            <span class="text-xs font-mono font-medium text-neutral-200">₹${slot.hourlyRate}<span class="text-[11px] text-neutral-500 font-sans">/hr</span></span>
          </div>

          ${
            isAvailable
              ? `<button class="px-2.5 py-1 rounded text-xs font-medium bg-neutral-100 text-neutral-950 hover:bg-white active:scale-95 transition-all">
                  Reserve
                </button>`
              : `<span class="text-xs text-neutral-500">
                  <i class="fas fa-lock text-[10px] mr-1"></i>Locked
                </span>`
          }
        </div>
      </div>
    `;
  },

  selectLocationAndNavigate(locationId) {
    this.currentLocationId = locationId;
    App.switchTab('slotsTab');
    const select = document.getElementById('slotLocationFilter');
    if (select) {
      select.value = locationId;
    }
    this.loadSlotsForLocation(locationId);
  },
};

window.SlotsModule = SlotsModule;
