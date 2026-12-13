import './Testimonials.css';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAlert } from './useAlert';

const api_url = import.meta.env.VITE_API_URL;

const RATING_LABELS = {
  1: 'Fair',
  2: 'Good',
  3: 'Very Good',
  4: 'Loved It',
  5: 'Exquisite',
};

const getSavedSubscriberEmail = () => {
  try {
    return localStorage.getItem('lakme_subscriber_email') || '';
  } catch {
    return '';
  }
};

export default function Testimonials() {
  const { showAlert } = useAlert();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await axios.get(`${api_url}/api/getAll-reviews`);
        setReviews(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        console.error('Failed to load reviews:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, []);

  useEffect(() => {
    if (reviews.length <= 1 || modalOpen) return undefined;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % reviews.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [reviews.length, modalOpen]);

  const safeActive = reviews.length > 0 ? active % reviews.length : 0;

  const handleReviewAdded = async (newReview, autoSubscribed = false) => {
    setReviews((prev) => [newReview, ...prev]);
    setActive(0);
    setModalOpen(false);
    await showAlert({
      type: 'success',
      title: autoSubscribed ? 'Subscribed & Published' : 'Review Published',
      message: autoSubscribed
        ? 'Welcome to LAKME! You are now subscribed and your review has been published.'
        : 'Thank you for sharing your experience with LAKME Luxury Fashion.',
    });
  };

  return (
    <section className="testimonials" id="client-love" aria-label="Customer reviews">
      <div className="testimonials__bg" aria-hidden="true" />
      <div className="container testimonials__inner">
        <div className="testimonials__header">
          <p className="section-subheading">Client Love</p>
          <h2 className="section-heading">What They Say</h2>
          <span className="gold-line" style={{ margin: '1rem auto' }} />
        </div>

        {loading ? (
          <p className="testimonials__empty">Loading client reviews...</p>
        ) : reviews.length === 0 ? (
          <div className="testimonials__empty">
            <p>Be the first subscribed member to share your LAKME experience.</p>
          </div>
        ) : (
          <>
            <div className="testimonials__slider" role="region" aria-live="polite">
              {reviews.map((review, i) => (
                <div
                  key={review.id}
                  className={`testimonial-card ${i === safeActive ? 'testimonial-card--active' : ''}`}
                  aria-hidden={i !== safeActive}
                >
                  <div className="testimonial-card__stars" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, si) => (
                      <StarIcon key={si} filled={si < review.rating} />
                    ))}
                  </div>
                  <blockquote className="testimonial-card__text">
                    &ldquo;{review.text}&rdquo;
                  </blockquote>
                  <div className="testimonial-card__author">
                    <div className="testimonial-card__avatar" aria-hidden="true">
                      {review.initial}
                    </div>
                    <div>
                      <p className="testimonial-card__name">{review.name}</p>
                      <p className="testimonial-card__role">{review.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Dots */}
            {reviews.length > 1 && (
              <div className="testimonials__dots" role="tablist" aria-label="Review navigation">
                {reviews.map((rev, i) => (
                  <button
                    key={rev.id}
                    id={`testimonial-dot-${i + 1}`}
                    role="tab"
                    aria-selected={i === safeActive}
                    aria-label={`Review ${i + 1}`}
                    className={`testimonials__dot ${i === safeActive ? 'active' : ''}`}
                    onClick={() => setActive(i)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        <div className="testimonials__cta-wrap">
          <button
            type="button"
            className="btn testimonials__write-btn"
            onClick={() => setModalOpen(true)}
          >
            Write a Review
          </button>
          <span className="testimonials__member-note">Exclusive to subscribed LAKME members</span>
        </div>
      </div>

      {modalOpen && (
        <ReviewModal
          onClose={() => setModalOpen(false)}
          onSubmitted={handleReviewAdded}
        />
      )}
    </section>
  );
}

function ReviewModal({ onClose, onSubmitted }) {
  const [email, setEmail] = useState(() => getSavedSubscriberEmail());
  const [name, setName] = useState('');
  const [needsName, setNeedsName] = useState(false);
  const [role, setRole] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const onSubscribed = () => {
      const saved = getSavedSubscriberEmail();
      if (saved) setEmail(saved);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('lakme-subscribed', onSubscribed);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('lakme-subscribed', onSubscribed);
    };
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanComment = comment.trim();
    const cleanName = name.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (needsName && !cleanName) {
      setError('Please enter your name so we can subscribe you and publish your review.');
      return;
    }
    if (rating < 1 || rating > 5) {
      setError('Please select a star rating.');
      return;
    }
    if (!cleanComment) {
      setError('Please write your review comment.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await axios.post(`${api_url}/api/add-review`, {
        email: cleanEmail,
        name: needsName ? cleanName : '',
        rating,
        comment: cleanComment,
        role: role.trim() || 'Verified Client',
      });

      if (res.data?.success && res.data?.review) {
        try {
          localStorage.setItem('lakme_subscriber_email', cleanEmail.toLowerCase());
        } catch {
          // ignore
        }
        onSubmitted(res.data.review, Boolean(res.data.autoSubscribed));
      }
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail;
      if (status === 403 && detail && typeof detail === 'object' && detail.code === 'NEEDS_NAME') {
        setNeedsName(true);
        setError('');
      } else {
        const msg = typeof detail === 'string' ? detail : detail?.message;
        setError(msg || 'Could not submit your review. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const displayRating = hoverRating || rating;

  return (
    <div
      className="review-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      onClick={onClose}
    >
      <div className="review-modal" onClick={(e) => e.stopPropagation()}>
        <div className="review-modal__top-bar" />

        <button
          type="button"
          className="review-modal__close"
          aria-label="Close review dialog"
          onClick={onClose}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="review-modal__content">
          <div className="review-modal__header">
            <p className="review-modal__eyebrow">Client Love · LAKME Community</p>
            <h3 id="review-modal-title" className="review-modal__title">Share Your Experience</h3>
            <p className="review-modal__sub">
              New emails are automatically subscribed so you can publish right away.
            </p>
          </div>

          <form className="review-modal__form" onSubmit={handleSubmit} noValidate>
            {/* Interactive Star Rating */}
            <div className="review-modal__rating-box">
              <span className="review-modal__label">Your Rating</span>
              <div className="review-modal__stars-row">
                <div className="review-modal__stars" role="radiogroup" aria-label="Select star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`review-modal__star-btn ${star <= displayRating ? 'active' : ''}`}
                      aria-label={`Rate ${star} out of 5 stars`}
                      aria-checked={star === rating}
                      role="radio"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                    >
                      <StarIcon filled={star <= displayRating} size={24} />
                    </button>
                  ))}
                </div>
                <span className="review-modal__rating-text">
                  {displayRating}/5 · {RATING_LABELS[displayRating]}
                </span>
              </div>
            </div>

            <div className="review-modal__field">
              <label htmlFor="review-email">Email Address</label>
              <input
                id="review-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                  if (needsName) setNeedsName(false);
                }}
                required
              />
            </div>

            {needsName && (
              <div className="review-modal__subscribe-prompt">
                <p className="review-modal__subscribe-hint">
                  You&apos;re not subscribed yet — enter your name below and we&apos;ll subscribe you &amp; publish your review instantly.
                </p>
                <div className="review-modal__field">
                  <label htmlFor="review-subscriber-name">Your Name</label>
                  <input
                    id="review-subscriber-name"
                    type="text"
                    autoFocus
                    maxLength={150}
                    placeholder="e.g. Amaya Perera"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError('');
                    }}
                    required
                  />
                </div>
              </div>
            )}

            <div className="review-modal__field">
              <label htmlFor="review-role">Title / Role (Optional)</label>
              <input
                id="review-role"
                type="text"
                maxLength={100}
                placeholder="e.g. Verified Client, Fashion Enthusiast"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>

            <div className="review-modal__field">
              <div className="review-modal__label-row">
                <label htmlFor="review-comment">Your Review</label>
                <span className="review-modal__char-count">{comment.length} / 600</span>
              </div>
              <textarea
                id="review-comment"
                rows="4"
                maxLength={600}
                placeholder="Share your thoughts on the fabric, fit, and experience..."
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  setError('');
                }}
                required
              />
            </div>

            {error && (
              <div className="review-modal__error-box" role="alert">
                <p>{error}</p>
              </div>
            )}

            <div className="review-modal__actions">
              <button
                type="button"
                className="review-modal__btn review-modal__btn--outline"
                disabled={submitting}
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="review-modal__btn review-modal__btn--primary"
                disabled={submitting}
              >
                {submitting
                  ? 'Publishing...'
                  : needsName
                    ? 'Subscribe & Post Review'
                    : 'Post Review'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function StarIcon({ filled = true, size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}
