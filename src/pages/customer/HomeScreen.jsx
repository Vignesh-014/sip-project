import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { vendors as fallbackVendors, products as fallbackProducts, categories } from '../../data/mockData';
import { calculateDistance, formatDistance } from '../../utils/mapUtils';
import useUserLocation from '../../hooks/useUserLocation';
import './HomeScreen.css';



import { MapPin, X } from 'lucide-react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './HomeScreen.css';

// Component to detect center on map move
function MapEvents({ onMoveEnd }) {
    const map = useMap();
    useEffect(() => {
        const handleMoveEnd = () => {
            onMoveEnd(map.getCenter());
        };
        map.on('moveend', handleMoveEnd);
        return () => {
            map.off('moveend', handleMoveEnd);
        };
    }, [map, onMoveEnd]);
    return null;
}

// Category data with colorful 3D-style emoji icons
const uiCategories = [
    { id: 'c1', name: 'Groceries', emoji: '🛒', bgColor: '#FFF3E0' },
    { id: 'c2', name: 'Food', emoji: '🍔', bgColor: '#FFEBEE' },
    { id: 'c3', name: 'Pet Food', emoji: '🐾', bgColor: '#E8F5E9' },
    { id: 'c4', name: 'Baby Products', emoji: '🍼', bgColor: '#E3F2FD' },
    { id: 'c5', name: 'Lab Equipment', emoji: '🔬', bgColor: '#F3E5F5' },
    { id: 'c6', name: 'Utensils', emoji: '🍴', bgColor: '#FFF8E1' }
];

