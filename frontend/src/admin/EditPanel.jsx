import { useState, useRef } from 'react';
import axios from 'axios';
import { useAlert } from '../components/useAlert';

import './editPanel.css';

const api_url = import.meta.env.VITE_API_URL;

const resolveImageSrc = (image) => {
    if (!image) return '';
    if (image.startsWith('/uploads/')) return `${api_url}${image}`;
    return image;
};

const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
    });

const banners = ['None', 'NEW', 'BEST SELLER', 'DISCOUNT', 'SOLD OUT', 'LIMITED EDITION', 'TRENDING', 'PRE-ORDER', 'RESTOCKED', 'CLEARANCE', 'ONLY A FEW LEFT'];

export default function EditPanel({
    setSelectedDesign,
    selectedDesign,
    categories = [],
    onDesignUpdated,
    onDeleteDesign,
}) {

    const { showAlert, showConfirm } = useAlert();
    const [isChanged, setIsChanged] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploadingGallery, setUploadingGallery] = useState(false);
    const galleryInputRef = useRef(null);

    const galleryImages = selectedDesign.images || [];

    const categoryOptions = categories.map((cat) => ({ id: cat.id, value: cat.type }));
    if (selectedDesign?.type && !categoryOptions.some((c) => c.value === selectedDesign.type)) {
        categoryOptions.unshift({ id: 'current', value: selectedDesign.type });
    }

    const bannerOptions = [...banners];
    if (selectedDesign?.banner && !bannerOptions.includes(selectedDesign.banner)) {
        bannerOptions.push(selectedDesign.banner);
    }

    const handleChanges = (e) => {
        const { name, value } = e.target;
        const nextValue = name === 'price' ? value.replace(/^0+(?=\d)/, '') : value;
        setSelectedDesign((prev) => ({ ...prev, [name]: nextValue }));
        setIsChanged(true);
    };

    const handleChangeDesignDetails = async () => {
        if (!isChanged || saving) return;
        setSaving(true);
        try {
            const response = await axios.put(`${api_url}/api/update-design/${selectedDesign.id}`, {
                name: selectedDesign.name.trim(),
                price: Math.round(Number(selectedDesign.price)),
                type: selectedDesign.type,
                banner: selectedDesign.banner || 'None',
                description: (selectedDesign.description || '').trim(),
            });

            if (response.data.success && response.data.design) {
                if (onDesignUpdated) onDesignUpdated(response.data.design);
                setIsChanged(false);
                await showAlert({
                    type: 'success',
                    title: 'Design Updated',
                    message: 'Design details have been saved successfully.',
                });
            }
        } catch (e) {
            console.error('Update Design:', e);
            await showAlert({
                type: 'error',
                title: 'Update Failed',
                message: e.response?.data?.detail || 'Failed to update design details. Please try again.',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleAddGalleryPhotos = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0 || uploadingGallery) return;
        if (galleryInputRef.current) galleryInputRef.current.value = '';

        setUploadingGallery(true);
        try {
            const imagesPayload = await Promise.all(
                files.map(async (file) => ({
                    imageBase64: await fileToBase64(file),
                    imageName: file.name,
                }))
            );

            const response = await axios.post(
                `${api_url}/api/add-design-images/${selectedDesign.id}`,
                { images: imagesPayload }
            );

            if (response.data.success && response.data.design) {
                if (onDesignUpdated) onDesignUpdated(response.data.design);
                await showAlert({
                    type: 'success',
                    title: 'Gallery Updated',
                    message: `${files.length} image(s) added to this design's gallery.`,
                });
            }
        } catch (err) {
            console.error('Add gallery images:', err);
            await showAlert({
                type: 'error',
                title: 'Upload Failed',
                message: err.response?.data?.detail || 'Could not upload gallery images.',
            });
        } finally {
            setUploadingGallery(false);
        }
    };

    const handleRemoveGalleryImage = async (imageId) => {
        const agreed = await showConfirm({
            title: 'Remove Gallery Image',
            message: 'Remove this photo from the design gallery and storage?',
            confirmText: 'Remove',
            cancelText: 'Cancel',
            danger: true,
        });
        if (!agreed) return;

        setUploadingGallery(true);
        try {
            const response = await axios.delete(`${api_url}/api/remove-design-image/${imageId}`);
            if (response.data.success && response.data.design) {
                if (onDesignUpdated) onDesignUpdated(response.data.design);
            }
        } catch (err) {
            console.error('Remove gallery image:', err);
            await showAlert({
                type: 'error',
                title: 'Remove Failed',
                message: err.response?.data?.detail || 'Could not remove this image.',
            });
        } finally {
            setUploadingGallery(false);
        }
    };

    const handleClose = () => {
        setSelectedDesign(null);
        setIsChanged(false);
    };

    return (
        <div className="edited-content-box">
            {selectedDesign.image && (
                <div className="edit-preview-card">
                    <img src={resolveImageSrc(selectedDesign.image)} alt={selectedDesign.name} />
                    <span className="edit-cover-tag">Cover</span>
                </div>
            )}

            {/* Multi-Image Gallery Manager */}
            <div className="edit-gallery-section">
                <div className="edit-label-row">
                    <label>Gallery Photos</label>
                    <span className="edit-char-count">
                        {galleryImages.length} {galleryImages.length === 1 ? 'photo' : 'photos'}
                    </span>
                </div>

                <div className="edit-gallery-grid">
                    {galleryImages.map((img) => (
                        <div key={img.id} className="edit-gallery-thumb">
                            <img src={resolveImageSrc(img.image)} alt="Design angle" />
                            <button
                                type="button"
                                className="edit-gallery-remove"
                                disabled={uploadingGallery}
                                aria-label="Remove gallery photo"
                                title="Remove photo"
                                onClick={() => handleRemoveGalleryImage(img.id)}
                            >
                                ×
                            </button>
                        </div>
                    ))}

                    <label
                        htmlFor="edit-add-gallery"
                        className={`edit-gallery-add ${uploadingGallery ? 'is-busy' : ''}`}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        <span>{uploadingGallery ? '...' : 'Add'}</span>
                    </label>
                    <input
                        ref={galleryInputRef}
                        id="edit-add-gallery"
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploadingGallery}
                        className="edit-gallery-input"
                        onChange={handleAddGalleryPhotos}
                    />
                </div>
            </div>

            <div className="edit-field">
                <label htmlFor="edit-designName">Design Name</label>
                <input
                    id="edit-designName"
                    name="name"
                    type="text"
                    value={selectedDesign.name}
                    onChange={handleChanges}
                />
            </div>

            <div className="edit-field">
                <label htmlFor="edit-designType">Design Type</label>
                <select
                    name="type"
                    id="edit-designType"
                    value={selectedDesign.type}
                    onChange={handleChanges}
                >
                    {categoryOptions.map((type) => (
                        <option key={type.id} value={type.value}>
                            {type.value}
                        </option>
                    ))}
                </select>
            </div>

            <div className="edit-field">
                <label htmlFor="edit-price">Price</label>
                <div className="edit-price-input">
                    <span>Rs.</span>
                    <input
                        id="edit-price"
                        name="price"
                        type="number"
                        value={selectedDesign.price}
                        onChange={handleChanges}
                    />
                </div>
            </div>

            <div className="edit-field">
                <label htmlFor="edit-banner">Banner Badge</label>
                <select
                    name="banner"
                    id="edit-banner"
                    value={selectedDesign.banner || 'None'}
                    onChange={handleChanges}
                >
                    {bannerOptions.map((b) => (
                        <option key={b} value={b}>{b}</option>
                    ))}
                </select>
            </div>

            <div className="edit-field">
                <div className="edit-label-row">
                    <label htmlFor="edit-description">Description</label>
                    <span className="edit-char-count">
                        {(selectedDesign.description || '').length} / 1000
                    </span>
                </div>
                <textarea
                    id="edit-description"
                    name="description"
                    rows="3"
                    maxLength={1000}
                    placeholder="Add design details..."
                    value={selectedDesign.description || ''}
                    onChange={handleChanges}
                />
            </div>

            {/* Button Field */}
            <div className="button-box">
                <button type="button" className="remove-btn" disabled={saving || uploadingGallery} onClick={handleClose}>Close</button>
                <button type="button" className="change-btn" disabled={saving || uploadingGallery || !isChanged} onClick={handleChangeDesignDetails}>
                    {saving ? 'Saving...' : 'Save'}
                </button>
            </div>

            <button
                type="button"
                className="delete-design-btn"
                disabled={saving || uploadingGallery}
                onClick={() => onDeleteDesign && onDeleteDesign(selectedDesign.id)}
            >
                Delete Design from DB
            </button>
        </div>
    );
}
