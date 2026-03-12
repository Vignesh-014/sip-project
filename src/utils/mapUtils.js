import L from 'leaflet';

/**
 * Haversine formula to calculate the distance between two lat/lng points.
 * @returns distance in kilometers
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function toRad(deg) {
    return deg * (Math.PI / 180);
}

/**
 * Format distance for display
 */
export function formatDistance(km) {
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km.toFixed(1)} km`;
}

/**
 * Format estimated time (assume ~30 km/h avg speed for city driving)
 */
export function formatETA(km) {
    const minutes = Math.round((km / 30) * 60);
    if (minutes < 1) return '< 1 min';
    if (minutes < 60) return `${minutes} min`;
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hrs}h ${mins}m`;
}

/**
 * Create a pulsing blue customer location marker
 */
export function createCustomerIcon() {
    return L.divIcon({
        className: 'customer-marker-icon',
        html: `
            <div class="customer-marker-pulse"></div>
            <div class="customer-marker-dot"></div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
    });
}

/**
 * Create a custom store marker icon with a shop emoji/icon or a custom image
 */
export function createStoreIcon(isHighlighted = false, imageUrl = null) {
    let htmlContent;
    if (imageUrl) {
        htmlContent = `
            <div class="store-custom-marker ${isHighlighted ? 'highlighted' : ''}" style="width: 40px; height: 40px; border-radius: 50%; border: 3px solid ${isHighlighted ? '#FFA726' : '#4CAF50'}; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.3); background: #f5f5f5;">
                <img src="${imageUrl}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'" />
            </div>
            <div style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 8px solid ${isHighlighted ? '#FFA726' : '#4CAF50'};"></div>
        `;
    } else {
        htmlContent = `
            <div class="store-marker-pin ${isHighlighted ? 'highlighted' : ''}">
                <span class="material-icons">storefront</span>
            </div>
        `;
    }

    return L.divIcon({
        className: `store-marker-icon ${isHighlighted ? 'highlighted' : ''}`,
        html: htmlContent,
        iconSize: [40, 48],
        iconAnchor: [20, 48],
        popupAnchor: [0, -48],
    });
}

/**
 * Create a selected/active store marker icon
 */
export function createSelectedStoreIcon(imageUrl = null) {
    let htmlContent;
    if (imageUrl) {
        htmlContent = `
            <div class="store-custom-marker selected" style="width: 48px; height: 48px; border-radius: 50%; border: 4px solid #EF5350; overflow: hidden; box-shadow: 0 6px 20px rgba(0,0,0,0.5); background: #f5f5f5;">
                <img src="${imageUrl}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'" />
            </div>
            <div style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-top: 10px solid #EF5350;"></div>
        `;
    } else {
        htmlContent = `
            <div class="store-marker-pin selected">
                <span class="material-icons">storefront</span>
            </div>
        `;
    }

    return L.divIcon({
        className: 'store-marker-icon selected',
        html: htmlContent,
        iconSize: [48, 56],
        iconAnchor: [24, 56],
        popupAnchor: [0, -56],
    });
}
