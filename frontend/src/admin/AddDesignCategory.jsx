import './addDesignCategory.css';
import axios from 'axios';

import { useState } from 'react';
import { useAlert } from '../components/useAlert';

const api_url = import.meta.env.VITE_API_URL;

export default function AddDesignCategory({ categories = [], setCategories }) {

    const { showAlert, showConfirm } = useAlert();
    const [addingType, setAddingType] = useState('');

    const handleCategory = async () => {
        if (addingType.trim() !== '') {
            try {
                await axios.post(`${api_url}/api/add-category`, {
                    typeName: addingType.trim()
                });
                setAddingType('');

                const getAll = await axios.get(`${api_url}/api/getAll-category`);
                setCategories(getAll.data);
                await showAlert({
                    type: 'success',
                    title: 'Category Added',
                    message: 'New design category has been saved to the database.',
                });
            } catch (e) {
                console.error(e);
                await showAlert({
                    type: 'error',
                    title: 'Upload Failed',
                    message: 'Could not save the category to the database.',
                });
            }
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleCategory();
        }
    };

    const handleRemoveCategory = async (type_id) => {
        try {
            const agreed = await showConfirm({
                title: 'Remove Category',
                message: 'Are you sure you want to remove this design category?',
                confirmText: 'Remove',
                cancelText: 'Cancel',
                danger: true,
            });
            if (agreed) {
                const response = await axios.delete(`${api_url}/api/remove-category/${type_id}`);

                if (response.data.success) {
                    const updateTypes = categories.filter((item) => item.id !== type_id);
                    setCategories(updateTypes);
                    await showAlert({
                        type: 'success',
                        title: 'Category Removed',
                        message: 'The category was removed successfully.',
                    });
                }
            }
        } catch (e) {
            console.error('Remove Category : ', e);
            await showAlert({
                type: 'error',
                title: 'Remove Failed',
                message: 'Failed to remove the category. Please try again.',
            });
        }
    };

    return (
        <section id="design-category" className="design-type-main-box admin-section-card">
            <div className="admin-section-header">
                <div>
                    <p className="admin-section-eyebrow">Taxonomy</p>
                    <h1 className="admin-section-title">Design Categories</h1>
                </div>
                <span className="admin-section-subtitle">
                    {categories.length} {categories.length === 1 ? 'category' : 'categories'} active
                </span>
            </div>

            <div className="creat-type-content-box">
                <div className="category-input-group">
                    <label htmlFor="createCategory">Create New Category</label>
                    <input
                        id="createCategory"
                        value={addingType}
                        type="text"
                        placeholder="e.g. Evening Gowns, Casual Wear..."
                        onChange={(e) => setAddingType(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                </div>
                <button type="button" onClick={handleCategory}>+ Add Category</button>
            </div>

            <div className="category-content-box">
                {categories.length === 0 ? (
                    <p className="category-empty-text">No categories added yet. Create your first category above.</p>
                ) : (
                    categories.map((type) => (
                        <div key={type.id} className="type-box">
                            <span className="type-content-box">{type.type}</span>
                            <button
                                type="button"
                                className="type-remove-btn"
                                aria-label={`Remove ${type.type}`}
                                onClick={() => handleRemoveCategory(type.id)}
                            >
                                ×
                            </button>
                        </div>
                    ))
                )}
            </div>
        </section>
    );
}
