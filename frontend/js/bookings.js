/**
 * Bookings Module - Unslopped Design
 * Reservation handling, pricing calculation, ticket pass generation, and permit lifecycle
 */

const BookingsModule = {
  currentSlot: null,
  myBookings: [],

  init() {
    this.setupModalListeners();
  },

  setupModalListeners() {
    const durationInput = document.getElementById('bookingDuration');
    if (durationInput) {
      durationInput.addEventListener('input', () => this.updateCostCalculation());
    }

    const form = document.getElementById('bookingForm');
    if (form) {
      form.addEventListener('submit', (e) => this.handleBookingSubmit(e));
    }
  },

  async openBookingModal(slotId) {
    if (!API.getToken()) {
      App.showToast('Please sign in to reserve a parking bay.', 'warning');
      App.openAuthModal('login');
      return;
    }

    try {
      const response = await API.slots.getById(slotId);
      if (!response.success || !response.data) {
        App.showToast('Failed to retrieve slot details.', 'danger');
        return;
      }

      this.currentSlot = response.data;
      const user = API.getCurrentUser() || {};

      document.getElementById('bookingSlotId').value = this.currentSlot._id;
      document.getElementById('modalSlotNumber').innerText = this.currentSlot.slotNumber;
      document.getElementById('modalLocationName').innerText = this.currentSlot.location.name;
      document.getElementById('modalFloor').innerText = this.currentSlot.floor;
      document.getElementById('modalVehicleType').innerText = this.currentSlot.vehicleType.toUpperCase();
      document.getElementById('modalHourlyRate').innerText = `₹${this.currentSlot.hourlyRate}`;

      document.getElementById('driverName').value = user.name || '';
      document.getElementById('driverPhone').value = user.phone || '9876543210';
      document.getElementById('vehicleNumber').value = '';
      document.getElementById('bookingDuration').value = 2;

      const now = new Date();
      now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      document.getElementById('bookingStartTime').value = now.toISOString().slice(0, 16);

      this.updateCostCalculation();

      const modal = new bootstrap.Modal(document.getElementById('bookingModal'));
      modal.show();
    } catch (error) {
      console.error('Error opening booking modal:', error);
      App.showToast(error.message || 'Error opening booking form', 'danger');
    }
  },

  updateCostCalculation() {
    if (!this.currentSlot) return;

    const hours = Number(document.getElementById('bookingDuration').value) || 1;
    const rate = this.currentSlot.hourlyRate || 40;
    const total = hours * rate;

    document.getElementById('calcDuration').innerText = `${hours} hr${hours > 1 ? 's' : ''}`;
    document.getElementById('calcRate').innerText = `₹${rate}/hr`;
    document.getElementById('calcTotal').innerText = `₹${total}`;
  },

  async handleBookingSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById('btnConfirmBooking');
    btn.disabled = true;
    btn.innerHTML = `<i class="fas fa-circle-notch fa-spin mr-1"></i> Processing...`;

    try {
      const payload = {
        slotId: document.getElementById('bookingSlotId').value,
        driverName: document.getElementById('driverName').value.trim(),
        driverPhone: document.getElementById('driverPhone').value.trim(),
        vehicleNumber: document.getElementById('vehicleNumber').value.trim().toUpperCase(),
        startTime: document.getElementById('bookingStartTime').value,
        durationHours: Number(document.getElementById('bookingDuration').value),
        paymentMethod: document.getElementById('paymentMethod').value,
      };

      const response = await API.bookings.create(payload);

      if (response.success) {
        const bookingModalEl = document.getElementById('bookingModal');
        const modalInstance = bootstrap.Modal.getInstance(bookingModalEl);
        if (modalInstance) modalInstance.hide();

        App.showToast('Reservation confirmed.', 'success');

        this.showTicketModal(response.data);

        if (SlotsModule.currentLocationId) {
          SlotsModule.loadSlotsForLocation(SlotsModule.currentLocationId);
        }
        MapModule.loadLocationsOnMap();
      }
    } catch (error) {
      console.error('Booking submission failed:', error);
      App.showToast(error.message || 'Failed to complete booking. Please try again.', 'danger');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `Confirm reservation`;
    }
  },

  showTicketModal(booking) {
    document.getElementById('ticketBookingCode').innerText = booking.bookingCode;
    document.getElementById('ticketSlotNumber').innerText = booking.slot?.slotNumber || 'N/A';
    document.getElementById('ticketLocation').innerText = booking.location?.name || 'N/A';
    document.getElementById('ticketAddress').innerText = booking.location?.address || '';
    document.getElementById('ticketDriver').innerText = booking.driverName;
    document.getElementById('ticketVehicle').innerText = booking.vehicleNumber;
    document.getElementById('ticketDuration').innerText = `${booking.durationHours} hours`;
    document.getElementById('ticketAmount').innerText = `₹${booking.totalAmount}`;
    document.getElementById('ticketStatus').innerText = booking.status.toUpperCase();

    const start = new Date(booking.startTime).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const end = new Date(booking.endTime).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    document.getElementById('ticketTimes').innerText = `${start} → ${end}`;

    const qrContainer = document.getElementById('ticketQrContainer');
    qrContainer.innerHTML = `
      <div class="p-3 bg-white border border-neutral-300 rounded-lg inline-block">
        <img 
          src="https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(
            booking.bookingCode + '|' + booking.vehicleNumber
          )}" 
          alt="Gate QR" 
          class="w-32 h-32 mx-auto"
          onerror="this.src='https://dummyimage.com/130x130/000/fff&text=${booking.bookingCode}'"
        />
        <p class="text-[11px] text-neutral-800 font-mono text-center font-medium mt-1.5 tracking-wider">${booking.bookingCode}</p>
      </div>
    `;

    const ticketModal = new bootstrap.Modal(document.getElementById('bookingTicketModal'));
    ticketModal.show();
  },

  async loadMyBookings() {
    const listContainer = document.getElementById('myBookingsList');
    if (!listContainer) return;

    if (!API.getToken()) {
      listContainer.innerHTML = `
        <div class="p-10 text-center surface-card max-w-md mx-auto">
          <h4 class="text-base font-medium text-neutral-200">Sign in required</h4>
          <p class="text-xs text-neutral-500 mt-1 mb-4">Please log in to view and manage your parking permits.</p>
          <button onclick="App.openAuthModal('login')" class="px-4 py-2 bg-neutral-100 hover:bg-white text-neutral-950 rounded-md text-xs font-medium">
            Sign in
          </button>
        </div>
      `;
      return;
    }

    listContainer.innerHTML = `
      <div class="py-16 text-center text-neutral-500">
        <i class="fas fa-circle-notch fa-spin text-xl mb-2 text-neutral-400"></i>
        <p class="text-xs">Loading reservations...</p>
      </div>
    `;

    try {
      const response = await API.bookings.getMy();
      if (!response.success || !response.data) {
        throw new Error('Failed to load bookings');
      }

      this.myBookings = response.data;

      if (this.myBookings.length === 0) {
        listContainer.innerHTML = `
          <div class="p-12 text-center surface-card max-w-md mx-auto">
            <h4 class="text-sm font-medium text-neutral-300">No active permits</h4>
            <p class="text-xs text-neutral-500 mt-1 mb-4">You have not reserved any parking bays yet.</p>
            <button onclick="App.switchTab('slotsTab')" class="px-4 py-2 bg-neutral-100 hover:bg-white text-neutral-950 rounded-md text-xs font-medium">
              Browse available bays
            </button>
          </div>
        `;
        return;
      }

      listContainer.innerHTML = this.myBookings
        .map((b) => this.renderBookingCard(b))
        .join('');
    } catch (error) {
      console.error('Error fetching my bookings:', error);
      listContainer.innerHTML = `
        <div class="p-8 text-center text-rose-400 surface-card">
          <p class="text-xs font-medium">${error.message || 'Failed to load bookings'}</p>
        </div>
      `;
    }
  },

  renderBookingCard(booking) {
    const statusBadges = {
      confirmed: 'bg-blue-950/40 text-blue-300 border-blue-900',
      checked_in: 'bg-emerald-950/40 text-emerald-300 border-emerald-900',
      completed: 'bg-neutral-800 text-neutral-400 border-neutral-700',
      cancelled: 'bg-rose-950/40 text-rose-300 border-rose-900',
    };

    const startFormatted = new Date(booking.startTime).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const endFormatted = new Date(booking.endTime).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const isConfirmed = booking.status === 'confirmed';
    const isCheckedIn = booking.status === 'checked_in';
    const canCancel = isConfirmed;

    return `
      <div class="surface-card p-5 mb-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800/80 pb-3.5 mb-3.5">
          <div class="flex items-center gap-3">
            <span class="px-2.5 py-1 bg-neutral-900 border border-neutral-800 text-neutral-200 font-mono text-xs font-medium rounded">
              ${booking.bookingCode}
            </span>
            <span class="px-2 py-0.5 rounded text-[11px] font-medium border capitalize ${statusBadges[booking.status] || 'bg-neutral-800 text-neutral-400'}">
              ${booking.status.replace('_', ' ')}
            </span>
          </div>

          <div class="text-right">
            <span class="text-xs text-neutral-500 font-normal">Amount</span>
            <span class="text-base font-medium text-neutral-100 font-mono ml-2">₹${booking.totalAmount}</span>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs mb-4">
          <div>
            <span class="text-neutral-500 block">Facility & bay</span>
            <h5 class="font-medium text-neutral-100 mt-0.5">${booking.location?.name || 'Parking Facility'}</h5>
            <p class="text-neutral-400 font-mono mt-0.5">Bay: ${booking.slot?.slotNumber || 'N/A'} <span class="font-sans text-neutral-500">(${booking.slot?.floor || 'Ground'})</span></p>
          </div>

          <div>
            <span class="text-neutral-500 block">Vehicle</span>
            <p class="font-mono font-medium text-neutral-200 mt-0.5">${booking.vehicleNumber}</p>
            <p class="text-neutral-400 mt-0.5">${booking.driverName}</p>
          </div>

          <div>
            <span class="text-neutral-500 block">Schedule</span>
            <p class="text-neutral-300 mt-0.5 font-mono">${startFormatted}</p>
            <p class="text-neutral-500 font-mono">${endFormatted} (${booking.durationHours} hrs)</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-neutral-800/80">
          <button 
            onclick="BookingsModule.viewExistingTicket('${booking._id}')" 
            class="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded text-xs font-medium border border-neutral-700 flex items-center gap-1.5">
            <i class="fas fa-qrcode text-neutral-400"></i> Permit pass
          </button>

          ${
            isConfirmed
              ? `<button 
                  onclick="BookingsModule.updateStatus('${booking._id}', 'checked_in')" 
                  class="px-3 py-1.5 bg-neutral-100 hover:bg-white text-neutral-950 rounded text-xs font-medium flex items-center gap-1.5">
                  Gate check-in
                </button>`
              : ''
          }

          ${
            isCheckedIn
              ? `<button 
                  onclick="BookingsModule.updateStatus('${booking._id}', 'completed')" 
                  class="px-3 py-1.5 bg-neutral-100 hover:bg-white text-neutral-950 rounded text-xs font-medium flex items-center gap-1.5">
                  Exit & checkout
                </button>`
              : ''
          }

          ${
            canCancel
              ? `<button 
                  onclick="BookingsModule.cancelBooking('${booking._id}')" 
                  class="px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-900/80 rounded text-xs font-medium">
                  Cancel
                </button>`
              : ''
          }
        </div>
      </div>
    `;
  },

  async viewExistingTicket(bookingId) {
    try {
      const response = await API.bookings.getById(bookingId);
      if (response.success && response.data) {
        this.showTicketModal(response.data);
      }
    } catch (error) {
      App.showToast(error.message || 'Failed to fetch ticket', 'danger');
    }
  },

  async updateStatus(bookingId, status) {
    try {
      const response = await API.bookings.updateStatus(bookingId, status);
      if (response.success) {
        App.showToast(response.message || 'Status updated.', 'success');
        this.loadMyBookings();
        if (SlotsModule.currentLocationId) {
          SlotsModule.loadSlotsForLocation(SlotsModule.currentLocationId);
        }
      }
    } catch (error) {
      App.showToast(error.message || 'Failed to update status', 'danger');
    }
  },

  async cancelBooking(bookingId) {
    if (!confirm('Cancel this parking reservation? The bay will be released for other drivers.')) {
      return;
    }

    try {
      const response = await API.bookings.cancel(bookingId, 'Driver requested cancellation');
      if (response.success) {
        App.showToast('Reservation cancelled and bay released.', 'info');
        this.loadMyBookings();
        if (SlotsModule.currentLocationId) {
          SlotsModule.loadSlotsForLocation(SlotsModule.currentLocationId);
        }
        MapModule.loadLocationsOnMap();
      }
    } catch (error) {
      App.showToast(error.message || 'Failed to cancel booking', 'danger');
    }
  },
};

window.BookingsModule = BookingsModule;
