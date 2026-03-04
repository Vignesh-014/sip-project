import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, getDocs, query, where, limit, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import './VendorDashboard.css';

// Component for animated numbers
function AnimatedNumber({ value }) {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        let start = 0;
        const end = parseInt(value);
        if (start === end) return;

        let totalMiliseconds = 1000;
        let incrementTime = (totalMiliseconds / end) > 10 ? (totalMiliseconds / end) : 10;

        let timer = setInterval(() => {
            start += Math.ceil(end / (totalMiliseconds / incrementTime));
            if (start >= end) {
                setDisplayValue(end);
                clearInterval(timer);
            } else {
                setDisplayValue(start);
            }
        }, incrementTime);

        return () => clearInterval(timer);
    }, [value]);

    return <span>{displayValue.toLocaleString()}</span>;
}

export default function VendorDashboard() {
    const { user } = useAuth();
    const [isLive, setIsLive] = useState(true);
    const [stats, setStats] = useState({
        revenue: 12450,
        orders: 12,
        visits: 458,
        lowStock: 3
    });
    const [recentOrders, setRecentOrders] = useState([
        { id: '#ORD-7721', customer: 'Aditi Sharma', amount: 450, status: 'New' },
        { id: '#ORD-7718', customer: 'Rahul Verma', amount: 1200, status: 'Processing' },
        { id: '#ORD-7715', customer: 'Priya Patel', amount: 890, status: 'Ready' }
    ]);
    const [lowStockProducts, setLowStockProducts] = useState([
        { id: 1, name: 'Organic Honey', image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=100&q=80', stock: 2 },
        { id: 2, name: 'Handmade Soap', image: 'https://images.unsplash.com/photo-1600857062241-98e5dba7f214?auto=format&fit=crop&w=100&q=80', stock: 5 }
    ]);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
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
            className="vendor-dashboard-premium"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            {/* 1️⃣ TOP HEADER SECTION */}
            <header className="vd-header-section">
                <div className="vd-header-left">
                    <div className="vd-profile-img-wrapper">
                        <img
                            src={user?.photoURL || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80'}
                            alt="Vendor Logo"
                            className="vd-vendor-logo"
                        />
                    </div>
                    <div className="vd-store-info">
                        <h1 className="vd-store-name">{user?.shopName || 'Cerquita Artisan Store'}</h1>
                        <span className="vd-vendor-id">Vendor ID: {user?.uid?.slice(0, 8).toUpperCase() || 'VND-2024'}</span>
                    </div>
                </div>
                <div className="vd-header-right">
                    <button className="vd-icon-btn">
                        <span className="icon">notifications</span>
                        <div className="notification-dot" />
                    </button>
                    <button className="vd-icon-btn">
                        <span className="icon">settings</span>
                    </button>
                </div>
            </header>

            <div className="vd-verification-badge-container">
                <div className="vd-verified-badge">
                    <span className="icon">verified</span>
                    <span>Verified Cerquita Partner</span>
                </div>
            </div>

            {/* 2️⃣ LIVE STATUS CARD */}
            <motion.section className="vd-status-container" variants={itemVariants}>
                <div className={`vd-live-card ${!isLive ? 'is-off' : ''}`}>
                    <div className="vd-live-content">
                        <div className="vd-live-text">
                            <h3>Live on Map</h3>
                            <p>Your store is visible to nearby customers</p>
                        </div>
                        <div
                            className={`vd-toggle ${isLive ? 'active' : ''}`}
                            onClick={() => setIsLive(!isLive)}
                        >
                            <div className="vd-toggle-handle" />
                        </div>
                    </div>
                    <div className="vd-map-preview">
                        <div className="vd-map-placeholder">
                            <span className="icon">location_on</span>
                            <span>Live Map View active</span>
                        </div>
                    </div>
                </div>
            </motion.section>

            {/* 3️⃣ QUICK OVERVIEW CARDS (2x grid) */}
            <section className="vd-stats-grid">
                <motion.div className="vd-stat-card" variants={itemVariants} whileHover={{ y: -5 }}>
                    <div className="vd-stat-icon-wrapper revenue">
                        <span className="icon">payments</span>
                    </div>
                    <div className="vd-stat-details">
                        <span className="vd-stat-value">₹<AnimatedNumber value={stats.revenue} /></span>
                        <span className="vd-stat-label">Total Revenue</span>
                        <span className="vd-stat-change positive">+12.5%</span>
                    </div>
                </motion.div>

                <motion.div className="vd-stat-card" variants={itemVariants} whileHover={{ y: -5 }}>
                    <div className="vd-stat-icon-wrapper orders">
                        <span className="icon">shopping_bag</span>
                    </div>
                    <div className="vd-stat-details">
                        <span className="vd-stat-value"><AnimatedNumber value={stats.orders} /></span>
                        <span className="vd-stat-label">Orders Today</span>
                        <span className="vd-stat-change positive">+2</span>
                    </div>
                </motion.div>

                <motion.div className="vd-stat-card" variants={itemVariants} whileHover={{ y: -5 }}>
                    <div className="vd-stat-icon-wrapper visits">
                        <span className="icon">groups</span>
                    </div>
                    <div className="vd-stat-details">
                        <span className="vd-stat-value"><AnimatedNumber value={stats.visits} /></span>
                        <span className="vd-stat-label">Store Visits</span>
                        <span className="vd-stat-change positive">+8%</span>
                    </div>
                </motion.div>

                <motion.div className="vd-stat-card" variants={itemVariants} whileHover={{ y: -5 }}>
                    <div className="vd-stat-icon-wrapper stock">
                        <span className="icon">warning</span>
                    </div>
                    <div className="vd-stat-details">
                        <span className="vd-stat-value"><AnimatedNumber value={stats.lowStock} /></span>
                        <span className="vd-stat-label">Low Stock</span>
                        <span className="vd-stat-change negative">Critical</span>
                    </div>
                </motion.div>
            </section>

            {/* 4️⃣ QUICK ACTION BUTTONS */}
            <section className="vd-actions-section">
                <h2 className="vd-section-title">Quick Actions</h2>
                <div className="vd-actions-stack">
                    <motion.button
                        className="vd-action-btn"
                        variants={itemVariants}
                        whileTap={{ scale: 0.98 }}
                    >
                        <span className="icon">add_circle_outline</span>
                        <span>Add New Product</span>
                    </motion.button>
                    <motion.button
                        className="vd-action-btn"
                        variants={itemVariants}
                        whileTap={{ scale: 0.98 }}
                    >
                        <span className="icon">inventory_2</span>
                        <span>View Inventory</span>
                    </motion.button>
                    <motion.button
                        className="vd-action-btn"
                        variants={itemVariants}
                        whileTap={{ scale: 0.98 }}
                    >
                        <span className="icon">assignment</span>
                        <span>View Orders</span>
                    </motion.button>
                </div>
            </section>

            {/* 5️⃣ RECENT ORDERS PREVIEW */}
            <section className="vd-recent-orders-section">
                <div className="vd-section-header">
                    <h2 className="vd-section-title">Recent Orders</h2>
                    <button className="vd-view-all-btn">View All</button>
                </div>
                <div className="vd-orders-list">
                    {recentOrders.map((order, idx) => (
                        <motion.div
                            key={order.id}
                            className="vd-order-card"
                            variants={itemVariants}
                        >
                            <div className="vd-order-main">
                                <div className="vd-order-info">
                                    <span className="vd-order-id">{order.id}</span>
                                    <span className="vd-order-customer">{order.customer}</span>
                                </div>
                                <div className="vd-order-amount">₹{order.amount}</div>
                            </div>
                            <div className="vd-order-footer">
                                <span className={`vd-status-badge ${order.status.toLowerCase()}`}>
                                    {order.status}
                                </span>
                                <button className="vd-accept-btn">Accept</button>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* 6️⃣ LOW STOCK ALERT SECTION */}
            <section className="vd-inventory-alerts-section">
                <h2 className="vd-section-title">Inventory Alerts</h2>
                <div className="vd-alerts-list">
                    {lowStockProducts.map(product => (
                        <motion.div
                            key={product.id}
                            className="vd-alert-item"
                            variants={itemVariants}
                        >
                            <div className="vd-alert-product">
                                <img src={product.image} alt={product.name} />
                                <div className="vd-alert-product-info">
                                    <span className="vd-alert-name">{product.name}</span>
                                    <span className="vd-alert-stock">Only {product.stock} units left</span>
                                </div>
                            </div>
                            <button className="vd-restock-btn">Restock</button>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* 7️⃣ BOTTOM NAVIGATION BAR */}
            <nav className="vd-bottom-nav">
                <div className="vd-nav-item active">
                    <span className="icon">dashboard</span>
                    <span>Dashboard</span>
                </div>
                <div className="vd-nav-item">
                    <span className="icon">inventory</span>
                    <span>Inventory</span>
                </div>
                <div className="vd-nav-item">
                    <span className="icon">shopping_cart</span>
                    <span>Orders</span>
                </div>
                <div className="vd-nav-item">
                    <span className="icon">analytics</span>
                    <span>Analytics</span>
                </div>
                <div className="vd-nav-item">
                    <span className="icon">person</span>
                    <span>Profile</span>
                </div>
            </nav>
        </motion.div>
    );
}
