import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { products } from '../../data/mockData';
import './ProductManagement.css';

export default function ProductManagement() {
    const navigate = useNavigate();
    const [vendorProducts, setVendorProducts] = useState(products.filter(p => p.vendorId === 1));
    const [search, setSearch] = useState('');

    const filtered = vendorProducts.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase())
    );

    const toggleStock = (id) => {
        setVendorProducts(prev => prev.map(p =>
            p.id === id ? { ...p, inStock: !p.inStock, stockQty: p.inStock ? 0 : 50 } : p
        ));
    };

    const deleteProduct = (id) => {
        setVendorProducts(prev => prev.filter(p => p.id !== id));
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: {
            y: 0,
            opacity: 1,
            transition: { duration: 0.4, ease: "easeOut" }
        }
    };

    return (
        <motion.div
            className="product-mgmt-premium"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            <div className="pm-header">
                <div>
                    <h1 className="pm-title">Inventory</h1>
                    <p className="pm-subtitle">{vendorProducts.length} items in your store</p>
                </div>
                <button className="pm-add-btn" onClick={() => navigate('/vendor/add-product')}>
                    <span className="icon">add</span>
                    <span>Add Item</span>
                </button>
            </div>

            <div className="pm-search-container">
                <div className="pm-search-wrapper">
                    <span className="icon">search</span>
                    <input
                        type="text"
                        placeholder="Search products..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pm-search-input"
                    />
                </div>
            </div>

            <div className="pm-product-list">
                {filtered.map((p) => (
                    <motion.div
                        key={p.id}
                        className="pm-product-card"
                        variants={itemVariants}
                    >
                        <div className="pm-card-top">
                            <img src={p.image} alt={p.name} className="pm-product-img" />
                            <div className="pm-product-details">
                                <h3 className="pm-name">{p.name}</h3>
                                <span className="pm-category">{p.category}</span>
                                <div className="pm-price-tag">₹{p.price}</div>
                            </div>
                            <div className="pm-card-actions">
                                <button className="pm-icon-btn" onClick={() => navigate('/vendor/add-product')}>
                                    <span className="icon">edit</span>
                                </button>
                                <button className="pm-icon-btn delete" onClick={() => deleteProduct(p.id)}>
                                    <span className="icon">delete</span>
                                </button>
                            </div>
                        </div>
                        <div className="pm-card-bottom">
                            <div className="pm-stock-info">
                                <span className={`pm-stock-status ${p.inStock ? 'in' : 'out'}`}>
                                    {p.inStock ? 'In Stock' : 'Out of Stock'}
                                </span>
                                <span className="pm-stock-qty">{p.stockQty} units</span>
                            </div>
                            <div
                                className={`pm-stock-toggle ${p.inStock ? 'active' : ''}`}
                                onClick={() => toggleStock(p.id)}
                            >
                                <div className="pm-toggle-thumb" />
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Bottom Nav Spacer */}
            <div className="pm-bottom-spacer" />
        </motion.div>
    );
}
