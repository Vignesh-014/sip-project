import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { db } from '../../firebase';
import { products as fallbackProducts } from '../../data/mockData';

import { calculateDistance, formatDistance } from '../../utils/mapUtils';
import useUserLocation from '../../hooks/useUserLocation';
import './ProductDetails.css';

export default function ProductDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const userLocation = useUserLocation();

    // Check if product was passed in state, otherwise fetch
    const [product, setProduct] = useState(location.state?.product || null);
    const [loading, setLoading] = useState(!product);

    const [availableStores, setAvailableStores] = useState([]);
    const [storesLoading, setStoresLoading] = useState(true);

    const isGrocery = product?.category === 'Groceries';

    useEffect(() => {
        if (!product) {
            const fetchProduct = async () => {
                try {
                    const pDoc = await getDoc(doc(db, 'products', id));
                    if (pDoc.exists()) {
                        setProduct({ id: pDoc.id, ...pDoc.data() });
                    } else {
                        // Attempt to find in shop_products if not in products
                        let fetchedProduct = null;
                        try {
                            const spDoc = await getDoc(doc(db, 'shop_products', id));
                            if (spDoc.exists()) {
                                fetchedProduct = { id: spDoc.id, ...spDoc.data() };
                            }
                        } catch (e) { }

                        if (fetchedProduct) {
                            setProduct(fetchedProduct);
                        } else {
                            const mockP = fallbackProducts.find(p => p.id.toString() === id.toString());
                            setProduct(mockP);
                        }
                    }
                } catch (err) {
                    console.error("Error:", err);
                } finally {
                    setLoading(false);
                }
            };
            fetchProduct();
        } else {
            setLoading(false);
        }
    }, [id, product]);

    useEffect(() => {
        if (!product?.name) return;

        const fetchAvailableStores = async () => {
            setStoresLoading(true);
            try {
                // Find all store products holding this item
                const q = query(collection(db, 'shop_products'), where('name', '==', product.name));
                const snap = await getDocs(q);

                const matchingShopProducts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                const shopIds = [...new Set(matchingShopProducts.map(p => p.shop_id).filter(Boolean))];

                if (shopIds.length === 0) {
                    setAvailableStores([]);
                    setStoresLoading(false);
                    return;
                }

                // Gather shops from vendor shops
                const shopsSnap = await getDocs(collection(db, 'vendors_shops'));
                const allShops = shopsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

                const storesWithProduct = allShops.filter(s => shopIds.includes(s.id));

                // Attach distance correctly
                const storesWithDistance = storesWithProduct.map(store => {
                    let distance = null;
                    if (userLocation && store.lat && store.lng) {
                        distance = calculateDistance(userLocation.lat, userLocation.lng, store.lat, store.lng);
                    }
                    return { ...store, calculatedDistance: distance };
                });

                // Arrange array nearest to farthest mathematically safely
                storesWithDistance.sort((a, b) => {
                    if (a.calculatedDistance === null) return 1;
                    if (b.calculatedDistance === null) return -1;
                    return a.calculatedDistance - b.calculatedDistance;
                });

                setAvailableStores(storesWithDistance);
            } catch (err) {
                console.error("Failed to fetch available stores:", err);
            } finally {
                setStoresLoading(false);
            }
        };

        fetchAvailableStores();
    }, [product?.name, userLocation]);

    if (loading) return <div className="loading-screen"><div className="loader"></div></div>;
    if (!product) return <div className="error-screen">Product not found</div>;

    return (
        <div className="product-page-premium">
            {/* OVERLAY ACTIONS */}
            <div className="pd-nav-overlay">
                <button className="nav-btn-glass" onClick={() => navigate(-1)}>
                    <span className="material-icons">arrow_back</span>
                </button>
            </div>

            {/* PRODUCT HERO */}
            <div className="pd-hero-premium">
                {(product.image || product.product_image) ? (
                    <img src={product.image || product.product_image} alt={product.name} className="pd-hero-img" />
                ) : (
                    <div className="pd-hero-img-placeholder" style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f0f0' }}>
                        <span className="material-icons" style={{ fontSize: '48px', color: '#ccc' }}>inventory_2</span>
                    </div>
                )}
                <div className="pd-hero-overlay"></div>
            </div>

            {/* CONTENT CARD */}
            <div className="pd-glass-content">
                <div className="pd-main-header" style={{ borderBottom: '1px solid #eee', paddingBottom: '16px', marginBottom: '20px' }}>
                    <div className="pd-title-row">
                        <h1>{product.name}</h1>
                    </div>
                    <p className="pd-price-lg" style={{ fontSize: '24px', fontWeight: 'bold', color: '#111', marginTop: '8px' }}>
                        ₹{product.price} {isGrocery && product.unit && <span className="pd-unit" style={{ fontSize: '14px', color: '#888' }}>/ {product.unit}</span>}
                    </p>
                </div>

                {/* AVAILABLE STORES SECTION */}
                <div className="pd-available-stores-section">
                    <h3 style={{ marginBottom: '16px', color: '#222', fontSize: '18px' }}>Available Stores</h3>

                    {storesLoading ? (
                        <div style={{ textAlign: 'center', padding: '20px' }}><div className="spinner" style={{ margin: '0 auto' }}></div></div>
                    ) : availableStores.length === 0 ? (
                        <p style={{ color: '#666', textAlign: 'center', padding: '20px', background: '#f9f9f9', borderRadius: '8px' }}>No nearby stores currently have this product.</p>
                    ) : (
                        <div className="pd-stores-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {availableStores.map(store => (
                                <div key={store.id} className="pd-store-card" style={{ display: 'flex', alignItems: 'center', background: '#fff', padding: '12px', borderRadius: '12px', border: '1px solid #eee' }}>
                                    <div className="pd-store-img-wrap" style={{ width: '60px', height: '60px', borderRadius: '8px', overflow: 'hidden', flexShrink: 0, marginRight: '16px' }}>
                                        {(store.banner_image || store.store_image || store.image || store.shop_image) ? (
                                            <img src={store.banner_image || store.store_image || store.image || store.shop_image} alt={store.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        ) : (
                                            <div className="pd-store-placeholder" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5' }}>
                                                <span className="material-icons" style={{ color: '#ccc' }}>storefront</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="pd-store-info" style={{ flex: 1 }}>
                                        <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', color: '#111' }}>{store.name}</h4>
                                        <p className="pd-store-dist" style={{ margin: '0 0 4px 0', fontSize: '13px', color: '#666' }}>
                                            {store.calculatedDistance !== null
                                                ? formatDistance(store.calculatedDistance)
                                                : 'Distance unknown'} away
                                        </p>
                                        <p className="pd-store-status" style={{ margin: 0, fontSize: '12px', fontWeight: '600', color: store.status === 'Open' ? 'var(--color-primary)' : '#ef4444' }}>
                                            {store.status === 'Open' ? 'Open' : 'Closed'}
                                        </p>
                                    </div>
                                    <button
                                        className="pd-view-store-btn"
                                        onClick={() => navigate(`/customer/store/${store.id}`)}
                                        style={{ background: '#111', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', transition: 'background 0.2s' }}
                                        onMouseOver={(e) => e.target.style.background = '#333'}
                                        onMouseOut={(e) => e.target.style.background = '#111'}
                                    >
                                        View Store
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div style={{ paddingBottom: '40px' }}></div>
        </div>
    );
}
