import { useState, useMemo } from 'react';
import axios from 'axios';
import { useAlert } from '../components/useAlert';
import './subscribers.css';

const api_url = import.meta.env.VITE_API_URL;
const SUBSCRIBERS_PER_PAGE = 5;

const formatDate = (isoString) => {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

export default function Subscribers({ subscribers = [], setSubscribers, onSubscriberRemoved }) {

    const { showAlert, showConfirm } = useAlert();
    const [query, setQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [removingId, setRemovingId] = useState(null);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return subscribers;
        return subscribers.filter(
            (s) =>
                (s.name || '').toLowerCase().includes(q) ||
                (s.email || '').toLowerCase().includes(q)
        );
    }, [subscribers, query]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / SUBSCRIBERS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = (safePage - 1) * SUBSCRIBERS_PER_PAGE;
    const paginatedSubscribers = filtered.slice(startIndex, startIndex + SUBSCRIBERS_PER_PAGE);

    const showingFrom = filtered.length === 0 ? 0 : startIndex + 1;
    const showingTo = Math.min(startIndex + SUBSCRIBERS_PER_PAGE, filtered.length);

    const handleSearchChange = (e) => {
        setQuery(e.target.value);
        setCurrentPage(1);
    };

    const handleRemove = async (subscriber) => {
        const agreed = await showConfirm({
            title: 'Remove Subscriber',
            message: `Remove "${subscriber.name}" (${subscriber.email}) from your newsletter list?`,
            confirmText: 'Remove',
            cancelText: 'Cancel',
            danger: true,
        });
        if (!agreed) return;

        setRemovingId(subscriber.id);
        try {
            const response = await axios.delete(`${api_url}/api/remove-subscriber/${subscriber.id}`);
            if (response.data?.success) {
                setSubscribers((prev) => prev.filter((item) => item.id !== subscriber.id));
                if (onSubscriberRemoved) onSubscriberRemoved(subscriber.id);
                await showAlert({
                    type: 'success',
                    title: 'Subscriber Removed',
                    message: `${subscriber.email} has been removed from the database.`,
                });
            }
        } catch (err) {
            console.error('Remove subscriber:', err);
            await showAlert({
                type: 'error',
                title: 'Remove Failed',
                message: err.response?.data?.detail || 'Could not remove subscriber. Please try again.',
            });
        } finally {
            setRemovingId(null);
        }
    };

    return (
        <section id="subscribers" className="subscribers-main-box admin-section-card">
            <div className="admin-section-header">
                <div>
                    <p className="admin-section-eyebrow">Newsletter Community</p>
                    <h1 className="admin-section-title">Subscribers</h1>
                </div>
                <span className="admin-section-subtitle">
                    {subscribers.length} {subscribers.length === 1 ? 'subscriber' : 'subscribers'} registered
                </span>
            </div>

            {subscribers.length > 0 && (
                <div className="subscribers-toolbar">
                    <div className="subscribers-search-wrap">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="text"
                            className="subscribers-search"
                            placeholder="Search by name or email..."
                            value={query}
                            onChange={handleSearchChange}
                            aria-label="Search subscribers"
                        />
                    </div>
                    {filtered.length > 0 && (
                        <span className="subscribers-range-count">
                            Showing {showingFrom}–{showingTo} of {filtered.length}
                        </span>
                    )}
                </div>
            )}

            {subscribers.length === 0 ? (
                <div className="subscribers-empty">
                    <p>No newsletter subscribers yet. New signups from the storefront will appear here automatically.</p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="subscribers-empty">
                    <p>No subscribers match &ldquo;{query}&rdquo;.</p>
                </div>
            ) : (
                <>
                    <div className="subscribers-table-wrap">
                        <table className="subscribers-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Name</th>
                                    <th>Email Address</th>
                                    <th>Subscribed</th>
                                    <th className="subscribers-action-col">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedSubscribers.map((sub, idx) => (
                                    <tr key={sub.id}>
                                        <td className="subscribers-index" data-label="#">
                                            {String(startIndex + idx + 1).padStart(2, '0')}
                                        </td>
                                        <td className="subscribers-name" data-label="Name">
                                            {sub.name}
                                        </td>
                                        <td className="subscribers-email" data-label="Email">
                                            {sub.email}
                                        </td>
                                        <td className="subscribers-date" data-label="Subscribed">
                                            {formatDate(sub.subscribed_at)}
                                        </td>
                                        <td className="subscribers-action-col">
                                            <button
                                                type="button"
                                                className="subscribers-remove-btn"
                                                disabled={removingId === sub.id}
                                                onClick={() => handleRemove(sub)}
                                            >
                                                {removingId === sub.id ? '...' : 'Remove'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="subscribers-pagination-bar">
                            <nav className="subscribers-pages" aria-label="Subscribers pagination">
                                <button
                                    type="button"
                                    className="subscribers-page-btn subscribers-page-btn--nav"
                                    disabled={safePage === 1}
                                    onClick={() => setCurrentPage(safePage - 1)}
                                    aria-label="Previous page"
                                >
                                    ‹
                                </button>

                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                                    <button
                                        key={pageNum}
                                        type="button"
                                        className={`subscribers-page-btn ${pageNum === safePage ? 'active' : ''}`}
                                        aria-current={pageNum === safePage ? 'page' : undefined}
                                        onClick={() => setCurrentPage(pageNum)}
                                    >
                                        {pageNum}
                                    </button>
                                ))}

                                <button
                                    type="button"
                                    className="subscribers-page-btn subscribers-page-btn--nav"
                                    disabled={safePage === totalPages}
                                    onClick={() => setCurrentPage(safePage + 1)}
                                    aria-label="Next page"
                                >
                                    ›
                                </button>
                            </nav>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
