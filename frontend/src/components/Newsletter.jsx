import './Newsletter.css';
import { useState } from 'react';
import axios from 'axios';

const api_url = import.meta.env.VITE_API_URL;

export default function Newsletter() {
  const [name,       setName]       = useState('');
  const [email,      setEmail]      = useState('');
  const [submitted,  setSubmitted]  = useState(false);
  const [savedName,  setSavedName]  = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanName) {
      setError('Please enter your name.');
      return;
    }
    if (!emailRegex.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const response = await axios.post(`${api_url}/api/subscribe`, {
        name: cleanName,
        email: cleanEmail,
      });

      if (response.data?.success) {
        try {
          localStorage.setItem('lakme_subscriber_email', cleanEmail.toLowerCase());
          window.dispatchEvent(new Event('lakme-subscribed'));
        } catch {
          // ignore storage errors
        }
        setSavedName(cleanName);
        setName('');
        setEmail('');
        setSubmitted(true);
      }
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(detail || 'Unable to subscribe right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="newsletter" id="contact" aria-label="Newsletter signup">
      <div className="newsletter__bg" aria-hidden="true" />
      <div className="container newsletter__inner">
        <div className="newsletter__content">
          <p className="section-subheading newsletter__eyebrow">Stay in the Know</p>
          <h2 className="newsletter__title">
            The World of<br /><em>LAKME</em>, Delivered.
          </h2>
          <p className="newsletter__desc">
            Subscribe to receive early access to new collections,<br />
            exclusive offers, and curated style inspiration.
          </p>

          {submitted ? (
            <div className="newsletter__success" role="status">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <p>Thank you{savedName ? `, ${savedName}` : ''} for subscribing to LAKME.</p>
            </div>
          ) : (
            <form
              id="newsletter-form"
              className="newsletter__form"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="newsletter__input-wrap">
                <input
                  id="newsletter-name"
                  type="text"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(''); }}
                  placeholder="Your name"
                  className="newsletter__input newsletter__input--name"
                  aria-label="Your name"
                  disabled={submitting}
                  required
                />
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  placeholder="Your email address"
                  className={`newsletter__input ${error ? 'newsletter__input--error' : ''}`}
                  aria-label="Email address"
                  aria-describedby={error ? 'newsletter-error' : undefined}
                  disabled={submitting}
                  required
                />
                <button
                  id="newsletter-submit-btn"
                  type="submit"
                  className="btn btn--filled newsletter__submit"
                  disabled={submitting}
                >
                  {submitting ? 'Joining...' : 'Subscribe'}
                </button>
              </div>
              {error && (
                <p id="newsletter-error" className="newsletter__error" role="alert">
                  {error}
                </p>
              )}
            </form>
          )}

          <p className="newsletter__note">
            No spam. Unsubscribe at any time.
          </p>
        </div>
      </div>
    </section>
  );
}
