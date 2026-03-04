import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { db } from '../../firebase';
import { products as fallbackProducts } from '../../data/mockData';
import { useWishlist } from '../../context/WishlistContext';
import './ProductDetails.css';

export default function ProductDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { toggleWishlist, isInWishlist } = useWishlist();

    // Check if product was passed in state, otherwise fetch
    const [product, setProduct] = useState(location.state?.product || null);
    const [loading, setLoading] = useState(!product);

    useEffect(() => {
        if (!product) {
            const fetchProduct = async () => {
                try {
                    const pDoc = await getDoc(doc(db, 'products', id));
                    if (pDoc.exists()) {
                        setProduct({ id: pDoc.id, ...pDoc.data() });
                    } else {
                        const mockP = fallbackProducts.find(p => p.id.toString() === id.toString());
                        setProduct(mockP);
                    }
                } catch (err) {
                    console.error("Error:", err);
                } finally {
                    setLoading(false);
                }
            };
            fetchProduct();
        }
    }, [id, product]);

    const handleNavigate = () => {
        if (product) {
            window.open(`https://www.google.com/maps/dir/?api=1&destination=${product.lat || 12.9716},${product.lng || 77.5946}`, '_blank');
        }
    };

    if (loading) return <div className="loading-screen"><div className="loader"></div></div>;
    if (!product) return <div className="error-screen">Product not found</div>;

    return (
        <div className="product-page-premium">
            {/* OVERLAY ACTIONS */}
            <div className="pd-nav-overlay">
                <button className="nav-btn-glass" onClick={() => navigate(-1)}>
                    <span className="material-icons">arrow_back</span>
                </button>
                <button className="nav-btn-glass">
                    <span className="material-icons">share</span>
                </button>
            </div>

            {/* PRODUCT HERO */}
            <div className="pd-hero-premium">
                <img src={product.image} alt={product.name} className="pd-hero-img" />
                <div className="pd-hero-overlay"></div>
                <div className="pd-status-pill">AVAILABLE NOW</div>
            </div>

            {/* CONTENT CARD */}
            <div className="pd-glass-content">
                <div className="pd-main-header">
                    <div className="pd-title-row">
                        <h1>{product.name}</h1>
                        <div className="pd-rating">
                            <span className="material-icons">star</span>
                            4.8
                        </div>
                    </div>
                    <p className="pd-category-tag">{product.category}</p>
                </div>

                {/* INFO TILES */}
                <div className="pd-info-tiles">
                    <div className="pd-tile">
                        <span className="tile-label">PRICE</span>
                        <span className="tile-val">₹{product.price}</span>
                    </div>
                    <div className="pd-tile">
                        <span className="tile-label">DISTANCE</span>
                        <span className="tile-val">{product.distance} km</span>
                    </div>
                    <div className="pd-tile">
                        <span className="tile-label">VENDOR</span>
                        <span className="tile-val">{product.vendorName}</span>
                    </div>
                </div>

                {/* DESCRIPTION */}
                <div className="pd-desc-premium">
                    <h3>TRUSTED VENDOR</h3>
                    <p>
                        This item is sourced from <strong>{product.vendorName}</strong>,
                        a verified partner in your local district. Known for high quality
                        and fresh supplies delivered with care.
                    </p>
                </div>

                <div className="pd-vendor-card-mini">
                    <div className="v-mini-info">
                        <span className="material-icons">storefront</span>
                        <div>
                            <p className="v-m-name">{product.vendorName}</p>
                            <p className="v-m-sub">Premium Local Vendor</p>
                        </div>
                    </div>
                    <button className="v-btn-link" onClick={() => navigate(`/store/${product.vendorId || product.storeId}`)}>
                        VISIT STORE
                    </button>
                </div>
            </div>

            {/* STICKY FOOTER */}
            <div className="pd-sticky-footer">
                <button
                    className={`pd-fav-btn ${isInWishlist(product.id) ? 'active' : ''}`}
                    onClick={() => toggleWishlist(product)}
                >
                    <span className="material-icons">
                        {isInWishlist(product.id) ? 'favorite' : 'favorite_border'}
                    </span>
                </button>
                <button className="pd-main-action-btn" onClick={handleNavigate}>
                    <span className="material-icons">near_me</span>
                    NAVIGATE TO VENDOR
                </button>
            </div>
        </div>
    );
}
