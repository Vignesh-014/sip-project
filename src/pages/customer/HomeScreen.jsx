import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { categories as mockCategories } from '../../data/mockData';
import './HomeScreen.css';

const BANNERS = [
    { id: 1, image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=1200', title: 'Fresh Daily Groceries', subtitle: 'From local farms to your home' },
    { id: 2, image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=1200', title: 'Delicious Street Food', subtitle: 'Authentic local flavors' },
    { id: 3, image: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&q=80&w=1200', title: 'Premium Pet Nutrition', subtitle: 'Care for your furry friends' },
    { id: 4, image: 'https://images.unsplash.com/photo-1471086569966-db3eebc25a59?auto=format&fit=crop&q=80&w=1200', title: 'Care for Little Ones', subtitle: 'Safe & gentle essentials' },
    { id: 5, image: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&q=80&w=1200', title: 'High Quality Lab Tools', subtitle: 'Precision for your projects' },
    { id: 6, image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&q=80&w=1200', title: 'Essential Utensils', subtitle: 'Modern tools for every chef' },
];

// One store per row — full-width cards, unique image per store
const ALL_STORES = [
    { id: 1, name: 'Sri Lakshmi General Stores', category: 'Groceries', rating: 4.8, distance: '0.8', status: 'OPEN', image: 'https://images.unsplash.com/photo-1534723452862-4c874018d66d?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 2, name: 'Annapoorna Tiffins', category: 'Food', rating: 4.6, distance: '0.6', status: 'OPEN', image: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 3, name: 'Happy Paws Pet Store', category: 'Pet Food', rating: 4.5, distance: '1.5', status: 'OPEN', image: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 4, name: 'Tiny Tots Baby Care', category: 'Baby Products', rating: 4.7, distance: '1.2', status: 'OPEN', image: 'https://images.unsplash.com/photo-1471086569966-db3eebc25a59?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 5, name: 'MedTech Lab Supplies', category: 'Lab Equipment', rating: 4.3, distance: '0.9', status: 'OPEN', image: 'https://images.unsplash.com/photo-1579154273841-4911397ed910?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 6, name: 'Steel City Utensils', category: 'Utensils', rating: 4.5, distance: '0.5', status: 'OPEN', image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 7, name: 'Royal Biryani Point', category: 'Food', rating: 4.9, distance: '0.4', status: 'OPEN', image: 'https://images.unsplash.com/photo-1589302168068-ec2030dfcff3?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 8, name: 'Daily Needs Super Market', category: 'Groceries', rating: 4.2, distance: '2.4', status: 'OPEN', image: 'https://images.unsplash.com/photo-1604719312563-8912e9223c6a?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 9, name: 'Pet Care Hub', category: 'Pet Food', rating: 4.5, distance: '3.1', status: 'OPEN', image: 'https://images.unsplash.com/photo-1548767797-d8c844163c4a?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 10, name: 'Baby Care World', category: 'Baby Products', rating: 4.6, distance: '1.5', status: 'OPEN', image: 'https://images.unsplash.com/photo-1519689689353-897c1d37cd75?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 11, name: 'Precision Scientific Store', category: 'Lab Equipment', rating: 4.7, distance: '4.2', status: 'CLOSED', image: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 12, name: 'Home Needs & Kitchenware', category: 'Utensils', rating: 4.1, distance: '2.2', status: 'OPEN', image: 'https://images.unsplash.com/photo-1593106410288-caf65eca7c9d?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 13, name: 'City Fresh Mart', category: 'Groceries', rating: 4.4, distance: '0.7', status: 'OPEN', image: 'https://images.unsplash.com/photo-1543168256-418811576931?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 14, name: 'Amma Mess', category: 'Food', rating: 4.3, distance: '1.9', status: 'OPEN', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 15, name: 'Paws & Tails', category: 'Pet Food', rating: 4.8, distance: '2.8', status: 'OPEN', image: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 16, name: 'Tiny Tots Store', category: 'Baby Products', rating: 4.2, distance: '3.3', status: 'OPEN', image: 'https://images.unsplash.com/photo-1491013516836-7db643ee125a?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 17, name: 'BioCare Instruments', category: 'Lab Equipment', rating: 4.5, distance: '5.0', status: 'CLOSED', image: 'https://images.unsplash.com/photo-1563089145-891a5d4cbe5c?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 18, name: 'Classic Cookware Store', category: 'Utensils', rating: 4.6, distance: '1.1', status: 'OPEN', image: 'https://images.unsplash.com/photo-1551218808-94e220e084d2?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 19, name: 'Annapoorna Provision Store', category: 'Groceries', rating: 4.1, distance: '2.0', status: 'OPEN', image: 'https://images.unsplash.com/photo-1601599561213-832382fd07ba?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 20, name: 'Street Spice Kitchen', category: 'Food', rating: 4.5, distance: '0.6', status: 'OPEN', image: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 21, name: 'Animal Kingdom Pet Shop', category: 'Pet Food', rating: 4.3, distance: '3.9', status: 'OPEN', image: 'https://images.unsplash.com/photo-1601758124277-f00d6d0ca7a6?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 22, name: 'Green Basket Stores', category: 'Groceries', rating: 4.7, distance: '1.4', status: 'OPEN', image: 'https://images.unsplash.com/photo-1608686207856-001b95cf60ca?auto=format&fit=crop&q=80&w=900&h=420' },
    { id: 23, name: 'Sai Durga Foods', category: 'Food', rating: 4.4, distance: '2.5', status: 'OPEN', image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&q=80&w=900&h=420' },
];

export default function HomeScreen() {
    const [currentBanner, setCurrentBanner] = useState(0);
    const [searchQuery, setSearchQuery] = useState('');
    const [displayVendors, setDisplayVendors] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        setDisplayVendors([...ALL_STORES].sort(() => 0.5 - Math.random()));
    }, []);

    useEffect(() => {
        const t = setInterval(() => setCurrentBanner(p => (p + 1) % BANNERS.length), 4000);
        return () => clearInterval(t);
    }, []);

    const handleSearch = (e) => {
        if (e.key === 'Enter' && searchQuery.trim())
            navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    };

    return (
        <div className="home-screen">

            {/* ── HERO BANNER ── */}
            <div className="hero-section">
                <div className="hero-carousel">
                    {BANNERS.map((b, i) => (
                        <div key={b.id} className={`hero-slide ${i === currentBanner ? 'active' : ''}`}>
                            <img src={b.image} alt="" className="hero-bg-image" />
                            <div className="hero-overlay" />
                        </div>
                    ))}
                </div>

                <div className="hero-content">
                    <div className="hero-text-wrap">
                        <h2 className="hero-title">{BANNERS[currentBanner].title}</h2>
                        <p className="hero-subtitle">{BANNERS[currentBanner].subtitle}</p>
                    </div>
                    <div className="search-container-overlay">
                        <div className="premium-search-bar">
                            <span className="search-icon">search</span>
                            <input
                                type="text"
                                className="search-input"
                                placeholder="Search items like rice, milk, dosa batter, baby soap, lab tools..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                onKeyDown={handleSearch}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* ── CIRCULAR CATEGORIES ── */}
            <div className="cat-section">
                <div className="cat-scroll">
                    {mockCategories.map(cat => (
                        <div key={cat.id} className="cat-item" onClick={() => navigate(`/search?category=${cat.name}`)}>
                            <div className="cat-circle">
                                <img src={cat.image} alt={cat.name} className="cat-circle-img" />
                            </div>
                            <span className="cat-name">{cat.name}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── STORES — ONE PER ROW ── */}
            <div className="stores-section">
                <h3 className="stores-heading">Recem Nearby Stores</h3>

                <div className="store-list">
                    {displayVendors.map(store => (
                        <div key={store.id} className="store-card" onClick={() => navigate(`/store/${store.id}`)}>

                            {/* Image */}
                            <div className="store-img-wrap">
                                <img src={store.image} alt={store.name} className="store-img" loading="lazy" />

                                {/* Top-left badges */}
                                <div className="store-top-badges">
                                    <span className="badge-km">{store.distance} km</span>
                                    {store.status === 'OPEN' && (
                                        <span className="badge-open"><i className="open-dot" />OPEN</span>
                                    )}
                                    {store.status !== 'OPEN' && (
                                        <span className="badge-closed">CLOSED</span>
                                    )}
                                </div>

                                {/* Bottom-right rating */}
                                <span className="badge-rating">★ {store.rating}</span>
                            </div>

                            {/* Info */}
                            <div className="store-info">
                                <div className="store-name-row">
                                    <span className="store-name">{store.name}</span>
                                    <span className="store-arrow">›</span>
                                </div>
                                <span className="store-category">{store.category}</span>
                            </div>

                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
