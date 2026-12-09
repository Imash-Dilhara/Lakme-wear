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
    onDesignSelect,
    onDeleteDesign,
    selectedDesign,
    stats,
    loading,
}) {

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
                    <span className="admin-section-subtitle">Click a piece to inspect, edit, or delete</span>
                </div>

                {loading ? (
                    <SectionLoader text="Loading designs..." cards={3} />
                ) : designs.length === 0 ? (
                    <div className="dashboard-empty-state">
                        <p>No designs saved in the database yet. Upload a design below and click <strong>Save All</strong> to publish it.</p>
                    </div>
                ) : (
                    <div className="dashboard-content-box">
                        {designs.map((item) => (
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
