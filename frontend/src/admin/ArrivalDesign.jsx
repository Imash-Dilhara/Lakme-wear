import './arrivalDesign.css';

import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAlert } from '../components/useAlert';

const api_url = import.meta.env.VITE_API_URL;

const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
    });

const resolveImageSrc = (image) => {
    if (!image) return null;
    if (image.startsWith('/uploads/')) return `${api_url}${image}`;
    return image;
};

export default function ArrivalDesign({ onArrivalChange }) {

    const { showAlert, showConfirm } = useAlert();
    const [uploadImage, setUploadImage] = useState(null);
    const [previewURL, setPreviewURL] = useState(null);
    const [savedImageURL, setSavedImageURL] = useState(null);
    const [saving, setSaving] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        const fetchCurrentArrival = async () => {
            try {
                const res = await axios.get(`${api_url}/api/get-arrival`);
                if (res.data?.exists && res.data?.image) {
                    setSavedImageURL(resolveImageSrc(res.data.image));
                } else {
                    setSavedImageURL(null);
                }
            } catch (e) {
                console.error('Fetch arrival:', e);
            }
        };

        fetchCurrentArrival();
    }, []);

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

    const resetPendingFile = () => {
        if (previewURL) {
            URL.revokeObjectURL(previewURL);
        }
        setUploadImage(null);
        setPreviewURL(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleUploadFile = async () => {
        if (!uploadImage) {
            await showAlert({
                type: 'warning',
                title: 'No Image Selected',
                message: 'Please select a new arrival image first.',
            });
            return;
        }
        if (saving) return;

        setSaving(true);
        try {
            const imageBase64 = await fileToBase64(uploadImage);
            const response = await axios.post(`${api_url}/api/add-arrival`, {
                imageBase64,
                imageName: uploadImage.name,
            });

            if (response.data?.success && response.data?.arrival?.image) {
                setSavedImageURL(resolveImageSrc(response.data.arrival.image));
                resetPendingFile();
                if (onArrivalChange) onArrivalChange(1);
                await showAlert({
                    type: 'success',
                    title: 'New Arrival Updated',
                    message: 'The storefront New Arrival image has been updated (previous image replaced).',
                });
            }
        } catch (e) {
            console.error('Upload arrival:', e);
            await showAlert({
                type: 'error',
                title: 'Upload Failed',
                message: e.response?.data?.detail || 'Could not save the New Arrival image. Please try again.',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleClear = async () => {
        if (uploadImage) {
            resetPendingFile();
            return;
        }

        if (!savedImageURL) return;

        const agreed = await showConfirm({
            title: 'Reset New Arrival',
            message: 'Remove the current New Arrival image from the database and revert the storefront to the default image?',
            confirmText: 'Reset to Default',
            cancelText: 'Cancel',
            danger: true,
        });
        if (!agreed) return;

        setSaving(true);
        try {
            const res = await axios.delete(`${api_url}/api/remove-arrival`);
            if (res.data?.success) {
                setSavedImageURL(null);
                if (onArrivalChange) onArrivalChange(0);
                await showAlert({
                    type: 'success',
                    title: 'Reset to Default',
                    message: 'Storefront New Arrival image has been reset to the default artwork.',
                });
            }
        } catch (e) {
            console.error('Remove arrival:', e);
            await showAlert({
                type: 'error',
                title: 'Reset Failed',
                message: 'Could not reset the New Arrival image. Please try again.',
            });
        } finally {
            setSaving(false);
        }
    };

    const activeBackground = previewURL || savedImageURL;

    return (
        <section id="arrival-design" className="arrival-design-main-box admin-section-card">
            <div className="admin-section-header">
                <div>
                    <p className="admin-section-eyebrow">Hero Showcase</p>
                    <h1 className="admin-section-title">New Arrival Design</h1>
                </div>
                <span className="admin-section-subtitle">
                    {savedImageURL ? '1 image live on storefront (uploading replaces current)' : 'Using default storefront image'}
                </span>
            </div>

            <div className="arrival-design-content-box">
                <label
                    htmlFor="uploadImage"
                    className="add-arrival-design-image-box"
                    style={{
                        backgroundImage: activeBackground ? `url(${activeBackground})` : 'none',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        borderStyle: activeBackground ? 'solid' : 'dashed',
                    }}
                >
                    {uploadImage ? (
                        <span className="arrival-file-pill">New Selection: {uploadImage.name}</span>
                    ) : savedImageURL ? (
                        <span className="arrival-file-pill arrival-file-pill--live">
                            Live on Storefront · Click to Replace
                        </span>
                    ) : (
                        <div className="arrival-upload-placeholder">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                            </svg>
                            <p>Click to upload New Arrival image</p>
                            <span>PNG, JPG or WEBP · Replaces previous image automatically</span>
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
                    <button
                        type="button"
                        className="clearBtn"
                        disabled={saving || (!uploadImage && !savedImageURL)}
                        onClick={handleClear}
                    >
                        {uploadImage ? 'Cancel' : 'Reset to Default'}
                    </button>
                    <button
                        type="button"
                        className="submitBtn"
                        disabled={saving || !uploadImage}
                        onClick={handleUploadFile}
                    >
                        {saving ? 'Saving...' : savedImageURL ? 'Replace Arrival' : 'Add Arrival'}
                    </button>
                </div>
            </div>
        </section>
    );
}
