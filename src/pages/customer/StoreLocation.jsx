import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { createStoreIcon } from '../../utils/mapUtils';
import useUserLocation from '../../hooks/useUserLocation';

// Fix Leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function FitBounds({ center }) {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.flyTo(center, 16, { animate: true, duration: 1.2 });
        }
    }, [center, map]);
    return null;
}

export default function StoreLocation() {
    const { storeId } = useParams();
    const navigate = useNavigate();
    const userLocation = useUserLocation();

    const [shop, setShop] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStore = async () => {
            if (!storeId) return;
            try {
                const snap = await getDoc(doc(db, 'vendors_shops', storeId));
                if (snap.exists()) {
                    setShop({ id: snap.id, ...snap.data() });
                }
            } catch (err) {
                console.error('Error fetching store:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchStore();
    }, [storeId]);

    const storeCoords = useMemo(() => {
        if (!shop) return null;
        const lat = parseFloat(shop.latitude || shop.lat);
        const lng = parseFloat(shop.longitude || shop.lng);
        if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
        return null;
    }, [shop]);

    const storeName = shop?.business_name || shop?.name || 'Store';

    if (loading) {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4f5f7' }}>
                <div style={{ width: 32, height: 32, border: '3px solid #e5e7eb', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 0.65s linear infinite' }}></div>
            </div>
        );
    }

    if (!shop || !storeCoords) {
        return (
            <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: '#888', background: '#f4f5f7' }}>
                <span className="material-icons" style={{ fontSize: 48, color: '#ccc' }}>location_off</span>
                <p>Store location not available</p>
                <button onClick={() => navigate(-1)} style={{ padding: '10px 24px', background: 'var(--color-primary)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 600, cursor: 'pointer' }}>Go Back</button>
            </div>
        );
    }

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#fff' }}>
            {/* ─── Header ─── */}
            <header style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 16px',
                background: '#fff',
                borderBottom: '1px solid #f0f0f0',
                flexShrink: 0,
                zIndex: 100
            }}>
                <button
                    onClick={() => navigate(-1)}
                    style={{ width: 40, height: 40, borderRadius: '50%', border: 'none', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#333' }}
                >
                    <span className="material-icons" style={{ fontSize: 22 }}>arrow_back</span>
                </button>
                <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Store Location</p>
                    <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#111' }}>{storeName}</p>
                </div>
            </header>

            {/* ─── Full Screen Map ─── */}
            <div style={{ flex: 1, position: 'relative' }}>
                <MapContainer
                    center={storeCoords}
                    zoom={16}
                    zoomControl={false}
                    style={{ height: '100%', width: '100%' }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://carto.com/">Carto</a>'
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        maxZoom={20}
                    />
                    <FitBounds center={storeCoords} />
                    <Marker position={storeCoords} icon={createStoreIcon(false)}>
                        <Popup>
                            <strong>{storeName}</strong>
                            <br />
                            {shop.address || shop.city || 'Store location'}
                        </Popup>
                    </Marker>
                </MapContainer>
            </div>

            {/* ─── Bottom Navigate Button ─── */}
            <div style={{
                padding: '14px 16px',
                background: '#fff',
                borderTop: '1px solid #f0f0f0',
                flexShrink: 0
            }}>
                <button
                    onClick={() => navigate(`/customer/navigate/${storeId}`)}
                    style={{
                        width: '100%',
                        padding: '14px 0',
                        background: 'var(--color-primary)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 14,
                        fontSize: 16,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10
                    }}
                >
                    <span className="material-icons" style={{ fontSize: 20 }}>navigation</span>
                    Get Directions
                </button>
            </div>
        </div>
    );
}
