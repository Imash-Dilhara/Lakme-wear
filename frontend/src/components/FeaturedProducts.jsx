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
  const [products,     setProducts]     = useState([]);
  const [categories,   setCategories]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [wishlist,     setWishlist]     = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [minPrice,     setMinPrice]     = useState('');
  const [maxPrice,     setMaxPrice]     = useState('');
  const [sortBy,       setSortBy]       = useState('newest');
  const [quickView,    setQuickView]    = useState(null);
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

  const priceBounds = useMemo(() => {
    if (products.length === 0) return { min: 0, max: 10000 };
    const prices = products.map((p) => Number(p.price) || 0);
    const highest = Math.max(...prices, 1000);
    return { min: 0, max: highest };
  }, [products]);

  const sliderMaxValue = maxPrice === '' ? priceBounds.max : Math.min(Number(maxPrice) || 0, priceBounds.max);

  const filters = ['All', ...categories.map((c) => c.type)];

  const filtered = useMemo(() => {
    const minVal = minPrice === '' ? null : Number(minPrice);
    const maxVal = maxPrice === '' ? null : Number(maxPrice);

    const list = products.filter((p) => {
      if (activeFilter !== 'All' && p.type !== activeFilter) return false;
      const price = Number(p.price) || 0;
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
  }, [products, activeFilter, minPrice, maxPrice, sortBy]);

  const hasActiveFilters = activeFilter !== 'All' || minPrice !== '' || maxPrice !== '' || sortBy !== 'newest';

  const resetAllFilters = () => {
    setActiveFilter('All');
    setMinPrice('');
    setMaxPrice('');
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

        {/* Value (Price) Filter & Sort Toolbar */}
        {!loading && products.length > 0 && (
          <div className="products__value-bar reveal" aria-label="Filter designs by price value">
            <div className="products__price-slider-group">
              <div className="products__price-slider-head">
                <label htmlFor="store-price-range" className="products__filter-label">
                  Max Value
                </label>
                <span className="products__price-readout">
                  Up to Rs. {sliderMaxValue.toLocaleString()}
                </span>
              </div>
              <input
                id="store-price-range"
                type="range"
                className="products__range-slider"
                min={priceBounds.min}
                max={priceBounds.max}
                step={priceBounds.max >= 1000 ? 100 : 10}
                value={sliderMaxValue}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMaxPrice(val >= priceBounds.max ? '' : String(val));
                }}
              />
            </div>

            <div className="products__price-inputs">
              <div className="products__price-field">
                <label htmlFor="store-min-price" className="products__filter-label">Min (Rs.)</label>
                <input
                  id="store-min-price"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />
              </div>
              <span className="products__price-sep">—</span>
              <div className="products__price-field">
                <label htmlFor="store-max-price" className="products__filter-label">Max (Rs.)</label>
                <input
                  id="store-max-price"
                  type="number"
                  min="0"
                  placeholder={String(priceBounds.max)}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </div>
            </div>

            <div className="products__sort-group">
              <label htmlFor="store-sort-price" className="products__filter-label">Sort Value</label>
              <select
                id="store-sort-price"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Newest First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            <div className="products__value-meta">
              <span className="products__result-count">
                {filtered.length} of {products.length} {products.length === 1 ? 'piece' : 'pieces'}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="products__reset-btn"
                  onClick={resetAllFilters}
                >
                  Reset
                </button>
              )}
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
                ? 'No designs match your selected category or price value.'
                : 'No designs available yet. Check back soon for our latest arrivals.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="btn products__empty-reset"
                onClick={resetAllFilters}
              >
                Reset Filters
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
                    <div className="product-card__image" aria-hidden="true">
                      <img src={resolveImageSrc(product.image)} alt={product.name} />
                    </div>

                    {hasBadge && (
                      <span className={`product-card__badge product-card__badge--${badgeClass}`}>
                        {product.banner}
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

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Quick view: ${product.name}`} onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button id="modal-close-btn" className="modal__close" aria-label="Close" onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="modal__image">
          {product.image ? (
            <img src={resolveImageSrc(product.image)} alt={product.name} />
          ) : (
            <span className="product-card__brand-mark">L</span>
          )}
        </div>

        <div className="modal__info">
          <p className="section-subheading">{product.type || 'Collection'}</p>
          <h3 className="modal__name">{product.name}</h3>
          <p className="modal__price">Rs. {Number(product.price).toLocaleString()}</p>

          <p className="modal__desc">
            A masterpiece of craftsmanship, this {product.name.toLowerCase()} is woven from the
            finest materials and designed to make every moment unforgettable.
          </p>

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
