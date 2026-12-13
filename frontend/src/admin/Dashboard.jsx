import { useState, useMemo } from 'react';
import './dashboard.css';
import '../components/PriceFilter.css';
import { SectionLoader } from '../components/PageLoader';

const api_url = import.meta.env.VITE_API_URL;

const formatCount = (value) => {
    const num = Number(value) || 0;
    return num < 10 ? String(num).padStart(2, '0') : num.toLocaleString();
};

const resolveImageSrc = (image) => {
    if (!image) return '';
    if (image.startsWith('/uploads/')) return `${api_url}${image}`;
    return image;
};

export default function Dashboard({
    designs = [],
    categories = [],
    onDesignSelect,
    onDeleteDesign,
    selectedDesign,
    stats,
    loading,
}) {
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [maxPrice, setMaxPrice] = useState(null);
    const [sortBy, setSortBy] = useState('newest');

    const highestPrice = useMemo(() => {
        if (designs.length === 0) return 10000;
        return Math.max(...designs.map((d) => Number(d.price) || 0), 1000);
    }, [designs]);

    const activeMaxPrice = maxPrice === null ? highestPrice : Math.min(maxPrice, highestPrice);
    const sliderPercent = highestPrice > 0 ? Math.round((activeMaxPrice / highestPrice) * 100) : 100;

    const filteredDesigns = useMemo(() => {
        const list = designs.filter((item) => {
            if (selectedCategory !== 'All' && item.type !== selectedCategory) return false;
            const price = Number(item.price) || 0;
            if (maxPrice !== null && price > maxPrice) return false;
            return true;
        });

        if (sortBy === 'price-asc') {
            return [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
        }
        if (sortBy === 'price-desc') {
            return [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
        }
        return list;
    }, [designs, selectedCategory, maxPrice, sortBy]);

    const hasActiveFilter = selectedCategory !== 'All' || maxPrice !== null || sortBy !== 'newest';

    const handleResetFilters = () => {
        setSelectedCategory('All');
        setMaxPrice(null);
        setSortBy('newest');
    };

    return (
        <section className="dashboard-main-box" id="dashboard">
            {/* Overview KPI Cards */}
            <div className="dashboard-to-show-box">
                <div className="dashboard-stat-card">
                    <span className="dashboard-stat-label">All Designs</span>
                    <div className="dashboard-stat-value">
                        {loading ? '—' : formatCount(stats?.totalDesigns)}
                    </div>
                </div>
                <div className="dashboard-stat-card">
                    <span className="dashboard-stat-label">Total Collections</span>
                    <div className="dashboard-stat-value">
                        {loading ? '—' : formatCount(stats?.totalCollections)}
                    </div>
                </div>
                <div className="dashboard-stat-card">
                    <span className="dashboard-stat-label">Design Categories</span>
                    <div className="dashboard-stat-value">
                        {loading ? '—' : formatCount(stats?.totalCategories)}
                    </div>
                </div>
            </div>

            {/* Catalog Card */}
            <div className="admin-section-card">
                <div className="admin-section-header">
                    <div>
                        <p className="admin-section-eyebrow">Catalog Overview</p>
                        <h1 className="admin-section-title">All Designs</h1>
                    </div>
                    <span className="admin-section-subtitle">
                        {filteredDesigns.length} of {designs.length} {designs.length === 1 ? 'piece' : 'pieces'}
                    </span>
                </div>

                {/* Simple Luxury Filter Bar */}
                {!loading && designs.length > 0 && (
                    <div className="lakme-filter-bar lakme-filter-bar--compact" aria-label="Filter designs by price and category">
                        <div className="lakme-filter-slider-wrap">
                            <div className="lakme-filter-slider-top">
                                <label htmlFor="admin-price-range" className="lakme-filter-caption">Price Range</label>
                                <span className="lakme-filter-price-val">
                                    Up to <span>Rs. {activeMaxPrice.toLocaleString()}</span>
                                </span>
                            </div>
                            <input
                                id="admin-price-range"
                                type="range"
                                className="lakme-range"
                                min={0}
                                max={highestPrice}
                                step={highestPrice >= 1000 ? 100 : 10}
                                value={activeMaxPrice}
                                style={{
                                    background: `linear-gradient(to right, var(--color-gold) ${sliderPercent}%, var(--color-border) ${sliderPercent}%)`,
                                }}
                                onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setMaxPrice(val >= highestPrice ? null : val);
                                }}
                            />
                        </div>

                        <div className="lakme-filter-controls">
                            <div className="lakme-filter-select-wrap">
                                <label htmlFor="admin-category-filter" className="lakme-filter-caption">Category</label>
                                <select
                                    id="admin-category-filter"
                                    className="lakme-filter-select"
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                >
                                    <option value="All">All</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.type}>{cat.type}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="lakme-filter-select-wrap">
                                <label htmlFor="admin-sort-filter" className="lakme-filter-caption">Sort</label>
                                <select
                                    id="admin-sort-filter"
                                    className="lakme-filter-select"
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                >
                                    <option value="newest">Newest</option>
                                    <option value="price-asc">Low to High</option>
                                    <option value="price-desc">High to Low</option>
                                </select>
                            </div>

                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    className="lakme-filter-reset"
                                    onClick={handleResetFilters}
                                >
                                    Reset
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {loading ? (
                    <SectionLoader text="Loading designs..." cards={3} />
                ) : designs.length === 0 ? (
                    <div className="dashboard-empty-state">
                        <p>No designs saved in the database yet. Upload a design below and click <strong>Save All</strong> to publish it.</p>
                    </div>
                ) : filteredDesigns.length === 0 ? (
                    <div className="dashboard-empty-state">
                        <p>No designs match the selected price range or category.</p>
                        <button
                            type="button"
                            className="lakme-filter-reset"
                            style={{ marginTop: '0.85rem' }}
                            onClick={handleResetFilters}
                        >
                            Reset Filter
                        </button>
                    </div>
                ) : (
                    <div className="dashboard-content-box">
                        {filteredDesigns.map((item) => (
                            <article
                                key={item.id}
                                onClick={() => onDesignSelect(item)}
                                className={`dashboard-image-box ${selectedDesign && selectedDesign.id === item.id ? 'active' : ''}`}
                            >
                                <div className="dashboard-card-media">
                                    <img className="dashboard-image" src={resolveImageSrc(item.image)} alt={item.name} />
                                    {item.banner && item.banner !== 'None' && (
                                        <span className="dashboard-card-badge">{item.banner}</span>
                                    )}
                                    {item.images?.length > 0 && (
                                        <span className="dashboard-card-photos">
                                            +{item.images.length}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        className="dashboard-card-delete"
                                        aria-label={`Delete ${item.name}`}
                                        title="Delete design"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onDeleteDesign(item.id);
                                        }}
                                    >
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                            <polyline points="3 6 5 6 21 6" />
                                            <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                                            <path d="M10 11v6M14 11v6" />
                                            <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                                        </svg>
                                    </button>
                                </div>
                                <div className="dashboard-card-info">
                                    <span className="dashboard-card-category">{item.type || 'Uncategorized'}</span>
                                    <h3 className="dashboard-card-name">{item.name}</h3>
                                    <span className="dashboard-card-price">Rs. {Number(item.price).toLocaleString()}</span>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
