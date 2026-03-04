import { useWishlist } from '../../context/WishlistContext';
import { useNavigate } from 'react-router-dom';
import './WishlistPage.css';

export default function WishlistPage() {
    const { wishlist, removeFromWishlist } = useWishlist();
    const navigate = useNavigate();

    return (
        <div className="wishlist-page">
            <div className="wishlist-header animate-fade-in">
                <h1><span className="icon icon-lg" style={{ color: '#E91E63' }}>favorite</span> My Wishlist</h1>
                <span className="badge badge-accent">{wishlist.length} items</span>
            </div>

            {wishlist.length > 0 ? (
                <div className="wishlist-list">
                    {wishlist.map((product, i) => (
                        <div key={product.id} className={`wishlist-item animate-fade-in-up stagger-${(i % 6) + 1}`}>
                            <img src={product.image} alt={product.name} className="wishlist-item-img"
                                onClick={() => navigate(`/product/${product.id}`)} />
                            <div className="wishlist-item-info" onClick={() => navigate(`/product/${product.id}`)}>
                                <span className="wishlist-item-cat">{product.category}</span>
                                <h3>{product.name}</h3>
                                <p className="wishlist-item-vendor">
                                    <span className="icon icon-sm">store</span> {product.vendorName}
                                </p>
                                <div className="wishlist-item-footer">
                                    <span className="wishlist-item-price">₹{product.price}</span>
                                    <span className="wishlist-item-dist">
                                        <span className="icon icon-sm">location_on</span> {product.distance} km
                                    </span>
                                </div>
                            </div>
                            <button className="wishlist-remove-btn" onClick={() => removeFromWishlist(product.id)} title="Remove">
                                <span className="icon">delete</span>
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="empty-state animate-fade-in">
                    <span className="icon icon-xl" style={{ color: '#E91E63' }}>favorite_border</span>
                    <h3>Your wishlist is empty</h3>
                    <p>Browse products and tap the heart icon to save your favorites</p>
                    <button className="btn btn-primary" onClick={() => navigate('/')}>
                        <span className="icon icon-sm">search</span> Explore Products
                    </button>
                </div>
            )}
        </div>
    );
}
