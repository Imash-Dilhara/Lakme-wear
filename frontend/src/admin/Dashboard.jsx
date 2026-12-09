import { useState, useMemo } from 'react';
import './dashboard.css';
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
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [sortBy, setSortBy] = useState('newest');

    const maxBound = useMemo(() => {
        if (designs.length === 0) return 10000;
        const prices = designs.map((d) => Number(d.price) || 0);
        return Math.max(...prices, 1000);
    }, [designs]);

    const sliderValue = maxPrice === '' ? maxBound : Math.min(Number(maxPrice) || 0, maxBound);

    const filteredDesigns = useMemo(() => {
        const minVal = minPrice === '' ? null : Number(minPrice);
        const maxVal = maxPrice === '' ? null : Number(maxPrice);

        const list = designs.filter((item) => {
            if (selectedCategory !== 'All' && item.type !== selectedCategory) return false;
            const price = Number(item.price) || 0;
            if (minVal !== null && !Number.isNaN(minVal) && price < minVal) return false;
            if (maxVal !== null && !Number.isNaN(maxVal) && price > maxVal) return false;
            return true;
        });

        if (sortBy === 'price-asc') {
            return [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
        }
        if (sortBy === 'price-desc') {
            return [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
        }
        return list;
    }, [designs, selectedCategory, minPrice, maxPrice, sortBy]);

    const hasActiveFilter = selectedCategory !== 'All' || minPrice !== '' || maxPrice !== '' || sortBy !== 'newest';

    const handleResetFilters = () => {
        setSelectedCategory('All');
        setMinPrice('');
        setMaxPrice('');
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

                {/* Live Value & Category Filter Toolbar */}
                {!loading && designs.length > 0 && (
                    <div className="dashboard-filter-bar" aria-label="Filter designs by value and category">
                        <div className="dashboard-filter-slider">
                            <div className="dashboard-filter-slider-head">
                                <label htmlFor="admin-price-range">Max Value</label>
                                <span>Up to Rs. {sliderValue.toLocaleString()}</span>
                            </div>
                            <input
                                id="admin-price-range"
                                type="range"
                                min={0}
                                max={maxBound}
                                step={maxBound >= 1000 ? 100 : 10}
                                value={sliderValue}
                                onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setMaxPrice(val >= maxBound ? '' : String(val));
                                }}
                            />
                        </div>

                        <div className="dashboard-filter-field">
                            <label htmlFor="admin-min-price">Min (Rs.)</label>
                            <input
                                id="admin-min-price"
                                type="number"
                                min="0"
                                placeholder="0"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                            />
                        </div>

                        <div className="dashboard-filter-field">
                            <label htmlFor="admin-max-price">Max (Rs.)</label>
                            <input
                                id="admin-max-price"
                                type="number"
                                min="0"
                                placeholder={String(maxBound)}
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                            />
                        </div>

                        <div className="dashboard-filter-field">
                            <label htmlFor="admin-category-filter">Category</label>
                            <select
                                id="admin-category-filter"
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                            >
                                <option value="All">All Categories</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.type}>{cat.type}</option>
                                ))}
                            </select>
                        </div>

                        <div className="dashboard-filter-field">
                            <label htmlFor="admin-sort-filter">Sort Value</label>
                            <select
                                id="admin-sort-filter"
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
                                className="dashboard-filter-reset"
                                onClick={handleResetFilters}
                            >
                                Reset
                            </button>
                        )}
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
                        <p>No designs match the selected value or category filter.</p>
                        <button
                            type="button"
                            className="dashboard-filter-reset dashboard-filter-reset--inline"
                            onClick={handleResetFilters}
                        >
                            Reset Filters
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
