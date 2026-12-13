import { useState, useMemo } from 'react';
import axios from 'axios';
import { useAlert } from '../components/useAlert';
import './reviews.css';

const api_url = import.meta.env.VITE_API_URL;
const DEFAULT_PER_PAGE = 5;
const MAX_PER_PAGE = 15;
const STEP_SIZE = 5;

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

export default function Reviews({ reviews = [], setReviews }) {

    const { showAlert, showConfirm } = useAlert();
    const [query, setQuery] = useState('');
    const [perPage, setPerPage] = useState(DEFAULT_PER_PAGE);
    const [currentPage, setCurrentPage] = useState(1);
    const [deletingId, setDeletingId] = useState(null);

    const avgRating = useMemo(() => {
        if (reviews.length === 0) return null;
        const total = reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
        return (total / reviews.length).toFixed(1);
    }, [reviews]);

    const filteredReviews = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return reviews;
        return reviews.filter(
            (r) =>
                (r.name || '').toLowerCase().includes(q) ||
                (r.email || '').toLowerCase().includes(q)
        );
    }, [reviews, query]);

    const totalPages = Math.max(1, Math.ceil(filteredReviews.length / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = (safePage - 1) * perPage;
    const paginatedReviews = filteredReviews.slice(startIndex, startIndex + perPage);

    const canSeeMore = perPage < MAX_PER_PAGE && filteredReviews.length > perPage;

    const handleSearchChange = (e) => {
        setQuery(e.target.value);
        setCurrentPage(1);
    };

    const handleSeeMore = () => {
        const nextSize = Math.min(perPage + STEP_SIZE, MAX_PER_PAGE);
        setPerPage(nextSize);
        setCurrentPage(1);
    };

    const handleShowLess = () => {
        setPerPage(DEFAULT_PER_PAGE);
        setCurrentPage(1);
    };

    const handleDeleteReview = async (review) => {
        const agreed = await showConfirm({
            title: 'Delete Client Review',
            message: `Permanently delete this ${review.rating}-star review from "${review.name}"?`,
            confirmText: 'Delete',
            cancelText: 'Cancel',
            danger: true,
        });
        if (!agreed) return;

        setDeletingId(review.id);
        try {
            const response = await axios.delete(`${api_url}/api/remove-review/${review.id}`);
            if (response.data?.success) {
                setReviews((prev) => prev.filter((item) => item.id !== review.id));
                await showAlert({
                    type: 'success',
                    title: 'Review Deleted',
                    message: 'The client review has been removed from the database.',
                });
            }
        } catch (err) {
            console.error('Delete review:', err);
            await showAlert({
                type: 'error',
                title: 'Delete Failed',
                message: err.response?.data?.detail || 'Could not delete the review. Please try again.',
            });
        } finally {
            setDeletingId(null);
        }
    };

    const showingFrom = filteredReviews.length === 0 ? 0 : startIndex + 1;
    const showingTo = Math.min(startIndex + perPage, filteredReviews.length);

    return (
        <section id="client-reviews" className="reviews-main-box admin-section-card">
            <div className="admin-section-header">
                <div>
                    <p className="admin-section-eyebrow">Client Love</p>
                    <h1 className="admin-section-title">Client Reviews</h1>
                </div>
                {avgRating ? (
                    <span className="reviews-summary-pill">
                        ★ {avgRating} avg · {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                    </span>
                ) : (
                    <span className="admin-section-subtitle">0 reviews</span>
                )}
            </div>

            {reviews.length > 0 && (
                <div className="reviews-toolbar">
                    <div className="reviews-search-wrap">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="text"
                            className="reviews-search"
                            placeholder="Search reviews by name or email..."
                            value={query}
                            onChange={handleSearchChange}
                            aria-label="Search reviews by name or email"
                        />
                    </div>
                    {filteredReviews.length > 0 && (
                        <span className="reviews-search-count">
                            Showing {showingFrom}–{showingTo} of {filteredReviews.length}
                        </span>
                    )}
                </div>
            )}

            {reviews.length === 0 ? (
                <div className="reviews-empty">
                    <p>No client reviews yet. Subscribed members can post ratings and comments from the storefront.</p>
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="reviews-empty">
                    <p>No reviews found matching &ldquo;{query}&rdquo;.</p>
                </div>
            ) : (
                <>
                    <div className="reviews-list">
                        {paginatedReviews.map((rev) => (
                            <article key={rev.id} className="review-admin-card">
                                <div className="review-admin-top">
                                    <div className="review-admin-author">
                                        <div className="review-admin-avatar" aria-hidden="true">
                                            {rev.initial || 'L'}
                                        </div>
                                        <div className="review-admin-meta">
                                            <span className="review-admin-name">{rev.name}</span>
                                            <span className="review-admin-sub">{rev.email}</span>
                                        </div>
                                    </div>

                                    <div className="review-admin-right">
                                        <div className="review-admin-stars" aria-label={`${rev.rating} out of 5 stars`}>
                                            {Array.from({ length: 5 }).map((_, i) => (
                                                <svg
                                                    key={i}
                                                    width="14"
                                                    height="14"
                                                    viewBox="0 0 24 24"
                                                    fill={i < rev.rating ? 'currentColor' : 'none'}
                                                    stroke="currentColor"
                                                    strokeWidth="1.6"
                                                >
                                                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                                </svg>
                                            ))}
                                        </div>
                                        <span className="review-admin-date">{formatDate(rev.created_at)}</span>
                                    </div>
                                </div>

                                <p className="review-admin-comment">&ldquo;{rev.text}&rdquo;</p>

                                <div className="review-admin-footer">
                                    <span className="review-admin-role">{rev.role || 'Verified Client'}</span>
                                    <button
                                        type="button"
                                        className="review-admin-delete"
                                        disabled={deletingId === rev.id}
                                        onClick={() => handleDeleteReview(rev)}
                                    >
                                        {deletingId === rev.id ? '...' : 'Delete'}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>

                    {/* Pagination & See More Controls */}
                    {(totalPages > 1 || canSeeMore || perPage > DEFAULT_PER_PAGE) && (
                        <div className="reviews-pagination-bar">
                            <div className="reviews-seemore-group">
                                {canSeeMore && (
                                    <button
                                        type="button"
                                        className="reviews-seemore-btn"
                                        onClick={handleSeeMore}
                                    >
                                        See More ({Math.min(perPage + STEP_SIZE, MAX_PER_PAGE)} / page)
                                    </button>
                                )}
                                {perPage > DEFAULT_PER_PAGE && (
                                    <button
                                        type="button"
                                        className="reviews-showless-btn"
                                        onClick={handleShowLess}
                                    >
                                        Show 5 / page
                                    </button>
                                )}
                            </div>

                            {totalPages > 1 && (
                                <nav className="reviews-pages" aria-label="Reviews pagination">
                                    <button
                                        type="button"
                                        className="reviews-page-btn reviews-page-btn--nav"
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
                                            className={`reviews-page-btn ${pageNum === safePage ? 'active' : ''}`}
                                            aria-current={pageNum === safePage ? 'page' : undefined}
                                            onClick={() => setCurrentPage(pageNum)}
                                        >
                                            {pageNum}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        className="reviews-page-btn reviews-page-btn--nav"
                                        disabled={safePage === totalPages}
                                        onClick={() => setCurrentPage(safePage + 1)}
                                        aria-label="Next page"
                                    >
                                        ›
                                    </button>
                                </nav>
                            )}
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
