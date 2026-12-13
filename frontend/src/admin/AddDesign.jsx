import './addDesign.css';

import { useState, useRef } from 'react';
import { useAlert } from '../components/useAlert';

const banners = ['NEW', 'BEST SELLER', 'DISCOUNT', 'SOLD OUT', 'LIMITED EDITION', 'TRENDING', 'PRE-ORDER', 'RESTOCKED', 'CLEARANCE', 'ONLY A FEW LEFT'];

export default function AddDesign({ addDesign, setAddDesign, categories = [] }) {

    const { showAlert } = useAlert();
    const [uploadImage, setUploadImage] = useState(null);
    const [previewURL, setPreviewURL] = useState(null);
    const [extraImages, setExtraImages] = useState([]); // [{ file, url }]
    const fileInputRef = useRef(null);
    const extraInputRef = useRef(null);
    const [addDesignDetails, setAddDesignDetails] = useState({
        designName: '',
        price: '',
        designType: '',
        designBanner: 'None',
        description: '',
        imageFile: null,
        url: null,
    });

    const effectiveDesignType =
        categories.some((c) => c.type === addDesignDetails.designType)
            ? addDesignDetails.designType
            : (categories[0]?.type ?? '');

    const resetForm = (revokeUrls = false) => {
        if (revokeUrls) {
            if (previewURL) URL.revokeObjectURL(previewURL);
            extraImages.forEach((item) => URL.revokeObjectURL(item.url));
        }
        setUploadImage(null);
        setPreviewURL(null);
        setExtraImages([]);
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (extraInputRef.current) extraInputRef.current.value = '';
        setAddDesignDetails({
            designName: '',
            price: '',
            designType: '',
            designBanner: 'None',
            description: '',
            imageFile: null,
            url: null,
        });
    };

    const handleUploadImage = (e) => {
        if (e.target.files && e.target.files[0]) {
            if (previewURL) URL.revokeObjectURL(previewURL);
            const file = e.target.files[0];
            const url = URL.createObjectURL(file);

            setUploadImage(file);
            setPreviewURL(url);
            setAddDesignDetails((prev) => ({ ...prev, imageFile: file, url: url }));
        }
    };

    const handleExtraImages = (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        const mapped = files.map((file) => ({
            file,
            url: URL.createObjectURL(file),
        }));
        setExtraImages((prev) => [...prev, ...mapped]);
        if (extraInputRef.current) extraInputRef.current.value = '';
    };

    const handleRemoveExtra = (index) => {
        setExtraImages((prev) => {
            const target = prev[index];
            if (target?.url) URL.revokeObjectURL(target.url);
            return prev.filter((_, i) => i !== index);
        });
    };

    const handleChangeDesignDetails = (e) => {
        const { name, value } = e.target;
        const nextValue = name === 'price' ? value.replace(/^0+(?=\d)/, '') : value;
        setAddDesignDetails((prev) => ({
            ...prev,
            [name]: nextValue,
        }));
    };

    const handleClearBtn = () => {
        resetForm(true);
    };

    const handleAddDesign = async () => {
        if (!uploadImage || addDesignDetails.designName.trim() === '' || Number(addDesignDetails.price) <= 0 || !effectiveDesignType) {
            await showAlert({
                type: 'warning',
                title: 'Incomplete Design Details',
                message: 'Please select a cover image, enter a design name, set a valid price, and choose a category.',
            });
            return;
        }
        setAddDesign([
            ...addDesign,
            {
                ...addDesignDetails,
                designType: effectiveDesignType,
                extraImages,
            },
        ]);
        resetForm(false);
    };

    return (
        <section id="addNew-design" className="add-design-main-box admin-section-card">
            <div className="admin-section-header">
                <div>
                    <p className="admin-section-eyebrow">New Piece</p>
                    <h1 className="admin-section-title">Upload Design</h1>
                </div>
                <span className="admin-section-subtitle">Cover photo + optional gallery angles</span>
            </div>

            <div className="content-box">
                <div className="add-design-media-col">
                    <div className="image-box">
                        <label
                            htmlFor="uploadDesignImage"
                            style={{
                                backgroundImage: previewURL ? `url(${previewURL})` : 'none',
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                            }}
                        >
                            {uploadImage ? (
                                <span className="add-design-file-badge">{uploadImage.name}</span>
                            ) : (
                                <div className="add-design-upload-hint">
                                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                                        <polyline points="17 8 12 3 7 8" />
                                        <line x1="12" y1="3" x2="12" y2="15" />
                                    </svg>
                                    <strong>Cover Photo</strong>
                                    <span>Primary card image</span>
                                </div>
                            )}
                        </label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            id="uploadDesignImage"
                            name="uploadDesignImage"
                            onChange={handleUploadImage}
                        />
                    </div>

                    {/* Additional Gallery Photos */}
                    <div className="extra-gallery-box">
                        <div className="extra-gallery-head">
                            <span>Gallery Angles</span>
                            <small>{extraImages.length} added</small>
                        </div>

                        <div className="extra-gallery-grid">
                            {extraImages.map((img, idx) => (
                                <div key={idx} className="extra-gallery-thumb">
                                    <img src={img.url} alt={`Gallery ${idx + 1}`} />
                                    <button
                                        type="button"
                                        className="extra-gallery-remove"
                                        aria-label={`Remove gallery image ${idx + 1}`}
                                        onClick={() => handleRemoveExtra(idx)}
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}

                            <label htmlFor="uploadExtraImages" className="extra-gallery-add">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                                <span>Add</span>
                            </label>
                            <input
                                ref={extraInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                id="uploadExtraImages"
                                className="extra-gallery-input"
                                onChange={handleExtraImages}
                            />
                        </div>
                    </div>
                </div>

                <div className="design-details-box">
                    {/* Design Name Field */}
                    <div className="design-info-box design-info-box--full">
                        <label htmlFor="designName">Design Name</label>
                        <input
                            type="text"
                            id="designName"
                            name="designName"
                            placeholder="e.g. Ivory Silk Evening Gown"
                            value={addDesignDetails.designName}
                            onChange={handleChangeDesignDetails}
                        />
                    </div>

                    {/* Price Field */}
                    <div className="design-info-box">
                        <label htmlFor="price">Price (Rs.)</label>
                        <input
                            type="number"
                            id="price"
                            name="price"
                            min="0"
                            placeholder="e.g. 12500"
                            value={addDesignDetails.price}
                            onChange={handleChangeDesignDetails}
                        />
                    </div>

                    {/* Design Type */}
                    <div className="design-info-box">
                        <label htmlFor="designType">Design Type</label>
                        <select
                            name="designType"
                            id="designType"
                            value={effectiveDesignType}
                            onChange={handleChangeDesignDetails}
                            disabled={categories.length === 0}
                        >
                            {categories.length === 0 ? (
                                <option value="">No categories yet</option>
                            ) : (
                                categories.map((cat) => (
                                    <option key={cat.id} value={cat.type}>{cat.type}</option>
                                ))
                            )}
                        </select>
                    </div>

                    {/* Design Banner */}
                    <div className="design-info-box design-info-box--full">
                        <label htmlFor="designBanner">Banner Badge</label>
                        <select
                            name="designBanner"
                            id="designBanner"
                            value={addDesignDetails.designBanner}
                            onChange={handleChangeDesignDetails}
                        >
                            <option value="None">None</option>
                            {banners.map((banner, index) => (
                                <option key={index} value={banner}>{banner}</option>
                            ))}
                        </select>
                    </div>

                    {/* Design Description */}
                    <div className="design-info-box design-info-box--full">
                        <div className="design-label-row">
                            <label htmlFor="designDescription">Design Description</label>
                            <span className="design-char-count">
                                {addDesignDetails.description.length} / 1000
                            </span>
                        </div>
                        <textarea
                            id="designDescription"
                            name="description"
                            rows="3"
                            maxLength={1000}
                            placeholder="Describe the fabric, fit, occasion, and craftsmanship details..."
                            value={addDesignDetails.description}
                            onChange={handleChangeDesignDetails}
                        />
                    </div>

                    <div className="btn-box">
                        <button type="button" className="clear-design-btn" onClick={handleClearBtn}>Clear</button>
                        <button type="button" className="add-design-btn" onClick={handleAddDesign}>Add To Slot</button>
                    </div>
                </div>
            </div>
        </section>
    );
}
