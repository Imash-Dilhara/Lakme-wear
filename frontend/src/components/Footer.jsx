import { useState, useEffect } from 'react';
import axios from 'axios';
import './Footer.css';

import logo from '../assets/logo-with-name.png';

const api_url = import.meta.env.VITE_API_URL;

const CURRENT_YEAR = new Date().getFullYear();
const STORE_EMAIL = 'Lakmewear@gmail.com';
const WHATSAPP_NUMBER = '94770510090';
const WHATSAPP_MESSAGE = 'Hello LAKME Luxury Fashion, I would like to inquire about your designs.';
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

const LINKS = {
  Shop:    ['New Arrivals', 'Evening Wear', 'Day Wear', 'Office Couture', 'Sale'],
  Company: ['Our Story', 'Sustainability', 'Careers', 'Press'],
  Help:    ['FAQs', 'Size Guide', 'Returns', 'Track Order'],
};

const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/lakme_wear?dlrf=em11czk4bmtnaWNs&utm_source=qr', icon: <InstagramIcon /> },
  { label: 'Facebook',  href: 'https://www.facebook.com/share/1ZzRaNpA5e/?mibextid=wwXIfr', icon: <FacebookIcon />  },
  { label: 'TikTok', href: 'https://www.tiktok.com/@lakme.wear?_r=1&_t=ZS-9Amsdg21OCo', icon: <TikTokIcon /> },
  { label: 'Whatsapp', href: WHATSAPP_URL, icon: <WhatsAppIcon /> },
];

const QUICK_TOPICS = [
  'Order Inquiry',
  'Custom Tailoring',
  'Size & Styling',
  'General Inquiry',
];

