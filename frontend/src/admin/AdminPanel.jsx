import './adminPanel.css';
import Dashboard from './Dashboard';
import ArrivalDesign from './ArrivalDesign';
import AddDesignCategory from './AddDesignCategory';
import AddDesign from './AddDesign';
import Subscribers from './Subscribers';
import Reviews from './Reviews';
import About from './AboutDetails';
import EditPanel from './EditPanel';
import AddEditPanel from './AddEditPanel';

import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAlert } from '../components/useAlert';

const api_url = import.meta.env.VITE_API_URL;

const ADMIN_SECTIONS = [
    { id: 'dashboard', name: 'Dashboard' },
    { id: 'arrival-design', name: 'New Arrival Design' },
    { id: 'design-category', name: 'Add Design Category' },
    { id: 'addNew-design', name: 'Add Design' },
    { id: 'subscribers', name: 'Subscribers' },
    { id: 'client-reviews', name: 'Client Reviews' },
    { id: 'about-details', name: 'About Details' },
];

export default function AdminPanel() {

    const { showAlert, showConfirm } = useAlert();
    const [activeCategory, setActiveCategory] = useState('Dashboard');
    const [menuOpen, setMenuOpen] = useState(false);
    const [selectedDesign, setSelectedDesign] = useState(null);
    const [addDesign, setAddDesign] = useState([]);
    const [queueModalOpen, setQueueModalOpen] = useState(false);
    const [isCompactViewport, setIsCompactViewport] = useState(
        () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1200px)').matches
    );
    const [categories, setCategories] = useState([]);
    const [designs, setDesigns] = useState([]);
    const [subscribers, setSubscribers] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [stats, setStats] = useState({
        totalDesigns: 0,
        totalCollections: 0,
        totalCategories: 0,
    });
    const [statsLoading, setStatsLoading] = useState(true);
    const clickLockUntilRef = useRef(0);

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 1200px)');
        const onChange = (e) => setIsCompactViewport(e.matches);
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    const showMobileModal = isCompactViewport && (Boolean(selectedDesign) || (queueModalOpen && addDesign.length > 0));

    useEffect(() => {
        if (!showMobileModal) return undefined;
        document.body.style.overflow = 'hidden';
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setSelectedDesign(null);
                setQueueModalOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [showMobileModal]);

    useEffect(() => {
        const handleScroll = () => {
            if (Date.now() < clickLockUntilRef.current) return;

            const scrollBottom = window.innerHeight + window.scrollY;
            const docHeight = document.documentElement.scrollHeight;
            if (scrollBottom >= docHeight - 24) {
                setActiveCategory(ADMIN_SECTIONS[ADMIN_SECTIONS.length - 1].name);
                return;
            }

            const triggerLine = 150;
            let currentName = ADMIN_SECTIONS[0].name;

            for (const section of ADMIN_SECTIONS) {
                const el = document.getElementById(section.id);
                if (!el) continue;
                const rect = el.getBoundingClientRect();
                if (rect.top <= triggerLine) {
                    currentName = section.name;
                }
            }

            setActiveCategory(currentName);
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('resize', handleScroll);

        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('resize', handleScroll);
        };
    }, []);

    useEffect(() => {
        const fetchAdminData = async () => {
            try {
                const [catRes, designRes, subRes, revRes, statsRes] = await Promise.all([
                    axios.get(`${api_url}/api/getAll-category`),
                    axios.get(`${api_url}/api/getAll-design`),
                    axios.get(`${api_url}/api/getAll-subscribers`),
                    axios.get(`${api_url}/api/getAll-reviews`),
                    axios.get(`${api_url}/api/dashboard-stats`),
                ]);
                setCategories(catRes.data);
                setDesigns(designRes.data);
                setSubscribers(subRes.data);
                setReviews(revRes.data);
                setStats(statsRes.data);
            } catch (e) {
                console.error('Failed to load admin data:', e);
            } finally {
                setStatsLoading(false);
            }
        };

        fetchAdminData();
    }, []);

    const handleDeleteDesign = async (designId) => {
        const agreed = await showConfirm({
            title: 'Delete Design',
            message: 'Are you sure you want to permanently remove this design from the database?',
            confirmText: 'Delete',
            cancelText: 'Cancel',
            danger: true,
        });
        if (!agreed) return;
        try {
            const response = await axios.delete(`${api_url}/api/remove-design/${designId}`);
            if (response.data.success) {
                setDesigns((prev) => prev.filter((item) => item.id !== designId));
                setSelectedDesign((prev) => (prev && prev.id === designId ? null : prev));
                await showAlert({
                    type: 'success',
                    title: 'Design Deleted',
                    message: 'The design has been removed from the database.',
                });
            }
        } catch (e) {
            console.error('Delete Design:', e);
            await showAlert({
                type: 'error',
                title: 'Delete Failed',
                message: 'Could not delete the design. Please try again.',
            });
        }
    };

    const handleDesignUpdated = (updatedDesign) => {
        setDesigns((prev) => prev.map((item) => (item.id === updatedDesign.id ? updatedDesign : item)));
        setSelectedDesign(updatedDesign);
    };

    const handleDesignsSaved = (savedDesigns) => {
        setDesigns((prev) => [...savedDesigns, ...prev]);
        setQueueModalOpen(false);
    };

    const closeMobileInspector = () => {
        setSelectedDesign(null);
        setQueueModalOpen(false);
    };

    const categoryItems = [
        { id: 1, name: 'Dashboard', link: '#dashboard', icon: <GridIcon /> },
        { id: 2, name: 'New Arrival Design', link: '#arrival-design', icon: <SparkIcon /> },
        { id: 3, name: 'Add Design Category', link: '#design-category', icon: <TagIcon /> },
        { id: 4, name: 'Add Design', link: '#addNew-design', icon: <UploadIcon /> },
        { id: 5, name: 'Subscribers', link: '#subscribers', icon: <MailIcon /> },
        { id: 6, name: 'Client Reviews', link: '#client-reviews', icon: <StarNavIcon /> },
        { id: 7, name: 'About Details', link: '#about-details', icon: <InfoIcon /> },
    ];

    const inspectorMode = selectedDesign
        ? 'Editing'
        : addDesign.length > 0
            ? `${addDesign.length} Queued`
            : 'Idle';

    return (
        <div className="admin-panel-main-box">
            {/* Sidebar Navigation */}
            <aside className="admin-category-panel-box">
                <div className="admin-panel-header">
                    <div className="admin-brand-block">
                        <h1>LAKME</h1>
                        <span className="admin-brand-sub">Studio Admin</span>
                        <span className="admin-mobile-active-tab">{activeCategory}</span>
                    </div>
                    <button
                        type="button"
                        aria-label="Toggle navigation menu"
                        className={menuOpen ? 'hamburger open' : 'hamburger'}
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        <span></span>
                        <span></span>
                        <span></span>
                    </button>
                </div>

                <hr />

                <nav className={menuOpen ? 'category-link-box show' : 'category-link-box'} aria-label="Admin sections">
                    <span className="admin-nav-label">Management</span>
                    {categoryItems.map((item) => (
                        <a
                            key={item.id}
                            onClick={() => {
                                clickLockUntilRef.current = Date.now() + 700;
                                setActiveCategory(item.name);
                                setMenuOpen(false);
                            }}
                            className={activeCategory === item.name ? 'active' : ''}
                            href={item.link}
                        >
                            {item.icon}
                            <span>{item.name}</span>
                        </a>
                    ))}
                </nav>

                <div className={menuOpen ? 'admin-sidebar-footer show' : 'admin-sidebar-footer'}>
                    <a href="/" className="admin-store-link">
                        View Storefront ↗
                    </a>
                </div>
            </aside>

            {/* Main Workspace */}
            <div className="admin-workspace-shell">
                <header className="admin-topbar">
                    <div className="admin-topbar-title">
                        <span className="admin-topbar-eyebrow">LAKME Luxury Fashion</span>
                        <h2 className="admin-topbar-heading">{activeCategory}</h2>
                    </div>
                    <div className="admin-topbar-meta">
                        {addDesign.length > 0 && (
                            <button
                                type="button"
                                className="admin-slot-pill"
                                onClick={() => {
                                    setSelectedDesign(null);
                                    setQueueModalOpen(true);
                                }}
                            >
                                {addDesign.length} {addDesign.length === 1 ? 'Design' : 'Designs'} in Slot
                            </button>
                        )}
                    </div>
                </header>

                <div className="admin-workspace-body">
                    <main className="admin-category-content-box">
                        <Dashboard
                            designs={designs}
                            categories={categories}
                            onDesignSelect={setSelectedDesign}
                            onDeleteDesign={handleDeleteDesign}
                            selectedDesign={selectedDesign}
                            stats={{
                                ...stats,
                                totalDesigns: designs.length,
                                totalCategories: categories.length,
                            }}
                            loading={statsLoading}
                        />
                        <ArrivalDesign
                            onArrivalChange={(count) =>
                                setStats((prev) => ({ ...prev, totalCollections: count, totalArrivals: count }))
                            }
                        />
                        <AddDesignCategory categories={categories} setCategories={setCategories} />
                        <AddDesign addDesign={addDesign} setAddDesign={setAddDesign} categories={categories} />
                        <Subscribers
                            subscribers={subscribers}
                            setSubscribers={setSubscribers}
                            onSubscriberRemoved={(subId) =>
                                setReviews((prev) => prev.filter((r) => r.s_id !== subId))
                            }
                        />
                        <Reviews reviews={reviews} setReviews={setReviews} />
                        <About />
                    </main>

                    {!isCompactViewport && (
                        <aside className="selected-content-box" aria-label="Design inspector">
                            <div className="inspector-header">
                                <h3>{selectedDesign ? 'Edit Design' : addDesign.length > 0 ? 'Upload Queue' : 'Inspector'}</h3>
                                <span className="inspector-badge">{inspectorMode}</span>
                            </div>

                            {selectedDesign ? (
                                <EditPanel
                                    setSelectedDesign={setSelectedDesign}
                                    selectedDesign={selectedDesign}
                                    categories={categories}
                                    onDesignUpdated={handleDesignUpdated}
                                    onDeleteDesign={handleDeleteDesign}
                                />
                            ) : addDesign.length !== 0 ? (
                                <AddEditPanel
                                    addDesign={addDesign}
                                    setAddDesign={setAddDesign}
                                    onDesignsSaved={handleDesignsSaved}
                                />
                            ) : (
                                <div className="selected-design">
                                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                                        <rect x="3" y="3" width="18" height="18" rx="2" />
                                        <path d="M9 3v18M14 9h3M14 13h3" />
                                    </svg>
                                    <p>Select a design from the catalog to edit its details, or upload new pieces to review them here.</p>
                                </div>
                            )}
                        </aside>
                    )}
                </div>
            </div>

            {/* Mobile / Tablet Floating Upload Queue Button */}
            {isCompactViewport && !showMobileModal && addDesign.length > 0 && (
                <button
                    type="button"
                    className="admin-mobile-queue-fab"
                    onClick={() => {
                        setSelectedDesign(null);
                        setQueueModalOpen(true);
                    }}
                >
                    <span>Upload Queue</span>
                    <span className="admin-mobile-queue-count">{addDesign.length}</span>
                </button>
            )}

            {/* Mobile / Tablet Popup Modal for Edit Design & Upload Queue */}
            {showMobileModal && (
                <div
                    className="admin-inspector-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-label={selectedDesign ? 'Edit Design' : 'Upload Queue'}
                    onClick={closeMobileInspector}
                >
                    <div className="admin-inspector-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="admin-inspector-modal__top-bar" />
                        <div className="admin-inspector-modal__header">
                            <div className="admin-inspector-modal__title-wrap">
                                <h3>{selectedDesign ? 'Edit Design' : 'Upload Queue'}</h3>
                                <span className="inspector-badge">{inspectorMode}</span>
                            </div>
                            <button
                                type="button"
                                className="admin-inspector-modal__close"
                                aria-label="Close panel"
                                onClick={closeMobileInspector}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                                    <path d="M18 6L6 18M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="admin-inspector-modal__body">
                            {selectedDesign ? (
                                <EditPanel
                                    setSelectedDesign={setSelectedDesign}
                                    selectedDesign={selectedDesign}
                                    categories={categories}
                                    onDesignUpdated={handleDesignUpdated}
                                    onDeleteDesign={handleDeleteDesign}
                                />
                            ) : (
                                <AddEditPanel
                                    addDesign={addDesign}
                                    setAddDesign={setAddDesign}
                                    onDesignsSaved={handleDesignsSaved}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function GridIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
    );
}

function SparkIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
        </svg>
    );
}

function TagIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" />
            <circle cx="7" cy="7" r="1.5" fill="currentColor" />
        </svg>
    );
}

function UploadIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
    );
}

function InfoIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="9" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <circle cx="12" cy="8" r="0.8" fill="currentColor" />
        </svg>
    );
}

function MailIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <polyline points="3 7 12 13 21 7" />
        </svg>
    );
}

function StarNavIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
    );
}
