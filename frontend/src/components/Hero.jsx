import './Hero.css';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';

const api_url = import.meta.env.VITE_API_URL;
const DEFAULT_ARRIVAL_IMAGE = '/test2.png';

const formatExclusiveDesigns = (lastId) => {
  const id = Number(lastId) || 0;
  if (id > 50) {
    return `${Math.floor(id / 50) * 50}+`;
  }
  return String(id);
};

export default function Hero() {
  const textRef = useRef(null);
  const [fromDB, setFromDB] = useState({
    exclusiveDesign: 0,
    collection: 0,
    happyClient: '2k',
  });
  const [heroImage, setHeroImage] = useState(DEFAULT_ARRIVAL_IMAGE);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    setTimeout(() => el.classList.add('hero__content--visible'), 100);
  }, []);

  useEffect(() => {
    const fetchHeroData = async () => {
      try {
        const [statsRes, arrivalRes] = await Promise.all([
          axios.get(`${api_url}/api/dashboard-stats`),
          axios.get(`${api_url}/api/get-arrival`),
        ]);
        setFromDB((prev) => ({
          ...prev,
          exclusiveDesign: statsRes.data?.lastDesignId ?? 0,
          collection: statsRes.data?.totalCategories ?? 0,
        }));
        if (arrivalRes.data?.exists && arrivalRes.data?.image) {
          const img = arrivalRes.data.image;
          setHeroImage(img.startsWith('/uploads/') ? `${api_url}${img}` : img);
        } else {
          setHeroImage(DEFAULT_ARRIVAL_IMAGE);
        }
      } catch (e) {
        console.error('Failed to load hero data:', e);
        setHeroImage(DEFAULT_ARRIVAL_IMAGE);
      }
    };

    fetchHeroData();
  }, []);

  return (
    <section className="hero" id="hero" aria-label="Hero banner">
      {/* Background gradient */}
      <div className="hero__bg" aria-hidden="true">
        <div className="hero__bg-shape hero__bg-shape--1" />
        <div className="hero__bg-shape hero__bg-shape--2" />
        <div className="hero__bg-shape hero__bg-shape--3" />
      </div>

      {/* Decorative lines */}
      <div className="hero__deco hero__deco--left"  aria-hidden="true" />
      <div className="hero__deco hero__deco--right" aria-hidden="true" />

      <div className="container hero__container">
        {/* Left text */}
        <div className="hero__content" ref={textRef}>
          <p className="section-subheading hero__eyebrow">New Collection 2025</p>
          <h1 className="hero__title">
            Wear the<br />
            <em>Elegance</em><br />
            You Deserve
          </h1>
          <p className="hero__description">
            Timeless silhouettes crafted from the world's finest fabrics.
            Each piece is a celebration of refined femininity.
          </p>
          <div className="hero__actions">
            <a href="#products" id="hero-shop-btn" className="btn btn--filled">
              Shop Collection
            </a>
            <a href="#about" id="hero-about-btn" className="btn">
              Our Story
            </a>
          </div>

          <div className="hero__stats">
            <div className="hero__stat">
              <span className="hero__stat-num">{formatExclusiveDesigns(fromDB.exclusiveDesign)}</span>
              <span className="hero__stat-label">Exclusive Designs</span>
            </div>
            <div className="hero__stat-divider" />
            <div className="hero__stat">
              <span className="hero__stat-num">{fromDB.collection}</span>
              <span className="hero__stat-label">Collections</span>
            </div>
            <div className="hero__stat-divider" />
            <div className="hero__stat">
              <span className="hero__stat-num">{fromDB.happyClient}+</span>
              <span className="hero__stat-label">Happy Clients</span>
            </div>
          </div>
        </div>

        {/* Right visual */}
        <div className="hero__visual">
          <div className="hero__image-frame">
            <div className="hero__image-inner">
              <img
                src={heroImage}
                alt="New Arrival Design"
                onError={() => setHeroImage(DEFAULT_ARRIVAL_IMAGE)}
              />
              {/* Gradient art panel instead of real image */}
              <div className="hero__art-panel" aria-hidden="true">
                <div className="hero__art-overlay" />
                <span className="hero__art-label">LAKME</span>
              </div>
            </div>
            <div className="hero__frame-deco hero__frame-deco--tl" />
            <div className="hero__frame-deco hero__frame-deco--br" />
          </div>

          {/* Floating badge */}
          <div className="hero__badge" aria-label="New arrival">
            <span className="hero__badge-line">New</span>
            <span className="hero__badge-main">Arrival</span>
            <span className="hero__badge-season">2025</span>
          </div>
        </div>
      </div>
    </section>
  );
}
