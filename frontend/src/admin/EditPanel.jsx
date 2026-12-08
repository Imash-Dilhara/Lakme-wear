import { useState } from 'react';

import './editPanel.css';

export default function EditPanel({ setSelectedDesign, selectedDesign, categories = [] }) {

    const [isChanged, setIsChanged] = useState(false);

    const categoryOptions = categories.map((cat) => ({ id: cat.id, value: cat.type }));
    if (selectedDesign?.type && !categoryOptions.some((c) => c.value === selectedDesign.type)) {
        categoryOptions.unshift({ id: 'current', value: selectedDesign.type });
    }

    const banner = [
        { id: 1, banner: 'None' },
        { id: 2, banner: 'NEW' },
        { id: 3, banner: 'BEST SELLER' },
    ];

    const handleChanges = (e) => {
        const { name, value } = e.target;
        setSelectedDesign((prev) => ({ ...prev, [name]: value }));
        setIsChanged(true);
    };

    const handleChnageDesignDetails = () => {
        if (isChanged) {
            alert('Design details changed successfully');
            setIsChanged(false);
        }
    };

    const handleRemove = () => {
        setSelectedDesign(null);
        setIsChanged(false);
    };

    return (
        <div className="edited-content-box">
            {selectedDesign.image && (
                <div className="edit-preview-card">
                    <img src={selectedDesign.image} alt={selectedDesign.name} />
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
                    value={selectedDesign.banner}
                    onChange={handleChanges}
                >
                    {banner.map((b) => (
                        <option key={b.id} value={b.banner}>{b.banner}</option>
                    ))}
                </select>
            </div>

            {/* Button Field */}
            <div className="button-box">
                <button type="button" className="remove-btn" onClick={handleRemove}>Close</button>
                <button type="button" className="change-btn" onClick={handleChnageDesignDetails}>Save</button>
            </div>
        </div>
    );
}
