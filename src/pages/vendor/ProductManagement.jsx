import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import './ProductManagement.css';

export default function ProductManagement() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const shopId = searchParams.get('shopId');

    const [products, setProducts] = useState([]);
    const [shops, setShops] = useState([]);
    const [loading, setLoading] = useState(true);

    const [editingProduct, setEditingProduct] = useState(null);
    const [isSavingEdit, setIsSavingEdit] = useState(false);

    const [deletingProductId, setDeletingProductId] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        if (user?.uid) {
            fetchShops();
        }
    }, [user?.uid]);

    useEffect(() => {
        if (shopId) {
            fetchProducts();
        } else if (shops.length > 0) {
            setSearchParams({ shopId: shops[0].id }, { replace: true });
        }
    }, [shopId, shops]);

    const fetchShops = async () => {
        try {
            const q = query(collection(db, 'vendors_shops'), where('vendor_id', '==', user.uid));
            const snap = await getDocs(q);
            const shopList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setShops(shopList);
            if (shopList.length === 0) setLoading(false);
        } catch (err) {
            console.error('Error fetching shops:', err);
        }
    };

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const q = query(collection(db, 'shop_products'), where('shop_id', '==', shopId));
            const querySnapshot = await getDocs(q);
            const productsList = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setProducts(productsList);
        } catch (error) {
            console.error('Error fetching products:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleAvailability = async (id, currentStatus) => {
        try {
            const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
            await updateDoc(doc(db, 'shop_products', id), {
                status: newStatus
            });
            setProducts(prev => prev.map(p => p.id === id ? { ...p, status: newStatus } : p));
        } catch (error) {
            console.error('Error toggling availability:', error);
        }
    };

    const handleDeleteClick = (id) => {
        setDeletingProductId(id);
    };

    const confirmDeleteProduct = async () => {
        if (!deletingProductId) return;
        setIsDeleting(true);
        try {
            await deleteDoc(doc(db, 'shop_products', deletingProductId));
            setProducts(prev => prev.filter(p => p.id !== deletingProductId));
            setDeletingProductId(null);
        } catch (error) {
            console.error('Error deleting product:', error);
            alert('Failed to delete product.');
        } finally {
            setIsDeleting(false);
        }
    };

    const handleEditClick = (product) => {
        setEditingProduct({ ...product }); // create copy for editing
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditingProduct(prev => ({ ...prev, [name]: value }));
    };

    const saveEditProduct = async () => {
        if (!editingProduct) return;
        setIsSavingEdit(true);
        try {
            await updateDoc(doc(db, 'shop_products', editingProduct.id), {
                name: editingProduct.name,
                price: Number(editingProduct.price),
                stock_quantity: Number(editingProduct.stock_quantity),
                category: editingProduct.category
            });
            setProducts(prev => prev.map(p => p.id === editingProduct.id ? { ...p, ...editingProduct, price: Number(editingProduct.price), stock_quantity: Number(editingProduct.stock_quantity) } : p));
            setEditingProduct(null);
        } catch (error) {
            console.error('Error updating product:', error);
            alert('Failed to update product.');
        } finally {
            setIsSavingEdit(false);
        }
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: { y: 0, opacity: 1, transition: { duration: 0.4 } }
    };

    if (shops.length === 0 && !loading) {
        return (
            <div className="product-mgmt-premium pm-empty-state">
                <span className="material-icons">storefront</span>
                <h2>No Stores Registered</h2>
                <p>You need to create a shop before adding products.</p>
                <button className="pm-add-btn" onClick={() => navigate('/vendor/setup-shop')}>
                    Create Shop Now
                </button>
            </div>
        );
    }

    return (
        <motion.div
            className="product-mgmt-premium"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            <header className="pm-header">
                <div className="pm-header-left">
                    <button className="pm-back-btn" onClick={() => navigate(-1)}>
                        <span className="material-icons">arrow_back</span>
                    </button>
                    <div className="pm-header-text">
                        <h1 className="pm-title">Manage Products</h1>
                        <p className="pm-subtitle">Manage items for your selected store</p>
                    </div>
                </div>
            </header>

            <div className="pm-store-selector-top">
                <div className="pm-select-group">
                    <label>Select Store</label>
                    <select
                        value={shopId || ''}
                        onChange={(e) => setSearchParams({ shopId: e.target.value })}
                        className="pm-modern-select"
                    >
                        {shops.map(s => (
                            <option key={s.id} value={s.id}>{s.business_name}</option>
                        ))}
                    </select>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="pm-add-btn-top" onClick={() => navigate(`/vendor/add-product?shopId=${shopId}`)}>
                        <span className="material-icons">add</span>
                        Add Product
                    </button>
                    <button className="pm-add-btn-top pm-manage-stock-btn" onClick={() => { }}>
                        <span className="material-icons">inventory</span>
                        Manage Stock
                    </button>
                </div>
            </div>

            <div className="pm-product-grid">
                <AnimatePresence mode="wait">
                    {loading ? (
                        <div className="pm-loading">
                            <div className="loader"></div>
                            <p>Loading inventory...</p>
                        </div>
                    ) : products.length === 0 ? (
                        <div className="pm-empty">
                            <span className="material-icons">inventory_2</span>
                            <h3>No products added to this store yet.</h3>
                            <button className="pm-add-first-btn" onClick={() => navigate(`/vendor/add-product?shopId=${shopId}`)}>
                                Add First Product
                            </button>
                        </div>
                    ) : (
                        products.map((p) => (
                            <motion.div
                                key={p.id}
                                className="pm-product-card-v2"
                                variants={itemVariants}
                                exit={{ opacity: 0, scale: 0.95 }}
                                layout
                            >
                                <div className="pm-card-img-wrap">
                                    {(p.image || p.product_image) ? (
                                        <img src={p.image || p.product_image} alt={p.name} />
                                    ) : (
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5', height: '100%', width: '100%', minHeight: '150px' }}>
                                            <span className="material-icons" style={{ color: '#ccc', fontSize: '48px' }}>inventory_2</span>
                                        </div>
                                    )}
                                    <div className="pm-card-badges">
                                        <span className="badge-category">{p.category}</span>
                                    </div>
                                </div>
                                <div className="pm-card-body">
                                    <div className="pm-card-header">
                                        <h3>{p.name}</h3>
                                        <div className="pm-card-actions">
                                            <button className="action-btn edit" onClick={() => handleEditClick(p)}>
                                                <span className="material-icons-outlined">edit</span>
                                            </button>
                                            <button className="action-btn delete" onClick={() => handleDeleteClick(p.id)}>
                                                <span className="material-icons-outlined">delete</span>
                                            </button>
                                        </div>
                                    </div>

                                    <p className="pm-card-price">₹{p.price}</p>

                                    <div className="pm-card-stats">
                                        <div className="stat">
                                            <span className="label">Stock:</span>
                                            <span className="value">{p.stock_quantity || 0}</span>
                                        </div>
                                    </div>

                                    <div className="pm-card-footer">
                                        <div className="availability-toggle-wrap">
                                            <span className={`status-label ${p.status === 'active' ? 'active' : ''}`}>
                                                {p.status === 'active' ? 'Available' : 'Paused'}
                                            </span>
                                            <div
                                                className={`custom-toggle ${p.status === 'active' ? 'on' : ''}`}
                                                onClick={() => toggleAvailability(p.id, p.status)}
                                            >
                                                <div className="toggle-thumb" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))
                    )}
                </AnimatePresence>
            </div>
            <div className="pm-bottom-spacer" />

            {/* Edit Product Modal */}
            <AnimatePresence>
                {editingProduct && (
                    <motion.div
                        className="pm-modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <motion.div
                            className="pm-modal-content"
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                        >
                            <div className="pm-modal-header">
                                <h2>Edit Product</h2>
                                <button className="pm-close-btn" onClick={() => setEditingProduct(null)}>
                                    <span className="material-icons">close</span>
                                </button>
                            </div>
                            <div className="pm-modal-body">
                                <div className="pm-form-group">
                                    <label>Product Name</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={editingProduct.name || ''}
                                        onChange={handleEditChange}
                                        className="pm-input"
                                    />
                                </div>
                                <div className="pm-form-row">
                                    <div className="pm-form-group">
                                        <label>Price (₹)</label>
                                        <input
                                            type="number"
                                            name="price"
                                            value={editingProduct.price || ''}
                                            onChange={handleEditChange}
                                            className="pm-input"
                                        />
                                    </div>
                                    <div className="pm-form-group">
                                        <label>Stock Quantity</label>
                                        <input
                                            type="number"
                                            name="stock_quantity"
                                            value={editingProduct.stock_quantity || ''}
                                            onChange={handleEditChange}
                                            className="pm-input"
                                        />
                                    </div>
                                </div>
                                <div className="pm-form-group">
                                    <label>Category</label>
                                    <input
                                        type="text"
                                        name="category"
                                        value={editingProduct.category || ''}
                                        onChange={handleEditChange}
                                        className="pm-input"
                                    />
                                </div>
                            </div>
                            <div className="pm-modal-footer">
                                <button className="pm-btn-cancel" onClick={() => setEditingProduct(null)} disabled={isSavingEdit}>
                                    Cancel
                                </button>
                                <button className="pm-btn-save" onClick={saveEditProduct} disabled={isSavingEdit}>
                                    {isSavingEdit ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Delete Confirmation Modal */}
            <AnimatePresence>
                {deletingProductId && (
                    <motion.div
                        className="pm-modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <motion.div
                            className="pm-modal-content pm-delete-modal"
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                        >
                            <div className="pm-modal-header danger-header">
                                <span className="material-icons">warning</span>
                                <h2>Delete Product?</h2>
                            </div>
                            <div className="pm-modal-body text-center">
                                <p>Are you sure you want to delete this product?</p>
                                <p className="pm-text-muted">This action cannot be undone.</p>
                            </div>
                            <div className="pm-modal-footer">
                                <button className="pm-btn-cancel" onClick={() => setDeletingProductId(null)} disabled={isDeleting}>
                                    Cancel
                                </button>
                                <button className="pm-btn-delete" onClick={confirmDeleteProduct} disabled={isDeleting}>
                                    {isDeleting ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}
