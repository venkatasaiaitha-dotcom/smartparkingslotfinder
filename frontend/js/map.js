/**
 * Map Module - Unslopped Design
 * Interactive Leaflet GPS map with quiet chrome and clear capacity indicators
 */

let parkingMap = null;
let markersLayer = null;

const MapModule = {
  init() {
    if (parkingMap) return;

    // Centered around Hyderabad Tech Corridor
    parkingMap = L.map('map', {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView([17.435, 78.40], 12);

    // OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(parkingMap);

    markersLayer = L.layerGroup().addTo(parkingMap);

    this.loadLocationsOnMap();

    setTimeout(() => {
      parkingMap.invalidateSize();
    }, 300);
  },

  async loadLocationsOnMap(filterText = '') {
    try {
      const response = await API.locations.getAll();
      if (!response.success || !response.data) return;

      const locations = response.data;
      markersLayer.clearLayers();

      const filtered = filterText
        ? locations.filter(
            (l) =>
              l.name.toLowerCase().includes(filterText.toLowerCase()) ||
              l.address.toLowerCase().includes(filterText.toLowerCase()) ||
              l.city.toLowerCase().includes(filterText.toLowerCase())
          )
        : locations;

      filtered.forEach((loc) => {
        const { lat, lng } = loc.coordinates;
        if (!lat || !lng) return;

        const isAvailable = loc.availableSlots > 0;
        const markerBg = loc.availableSlots > 4 ? '#10b981' : loc.availableSlots > 0 ? '#f59e0b' : '#ef4444';

        // Clean circular marker with high contrast inner number
        const customIcon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div style="
              background-color: #171820;
              width: 32px;
              height: 32px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              border: 2px solid ${markerBg};
              box-shadow: 0 4px 12px rgba(0,0,0,0.5);
              cursor: pointer;
            ">
              <span style="
                color: #ffffff;
                font-weight: 600;
                font-size: 11px;
                font-family: 'JetBrains Mono', monospace;
              ">${loc.availableSlots}</span>
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -18],
        });

        const popupContent = `
          <div style="min-width: 220px; padding: 4px; font-family: 'Inter', sans-serif;">
            <div style="font-weight: 600; font-size: 14px; margin-bottom: 2px; color: #f4f4f6;">
              ${loc.name}
            </div>
            <div style="font-size: 12px; color: #a1a1a8; margin-bottom: 10px;">
              ${loc.address}, ${loc.city}
            </div>
            
            <div style="display: flex; justify-content: space-between; align-items: center; background: #1f212b; padding: 6px 10px; border-radius: 6px; margin-bottom: 10px; border: 1px solid rgba(255,255,255,0.06);">
              <span style="font-size: 11px; color: #a1a1a8;">Available bays</span>
              <span style="font-weight: 600; color: ${markerBg}; font-size: 13px; font-family: 'JetBrains Mono', monospace;">
                ${loc.availableSlots} / ${loc.totalSlots}
              </span>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; margin-bottom: 12px; color: #717482;">
              <span>Rate: <strong style="color: #f4f4f6; font-family: 'JetBrains Mono';">₹${loc.baseRate}/hr</strong></span>
              <span>${loc.operatingHours || '24/7'}</span>
            </div>

            <div style="display: flex; gap: 6px;">
              <button 
                onclick="SlotsModule.selectLocationAndNavigate('${loc._id}')" 
                style="flex: 1; background: #ededed; color: #0c0d10; padding: 6px 10px; border-radius: 6px; font-weight: 500; font-size: 12px; border: none; cursor: pointer;">
                View bays
              </button>
              <a 
                href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" 
                target="_blank" 
                style="background: #262835; color: #ededed; padding: 6px 10px; border-radius: 6px; font-size: 12px; text-decoration: none; display: flex; align-items: center;"
                title="Directions">
                <i class="fas fa-location-arrow"></i>
              </a>
            </div>
          </div>
        `;

        const marker = L.marker([lat, lng], { icon: customIcon }).bindPopup(popupContent);
        markersLayer.addLayer(marker);
      });

      if (filtered.length > 0 && parkingMap) {
        const bounds = filtered.map((l) => [l.coordinates.lat, l.coordinates.lng]);
        parkingMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      }
    } catch (error) {
      console.error('Failed to load map locations:', error);
    }
  },

  refreshMap() {
    if (parkingMap) {
      parkingMap.invalidateSize();
      this.loadLocationsOnMap();
    }
  },
};

window.MapModule = MapModule;
