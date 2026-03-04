import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/ProductCard';
import { vendors as mockVendors, products as mockProducts, categories as mockCategories } from '../../data/mockData';
import './SearchResults.css';

export default function SearchResults() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [queryStr, setQueryStr] = useState(searchParams.get('q') || '');
    const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
    const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'products');

    // Filtered products
    const filtered = useMemo(() => {
        let results = [...mockProducts];

        // Category Filter
        if (selectedCategory) {
            results = results.filter(p => p.category === selectedCategory);
        }

        // Search Query Filter (Item name, category, or vendor name)
        if (queryStr) {
            const q = queryStr.toLowerCase();
            results = results.filter(p =>
                p.name.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q) ||
                p.vendorName.toLowerCase().includes(q)
            );
        }

        return results.sort((a, b) => a.distance - b.distance);
    }, [queryStr, selectedCategory]);

    // Group filtered products by store
    const storeResults = useMemo(() => {
        const storeMap = {};
        filtered.forEach(p => {
            if (!storeMap[p.vendorId]) {
                const vendor = mockVendors.find(v => v.id === p.vendorId);
                storeMap[p.vendorId] = {
                    vendorId: p.vendorId,
                    vendorName: p.vendorName,
                    distance: p.distance,
                    items: [],
                    vendor,
                };
            }
            storeMap[p.vendorId].items.push(p);
        });
        return Object.values(storeMap).sort((a, b) => a.distance - b.distance);
    }, [filtered]);

    return (
        <div className="search-page-premium">
            {/* Search Header Overlay Style */}
            <div className="search-header-premium">
                <div className="search-nav-row">
                    <button className="back-btn" onClick={() => navigate(-1)}>
                        <span className="material-icons">arrow_back</span>
                    </button>
                    <div className="search-input-premium-wrap">
                        <span className="material-icons">search</span>
                        <input
                            type="text"
                            placeholder="Searching for fruits, milk, utensils..."
                            value={queryStr}
                            onChange={e => setQueryStr(e.target.value)}
                            className="search-input-premium"
                            autoFocus
                        />
                        {queryStr && (
                            <button className="clear-search" onClick={() => setQueryStr('')}>
                                <span className="material-icons">close</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Categories Scrollable Pills */}
                <div className="search-category-scroll">
                    <button
                        className={`cat-pill ${!selectedCategory ? 'active' : ''}`}
                        onClick={() => setSelectedCategory('')}
                    >
                        All
                    </button>
                    {mockCategories.map(cat => (
                        <button
                            key={cat.id}
                            className={`cat-pill ${selectedCategory === cat.name ? 'active' : ''}`}
                            onClick={() => setSelectedCategory(cat.name)}
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>

                {/* Tabs */}
                <div className="search-tabs-premium">
                    <button
                        className={`s-tab ${activeTab === 'products' ? 'active' : ''}`}
                        onClick={() => setActiveTab('products')}
                    >
                        ITEMS
                    </button>
                    <button
                        className={`s-tab ${activeTab === 'stores' ? 'active' : ''}`}
                        onClick={() => setActiveTab('stores')}
                    >
                        STORES
                    </button>
                </div>
            </div>

            <div className="search-content-premium">
                {/* Results Count Info */}
                <div className="results-info-row">
                    {activeTab === 'products' ? (
                        <p>{filtered.length} products available nearby</p>
                    ) : (
                        <p>{storeResults.length} stores found</p>
                    )}
                </div>

                {/* ----- PRODUCTS TAB ----- */}
                {activeTab === 'products' && (
                    filtered.length > 0 ? (
                        <div className="product-grid-premium">
                            {filtered.map((p, i) => (
                                <ProductCard key={p.id} product={p} index={i} />
                            ))}
                        </div>
                    ) : (
                        <div className="empty-search-state">
                            <span className="material-icons">sentiment_dissatisfied</span>
                            <h3>No items found</h3>
                            <p>Try searching for something else or browse categories</p>
                        </div>
                    )
                )}

                {/* ----- STORES TAB ----- */}
                {activeTab === 'stores' && (
                    storeResults.length > 0 ? (
                        <div className="stores-list-premium">
                            {storeResults.map((store, i) => (
                                <div
                                    key={store.vendorId}
                                    className="store-result-premium-card"
                                    onClick={() => navigate(`/store/${store.vendorId}`)}
                                >
                                    <div className="sr-header">
                                        <div className="sr-img-box">
                                            <img src={store.vendor?.image} alt={store.vendorName} />
                                        </div>
                                        <div className="sr-info">
                                            <div className="sr-name-row">
                                                <h3>{store.vendorName}</h3>
                                                <div className="sr-rating">
                                                    <span className="material-icons">star</span>
                                                    {store.vendor?.rating}
                                                </div>
                                            </div>
                                            <p className="sr-meta">{store.vendor?.category} • {store.distance} km</p>
                                        </div>
                                    </div>

                                    {/* Items Preview */}
                                    <div className="sr-items-preview">
                                        <p className="preview-label">Matching items available:</p>
                                        <div className="preview-img-row">
                                            {store.items.slice(0, 3).map(item => (
                                                <div key={item.id} className="preview-thumb">
                                                    <img src={item.image} alt={item.name} />
                                                    <span>₹{item.price}</span>
                                                </div>
                                            ))}
                                            {store.items.length > 3 && (
                                                <div className="preview-more">
                                                    +{store.items.length - 3}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <button className="visit-store-btn">
                                        VIEW STORE
                                        <span className="material-icons">chevron_right</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-search-state">
                            <span className="material-icons">store_front</span>
                            <h3>No stores found</h3>
                            <p>We couldn't find any stores matching your criteria</p>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}