const buildGmailUrl = (subject, body) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(STORE_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

const buildMailtoUrl = (subject, body) =>
  `mailto:${STORE_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export default function Footer() {
  const year = CURRENT_YEAR;
  const [emailModalOpen, setEmailModalOpen] = useState(false);

  return (
    <footer className="footer" id="about" role="contentinfo">
      <div className="footer__top container">
        {/* Brand column */}
        <div className="footer__brand">
          <a href="#" className="footer__logo" aria-label="LAKME home">
            <img src={logo} alt="Logo Image" />
            <div className='footer__logo-box'>
              <span className="footer__logo-text">LAKME</span>
              <span className="footer__logo-sub">Luxury Fashion</span>
            </div>
          </a>
          <p className="footer__tagline">
            Crafting timeless elegance for the modern woman since 2026.
          </p>
          <div className="footer__socials">
            {SOCIALS.map(s => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                id={`footer-${s.label.toLowerCase()}-link`}
                className="footer__social-link"
                aria-label={`Visit our ${s.label} page`}
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        {/* Link columns */}
        {Object.entries(LINKS).map(([heading, links]) => (
          <div key={heading} className="footer__col">
            <h3 className="footer__col-heading">{heading}</h3>
            <ul>
              {links.map(link => (
                <li key={link}>
                  <a
                    href="#"
                    id={`footer-link-${link.toLowerCase().replace(/\s+/g, '-')}`}
                    className="footer__nav-link"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Contact column */}
        <div className="footer__col">
          <h3 className="footer__col-heading">Contact</h3>
          <ul className="footer__contact-list">
            <li>
              <span className="footer__contact-label">Store</span>
              <span>Galle Road, Gintota, Galle</span>
            </li>
            <li>
              <span className="footer__contact-label">Email</span>
              <button
                type="button"
                className="footer__nav-link footer__email-trigger"
                onClick={() => setEmailModalOpen(true)}
              >
                {STORE_EMAIL}
              </button>
            </li>
            <li>
              <span className="footer__contact-label">Phone</span>
              <a href="tel:+94770510090" className="footer__nav-link">+94 77 051 0090</a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="footer__bottom">
        <div className="container footer__bottom-inner">
          <p className="footer__copyright">
            &copy; {year} LAKME Luxury Fashion. All rights reserved.
          </p>
          <div className="footer__legal">
            <a href="#" id="footer-privacy-link" className="footer__legal-link">Privacy Policy</a>
            <a href="#" id="footer-terms-link"   className="footer__legal-link">Terms of Service</a>
          </div>
        </div>
      </div>

      {emailModalOpen && (
        <EmailComposeModal onClose={() => setEmailModalOpen(false)} />
      )}
    </footer>
  );
}

function EmailComposeModal({ onClose }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: QUICK_TOPICS[0],
    message: '',
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sentState, setSentState] = useState(null); // { mode: 'smtp' | 'client_handoff', gmailUrl, mailtoUrl }

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!form.name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!emailRegex.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!form.message.trim()) {
      setError('Please write your message before sending.');
      return;
    }

    const formattedSubject = form.subject.trim() || 'Inquiry - LAKME Luxury Fashion';
    const formattedBody =
      `Hello LAKME Team,\n\n${form.message.trim()}\n\nWarm regards,\n${form.name.trim()}\n${form.email.trim()}`;
    const gmailUrl = buildGmailUrl(formattedSubject, formattedBody);
    const mailtoUrl = buildMailtoUrl(formattedSubject, formattedBody);

    setSending(true);
    setError('');
    try {
      const res = await axios.post(`${api_url}/api/send-email`, {
        name: form.name.trim(),
        email: form.email.trim(),
        subject: formattedSubject,
        message: form.message.trim(),
      });

      if (res.data?.delivered) {
        setSentState({ mode: 'smtp', gmailUrl, mailtoUrl });
      } else {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (isMobile) {
          window.location.href = mailtoUrl;
        } else {
          window.open(gmailUrl, '_blank', 'noopener,noreferrer');
        }
        setSentState({ mode: 'client_handoff', gmailUrl, mailtoUrl });
      }
    } catch (err) {
      console.error('Send email error:', err);
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile) {
        window.location.href = mailtoUrl;
      } else {
        window.open(gmailUrl, '_blank', 'noopener,noreferrer');
      }
      setSentState({ mode: 'client_handoff', gmailUrl, mailtoUrl });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="email-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-modal-title"
      onClick={onClose}
    >
      <div className="email-modal" onClick={(e) => e.stopPropagation()}>
        <div className="email-modal__top-bar" />

        <button
          type="button"
          className="email-modal__close"
          aria-label="Close email dialog"
          onClick={onClose}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        {sentState ? (
          <div className="email-modal__success">
            <div className="email-modal__success-icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <p className="email-modal__eyebrow">LAKME Concierge</p>
            <h3 id="email-modal-title" className="email-modal__title">
              {sentState.mode === 'smtp' ? 'Message Delivered' : 'Ready to Send'}
            </h3>
            <p className="email-modal__subtitle">
              {sentState.mode === 'smtp'
                ? 'Thank you for writing to LAKME. Our styling team will reply to your email shortly.'
                : 'Your message has been prepared and opened in Gmail. If it did not open automatically, use the button below.'}
            </p>
            <div className="email-modal__success-actions">
              {sentState.mode !== 'smtp' && (
                <a
                  href={sentState.gmailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="email-modal__btn email-modal__btn--outline"
                >
                  Open in Gmail ↗
                </a>
              )}
              <button
                type="button"
                className="email-modal__btn email-modal__btn--primary"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="email-modal__content">
            <div className="email-modal__header">
              <p className="email-modal__eyebrow">LAKME Concierge</p>
              <h3 id="email-modal-title" className="email-modal__title">Write to Us</h3>
              <p className="email-modal__to">
                Direct to <span>{STORE_EMAIL}</span>
              </p>
            </div>

            <form className="email-modal__form" onSubmit={handleSubmit} noValidate>
              <div className="email-modal__topics" role="group" aria-label="Quick subject selection">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    className={`email-modal__topic-pill ${form.subject === topic ? 'active' : ''}`}
                    onClick={() => setForm((prev) => ({ ...prev, subject: topic }))}
                  >
                    {topic}
                  </button>
                ))}
              </div>

              <div className="email-modal__row">
                <div className="email-modal__field">
                  <label htmlFor="contact-name">Your Name</label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    placeholder="e.g. Amaya Perera"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="email-modal__field">
                  <label htmlFor="contact-email">Your Email</label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="email-modal__field">
                <label htmlFor="contact-subject">Subject</label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  placeholder="How can we assist you?"
                  value={form.subject}
                  onChange={handleChange}
                />
              </div>

              <div className="email-modal__field">
                <label htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows="4"
                  maxLength={1000}
                  placeholder="Tell us about the design, size, or occasion you have in mind..."
                  value={form.message}
                  onChange={handleChange}
                  required
                />
              </div>

              {error && (
                <p className="email-modal__error" role="alert">{error}</p>
              )}

              <div className="email-modal__actions">
                <button
                  type="button"
                  className="email-modal__btn email-modal__btn--outline"
                  disabled={sending}
                  onClick={onClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="email-modal__btn email-modal__btn--primary"
                  disabled={sending}
                >
                  {sending ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.5" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg 
      width="18" 
      height="18" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="1.5"
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      {/*Chat Bubble*/}
      <path d="M22 11.5a9.5 9.5 0 0 1-1 4.3 9.6 9.6 0 0 1-8.6 5.3 9.5 9.5 0 0 1-4.3-1L2 22l1.9-6.4A9.5 9.5 0 0 1 3 11.2a9.6 9.6 0 0 1 5.3-8.6 9.5 9.5 0 0 1 4.3-1h.5a9.5 9.5 0 0 1 8.9 9v.9z" />
      
      {/*Phone Receiver*/}
      <path d="M15.5 12.2c-.2-.2-.5-.2-.7 0l-.6.6c-.2.2-.6.3-.9.1a7 7 0 0 1-2.9-2.9c-.2-.3-.1-.7.1-.9l.6-.6c.2-.2.2-.5 0-.7l-.8-.8c-.2-.2-.5-.2-.7 0a2 2 0 0 0-.6 1.4c0 1.5.9 3.2 2.3 4.6 1.4 1.4 3.1 2.3 4.6 2.3a2 2 0 0 0 1.4-.6l.6-.6c.2-.2.2-.5 0-.7l-.9-.7z" />
    </svg>
  );
}
