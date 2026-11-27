/**
 * REST API Interactive Tester - Unslopped Design
 * Clean technical demonstration of GET, POST, PUT, DELETE for WTMP course evaluation
 */

const ApiTesterModule = {
  endpoints: [
    {
      id: 'get-locations',
      method: 'GET',
      path: '/api/locations',
      title: 'Parking facilities & real-time capacity',
      auth: false,
      description: 'Returns all facilities with aggregated live bay availability counts.',
      handler: () => API.request('/locations', { method: 'GET' }),
    },
    {
      id: 'get-slots',
      method: 'GET',
      path: '/api/slots',
      title: 'Parking bays inventory query',
      auth: false,
      description: 'Queries bays by floor, vehicle type, and real-time status.',
      handler: () => API.request('/slots', { method: 'GET' }),
    },
    {
      id: 'post-login',
      method: 'POST',
      path: '/api/auth/login',
      title: 'JWT authentication (bcryptjs verify)',
      auth: false,
      description: 'Compares salted password and returns signed JWT Bearer token.',
      handler: () =>
        API.request('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: 'admin@smartparking.com',
            password: 'admin123',
          }),
        }),
    },
    {
      id: 'get-my-bookings',
      method: 'GET',
      path: '/api/bookings/my',
      title: 'Driver permits (JWT authorized)',
      auth: true,
      description: 'Decodes JWT token in Authorization header and returns user permits.',
      handler: () => API.request('/bookings/my', { method: 'GET' }),
    },
    {
      id: 'get-admin-stats',
      method: 'GET',
      path: '/api/admin/stats',
      title: 'Admin analytics (Role guard)',
      auth: true,
      description: 'Verifies administrator role and returns revenue and occupancy rates.',
      handler: () => API.request('/admin/stats', { method: 'GET' }),
    },
    {
      id: 'put-toggle-slot',
      method: 'PUT',
      path: '/api/slots/:id/toggle',
      title: 'Update bay state / sensor (PUT)',
      auth: true,
      description: 'Toggles bay between available and occupied.',
      handler: async () => {
        const slotsRes = await API.slots.getAll();
        if (!slotsRes.data || slotsRes.data.length === 0) throw new Error('No slots available to update');
        const target = slotsRes.data[0];
        return await API.request(`/slots/${target._id}/toggle`, { method: 'PUT' });
      },
    },
    {
      id: 'post-booking',
      method: 'POST',
      path: '/api/bookings',
      title: 'Create bay reservation (POST)',
      auth: true,
      description: 'Reserves an available bay and issues digital ticket permit.',
      handler: async () => {
        const slotsRes = await API.slots.getAll({ status: 'available' });
        if (!slotsRes.data || slotsRes.data.length === 0) throw new Error('No available slots right now to book');
        const slot = slotsRes.data[0];
        return await API.request('/bookings', {
          method: 'POST',
          body: JSON.stringify({
            slotId: slot._id,
            driverName: 'WTMP Evaluator Demo',
            driverPhone: '9876543210',
            vehicleNumber: 'AP 29 WT 2026',
            vehicleType: slot.vehicleType,
            durationHours: 2,
            paymentMethod: 'UPI',
          }),
        });
      },
    },
    {
      id: 'delete-booking',
      method: 'DELETE',
      path: '/api/bookings/:id',
      title: 'Cancel reservation & release bay (DELETE)',
      auth: true,
      description: 'Cancels active booking and restores bay state back to available.',
      handler: async () => {
        const myBookings = await API.bookings.getMy();
        const active = myBookings.data?.find((b) => b.status === 'confirmed');
        if (!active) throw new Error('No active confirmed booking found to cancel. Book a slot first.');
        return await API.request(`/bookings/${active._id}`, { method: 'DELETE' });
      },
    },
  ],

  init() {
    this.renderTesterUI();
  },

  renderTesterUI() {
    const container = document.getElementById('apiTesterContainer');
    if (!container) return;

    container.innerHTML = `
      <div class="surface-card p-6 mb-6">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800 pb-5 mb-5">
          <div>
            <div class="flex items-center gap-2 mb-1.5">
              <span class="px-2 py-0.5 rounded text-[11px] font-mono text-neutral-400 bg-neutral-900 border border-neutral-800">
                REST API v1
              </span>
              <span class="px-2 py-0.5 rounded text-[11px] font-mono text-neutral-400 bg-neutral-900 border border-neutral-800">
                4 HTTP methods
              </span>
            </div>
            <h3 class="text-base font-semibold text-neutral-100">REST API interactive tester</h3>
            <p class="text-xs text-neutral-400 mt-0.5">
              Live HTTP endpoint execution against the Node.js Express backend.
            </p>
          </div>

          <div class="flex items-center gap-2">
            <button onclick="ApiTesterModule.runAllTests()" class="px-3.5 py-1.5 bg-neutral-100 hover:bg-white text-neutral-950 font-medium text-xs rounded-md transition">
              Run all tests
            </button>
            <button onclick="App.reseedDemoData()" class="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-medium text-xs rounded-md border border-neutral-800">
              Reset database
            </button>
          </div>
        </div>

        <div class="space-y-3">
          ${this.endpoints.map((ep) => this.renderEndpointCard(ep)).join('')}
        </div>
      </div>
    `;
  },

  renderEndpointCard(ep) {
    const methodColors = {
      GET: 'text-emerald-400 border-emerald-900/60 bg-emerald-950/20',
      POST: 'text-blue-400 border-blue-900/60 bg-blue-950/20',
      PUT: 'text-amber-400 border-amber-900/60 bg-amber-950/20',
      DELETE: 'text-rose-400 border-rose-900/60 bg-rose-950/20',
    }[ep.method];

    return `
      <div class="p-4 rounded-lg bg-neutral-900/60 border border-neutral-800/80">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start sm:items-center gap-3">
            <span class="w-16 text-center py-1 rounded text-xs font-mono font-semibold border ${methodColors}">
              ${ep.method}
            </span>
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono text-xs font-medium text-neutral-200">${ep.path}</span>
                ${
                  ep.auth
                    ? `<span class="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 border border-neutral-700 text-neutral-400 font-mono">JWT</span>`
                    : ''
                }
              </div>
              <p class="text-xs text-neutral-400 mt-0.5">${ep.title} — ${ep.description}</p>
            </div>
          </div>

          <button 
            id="btnTest-${ep.id}" 
            onclick="ApiTesterModule.runSingleTest('${ep.id}')"
            class="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded text-xs font-medium transition border border-neutral-700 whitespace-nowrap">
            Send request
          </button>
        </div>

        <div id="output-${ep.id}" class="mt-3 hidden">
          <div class="flex items-center justify-between text-xs text-neutral-400 bg-neutral-950 px-3 py-1.5 rounded-t border-x border-t border-neutral-800 font-mono">
            <span id="status-${ep.id}">Status: ...</span>
            <span id="time-${ep.id}" class="text-neutral-500">... ms</span>
          </div>
          <pre id="pre-${ep.id}" class="p-3 bg-neutral-950 text-neutral-300 font-mono text-[11px] rounded-b border border-neutral-800 max-h-48 overflow-y-auto leading-relaxed"></pre>
        </div>
      </div>
    `;
  },

  async runSingleTest(id) {
    const ep = this.endpoints.find((e) => e.id === id);
    if (!ep) return;

    const btn = document.getElementById(`btnTest-${id}`);
    const out = document.getElementById(`output-${id}`);
    const statusEl = document.getElementById(`status-${id}`);
    const timeEl = document.getElementById(`time-${id}`);
    const pre = document.getElementById(`pre-${id}`);

    btn.disabled = true;
    btn.innerHTML = `<i class="fas fa-circle-notch fa-spin"></i>`;
    out.classList.remove('hidden');
    statusEl.innerHTML = `<span class="text-neutral-400">Requesting...</span>`;
    pre.innerText = 'Connecting to server...';

    const startTime = performance.now();
    try {
      const data = await ep.handler();
      const endTime = performance.now();
      const duration = Math.round(endTime - startTime);

      statusEl.innerHTML = `<span class="text-emerald-400 font-medium">200 OK / 201 Created</span>`;
      timeEl.innerText = `${duration} ms`;
      pre.innerText = JSON.stringify(data, null, 2);
    } catch (error) {
      const endTime = performance.now();
      const duration = Math.round(endTime - startTime);

      statusEl.innerHTML = `<span class="text-rose-400 font-medium">HTTP Error: ${error.message}</span>`;
      timeEl.innerText = `${duration} ms`;
      pre.innerText = JSON.stringify({ error: error.message }, null, 2);
    } finally {
      btn.disabled = false;
      btn.innerHTML = `Send request`;
    }
  },

  async runAllTests() {
    for (const ep of this.endpoints) {
      await this.runSingleTest(ep.id);
    }
  },
};

window.ApiTesterModule = ApiTesterModule;
