import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

export default function Sidebar() {
    const { role } = useAuth();

    const vendorLinks = [
        { path: '/', icon: 'dashboard', label: 'Dashboard' },
        { path: '/vendor/products', icon: 'inventory_2', label: 'Products' },
        { path: '/vendor/add-product', icon: 'add_circle', label: 'Add Product' },
        { path: '/vendor/profile', icon: 'store', label: 'Store Profile' },
    ];

    const adminLinks = [
        { path: '/', icon: 'dashboard', label: 'Dashboard' },
        { path: '/admin/vendors', icon: 'verified', label: 'Vendor Approval' },
        { path: '/admin/categories', icon: 'category', label: 'Categories' },
        { path: '/admin/users', icon: 'group', label: 'Users' },
    ];

    const links = role === 'admin' ? adminLinks : vendorLinks;

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <span className="icon icon-lg" style={{ color: 'var(--color-primary)' }}>storefront</span>
                <div>
                    <div className="sidebar-title">Cerquita</div>
                    <div className="sidebar-subtitle">{role === 'admin' ? 'Admin Panel' : 'Vendor Panel'}</div>
                </div>
            </div>
            <nav className="sidebar-nav">
                {links.map(link => (
                    <NavLink key={link.path} to={link.path} end className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="icon">{link.icon}</span>
                        <span>{link.label}</span>
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
}
