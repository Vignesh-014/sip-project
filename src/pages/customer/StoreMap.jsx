import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { createStoreIcon } from '../../utils/mapUtils';

// Fix Leaflet default marker icon issue with bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Component to handle dynamic centering when store changes
function MapController({ center }) {
    const map = useMap();
    useEffect(() => {
        if (center && map) {
            map.flyTo(center, 17, {
                animate: true,
                duration: 1.0
            });
        }
    }, [center, map]);
    return null;
}

export default function StoreMap({ storePosition, shop }) {
    if (!storePosition) return null;

    return (
        <MapContainer
            center={storePosition}
            zoom={17}
            scrollWheelZoom={false}
            style={{ height: '100%', width: '100%', borderRadius: '12px' }}
        >
            <TileLayer
                attribution='&copy; <a href="https://carto.com/">Carto</a>'
                url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                maxZoom={20}
            />
            {/* Controller automatically recenters the view when navigating between stores */}
            <MapController center={storePosition} />

            <Marker position={storePosition} icon={createStoreIcon(false)}>
                <Popup>
                    <strong>{shop?.business_name}</strong>
                    <br />
                    {shop?.address || 'Store location'}
                </Popup>
            </Marker>
        </MapContainer>
    );
}
