import { NavLink } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import './BottomNav.css';

export default function BottomNav() {
    const { wishlistCount } = useWishlist();

    const items = [
        { path: '/customer/discovery', icon: 'home', label: 'Home' },
        { path: '/customer/wishlist', icon: 'favorite', label: 'Wishlist', badge: wishlistCount },
        { path: '/customer/profile', icon: 'person', label: 'Profile' },
    ];

    return (
        <nav className="bottom-nav-premium">
            <div className="bottom-nav-inner">
                {items.map(item => (
                    <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-item-premium ${isActive ? 'active' : ''}`}>
                        <div className="nav-icon-wrap">
                            <span className="material-icons">{item.icon}</span>
                            {item.badge > 0 && <span className="nav-badge-pill">{item.badge}</span>}
                        </div>
                        <span className="nav-label-small">{item.label}</span>
                    </NavLink>
                ))}
            </div>
        </nav>
    );
}
