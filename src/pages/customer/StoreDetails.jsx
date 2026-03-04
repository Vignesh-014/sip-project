import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { db } from '../../firebase';
import { vendors as fallbackVendors, products as fallbackProducts } from '../../data/mockData';
import ProductCard from '../../components/ProductCard';
import './StoreDetails.css';

export default function StoreDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const searchQuery = searchParams.get('search') || '';

    const [vendor, setVendor] = useState(null);
    const [vendorProducts, setVendorProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchVendorData = async () => {
            try {
                // Try Firestore first
                const vDoc = await getDoc(doc(db, 'vendors', id));
                if (vDoc.exists()) {
                    setVendor({ id: vDoc.id, ...vDoc.data() });
                } else {
                    // Fallback to mock
                    const mockV = fallbackVendors.find(v => v.id.toString() === id.toString());
                    setVendor(mockV);
                }

                const pRef = collection(db, 'products');
                const q = query(pRef, where('vendorId', 'in', [id, parseInt(id)]));
                const pSnap = await getDocs(q);

                if (!pSnap.empty) {
                    setVendorProducts(pSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                } else {
                    const mockP = fallbackProducts.filter(p => (p.vendorId || p.storeId).toString() === id.toString());
                    setVendorProducts(mockP);
                }
            } catch (err) {
                console.error("Error:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchVendorData();
    }, [id]);

    const filteredProducts = useMemo(() => {
        if (!searchQuery) return vendorProducts;
        return [
            ...vendorProducts.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())),
            ...vendorProducts.filter(p => !p.name.toLowerCase().includes(searchQuery.toLowerCase()))
        ];
    }, [vendorProducts, searchQuery]);

    const handleNavigate = () => {
        if (vendor) {
            window.open(`https://www.google.com/maps/dir/?api=1&destination=${vendor.lat},${vendor.lng}`, '_blank');
        }
    };

    if (loading) return <div className="loading-screen"><div className="loader"></div></div>;
    if (!vendor) return <div className="error-screen">Store not found</div>;

    return (
        <div className="store-page-premium">
            {/* STICKY TOP NAVIGATION */}
            <div className="store-nav-premium">
                <button className="nav-btn-glass" onClick={() => navigate(-1)}>
                    <span className="material-icons">arrow_back</span>
                </button>
                <div className="nav-title-glass">{vendor.name}</div>
                <button className="nav-btn-glass">
                    <span className="material-icons">share</span>
                </button>
            </div>

            {/* HERO SECTION */}
            <div className="store-hero-premium">
                <img src={vendor.image} alt={vendor.name} className="hero-img-full" />
                <div className="hero-gradient-overlay"></div>
                <div className="store-status-pill">OPEN NOW</div>
            </div>

            {/* FLOATING GLASS CARD */}
            <div className="store-glass-card">
                <div className="glass-header">
                    <div className="glass-title-group">
                        <h1>{vendor.name}</h1>
                        <p className="glass-category">{vendor.category} • {vendor.city}</p>
                    </div>
                    <div className="glass-rating-box">
                        <span className="material-icons">star</span>
                        {vendor.rating}
                    </div>
                </div>

                <div className="glass-desc">
                    {vendor.description}
                </div>

                <div className="glass-stats-row">
                    <div className="g-stat">
                        <span className="material-icons">schedule</span>
                        <div className="g-stat-info">
                            <span className="g-label">WAIT TIME</span>
                            <span className="g-val">~5 mins</span>
                        </div>
                    </div>
                    <div className="g-stat">
                        <span className="material-icons">people</span>
                        <div className="g-stat-info">
                            <span className="g-label">VISITORS</span>
                            <span className="g-val">Local Fav</span>
                        </div>
                    </div>
                </div>

                <div className="glass-action-row">
                    <div className="distance-info">
                        <span className="material-icons">location_on</span>
                        <span>{vendor.distance} km away</span>
                    </div>
                    <button className="nav-premium-btn" onClick={handleNavigate}>
                        <span className="material-icons">near_me</span>
                        NAVIGATE NOW
                    </button>
                </div>
            </div>

            {/* PRODUCT SECTION */}
            <div className="store-products-section">
                <div className="section-title-premium">
                    <h2>EXCLUSIVE ITEMS</h2>
                    <div className="title-accent"></div>
                </div>

                {searchQuery && (
                    <div className="search-nudge-glass">
                        Searching for "{searchQuery}" matching items:
                    </div>
                )}

                <div className="premium-product-grid">
                    {filteredProducts.map((p, i) => (
                        <ProductCard
                            key={p.id}
                            product={p}
                            index={i}
                            isHighlighted={searchQuery && p.name.toLowerCase().includes(searchQuery.toLowerCase())}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
