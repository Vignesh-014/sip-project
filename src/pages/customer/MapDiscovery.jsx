import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { categories as localCategories, vendors as fallbackVendors, products as fallbackProducts } from '../../data/mockData';
import './MapDiscovery.css';

// Fix Leaflet marker icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom Marker Creator
const createCustomIcon = (color) => L.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: ${color};" class="marker-pin-premium"></div><span class="marker-icon material-icons">store</span>`,
    iconSize: [36, 48],
    iconAnchor: [18, 48]
});

function ChangeView({ center }) {
    const map = useMap();
    useEffect(() => {
        map.setView(center, 14);
    }, [center, map]);
    return null;
}

export default function MapDiscovery() {
    const navigate = useNavigate();
    const [userLoc, setUserLoc] = useState(() => {
        const saved = localStorage.getItem('userLocation');
        return saved ? JSON.parse(saved) : { lat: 12.9716, lng: 77.5946 };
    });

    const [vendors, setVendors] = useState(fallbackVendors);
    const [products, setProducts] = useState(fallbackProducts);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedVendor, setSelectedVendor] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const vSnap = await getDocs(collection(db, 'vendors'));
                if (!vSnap.empty) {
                    setVendors(vSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                }
                const pSnap = await getDocs(collection(db, 'products'));
                if (!pSnap.empty) {
                    setProducts(pSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                }
            } catch (err) {
                console.error("Error fetching data:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const filteredVendors = useMemo(() => {
        let result = vendors;
        if (selectedCategory) {
            result = result.filter(v => v.category === selectedCategory);
        }
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            const vendorsWithItem = products
                .filter(p => p.name.toLowerCase().includes(query))
                .map(p => (p.vendorId || p.storeId)?.toString());

            result = result.filter(v =>
                v.name.toLowerCase().includes(query) ||
                (v.category && v.category.toLowerCase().includes(query)) ||
                vendorsWithItem.includes(v.id?.toString())
            );
        }
        return result;
    }, [vendors, products, selectedCategory, searchQuery]);

    const recommendedItems = useMemo(() => {
        // Just take a few products for the "Recommended for you" grid
        return products.slice(0, 6);
    }, [products]);

    const handleCategoryClick = (catName) => {
        setSelectedCategory(selectedCategory === catName ? null : catName);
        setSelectedVendor(null);
    };

    return (
        <div className="discovery-container">
            {/* SEARCH HEADER */}
            <div className="discovery-header">
                <div className="premium-search-bar">
                    <span className="material-icons search-ico">search</span>
                    <input
                        type="text"
                        placeholder="Restaurant name or a dish..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <div className="search-right">
                        <span className="material-icons mic-ico">mic_none</span>
                        <div className="search-divider"></div>
                        <span className="veg-label">VEG</span>
                        <div className="veg-switch"></div>
                    </div>
                </div>

                {/* Horizontal Category Icons */}
                <div className="category-scroll-premium">
                    <div className="cat-item-wrap">
                        <button
                            className={`cat-circle ${!selectedCategory ? 'active' : ''}`}
                            onClick={() => setSelectedCategory(null)}
                        >
                            <span className="material-icons">all_inclusive</span>
                        </button>
                        <span className="cat-label">All</span>
                    </div>
                    {localCategories.map(cat => (
                        <div key={cat.id} className="cat-item-wrap">
                            <button
                                className={`cat-circle ${selectedCategory === cat.name ? 'active' : ''}`}
                                onClick={() => handleCategoryClick(cat.name)}
                                style={{ '--bg-color': cat.color }}
                            >
                                <span className="material-icons">{cat.icon}</span>
                            </button>
                            <span className="cat-label">{cat.name}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* MAIN DISCOVERY AREA */}
            <div className="discovery-main-content">
                <div className="discovery-map-wrap">
                    <MapContainer
                        center={[userLoc.lat, userLoc.lng]}
                        zoom={14}
                        zoomControl={false}
                        className="full-map"
                    >
                        <TileLayer
                            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                            attribution='&copy; CARTO'
                        />
                        <ChangeView center={[userLoc.lat, userLoc.lng]} />

                        {/* User */}
                        <Marker position={[userLoc.lat, userLoc.lng]} icon={L.divIcon({
                            className: 'user-pin-pulse',
                            html: `<div class="pulse-inner"></div>`,
                            iconSize: [24, 24]
                        })} />

                        {/* Store Markers */}
                        {filteredVendors.map(vendor => (
                            <Marker
                                key={vendor.id}
                                position={[vendor.lat, vendor.lng]}
                                icon={createCustomIcon(localCategories.find(c => c.name === vendor.category)?.color || '#ff6b6b')}
                                eventHandlers={{ click: () => setSelectedVendor(vendor) }}
                            />
                        ))}
                    </MapContainer>

                    {/* Filters Row */}
                    <div className="discovery-filters-row">
                        <button className="filter-pill"><span className="material-icons">tune</span> Filters</button>
                        <button className="filter-pill"><span className="material-icons">bolt</span> Near & Fast</button>
                        <button className="filter-pill"><span className="material-icons">groups</span> Loved by friends</button>
                    </div>
                </div>

                {/* RECOMMENDED FOR YOU - Grid layout from Screenshot #1 */}
                {!searchQuery && !selectedCategory && (
                    <div className="recommended-section">
                        <h2 className="section-title-main">RECOMMENDED FOR YOU</h2>
                        <div className="recommended-grid">
                            {recommendedItems.map(item => (
                                <div
                                    className="recommended-card"
                                    key={item.id}
                                    onClick={() => navigate(`/customer/store/${item.vendorId}?search=${item.name}`)}
                                >
                                    <div className="rec-img-wrap">
                                        <img src={item.image} alt={item.name} />
                                        <div className="rec-promo">FLAT 50% OFF</div>
                                    </div>
                                    <div className="rec-info">
                                        <div className="rec-row">
                                            <h3>{item.vendorName}</h3>
                                            <div className="rec-rate">
                                                <span className="material-icons">star</span>
                                                4.0
                                            </div>
                                        </div>
                                        <p className="rec-meta">
                                            <span className="material-icons bolt">bolt</span>
                                            25-30 mins
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* OVERLAY COMPONENTS */}
            <AnimatePresence>
                {selectedVendor && (
                    <motion.div
                        className="vendor-float-card"
                        initial={{ y: 300, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 300, opacity: 0 }}
                    >
                        <img src={selectedVendor.image} alt={selectedVendor.name} />
                        <div className="v-float-info">
                            <div className="v-float-row">
                                <h3>{selectedVendor.name}</h3>
                                <div className="v-float-rate">
                                    <span className="material-icons">star</span>
                                    {selectedVendor.rating}
                                </div>
                            </div>
                            <p className="v-float-meta">{selectedVendor.category} • {selectedVendor.distance} km away</p>
                            <button className="v-float-btn" onClick={() => navigate(`/customer/store/${selectedVendor.id}?search=${searchQuery}`)}>
                                Navigate to Store
                            </button>
                        </div>
                        <button className="v-close" onClick={() => setSelectedVendor(null)}>
                            <span className="material-icons">close</span>
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* NO RESULTS TOAST */}
            {filteredVendors.length === 0 && searchQuery && (
                <div className="no-res-toast">Item not available nearby</div>
            )}
        </div>
    );
}
