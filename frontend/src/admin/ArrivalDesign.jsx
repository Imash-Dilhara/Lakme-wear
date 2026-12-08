import './arrivalDesign.css';

import { useState, useRef } from 'react';

export default function ArrivalDesign() {

    const [uploadImage, setUploadImage] = useState(null);
    const [previewURL, setPreviewURL] = useState(null);
    const fileInputRef = useRef(null);

    const handleFile = (e) => {
        if (e.target.files && e.target.files[0]) {
            if (previewURL) {
                URL.revokeObjectURL(previewURL);
            }
            const file = e.target.files[0];
            setUploadImage(file);
            setPreviewURL(URL.createObjectURL(file));
        }
    };

    const resetFile = () => {
        if (previewURL) {
            URL.revokeObjectURL(previewURL);
        }
        setUploadImage(null);
        setPreviewURL(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleUploadFile = () => {
        resetFile();
    };

    const handleClear = () => {
        resetFile();
    };

    return (
        <section id="arrival-design" className="arrival-design-main-box admin-section-card">
            <div className="admin-section-header">
                <div>
                    <p className="admin-section-eyebrow">Hero Showcase</p>
                    <h1 className="admin-section-title">New Arrival Design</h1>
                </div>
                <span className="admin-section-subtitle">Featured banner artwork</span>
            </div>

            <div className="arrival-design-content-box">
                <label
                    htmlFor="uploadImage"
                    className="add-arrival-design-image-box"
                    style={{
                        backgroundImage: previewURL ? `url(${previewURL})` : 'none',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        borderStyle: previewURL ? 'solid' : 'dashed',
                    }}
                >
                    {uploadImage ? (
                        <span className="arrival-file-pill">Selected: {uploadImage.name}</span>
                    ) : (
                        <div className="arrival-upload-placeholder">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                            </svg>
                            <p>Click to upload New Arrival image</p>
                            <span>PNG, JPG or WEBP · Recommended portrait or editorial aspect ratio</span>
                        </div>
                    )}
                </label>

                <input
                    ref={fileInputRef}
                    id="uploadImage"
                    name="uploadImage"
                    type="file"
                    accept="image/*"
                    className="uploadImage"
                    onChange={handleFile}
                />

                <div className="btn-box">
                    <button type="button" className="clearBtn" onClick={handleClear}>Clear</button>
                    <button type="button" className="submitBtn" onClick={handleUploadFile}>Add Arrival</button>
                </div>
            </div>
        </section>
    );
}
