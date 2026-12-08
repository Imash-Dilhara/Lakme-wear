import './dashboard.css';

const designsItems = [
    { id: 1, image: '/test1.png', name: 'Ivory Silk Gown', price: 2400, type: 'Casual Wear', banner: 'NEW' },
    { id: 2, image: '/test2.png', name: 'Cream Blazer Set', price: 3500, type: 'Office Wear', banner: 'BEST SELLER' },
];

const formatCount = (value) => {
    const num = Number(value) || 0;
    return num < 10 ? String(num).padStart(2, '0') : num.toLocaleString();
};

export default function Dashboard({ onDesignSelect, selectedDesign, stats, loading }) {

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
                    <span className="admin-section-subtitle">Click a piece to inspect or edit</span>
                </div>

                <div className="dashboard-content-box">
                    {designsItems.map((item) => (
                        <article
                            key={item.id}
                            onClick={() => onDesignSelect(item)}
                            className={`dashboard-image-box ${selectedDesign && selectedDesign.id === item.id ? 'active' : ''}`}
                        >
                            <div className="dashboard-card-media">
                                <img className="dashboard-image" src={item.image} alt={item.name} />
                                {item.banner && item.banner !== 'None' && (
                                    <span className="dashboard-card-badge">{item.banner}</span>
                                )}
                            </div>
                            <div className="dashboard-card-info">
                                <span className="dashboard-card-category">{item.type}</span>
                                <h3 className="dashboard-card-name">{item.name}</h3>
                                <span className="dashboard-card-price">Rs. {Number(item.price).toLocaleString()}</span>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
