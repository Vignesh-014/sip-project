import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import './ProductCard.css';

export default function ProductCard({ product, index = 0, hideAddToCart = false, isHighlighted = false }) {
    const navigate = useNavigate();
    const { toggleWishlist, isInWishlist } = useWishlist();

    const handleClick = () => {
        // Navigate to product details but pass store context
        navigate(`/customer/product/${product.id}`, { state: { product } });
    };

    // Stock logic based on mock data availability
    const stockStatus = product.availability === 'Limited' ? 'LOW STOCK' : 'IN STOCK';
    const stockClass = product.availability === 'Limited' ? 'low-stock' : 'in-stock';

    return (
        <motion.div
            className={`product-card-premium ${isHighlighted ? 'highlighted' : ''}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
            onClick={handleClick}
        >
            <div className="p-premium-img-wrap">
                <img src={product.image} alt={product.name} className="p-premium-img" />
                <div className={`stock-badge ${stockClass}`}>{stockStatus}</div>
                <button
                    className={`p-wishlist-btn ${isInWishlist(product.id) ? 'active' : ''}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(product);
                    }}
                >
                    <span className="material-icons">
                        {isInWishlist(product.id) ? 'favorite' : 'favorite_border'}
                    </span>
                </button>
            </div>

            <div className="p-premium-body">
                <div className="p-title-row">
                    <h4 className="p-premium-name">{product.name}</h4>
                    <span className="p-premium-price">₹{product.price} - ₹{product.price + 500}</span>
                </div>

                <div className="p-premium-vendor">
                    <span className="material-icons">storefront</span>
                    {product.vendorName} • {product.distance} km away
                </div>

                <div className="p-premium-meta">
                    <div className="p-rating">
                        <span className="material-icons">star</span>
                        4.8 (120+ reviews)
                    </div>
                </div>

                {isHighlighted && (
                    <div className="search-highlight-label">
                        <span className="material-icons">auto_awesome</span>
                        Matches your search
                    </div>
                )}
            </div>
        </motion.div>
    );
}
