import './addDesignCategory.css';
import axios from 'axios';

import { useState, useEffect } from 'react';

const api_url = import.meta.env.VITE_API_URL;

export default function AddDesignCategory() {

    const [addingType, setAddingType] = useState('');
    const [types, setTypes] = useState([]);

    useEffect(() => {
        const fetchCategory = async () => {
            try {
                const response = await axios.get(`${api_url}/api/getAll-category`);
                setTypes(response.data);
            } catch (e) {
                console.error('fetch all category : ', e);
            }
        };

        fetchCategory();
    }, []);

    const handleCategory = async () => {
        if (addingType.trim() !== '') {
            try {
                await axios.post(`${api_url}/api/add-category`, {
                    typeName: addingType.trim()
                });
                setAddingType('');

                const getAll = await axios.get(`${api_url}/api/getAll-category`);
                setTypes(getAll.data);
            } catch (e) {
                console.error(e);
                alert('Some error to upload to DB!');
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
            if (confirm('Do you want to remove this category ? ')) {
                const response = await axios.delete(`${api_url}/api/remove-category/${type_id}`);

                if (response.data.success) {
                    const updateTypes = types.filter((item) => item.id !== type_id);
                    setTypes(updateTypes);
                }
            }
        } catch (e) {
            console.error('Remove Category : ', e);
            alert('Failed to remove category!');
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
                    {types.length} {types.length === 1 ? 'category' : 'categories'} active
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
                {types.length === 0 ? (
                    <p className="category-empty-text">No categories added yet. Create your first category above.</p>
                ) : (
                    types.map((type) => (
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