export default function HomeScreen() {
    const navigate = useNavigate();
    const [vendors, setVendors] = useState(fallbackVendors);
    const [products, setProducts] = useState(fallbackProducts);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    const userLocation = useUserLocation();
    const [locBtnLabel, setLocBtnLabel] = useState(userLocation?.label || 'Set Location');
    const [isLocating, setIsLocating] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const vSnap = await getDocs(collection(db, 'vendors_shops'));
                if (!vSnap.empty) setVendors(vSnap.docs.map(d => ({ id: d.id, ...d.data() })));
                const pSnap = await getDocs(collection(db, 'shop_products'));
                if (!pSnap.empty) setProducts(pSnap.docs.map(d => ({ id: d.id, ...d.data() })));
            } catch (e) {
                console.error('Fetch error:', e);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Helper: safely parse coordinate values
    const safeParseCoord = (val) => {
        if (val === null || val === undefined || val === '') return null;
        const num = Number(val);
        if (isNaN(num)) return null;
        return num;
    };

    const [showMapModal, setShowMapModal] = useState(false);
    const [mapCenter, setMapCenter] = useState([17.4369, 78.4442]); // Default: Banjara Hills, Hyd
    const [mapAddressPreview, setMapAddressPreview] = useState('Detecting...');
    const [isConfirmingLoc, setIsConfirmingLoc] = useState(false);

    // Update label when userLocation changes from hook (e.g. auto-detect)
    useEffect(() => {
        if (userLocation?.label && userLocation.label !== 'Current Location') {
            setLocBtnLabel(userLocation.label.length > 28 ? userLocation.label.slice(0, 28) + '...' : userLocation.label);
        }
    }, [userLocation]);

    const formatNominatimAddress = (data) => {
        if (!data || !data.address) return data?.display_name || 'Current Location';
        const address = data.address;

        const primary =
            address.road ||
            address.pedestrian ||
            address.footway ||
            address.street ||
            address.neighbourhood ||
            address.suburb ||
            address.quarter ||
            address.village ||
            address.town;

        const secondary =
            address.suburb ||
            address.neighbourhood ||
            address.city_district ||
            address.town ||
            address.city ||
            address.state_district;

        let displayAddress = '';
        if (primary && secondary && primary !== secondary) {
            displayAddress = `${primary}, ${secondary}`;
        } else {
            displayAddress = primary || secondary || address.county || address.state_district || address.state;
        }

        return displayAddress || data.display_name || 'Unknown Location';
    };

    const fetchReverseGeocode = async (lat, lng) => {
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
            const data = await res.json();
            return formatNominatimAddress(data);
        } catch (e) {
            console.error('Reverse geocoding failed:', e);
            return 'Location unavailable';
        }
    };

    const [mapInstance, setMapInstance] = useState(null);

    const handleOpenMapModal = () => {
        setShowMapModal(true);
        setIsLocating(true);

        if (userLocation && userLocation.lat && userLocation.lng) {
            setMapCenter([userLocation.lat, userLocation.lng]);
            if (mapInstance) mapInstance.flyTo([userLocation.lat, userLocation.lng], 15);
            fetchReverseGeocode(userLocation.lat, userLocation.lng).then(addr => {
                setMapAddressPreview(addr);
            });
            setIsLocating(false);
        } else if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    setMapCenter([latitude, longitude]);
                    if (mapInstance) mapInstance.flyTo([latitude, longitude], 15, { animate: true });
                    const addr = await fetchReverseGeocode(latitude, longitude);
                    setMapAddressPreview(addr);
                    setIsLocating(false);
                },
                () => {
                    setMapAddressPreview('Please drag map to select location');
                    setIsLocating(false);
                }
            );
        } else {
            setMapAddressPreview('Please drag map to select location');
            setIsLocating(false);
        }
    };

    const handleMapMoveEnd = async (center) => {
        setMapCenter([center.lat, center.lng]);
        setMapAddressPreview('Fetching address...');
        const addr = await fetchReverseGeocode(center.lat, center.lng);
        setMapAddressPreview(addr);
    };

    const confirmLocation = () => {
        setIsConfirmingLoc(true);
        const [lat, lng] = mapCenter;
        const label = mapAddressPreview;

        const truncLabel = label.length > 28 ? label.slice(0, 28) + '...' : label;
        setLocBtnLabel(truncLabel);

        localStorage.setItem('cerquita_user_location', JSON.stringify({
            latitude: lat,
            longitude: lng,
            label
        }));
        window.dispatchEvent(new Event('locationUpdated'));

        setShowMapModal(false);
        setIsConfirmingLoc(false);
    };

    // Join products with their stores and calculate distance
    const dynamicFeaturedItems = products.map(product => {
        const store = vendors.find(v => v.id === product.shop_id);
        if (!store) return null;

        const lat = safeParseCoord(store.latitude);
        const lng = safeParseCoord(store.longitude);
        let dist = null;

        if (userLocation && lat !== null && lng !== null) {
            dist = calculateDistance(userLocation.lat, userLocation.lng, lat, lng);
        }

        return {
            ...product,
            storeName: store.business_name || store.name,
            storeId: store.id,
            calculatedDistance: dist
        };
    }).filter(item => item !== null);

    // Filter vendors and compute Haversine distances
    const processedVendors = vendors.map(v => {
        const lat = safeParseCoord(v.latitude);
        const lng = safeParseCoord(v.longitude);
        let dist = null;

        if (userLocation && lat !== null && lng !== null) {
            dist = calculateDistance(userLocation.lat, userLocation.lng, lat, lng);
        }
        return { ...v, calculatedDistance: dist };
    });

    const filteredVendors = processedVendors.filter(v => {
        const matchCat = selectedCategory ? v.category === selectedCategory : true;
        const vendorName = (v.business_name || v.name || '').toLowerCase();
        const matchSearch = searchQuery
            ? vendorName.includes(searchQuery.toLowerCase()) ||
            (v.category || '').toLowerCase().includes(searchQuery.toLowerCase())
            : true;

        let matchDistance = true;
        if (userLocation && v.calculatedDistance !== null) {
            matchDistance = v.calculatedDistance <= 10;
        }

        return matchCat && matchSearch && matchDistance;
    });

    // Sort by nearest
    if (userLocation) {
        filteredVendors.sort((a, b) => {
            if (a.calculatedDistance === null) return 1;
            if (b.calculatedDistance === null) return -1;
            return a.calculatedDistance - b.calculatedDistance;
        });
    }

    const filteredProducts = dynamicFeaturedItems.filter(p => {
        const prodName = (p.name || '').toLowerCase();
        return searchQuery ? prodName.includes(searchQuery.toLowerCase()) : true;
    });

    const topRatedVendors = [...filteredVendors].slice(0, 6);
    const featuredProducts = [...dynamicFeaturedItems].slice(0, 8);

    if (loading) {
        return (
            <div className="hs-loading">
                <div className="hs-loader"></div>
            </div>
        );
    }

    return (
        <div className="hs-page">
            {/* ─── NEW CLEAN HEADER ─── */}
            <header className="hs-new-header">
                <div className="hs-new-brand">
                    <span className="material-icons hs-new-brand-icon">storefront</span>
                    <span className="hs-new-brand-name">Cerquita</span>
                </div>

                <button className="hs-set-location-btn" onClick={handleOpenMapModal} disabled={isLocating}>
                    <MapPin className="hs-set-loc-icon" size={16} />
                    <span className="hs-set-loc-label">{isLocating ? 'Detecting...' : locBtnLabel}</span>
                </button>

                <div className="hs-new-search-bar">
                    <span className="material-icons hs-new-search-icon">search</span>
                    <input
                        type="text"
                        className="hs-new-search-input"
                        placeholder="Search stores, products, categories..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <span className="material-icons hs-new-search-clear" onClick={() => setSearchQuery('')}>close</span>
                    )}
                </div>
            </header>

            <div className="hs-scroll-body">
                {searchQuery ? (
                    <div className="hs-search-results-view">

                        {/* ─── LIVE PRODUCT MATCHES ─── */}
                        <section className="hs-res-section">
                            <h3 className="hs-res-section-title">Products matching "{searchQuery}"</h3>
                            {filteredProducts.length === 0 ? (
                                <p className="hs-res-no-match">No products found.</p>
                            ) : (
                                <div className="hs-products-grid">
                                    {filteredProducts.map((product, i) => (
                                        <motion.div
                                            key={product.id}
                                            className="hs-product-card"
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: i * 0.04 }}
                                            whileTap={{ scale: 0.96 }}
                                            onClick={() => navigate(`/customer/product/${product.id}/stores`, { state: { product } })}
                                        >
                                            <div className="hs-product-img-wrap">
                                                {(product.image || product.product_image) ? (
                                                    <img src={product.image || product.product_image} alt={product.name} className="hs-product-img" />
                                                ) : (
                                                    <div className="hs-product-img-placeholder">
                                                        <span className="material-icons">inventory_2</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="hs-product-body">
                                                <p className="hs-product-name">{product.name}</p>
                                                <p className="hs-product-price">₹{product.price}</p>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <div style={{ height: '32px' }} />

                        {/* ─── LIVE STORE MATCHES ─── */}
                        <section className="hs-res-section">
                            <h3 className="hs-res-section-title">Stores matching "{searchQuery}"</h3>
                            {filteredVendors.length === 0 ? (
                                <p className="hs-res-no-match">No stores found.</p>
                            ) : (
                                <div className="hs-stores-grid">
                                    {filteredVendors.map((vendor, i) => (
                                        <motion.div
                                            key={vendor.id}
                                            className="hs-store-card"
                                            initial={{ opacity: 0, y: 16 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.06 }}
                                            whileTap={{ scale: 0.97 }}
                                            onClick={() => navigate(`/customer/store/${vendor.id}`)}
                                        >
                                            <div className="hs-store-img-wrap">
                                                {(vendor.banner_image || vendor.store_image || vendor.image || vendor.shop_image) ? (
                                                    <img src={vendor.banner_image || vendor.store_image || vendor.image || vendor.shop_image} alt={vendor.business_name || vendor.name} className="hs-store-img" />
                                                ) : (
                                                    <div className="hs-store-img-placeholder">
                                                        <span className="material-icons">storefront</span>
                                                    </div>
                                                )}
                                                <span className={`hs-store-status ${vendor.isOpen !== false ? 'open' : 'closed'}`}>
                                                    {vendor.isOpen !== false ? 'OPEN' : 'CLOSED'}
                                                </span>
                                            </div>
                                            <div className="hs-store-body">
                                                <h4 className="hs-store-name">{vendor.business_name || vendor.name}</h4>
                                                <p className="hs-store-cat">{vendor.category || vendor.city || 'Store'}</p>
                                                <div className="hs-store-meta">
                                                    <span className="hs-dist">
                                                        <span className="material-icons">near_me</span>
                                                        {vendor.calculatedDistance !== null && vendor.calculatedDistance !== undefined ? formatDistance(vendor.calculatedDistance) : 'Distance unknown'}
                                                    </span>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                ) : (
                    <>
                        {/* ─── HERO BANNER ─── */}
                        <motion.section
                            className="hs-hero-banner"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4 }}
                        >
                            <h1 className="hs-hero-title">
                                Find your local favorites<br />
                                <span className="hs-hero-highlight">right around the corner.</span>
                            </h1>
                            <p className="hs-hero-subtitle">
                                Discover nearby stores and products instantly.
                            </p>
                        </motion.section>

                        {/* ─── CATEGORY SCROLL SECTION ─── */}
                        <section className="hs-new-section hs-cat-section">
                            <div className="hs-new-cat-scroll">
                                {uiCategories.map(cat => (
                                    <motion.button
                                        key={cat.id}
                                        className={`hs-new-cat-card ${selectedCategory === cat.name ? 'active' : ''}`}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                                    >
                                        <div className="hs-new-cat-icon" style={{ background: cat.bgColor }}>
                                            <span className="hs-new-cat-emoji">{cat.emoji}</span>
                                        </div>
                                        <span className="hs-new-cat-name">{cat.name}</span>
                                    </motion.button>
                                ))}
                            </div>
                        </section>

                        {/* ─── NEARBY STORES SECTION ─── */}
                        <section className="hs-new-section">
                            <div className="hs-new-section-header">
                                <h3 className="hs-new-section-title">Nearby Stores</h3>
                                <button className="hs-new-view-all" onClick={() => navigate('/customer/discovery')}>View All</button>
                            </div>

                            {filteredVendors.length === 0 ? (
                                <div className="hs-empty">
                                    <span className="material-icons">storefront</span>
                                    <p>No stores found in this category</p>
                                </div>
                            ) : (
                                <div className="hs-new-stores-grid">
                                    {filteredVendors.slice(0, 8).map((vendor, i) => (
                                        <motion.div
                                            key={vendor.id}
                                            className="hs-new-store-card"
                                            initial={{ opacity: 0, y: 16 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.05 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={() => navigate(`/customer/store/${vendor.id}`)}
                                        >
                                            <div className="hs-new-store-img-wrap">
                                                {(vendor.banner_image || vendor.store_image || vendor.image || vendor.shop_image) ? (
                                                    <img src={vendor.banner_image || vendor.store_image || vendor.image || vendor.shop_image} alt={vendor.business_name || vendor.name} className="hs-new-store-img" />
                                                ) : (
                                                    <div className="hs-new-store-img-placeholder">
                                                        <span className="material-icons">storefront</span>
                                                    </div>
                                                )}
                                                <span className={`hs-new-store-badge ${vendor.isOpen !== false ? 'open' : 'closed'}`}>
                                                    {vendor.isOpen !== false ? 'OPEN' : 'CLOSED'}
                                                </span>
                                            </div>
                                            <div className="hs-new-store-info">
                                                <h4 className="hs-new-store-name">{vendor.business_name || vendor.name}</h4>
                                                <p className="hs-new-store-loc">{vendor.location || vendor.city || 'Local area'}</p>
                                                <p className="hs-new-store-dist">
                                                    <span className="material-icons">directions_walk</span>
                                                    {vendor.calculatedDistance !== null && vendor.calculatedDistance !== undefined ? formatDistance(vendor.calculatedDistance) : 'Distance unknown'}
                                                </p>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* ─── FEATURED PRODUCTS SECTION ─── */}
                        <section className="hs-new-section">
                            <h3 className="hs-new-section-title">Featured Products</h3>

                            {featuredProducts.length === 0 ? (
                                <div className="hs-new-empty-products">
                                    <span className="material-icons">inventory_2</span>
                                    <h4>No products available nearby yet.</h4>
                                    <p>Products will appear here when local stores add items.</p>
                                </div>
                            ) : (
                                <div className="hs-new-featured-grid">
                                    {featuredProducts.map((item, i) => (
                                        <motion.div
                                            key={item.id}
                                            className="hs-new-featured-card"
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: i * 0.05 }}
                                            whileTap={{ scale: 0.98 }}
                                        >
                                            <div className="hs-new-featured-img-wrap">
                                                {(item.image || item.product_image) ? (
                                                    <img src={item.image || item.product_image} alt={item.name} className="hs-new-featured-img" />
                                                ) : (
                                                    <div className="hs-new-featured-img-placeholder">
                                                        <span className="material-icons">inventory_2</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="hs-new-featured-info">
                                                <div className="hs-new-featured-main">
                                                    <span className="hs-new-featured-name">{item.name}</span>
                                                    <span className="hs-new-featured-price">₹{item.price}</span>
                                                </div>
                                                <div className="hs-new-featured-store-row">
                                                    <span className="hs-new-featured-store">
                                                        <span className="material-icons">storefront</span>
                                                        {item.storeName}
                                                    </span>
                                                    {item.calculatedDistance !== null && (
                                                        <span className="hs-new-featured-dist">
                                                            {formatDistance(item.calculatedDistance)}
                                                        </span>
                                                    )}
                                                </div>
                                                <button
                                                    className="hs-new-featured-btn"
                                                    onClick={() => navigate(`/customer/store/${item.storeId}`)}
                                                >
                                                    View Store
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* ─── INFORMATION SECTION ─── */}
                        <section className="hs-new-section hs-info-block">
                            <h3 className="hs-info-title">Simple Local Discovery</h3>
                            <p className="hs-info-sub">Everything you need is closer than you think.</p>

                            <div className="hs-info-features">
                                <div className="hs-info-feature">
                                    <div className="hs-info-icon"><span className="material-icons">location_on</span></div>
                                    <div className="hs-info-text">
                                        <h4>Discover Nearby</h4>
                                        <p>Instantly see nearby stores within walking distance.</p>
                                    </div>
                                </div>
                                <div className="hs-info-feature">
                                    <div className="hs-info-icon"><span className="material-icons">check_circle</span></div>
                                    <div className="hs-info-text">
                                        <h4>Verified Locations</h4>
                                        <p>Accurate address and directions to every store.</p>
                                    </div>
                                </div>
                                <div className="hs-info-feature">
                                    <div className="hs-info-icon"><span className="material-icons">search</span></div>
                                    <div className="hs-info-text">
                                        <h4>No Shopping, Just Info</h4>
                                        <p>Find what you need locally before visiting.</p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* ─── BOTTOM BANNER ─── */}
                        <section className="hs-new-bottom-banner">
                            <div className="hs-bb-content">
                                <h3>Can't find what you're looking for?</h3>
                                <p>Try browsing by map view to explore local businesses.</p>
                                <button className="hs-bb-btn" onClick={() => navigate('/customer/map')}>
                                    Open Map View
                                </button>
                            </div>
                        </section>
                    </>
                )}
                <div className="hs-bottom-pad" />
            </div>
            {showMapModal && (
                <div className="location-modal-overlay">
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="location-modal-content"
                    >
                        <div className="location-modal-header">
                            <h3 className="location-modal-title">Select Your Location</h3>
                            <button className="close-modal-btn" onClick={() => setShowMapModal(false)}>
                                <X size={20} />
                            </button>
                        </div>

                        <div className="location-map-container">
                            <MapContainer
                                center={mapCenter}
                                zoom={15}
                                style={{ height: '100%', width: '100%' }}
                                zoomControl={false}
                                ref={setMapInstance}
                            >
                                <TileLayer
                                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                                    attribution='&copy; OpenStreetMap contributors'
                                />
                                <MapEvents onMoveEnd={handleMapMoveEnd} />
                            </MapContainer>
                            <div className="map-center-pin">
                                <div className="pin-marker"></div>
                                <div className="pin-pulse"></div>
                            </div>
                        </div>

                        <div className="location-modal-footer">
                            <div className="location-preview-text">
                                <MapPin size={24} className="preview-icon" />
                                <div className="preview-address-wrap">
                                    <div className="preview-address">{mapAddressPreview}</div>
                                </div>
                            </div>
                            <button
                                className="confirm-location-btn"
                                onClick={confirmLocation}
                                disabled={isConfirmingLoc || mapAddressPreview === 'Fetching address...'}
                            >
                                {isConfirmingLoc ? 'Saving...' : 'Confirm Location'}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
