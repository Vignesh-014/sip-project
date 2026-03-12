import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, query, where, getDocs, doc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import './VendorDashboard.css';

export default function VendorDashboard() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [shops, setShops] = useState([]);
    const [loadingShops, setLoadingShops] = useState(false);
    const [selectedShop, setSelectedShop] = useState(null);
    const [shopProducts, setShopProducts] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [activeMenu, setActiveMenu] = useState(null);
    const [storeToDelete, setStoreToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (user?.uid) {
            fetchShops();
        }
    }, [user?.uid]);

    const fetchShops = async () => {
        setLoadingShops(true);
        try {
            const q = query(collection(db, 'vendors_shops'), where('vendor_id', '==', user.uid));
            const shopSnap = await getDocs(q);
            const shopList = [];

            for (const docRef of shopSnap.docs) {
                const shopData = { id: docRef.id, ...docRef.data() };
                const pq = query(collection(db, 'shop_products'), where('shop_id', '==', docRef.id));
                const pSnap = await getDocs(pq);
                shopData.productCount = pSnap.size;
                shopList.push(shopData);
            }

            setShops(shopList);
        } catch (err) {
            console.error('Error fetching shops:', err);
        } finally {
            setLoadingShops(false);
        }
    };

    const handleStoreClick = async (shop) => {
        if (selectedShop?.id === shop.id) {
            setSelectedShop(null);
            setShopProducts([]);
            return;
        }
        setSelectedShop(shop);
        setLoadingProducts(true);
        try {
            const pq = query(collection(db, 'shop_products'), where('shop_id', '==', shop.id));
            const pSnap = await getDocs(pq);
            const products = pSnap.docs.map(d => ({ id: d.id, ...d.data() }));
            setShopProducts(products);
        } catch (err) {
            console.error('Error fetching products:', err);
        } finally {
            setLoadingProducts(false);
        }
    };

    const toggleMenu = (e, shopId) => {
        e.stopPropagation();
        setActiveMenu(activeMenu === shopId ? null : shopId);
    };

    const handleEditStore = (e, shop) => {
        e.stopPropagation();
        setActiveMenu(null);
        // Note: Assumes /vendor/setup-shop can take an edit param or we just redirect there
        navigate(`/vendor/setup-shop?edit=${shop.id}`);
    };

    const handleViewStore = (e, shop) => {
        e.stopPropagation();
        setActiveMenu(null);
        handleStoreClick(shop); // Just expands the card inline
    };

    const handleDeleteClick = (e, shop) => {
        e.stopPropagation();
        setActiveMenu(null);
        setStoreToDelete(shop);
    };

    const confirmDeleteStore = async () => {
        if (!storeToDelete || !user?.uid) return;

        // Security check
        if (storeToDelete.vendor_id !== user.uid && storeToDelete.vendorId !== user.uid) {
            alert('Unauthorized to delete this store.');
            setStoreToDelete(null);
            return;
        }

        setIsDeleting(true);

        try {
            // Delete all products associated with this store
            const pq = query(collection(db, 'shop_products'), where('shop_id', '==', storeToDelete.id));
            const pSnap = await getDocs(pq);

            // Wait: since there can be many, loop docs sequentially (or batch them if < 500)
            const batch = writeBatch(db);
            pSnap.docs.forEach(d => {
                batch.delete(d.ref);
            });
            await batch.commit();

            // Delete from vendors_shops
            await deleteDoc(doc(db, 'vendors_shops', storeToDelete.id));

            // Delete from vendors (map collection)
            await deleteDoc(doc(db, 'vendors', storeToDelete.id));

            // Remove from UI
            setShops(prev => prev.filter(s => s.id !== storeToDelete.id));
            if (selectedShop?.id === storeToDelete.id) {
                setSelectedShop(null);
                setShopProducts([]);
            }

            setSuccessMessage('Store deleted successfully.');
            setTimeout(() => setSuccessMessage(''), 3000);
            setStoreToDelete(null);
        } catch (err) {
            console.error('Error deleting store:', err);
            alert('Failed to delete store. Please try again.');
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="vd-dashboard-root">
            {/* Header */}
            <header className="vd-main-header">
                <div className="vd-title-group">
                    <h1 className="vd-page-title">Vendor Dashboard</h1>
                    <p className="vd-page-subtitle">Manage your marketplace presence</p>
                </div>
            </header>

            <div className="vd-content-container">
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="vd-tab-content"
                >
                    {/* Action Buttons Row */}
                    <div className="vd-actions-row">
                        <button className="vd-btn-primary" onClick={() => navigate('/vendor/setup-shop')}>
                            <span className="material-icons">add_business</span>
                            Add Shop Details
                        </button>
                    </div>

                    {/* YOUR STORES SECTION */}
                    <section className="vd-section">
                        <h2 className="vd-section-label">YOUR STORES</h2>

                        {loadingShops ? (
                            <div className="vd-loading-state">Loading stores...</div>
                        ) : shops.length === 0 ? (
                            <div className="vd-empty-box">
                                <span className="material-icons vd-empty-icon">storefront</span>
                                <p>No stores registered yet.</p>
                                <button className="vd-create-shop-btn" onClick={() => navigate('/vendor/setup-shop')}>
                                    Create First Shop
                                </button>
                            </div>
                        ) : (
                            <div className="vd-stores-grid">
                                {shops.map(shop => (
                                    <div key={shop.id}>
                                        {/* Store Card */}
                                        <div
                                            className={`vd-store-card-premium ${selectedShop?.id === shop.id ? 'active' : ''}`}
                                            onClick={() => handleStoreClick(shop)}
                                        >
                                            <div className="vd-card-left">
                                                {(shop.image || shop.store_image) ? (
                                                    <img src={shop.image || shop.store_image} alt={shop.business_name} />
                                                ) : (
                                                    <div className="vd-img-placeholder">
                                                        <span className="material-icons">store</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="vd-card-right">
                                                <div className="vd-card-info">
                                                    <h3>{shop.business_name}</h3>
                                                    <div className="vd-card-meta-top">
                                                        <span className="category">{shop.category}</span>

                                                        <div className="vd-store-options">
                                                            <button
                                                                className="vd-options-btn"
                                                                onClick={(e) => toggleMenu(e, shop.id)}
                                                            >
                                                                <span className="material-icons">more_vert</span>
                                                            </button>
                                                            {activeMenu === shop.id && (
                                                                <div className="vd-options-menu">
                                                                    <button onClick={(e) => handleViewStore(e, shop)}>
                                                                        <span className="material-icons">visibility</span> View Store
                                                                    </button>
                                                                    <button onClick={(e) => handleEditStore(e, shop)}>
                                                                        <span className="material-icons">edit</span> Edit Store
                                                                    </button>
                                                                    <button className="delete" onClick={(e) => handleDeleteClick(e, shop)}>
                                                                        <span className="material-icons">delete</span> Delete Store
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <p className="location">
                                                        <span className="material-icons">location_on</span>
                                                        {shop.city}
                                                    </p>
                                                </div>
                                                <div className="vd-card-action-area">
                                                    <div className="vd-prod-count">
                                                        Total Products: <b>{shop.productCount || 0}</b>
                                                    </div>
                                                    <span className="vd-expand-hint">
                                                        {selectedShop?.id === shop.id ? 'Click to collapse' : 'Click to view'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Inline Store Expansion */}
                                        <AnimatePresence>
                                            {selectedShop?.id === shop.id && (
                                                <motion.div
                                                    className="vd-store-expanded"
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                                                >
                                                    {/* Store Banner */}
                                                    <div className="vd-store-banner">
                                                        {(selectedShop.banner_image || selectedShop.store_image || selectedShop.image) ? (
                                                            <img src={selectedShop.banner_image || selectedShop.store_image || selectedShop.image} alt={selectedShop.business_name} />
                                                        ) : (
                                                            <div className="vd-banner-placeholder">
                                                                <span className="material-icons">storefront</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Store Info */}
                                                    <div className="vd-store-info">
                                                        <h2 className="vd-store-name">{selectedShop.business_name}</h2>
                                                        <div className="vd-store-meta">
                                                            <span className="vd-store-category">{selectedShop.category}</span>

                                                        </div>
                                                        <p className="vd-store-location">
                                                            <span className="material-icons">location_on</span>
                                                            {selectedShop.city}
                                                        </p>
                                                    </div>

                                                    {/* Products Section */}
                                                    <div className="vd-products-section">
                                                        <h3 className="vd-products-heading">PRODUCTS</h3>

                                                        {loadingProducts ? (
                                                            <div className="vd-loading-state">Loading products...</div>
                                                        ) : shopProducts.length === 0 ? (
                                                            <div className="vd-no-products">
                                                                <span className="material-icons">inventory_2</span>
                                                                <p>No products added yet</p>
                                                                <button
                                                                    className="vd-btn-primary"
                                                                    onClick={() => navigate(`/vendor/add-product?shopId=${selectedShop.id}`)}
                                                                >
                                                                    <span className="material-icons">add_circle</span>
                                                                    Add First Product
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="vd-products-grid">
                                                                {shopProducts.map(product => (
                                                                    <div key={product.id} className="vd-product-card">
                                                                        <div className="vd-product-img-wrap">
                                                                            {(product.image || product.product_image) ? (
                                                                                <img src={product.image || product.product_image} alt={product.name} />
                                                                            ) : (
                                                                                <div className="vd-product-img-placeholder">
                                                                                    <span className="material-icons">image</span>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        <div className="vd-product-info">
                                                                            <h4 className="vd-product-name">{product.name}</h4>
                                                                            <p className="vd-product-price">₹{product.price}</p>
                                                                            <div className="vd-product-stock">
                                                                                <span>Stock: {product.stock_quantity || 0}</span>
                                                                            </div>
                                                                            <div className="vd-product-actions">
                                                                                <button
                                                                                    className="vd-prod-action-btn edit"
                                                                                    onClick={(e) => { e.stopPropagation(); navigate(`/vendor/edit-product/${product.id}`); }}
                                                                                >
                                                                                    <span className="material-icons">edit</span>
                                                                                </button>
                                                                                <button
                                                                                    className="vd-prod-action-btn delete"
                                                                                    onClick={(e) => { e.stopPropagation(); handleDeleteProduct(product.id); }}
                                                                                >
                                                                                    <span className="material-icons">delete</span>
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </motion.div>
            </div>

            {/* Success Toast */}
            <AnimatePresence>
                {successMessage && (
                    <motion.div
                        className="vd-toast-success"
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                    >
                        <span className="material-icons">check_circle</span>
                        {successMessage}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Delete Confirmation Modal */}
            <AnimatePresence>
                {storeToDelete && (
                    <motion.div
                        className="vd-modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !isDeleting && setStoreToDelete(null)}
                    >
                        <motion.div
                            className="vd-modal-content"
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="vd-modal-header">
                                <span className="material-icons vd-modal-icon-danger">warning</span>
                                <h2>Delete Store?</h2>
                            </div>
                            <div className="vd-modal-body">
                                <p>Are you sure you want to delete <strong>{storeToDelete.business_name}</strong>?</p>
                                <p className="vd-modal-warning">All products associated with this store will also be removed. This action cannot be undone.</p>
                            </div>
                            <div className="vd-modal-actions">
                                <button
                                    className="vd-btn-cancel"
                                    onClick={() => setStoreToDelete(null)}
                                    disabled={isDeleting}
                                >
                                    Cancel
                                </button>
                                <button
                                    className="vd-btn-delete"
                                    onClick={confirmDeleteStore}
                                    disabled={isDeleting}
                                >
                                    {isDeleting ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
