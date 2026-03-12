import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import useUserLocation from '../../hooks/useUserLocation';
import { calculateDistance, formatDistance } from '../../utils/mapUtils';
import './ProductStores.css';

export default function ProductStores() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [product, setProduct] = useState(location.state?.product || null);
    const [availableStores, setAvailableStores] = useState([]);
    const [loading, setLoading] = useState(true);

    // User location for distance math
    const userLocation = useUserLocation();

    // Fetch product details if not passed via state
    useEffect(() => {
        const loadProduct = async () => {
            if (!product && id) {
                try {
                    // Try to fetch from products, but usually we match by name
                    const prodRef = doc(db, 'shop_products', id);
                    const prodSnap = await getDoc(prodRef);
                    if (prodSnap.exists()) {
                        setProduct({ id: prodSnap.id, ...prodSnap.data() });
                    }
                } catch (e) {
                    console.error("Error fetching product:", e);
                }
            }
        };
        loadProduct();
    }, [id, product]);

    // Fetch stores selling this product based on product.name
    useEffect(() => {
        const fetchStores = async () => {
            if (!product || !product.name) {
                setLoading(false);
                return;
            }

            try {
                // 1. Find all shop_products matching this name
                const prodRef = collection(db, 'shop_products');
                const q = query(prodRef, where('name', '==', product.name));
                const querySnapshot = await getDocs(q);

                // Get unique shop IDs
                const shopIds = new Set();
                querySnapshot.forEach(doc => {
                    const data = doc.data();
                    if (data.shop_id) shopIds.add(data.shop_id);
                    if (data.storeId) shopIds.add(data.storeId);
                    if (data.vendorId) shopIds.add(data.vendorId);
                });

                if (shopIds.size === 0) {
                    setAvailableStores([]);
                    setLoading(false);
                    return;
                }

                // 2. Fetch details for each shop
                const storePromises = Array.from(shopIds).map(async (shopId) => {
                    if (!shopId) return null;
                    const shopRef = doc(db, 'vendors_shops', shopId);
                    const shopSnap = await getDoc(shopRef);
                    if (shopSnap.exists()) {
                        return { id: shopSnap.id, ...shopSnap.data() };
                    }
                    return null;
                });

                const storesData = (await Promise.all(storePromises)).filter(s => s !== null);

                // 3. Calculate distance and sort globally
                const processed = storesData.map(store => {
                    let dist = null;
                    if (userLocation && store.latitude && store.longitude) {
                        const sLat = Number(store.latitude);
                        const sLng = Number(store.longitude);
                        if (!isNaN(sLat) && !isNaN(sLng)) {
                            dist = calculateDistance(userLocation.lat, userLocation.lng, sLat, sLng);
                        }
                    }
                    return { ...store, calculatedDistance: dist };
                });

                if (userLocation) {
                    processed.sort((a, b) => {
                        if (a.calculatedDistance === null) return 1;
                        if (b.calculatedDistance === null) return -1;
                        return a.calculatedDistance - b.calculatedDistance;
                    });
                }

                setAvailableStores(processed);
            } catch (error) {
                console.error("Error querying stores for item matrix:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStores();
    }, [product, userLocation]);

    const handleNavigate = (store, e) => {
        e.stopPropagation();
        if (!store || !store.id) {
            alert("Store data is missing");
            return;
        }
        navigate(`/customer/navigate/${store.id}`);
    };


    if (loading) {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5' }}>
                <div className="loader"></div>
            </div>
        );
    }

    return (
        <div style={{ padding: '20px', background: '#f9f9f9', minHeight: '100vh', paddingBottom: '80px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
                <button
                    onClick={() => navigate(-1)}
                    style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' }}
                >
                    <span className="material-icons" style={{ marginRight: '8px' }}>arrow_back</span> Back
                </button>
            </div>

            <h2 style={{ marginBottom: '4px', fontSize: '22px', color: '#333' }}>Available Stores</h2>
            <p style={{ marginBottom: '24px', color: '#666', fontSize: '14px' }}>
                {product ? `Stores mapping inventory for "${product.name}"` : 'Listing stores with this product'}
            </p>

            {availableStores.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', background: '#fff', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                    <span className="material-icons" style={{ fontSize: '48px', color: '#ccc', marginBottom: '16px' }}>storefront_off</span>
                    <h3 style={{ margin: '0 0 8px 0', color: '#333' }}>No stores found</h3>
                    <p style={{ margin: 0, color: '#777' }}>This product is not currently available at nearby stores.</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {availableStores.map(store => (
                        <div
                            key={store.id}
                            onClick={() => navigate(`/customer/store/${store.id}`)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '16px',
                                background: '#fff',
                                borderRadius: '12px',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                cursor: 'pointer',
                                transition: 'transform 0.15s ease'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                            onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        >
                            {/* Store Image or Fallback Box */}
                            <div style={{
                                width: '60px',
                                height: '60px',
                                borderRadius: '8px',
                                background: '#eee',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                overflow: 'hidden',
                                flexShrink: 0,
                                marginRight: '16px'
                            }}>
                                {store.image || store.store_image || store.banner_image || store.shop_image ? (
                                    <img
                                        src={store.image || store.store_image || store.banner_image || store.shop_image}
                                        alt={store.name || store.business_name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                ) : (
                                    <span className="material-icons" style={{ color: '#aaa' }}>store</span>
                                )}
                            </div>

                            {/* Info */}
                            <div style={{ flex: 1 }}>
                                <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', color: '#222' }}>{store.business_name || store.name}</h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#666', fontSize: '13px' }}>
                                    <span className="material-icons" style={{ fontSize: '14px' }}>near_me</span>
                                    {store.calculatedDistance !== null && store.calculatedDistance !== undefined
                                        ? formatDistance(store.calculatedDistance)
                                        : 'Distance unknown'
                                    }
                                </div>
                                <button
                                    onClick={(e) => handleNavigate(store, e)}
                                    style={{
                                        marginTop: '10px',
                                        padding: '6px 16px',
                                        background: '#2E7D32',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: '8px',
                                        fontSize: '13px',
                                        fontWeight: '500',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    <span className="material-icons" style={{ fontSize: '16px' }}>navigation</span>
                                    Navigate
                                </button>
                            </div>

                            {/* Arrow */}
                            <div style={{ color: '#ccc' }}>
                                <span className="material-icons">chevron_right</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
