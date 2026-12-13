import './FeaturedProducts.css';
import { useState, useRef, useEffect, useMemo } from 'react';
import axios from 'axios';
import { SectionLoader } from './PageLoader';

const api_url = import.meta.env.VITE_API_URL;
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

const resolveImageSrc = (image) => {
  if (!image) return '';
  if (image.startsWith('/uploads/')) return `${api_url}${image}`;
  return image;
};

export default function FeaturedProducts() {
  const [products,       setProducts]       = useState([]);
  const [categories,     setCategories]     = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [wishlist,       setWishlist]       = useState([]);
  const [activeFilter,   setActiveFilter]   = useState('All');
  const [priceDrawerOpen, setPriceDrawerOpen] = useState(false);
  const [priceRange,     setPriceRange]     = useState({ min: null, max: null, label: null });
  const [sortBy,         setSortBy]         = useState('newest');
  const [quickView,      setQuickView]      = useState(null);
  const sectionRef = useRef(null);

  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const [designRes, catRes] = await Promise.all([
          axios.get(`${api_url}/api/getAll-design`),
          axios.get(`${api_url}/api/getAll-category`),
        ]);
        setProducts(Array.isArray(designRes.data) ? designRes.data : []);
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
      } catch (e) {
        console.error('Failed to load storefront catalog:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchCatalog();
  }, []);

  const highestPrice = useMemo(() => {
    if (products.length === 0) return 10000;
    return Math.max(...products.map((p) => Number(p.price) || 0), 1000);
  }, [products]);

  const pricePresets = useMemo(() => {
    const step = highestPrice <= 5000 ? 1000 : highestPrice <= 15000 ? 2500 : 5000;
    const t1 = Math.max(step, Math.round((highestPrice * 0.35) / step) * step);
    const t2 = Math.max(t1 + step, Math.round((highestPrice * 0.7) / step) * step);
    return [
      { id: 'all', label: 'All Prices', min: null, max: null },
      { id: 'low', label: `Under Rs. ${t1.toLocaleString()}`, min: null, max: t1 },
      { id: 'mid', label: `Rs. ${t1.toLocaleString()} – ${t2.toLocaleString()}`, min: t1, max: t2 },
      { id: 'high', label: `Rs. ${t2.toLocaleString()}+`, min: t2, max: null },
    ];
  }, [highestPrice]);

  const activeSliderVal = priceRange.max === null ? highestPrice : Math.min(priceRange.max, highestPrice);
  const sliderPercent = highestPrice > 0 ? Math.round((activeSliderVal / highestPrice) * 100) : 100;

  const filters = ['All', ...categories.map((c) => c.type)];

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      if (activeFilter !== 'All' && p.type !== activeFilter) return false;
      const price = Number(p.price) || 0;
      if (priceRange.min !== null && price < priceRange.min) return false;
      if (priceRange.max !== null && price > priceRange.max) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }
    return list;
  }, [products, activeFilter, priceRange, sortBy]);

  const hasPriceFilter = priceRange.min !== null || priceRange.max !== null;
  const hasActiveFilters = activeFilter !== 'All' || hasPriceFilter || sortBy !== 'newest';

  const clearPriceFilter = () => {
    setPriceRange({ min: null, max: null, label: null });
  };

  const resetAllFilters = () => {
    setActiveFilter('All');
    setPriceRange({ min: null, max: null, label: null });
    setSortBy('newest');
  };

  const toggleWishlist = (id) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  /* Reveal on scroll */
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.05 }
    );

    const cards = sectionRef.current?.querySelectorAll('.reveal');
    cards?.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [filtered, loading]);

  return (
    <section className="products" id="products" ref={sectionRef} aria-label="Featured products">
      <div className="container">
        {/* Heading */}
        <div className="products__header reveal">
          <p className="section-subheading">Curated For You</p>
          <h2 className="section-heading">Featured Pieces</h2>
          <span className="gold-line" />
        </div>

        {/* Category filter bar */}
        <div className="products__filters reveal" role="group" aria-label="Filter products by category">
          {filters.map((f) => (
            <button
              key={f}
              id={`filter-${f.toLowerCase().replace(/\s+/g, '-')}`}
              className={`products__filter-btn ${activeFilter === f ? 'active' : ''}`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Editorial Minimal Utility Strip (Client Side) */}
        {!loading && products.length > 0 && (
          <div className="store-toolbar-wrap reveal">
            <div className="store-toolbar">
              <div className="store-toolbar__left">
                <button
                  type="button"
                  className={`store-toolbar__trigger ${priceDrawerOpen || hasPriceFilter ? 'active' : ''}`}
                  aria-expanded={priceDrawerOpen}
                  onClick={() => setPriceDrawerOpen((prev) => !prev)}
                >
                  <SlidersIcon />
                  <span>Filter by Price</span>
                  <ChevronIcon open={priceDrawerOpen} />
                </button>

                {hasPriceFilter && (
                  <button
                    type="button"
                    className="store-toolbar__chip"
                    onClick={clearPriceFilter}
                    title="Clear price filter"
                  >
                    <span>
                      {priceRange.label || `Up to Rs. ${activeSliderVal.toLocaleString()}`}
                    </span>
                    <span className="store-toolbar__chip-x">×</span>
                  </button>
                )}
              </div>

              <span className="store-toolbar__count">
                {filtered.length} {filtered.length === 1 ? 'Piece' : 'Pieces'}
              </span>

              <div className="store-toolbar__right">
                <label htmlFor="store-sort-select" className="store-toolbar__sort-label">
                  Sort:
                </label>
                <select
                  id="store-sort-select"
                  className="store-toolbar__sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="newest">Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {/* Smooth Expandable Luxury Price Drawer */}
            <div className={`store-price-drawer ${priceDrawerOpen ? 'store-price-drawer--open' : ''}`}>
              <div className="store-price-drawer__inner">
                <div className="store-price-presets">
                  <span className="store-price-drawer__label">Quick Select</span>
                  <div className="store-price-presets__list">
                    {pricePresets.map((preset) => {
                      const isActive =
                        priceRange.min === preset.min &&
                        priceRange.max === preset.max &&
                        (preset.id === 'all' ? !hasPriceFilter : priceRange.label === preset.label);

                      return (
                        <button
                          key={preset.id}
                          type="button"
                          className={`store-price-pill ${isActive ? 'active' : ''}`}
                          onClick={() =>
                            setPriceRange({
                              min: preset.min,
                              max: preset.max,
                              label: preset.id === 'all' ? null : preset.label,
                            })
                          }
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="store-price-slider">
                  <div className="store-price-slider__head">
                    <span className="store-price-drawer__label">Custom Ceiling</span>
                    <span className="store-price-slider__value">
                      Up to <em>Rs. {activeSliderVal.toLocaleString()}</em>
                    </span>
                  </div>
                  <input
                    id="store-custom-price-range"
                    type="range"
                    className="store-price-slider__input"
                    min={0}
                    max={highestPrice}
                    step={highestPrice >= 1000 ? 100 : 10}
                    value={activeSliderVal}
                    style={{
                      background: `linear-gradient(to right, var(--color-gold) ${sliderPercent}%, var(--color-border) ${sliderPercent}%)`,
                    }}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= highestPrice) {
                        clearPriceFilter();
                      } else {
                        setPriceRange({ min: null, max: val, label: null });
                      }
                    }}
                  />
                  <div className="store-price-slider__bounds">
                    <span>Rs. 0</span>
                    <span>Rs. {highestPrice.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <SectionLoader text="Loading collection..." cards={4} />
        ) : filtered.length === 0 ? (
          <div className="products__empty">
            <p>
              {hasActiveFilters
                ? 'No designs found within the selected price range.'
                : 'No designs available yet. Check back soon for our latest arrivals.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="btn products__empty-reset"
                onClick={resetAllFilters}
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <div className="products__grid">
            {filtered.map((product, i) => {
              const hasBadge = product.banner && product.banner !== 'None';
              const badgeClass = hasBadge
                ? product.banner.toLowerCase().replace(/\s+/g, '-')
                : '';

              return (
                <article
                  key={product.id}
                  className="product-card reveal"
                  style={{ transitionDelay: `${i * 0.08}s` }}
                  aria-label={product.name}
                >
                  {/* Image area */}
                  <div className="product-card__image-wrap">
                    <div className={`product-card__image ${product.images?.length > 0 ? 'has-hover-image' : ''}`} aria-hidden="true">
                      <img className="product-card__img-primary" src={resolveImageSrc(product.image)} alt={product.name} />
                      {product.images?.length > 0 && (
                        <img
                          className="product-card__img-secondary"
                          src={resolveImageSrc(product.images[0].image)}
                          alt={`${product.name} alternate view`}
                        />
                      )}
                    </div>

                    {hasBadge && (
                      <span className={`product-card__badge product-card__badge--${badgeClass}`}>
                        {product.banner}
                      </span>
                    )}

                    {product.images?.length > 0 && (
                      <span className="product-card__gallery-count">
                        {product.images.length + 1} Views
                      </span>
                    )}

                    {/* Hover overlay */}
                    <div className="product-card__overlay">
                      <button
                        id={`quick-view-${product.id}`}
                        className="product-card__quick-view"
                        onClick={() => setQuickView(product)}
                      >
                        Quick View
                      </button>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="product-card__info">
                    <span className="product-card__category">{product.type || 'Collection'}</span>
                    <h3 className="product-card__name">{product.name}</h3>
                    <div className="product-card__bottom">
                      <span className="product-card__price">
                        Rs. {Number(product.price).toLocaleString()}
                      </span>
                      <div className="product-card__actions">
                        <button
                          id={`wishlist-${product.id}`}
                          className={`product-card__wish ${wishlist.includes(product.id) ? 'active' : ''}`}
                          aria-label={`${wishlist.includes(product.id) ? 'Remove from' : 'Add to'} wishlist`}
                          onClick={() => toggleWishlist(product.id)}
                        >
                          <HeartIcon filled={wishlist.includes(product.id)} />
                        </button>
                        <button
                          id={`add-cart-${product.id}`}
                          className="product-card__cart-btn"
                          aria-label={`Add ${product.name} to cart`}
                        >
                          Add to Cart
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* View all */}
        {hasActiveFilters && filtered.length > 0 && (
          <div className="products__footer reveal">
            <button
              type="button"
              id="view-all-btn"
              className="btn"
              onClick={resetAllFilters}
            >
              View All Pieces
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Quick view modal */}
      {quickView && (
        <QuickViewModal
          product={quickView}
          onClose={() => setQuickView(null)}
        />
      )}
    </section>
  );
}

function QuickViewModal({ product, onClose }) {
  const [selectedSize, setSelectedSize] = useState(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const gallery = useMemo(() => {
    const list = [];
    if (product.image) list.push(resolveImageSrc(product.image));
    (product.images || []).forEach((img) => {
      if (img?.image) list.push(resolveImageSrc(img.image));
    });
    return list;
  }, [product]);

  const safeIdx = activeIdx < gallery.length ? activeIdx : 0;
  const hasMultiple = gallery.length > 1;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (hasMultiple && e.key === 'ArrowRight') {
        setActiveIdx((prev) => (prev + 1) % gallery.length);
      } else if (hasMultiple && e.key === 'ArrowLeft') {
        setActiveIdx((prev) => (prev - 1 + gallery.length) % gallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, hasMultiple, gallery.length]);

  const showPrev = () => setActiveIdx((prev) => (prev - 1 + gallery.length) % gallery.length);
  const showNext = () => setActiveIdx((prev) => (prev + 1) % gallery.length);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Quick view: ${product.name}`} onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button id="modal-close-btn" className="modal__close" aria-label="Close" onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="modal__gallery">
          <div className="modal__image">
            {gallery.length > 0 ? (
              <img key={gallery[safeIdx]} src={gallery[safeIdx]} alt={`${product.name} view ${safeIdx + 1}`} />
            ) : (
              <span className="product-card__brand-mark">L</span>
            )}

            {hasMultiple && (
              <>
                <button
                  type="button"
                  className="modal__nav-btn modal__nav-btn--prev"
                  aria-label="Previous image"
                  onClick={showPrev}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="modal__nav-btn modal__nav-btn--next"
                  aria-label="Next image"
                  onClick={showNext}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
                <span className="modal__counter">
                  {safeIdx + 1} / {gallery.length}
                </span>
              </>
            )}
          </div>

          {hasMultiple && (
            <div className="modal__thumbs" role="tablist" aria-label="Design views">
              {gallery.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  role="tab"
                  aria-selected={i === safeIdx}
                  aria-label={`View photo ${i + 1}`}
                  className={`modal__thumb ${i === safeIdx ? 'active' : ''}`}
                  onClick={() => setActiveIdx(i)}
                >
                  <img src={src} alt={`${product.name} thumbnail ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="modal__info">
          <p className="section-subheading">{product.type || 'Collection'}</p>
          <h3 className="modal__name">{product.name}</h3>
          <p className="modal__price">Rs. {Number(product.price).toLocaleString()}</p>

          {product.description?.trim() && (
            <p className="modal__desc">{product.description}</p>
          )}

          <div className="modal__sizes">
            <p className="modal__sizes-label">Select Size</p>
            <div className="modal__sizes-grid">
              {SIZES.map((s) => (
                <button
                  key={s}
                  id={`size-${s}-${product.id}`}
                  className={`modal__size-btn ${selectedSize === s ? 'active' : ''}`}
                  onClick={() => setSelectedSize(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button id="modal-add-cart-btn" className="btn btn--filled modal__add-btn">
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}

function HeartIcon({ filled }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5">
      <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
    </svg>
  );
}

function SlidersIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <line x1="4" y1="6" x2="20" y2="6" />
      <circle cx="9" cy="6" r="2" fill="var(--color-ivory)" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <circle cx="15" cy="12" r="2" fill="var(--color-ivory)" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="10" cy="18" r="2" fill="var(--color-ivory)" />
    </svg>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      style={{
        transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
        transition: 'transform 0.25s ease',
      }}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}
