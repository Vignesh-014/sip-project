import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { categories as localCategories, vendors as fallbackVendors, products as fallbackProducts } from '../../data/mockData';
import './StoreDiscovery.css';

export default function StoreDiscovery() {
    const navigate = useNavigate();
    const [vendors, setVendors] = useState(fallbackVendors);
    const [products, setProducts] = useState(fallbackProducts);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [showLocationMenu, setShowLocationMenu] = useState(false);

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

    const handleCategoryClick = (catName) => {
        setSelectedCategory(selectedCategory === catName ? null : catName);
    };

    if (loading) return <div className="loading-screen"><div className="loader"></div></div>;

    return (
        <div className="discovery-list-page cerquita-theme">
            {/* ZOMATO-STYLE REFINED HEADER */}
            <header className="zomato-header">
                <div className="header-main-row">
                    <div className="brand-side">
                        <h1 className="brand-name-dark">Cerquita</h1>
                    </div>

                    <div className="search-location-combined-bar">
                        <div
                            className="location-part"
                            onClick={() => setShowLocationMenu(!showLocationMenu)}
                        >
                            <span className="material-icons loc-icon">location_on</span>
                            <span className="loc-text">Hyderabad</span>
                            <span className={`material-icons arrow-icon ${showLocationMenu ? 'rotated' : ''}`}>arrow_drop_down</span>

                            <AnimatePresence>
                                {showLocationMenu && (
                                    <motion.div
                                        className="location-dropdown-menu"
                                        initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                        transition={{ duration: 0.15 }}
                                    >
                                        <div className="location-menu-item">
                                            <span className="material-icons gps-icon">my_location</span>
                                            <div className="menu-item-text">
                                                <span className="item-title">Detect current location</span>
                                                <span className="item-subtitle">Using GPS</span>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className="separator-line"></div>

                        <div className="search-part">
                            <span className="material-icons search-icon">search</span>
                            <input
                                type="text"
                                placeholder="Search for restaurant, cuisine or a dish"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </div>
            </header>

            <div className="discovery-content-scrollable">
                {/* CATEGORIES SECTION */}
                <section className="discovery-section">
                    <div className="section-header">
                        <h2>Categories</h2>
                        <button className="view-all-link">View All</button>
                    </div>
                    <div className="cat-scroller-neat">
                        {localCategories.map(cat => (
                            <div
                                key={cat.id}
                                className={`cat-item-neat ${selectedCategory === cat.name ? 'active' : ''}`}
                                onClick={() => handleCategoryClick(cat.name)}
                            >
                                <div className="cat-icon-circle">
                                    {cat.image ? (
                                        <img src={cat.image} alt={cat.name} className="cat-img" />
                                    ) : (
                                        <span className="material-icons">{cat.icon}</span>
                                    )}
                                </div>
                                <span className="cat-label-neat">{cat.name}</span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* NEARBY STORES SECTION */}
                <section className="discovery-section">
                    <div className="section-header">
                        <h2>Nearby Stores</h2>
                        <div className="location-context">
                            <span className="material-icons">location_on</span>
                            Current Location
                        </div>
                    </div>
                    <div className="stores-carousel-neat">
                        {filteredVendors.map(vendor => (
                            <motion.div
                                className="store-card-mini"
                                key={vendor.id}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => navigate(`/customer/store/${vendor.id}?search=${searchQuery}`)}
                            >
                                <div className="store-mini-img">
                                    <img src={vendor.image} alt={vendor.name} />
                                    {vendor.rating > 4.4 && <div className="status-mini">OPEN</div>}
                                </div>
                                <div className="store-mini-info">
                                    <h3>{vendor.name}</h3>
                                    <div className="meta-mini">
                                        <span className="val-star">★ {vendor.rating}</span>
                                        <span className="val-dist">({vendor.distance} km)</span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>

                {/* FEATURED PRODUCTS SECTION */}
                <section className="discovery-section">
                    <div className="section-header">
                        <h2>Featured Products</h2>
                    </div>
                    <div className="products-grid-neat">
                        {products.slice(0, 10).map((product, j) => (
                            <motion.div
                                className="product-card-neat"
                                key={product.id}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => navigate(`/customer/product/${product.id}`, { state: { product } })}
                            >
                                <div className="product-neat-img">
                                    <img src={product.image} alt={product.name} />
                                </div>
                                <div className="product-neat-body">
                                    <span className="stock-badge">IN STOCK</span>
                                    <h3>{product.name}</h3>
                                    <p className="price-bold">₹{product.price} - ₹{product.price + 200}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
}
