import { useState } from 'react';
import axios from 'axios';
import { useAlert } from '../components/useAlert';

import './editPanel.css';

const api_url = import.meta.env.VITE_API_URL;

const resolveImageSrc = (image) => {
    if (!image) return '';
    if (image.startsWith('/uploads/')) return `${api_url}${image}`;
    return image;
};

const banners = ['None', 'NEW', 'BEST SELLER', 'DISCOUNT', 'SOLD OUT', 'LIMITED EDITION', 'TRENDING', 'PRE-ORDER', 'RESTOCKED', 'CLEARANCE', 'ONLY A FEW LEFT'];

export default function EditPanel({
    setSelectedDesign,
    selectedDesign,
    categories = [],
    onDesignUpdated,
    onDeleteDesign,
}) {

    const { showAlert } = useAlert();
    const [isChanged, setIsChanged] = useState(false);
    const [saving, setSaving] = useState(false);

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
        setSelectedDesign((prev) => ({ ...prev, [name]: value }));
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
                message: 'Failed to update design details. Please try again.',
            });
        } finally {
            setSaving(false);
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
                </div>
            )}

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
                <button type="button" className="remove-btn" disabled={saving} onClick={handleClose}>Close</button>
                <button type="button" className="change-btn" disabled={saving || !isChanged} onClick={handleChangeDesignDetails}>
                    {saving ? 'Saving...' : 'Save'}
                </button>
            </div>

            <button
                type="button"
                className="delete-design-btn"
                disabled={saving}
                onClick={() => onDeleteDesign && onDeleteDesign(selectedDesign.id)}
            >
                Delete Design
            </button>
        </div>
    );
}
