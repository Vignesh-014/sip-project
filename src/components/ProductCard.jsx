import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { calculateDistance, formatDistance } from '../utils/mapUtils';
import useUserLocation from '../hooks/useUserLocation';
import './ProductCard.css';

export default function ProductCard({ product, index = 0, isHighlighted = false, displayOnly = false }) {
    const navigate = useNavigate();
    const userLocation = useUserLocation();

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
            </div>

            <div className="p-premium-body">
                <div className="p-title-row">
                    <h4 className="p-premium-name">{product.name}</h4>
                    <span className={`p-premium-price ${displayOnly ? 'green-price' : ''}`}>
                        ₹{product.price} {displayOnly && product.unit && <span className="p-unit">/ {product.unit}</span>}
                        {!displayOnly && ` - ₹${product.price + 500}`}
                    </span>
                </div>

                <div className="p-premium-vendor">
                    <span className="material-icons">storefront</span>
                    {product.vendorName} • {
                        userLocation && product?.lat && product?.lng
                            ? formatDistance(calculateDistance(userLocation.lat, userLocation.lng, product.lat, product.lng))
                            : 'Distance unknown'
                    }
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
