import { useState } from 'react';
import { useAlert } from '../components/useAlert';

import './aboutDetails.css';

const placeholder = {
    storeAddress: 'Galle Road, Gintota, Galle',
    email: 'Lakmewear@gmail.com',
    phoneNumber: '+94 77 051 0090'
};

export default function About() {

    const { showAlert } = useAlert();
    const [isChanged, setIsChanged] = useState(false);

    const [aboutDetails, setAboutDetails] = useState({
        email: '',
        phoneNumber: '',
        storeAddress: '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setAboutDetails((prev) => ({ ...prev, [name]: value }));
        setIsChanged(true);
    };

    const handleSaveAdminDetials = async () => {
        if (isChanged) {
            await showAlert({
                type: 'success',
                title: 'Details Saved',
                message: 'Store contact details have been saved.',
            });
            setIsChanged(false);
        }
    };

    const handleClearADminDetails = () => {
        setIsChanged(false);
        setAboutDetails({
            email: '',
            phoneNumber: '',
            storeAddress: '',
        });
    };

    return (
        <section className="about-main-box admin-section-card" id="about-details">
            <div className="admin-section-header">
                <div>
                    <p className="admin-section-eyebrow">Storefront Contact</p>
                    <h1 className="admin-section-title">About Details</h1>
                </div>
                <span className="admin-section-subtitle">Displayed in store footer & contact info</span>
            </div>

            <div className="about-content-box">
                <div className="about-details">
                    <label htmlFor="admin-email">Email Address</label>
                    <input
                        type="email"
                        id="admin-email"
                        name="email"
                        placeholder={placeholder.email}
                        value={aboutDetails.email}
                        onChange={handleChange}
                    />
                </div>
                <div className="about-details">
                    <label htmlFor="admin-telNo">Phone Number</label>
                    <input
                        type="tel"
                        id="admin-telNo"
                        name="phoneNumber"
                        placeholder={placeholder.phoneNumber}
                        onFocus={() => {
                            if (aboutDetails.phoneNumber === '') setAboutDetails({ ...aboutDetails, phoneNumber: '+94' });
                        }}
                        value={aboutDetails.phoneNumber}
                        onChange={handleChange}
                    />
                </div>
                <div className="about-details about-details--full">
                    <label htmlFor="admin-address">Store Address</label>
                    <input
                        type="text"
                        id="admin-address"
                        name="storeAddress"
                        placeholder={placeholder.storeAddress}
                        value={aboutDetails.storeAddress}
                        onChange={handleChange}
                    />
                </div>
                <div className="btn-field">
                    <button type="button" className="clear-btn" onClick={handleClearADminDetails}>Clear</button>
                    <button type="button" className="save-btn" onClick={handleSaveAdminDetials}>Save Details</button>
                </div>
            </div>
        </section>
    );
}
