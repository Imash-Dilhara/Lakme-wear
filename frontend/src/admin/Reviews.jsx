import { useState, useMemo } from 'react';
import axios from 'axios';
import { useAlert } from '../components/useAlert';
import './reviews.css';

const api_url = import.meta.env.VITE_API_URL;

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
    const [deletingId, setDeletingId] = useState(null);

    const avgRating = useMemo(() => {
        if (reviews.length === 0) return null;
        const total = reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
        return (total / reviews.length).toFixed(1);
    }, [reviews]);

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

            {reviews.length === 0 ? (
                <div className="reviews-empty">
                    <p>No client reviews yet. Subscribed members can post ratings and comments from the storefront.</p>
                </div>
            ) : (
                <div className="reviews-list">
                    {reviews.map((rev) => (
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
            )}
        </section>
    );
}
