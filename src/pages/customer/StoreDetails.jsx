import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import useUserLocation from '../../hooks/useUserLocation';
import { calculateDistance, formatDistance } from '../../utils/mapUtils';
import './StoreDetails.css';

const StoreMap = lazy(() => import('./StoreMap'));

export default function StoreDetails() {
    const { storeId } = useParams();
    const navigate = useNavigate();
    const [shop, setShop] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingProducts, setLoadingProducts] = useState(true);
    const userLocation = useUserLocation();

    useEffect(() => {
        const fetchStoreData = async () => {
            if (!storeId) return;
            setLoading(true);
            try {
                const docRef = doc(db, 'vendors_shops', storeId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    setShop({ id: docSnap.id, ...docSnap.data() });
                } else {
                    console.error("No such store!");
                }
            } catch (error) {
                console.error("Error fetching store:", error);
            } finally {
                setLoading(false);
            }
        };

        const fetchProducts = async () => {
            if (!storeId) return;
            setLoadingProducts(true);
            try {
                const q = query(
                    collection(db, 'shop_products'),
                    where('shop_id', '==', storeId),
                    where('status', '==', 'active')
                );
                const querySnapshot = await getDocs(q);
                setProducts(querySnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
            } catch (error) {
                console.error("Error fetching products:", error);
            } finally {
                setLoadingProducts(false);
            }
        };

        fetchStoreData();
        fetchProducts();
    }, [storeId]);

    const storeCoords = useMemo(() => {
        if (!shop) return null;
        const lat = parseFloat(shop.latitude || shop.lat);
        const lng = parseFloat(shop.longitude || shop.lng);
        if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
        return null;
    }, [shop]);

    const distanceText = useMemo(() => {
        if (!userLocation || !storeCoords) return null;
        const dist = calculateDistance(userLocation.lat, userLocation.lng, storeCoords[0], storeCoords[1]);
        return dist.toFixed(1) + ' km away';
    }, [userLocation, storeCoords]);



    if (loading) {
        return (
            <div className="sd-loading">
                <div className="sd-spinner"></div>
                <p>Loading store...</p>
            </div>
        );
    }

    if (!shop) {
        return (
            <div className="sd-error">
                <span className="material-icons">storefront</span>
                <h2>Store not found</h2>
                <button onClick={() => navigate(-1)} className="sd-back-btn-err">Go Back</button>
            </div>
        );
    }

    const storeName = shop.business_name || shop.name || 'Store';
    const storeDesc = shop.description || shop.bio || 'Fresh Fruits, Vegetables & Groceries';
    const storeAddress = shop.address || shop.city || shop.location || 'Address not available';
    const bannerImg = shop.banner_image || shop.store_image || shop.image || shop.shop_image;

    return (
        <div className="sd-page">
            {/* ═══ 1. HEADER BAR (Transparent floating back button) ═══ */}
            <header className="sd-topbar-transparent">
                <button className="sd-back-only-btn" onClick={() => navigate(-1)}>
                    <span className="material-icons">arrow_back</span>
                </button>
            </header>

            <div className="sd-scroll-body">
                {/* ═══ 2. STORE BANNER ═══ */}
                <div className="sd-banner">
                    {bannerImg ? (
                        <img src={bannerImg} alt={storeName} className="sd-banner-img" />
                    ) : (
                        <div className="sd-banner-placeholder">
                            <span className="material-icons">storefront</span>
                        </div>
                    )}
                    <div className="sd-banner-overlay" />
                    <div className="sd-open-badge">OPEN</div>
                    <div className="sd-banner-info">
                        <h1 className="sd-banner-name">{storeName}</h1>
                        {shop.category && <p className="sd-banner-category">{shop.category}</p>}
                    </div>
                </div>

                {/* ═══ 3. FLOATING STORE INFO CARD ═══ */}
                <div className="sd-float-card">
                    <h2 className="sd-card-name">{storeName}</h2>
                    <p className="sd-card-desc">{storeDesc}</p>

                    <div className="sd-card-divider"></div>

                    <div className="sd-card-row">
                        <div className="sd-card-icon-box">
                            <span className="material-icons">location_on</span>
                        </div>
                        <div className="sd-card-row-text">
                            <span className="sd-card-row-label">ADDRESS</span>
                            <span className="sd-card-row-value">{storeAddress}</span>
                        </div>
                    </div>

                    <div className="sd-card-row">
                        <div className="sd-card-icon-box">
                            <span className="material-icons">near_me</span>
                        </div>
                        <div className="sd-card-row-text">
                            <span className="sd-card-row-label">DISTANCE</span>
                            <span className="sd-card-row-value">
                                {distanceText || 'Calculating...'}
                            </span>
                        </div>
                    </div>

                    <button
                        className="sd-navigate-btn"
                        onClick={() => navigate(`/customer/navigate/${storeId}`)}
                    >
                        <span className="material-icons">navigation</span>
                        Navigate
                    </button>
                </div>

                {/* ═══ 4. FEATURED PRODUCTS ═══ */}
                <section className="sd-section">
                    <div className="sd-section-header">
                        <h3>Featured Products</h3>
                        <button className="sd-view-all" onClick={() => navigate(`/customer/discovery`)}>
                            View all
                        </button>
                    </div>

                    {loadingProducts ? (
                        <div className="sd-center-loader"><div className="sd-spinner"></div></div>
                    ) : products.length === 0 ? (
                        <div className="sd-empty-box">
                            <span className="material-icons">inventory_2</span>
                            <p>No products added yet.</p>
                        </div>
                    ) : (
                        <div className="sd-products-grid">
                            {products.map((product, i) => (
                                <motion.div
                                    key={product.id}
                                    className="sd-prod-card"
                                    initial={{ opacity: 0, y: 16 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => navigate(`/customer/product/${product.id}/stores`, { state: { product } })}
                                >
                                    <div className="sd-prod-img">
                                        {(product.image || product.product_image) ? (
                                            <img src={product.image || product.product_image} alt={product.name} />
                                        ) : (
                                            <div className="sd-prod-img-ph">
                                                <span className="material-icons">inventory_2</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="sd-prod-info">
                                        <p className="sd-prod-name">{product.name}</p>
                                        <p className="sd-prod-price">₹{product.price}</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </section>

                {/* ═══ 5. LOCATION MAP PREVIEW ═══ */}
                {storeCoords && (
                    <section className="sd-section">
                        <div className="sd-section-header sd-map-header">
                            <span className="material-icons sd-map-pin">location_on</span>
                            <h3>Location</h3>
                        </div>
                        <div
                            className="sd-map-preview sd-map-clickable"
                            onClick={() => navigate(`/customer/store-location/${storeId}`)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/customer/store-location/${storeId}`); }}
                        >
                            <Suspense fallback={<div className="sd-center-loader"><div className="sd-spinner"></div></div>}>
                                <StoreMap
                                    storePosition={storeCoords}
                                    shop={shop}
                                />
                            </Suspense>
                            <div className="sd-map-overlay">
                                <span className="material-icons">open_in_full</span>
                                <span>Tap to view full map</span>
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
