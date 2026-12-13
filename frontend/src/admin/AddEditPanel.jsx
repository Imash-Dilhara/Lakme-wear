import { useState } from 'react';
import axios from 'axios';
import { useAlert } from '../components/useAlert';
import './addEditPanel.css';

const api_url = import.meta.env.VITE_API_URL;

const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
    });

export default function AddEditPanel({ addDesign, setAddDesign, onDesignsSaved }) {

    const { showAlert, showConfirm } = useAlert();
    const [saving, setSaving] = useState(false);

    const revokeItemUrls = (item) => {
        if (item?.url) URL.revokeObjectURL(item.url);
        (item?.extraImages || []).forEach((ex) => {
            if (ex?.url) URL.revokeObjectURL(ex.url);
        });
    };

    const handleRemoveDesign = (index) => {
        const removed = addDesign[index];
        revokeItemUrls(removed);
        const temp = addDesign.filter((item, i) => i !== index);
        setAddDesign(temp);
    };

    const handleClearAll = async () => {
        const agree = await showConfirm({
            title: 'Clear Upload Queue',
            message: 'Remove all queued designs from the upload slot?',
            confirmText: 'Clear All',
            cancelText: 'Keep',
            danger: true,
        });
        if (agree) {
            addDesign.forEach(revokeItemUrls);
            setAddDesign([]);
        }
    };

    const handleSaveAll = async () => {
        if (addDesign.length === 0 || saving) return;
        setSaving(true);

        const savedDesigns = [];
        const failedItems = [];
        let lastErrorMessage = '';

        for (const item of addDesign) {
            try {
                const imageBase64 = await fileToBase64(item.imageFile);
                const extraImagesPayload = await Promise.all(
                    (item.extraImages || []).map(async (ex) => ({
                        imageBase64: await fileToBase64(ex.file),
                        imageName: ex.file?.name || '',
                    }))
                );

                const response = await axios.post(`${api_url}/api/add-design`, {
                    name: item.designName.trim(),
                    price: Math.round(Number(item.price)),
                    type: item.designType,
                    banner: item.designBanner || 'None',
                    description: (item.description || '').trim(),
                    imageBase64,
                    imageName: item.imageFile?.name || '',
                    extraImages: extraImagesPayload,
                });

                if (response.data.success && response.data.design) {
                    savedDesigns.push(response.data.design);
                    revokeItemUrls(item);
                } else {
                    failedItems.push(item);
                }
            } catch (e) {
                console.error('Save Design:', e);
                lastErrorMessage = e.response?.data?.detail || '';
                failedItems.push(item);
            }
        }

        if (savedDesigns.length > 0 && onDesignsSaved) {
            onDesignsSaved(savedDesigns.reverse());
        }

        setAddDesign(failedItems);
        setSaving(false);

        if (failedItems.length > 0) {
            await showAlert({
                type: savedDesigns.length > 0 ? 'warning' : 'error',
                title: savedDesigns.length > 0 ? 'Partially Saved' : 'Upload Failed',
                message: lastErrorMessage
                    ? `${savedDesigns.length} saved, ${failedItems.length} failed. ${lastErrorMessage}`
                    : `${savedDesigns.length} design(s) saved, ${failedItems.length} failed. Please check the category and try again.`,
            });
        } else {
            await showAlert({
                type: 'success',
                title: 'Designs Published',
                message: `${savedDesigns.length} design(s) saved to the database successfully.`,
            });
        }
    };

    return (
        <div className="add-design-to-editpanel-main-box">
            {addDesign.map((item, index) => (
                <div key={index} className="queue-item-card">
                    <div className="add-design0image-box">
                        <img src={item.url} alt={item.designName || 'Selected design'} />
                        {item.extraImages?.length > 0 && (
                            <span className="queue-gallery-pill">
                                +{item.extraImages.length} {item.extraImages.length === 1 ? 'photo' : 'photos'}
                            </span>
                        )}
                    </div>
                    {item.extraImages?.length > 0 && (
                        <div className="queue-extra-thumbs">
                            {item.extraImages.map((ex, i) => (
                                <img key={i} src={ex.url} alt={`Angle ${i + 1}`} />
                            ))}
                        </div>
                    )}
                    <div className="add-design-content-box">
                        <p>Design <span>{item.designName}</span></p>
                        <p>Price <span>Rs. {Number(item.price).toLocaleString()}</span></p>
                        <p>Category <span>{item.designType}</span></p>
                        <p>Banner <span>{item.designBanner}</span></p>
                        {item.description?.trim() && (
                            <p className="queue-item-desc">{item.description.trim()}</p>
                        )}
                    </div>
                    <div className="remove-btn-box">
                        <button type="button" disabled={saving} onClick={() => handleRemoveDesign(index)}>Remove</button>
                    </div>
                </div>
            ))}

            <div className="horizontal-line-box">
                <hr className="edit-panel-line" />
            </div>

            <div className="btn-box">
                <button type="button" className="clr-btn" disabled={saving} onClick={handleClearAll}>Clear All</button>
                <button type="button" className="submit-btn" disabled={saving} onClick={handleSaveAll}>
                    {saving ? 'Saving...' : 'Save All'}
                </button>
            </div>
        </div>
    );
}
