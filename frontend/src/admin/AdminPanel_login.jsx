import { useState } from 'react';
import { adminValidation } from '../util/validation';
import AdminPanel from './AdminPanel';
import './adminPanel_login.css';

export default function AdminPanel_login() {

    const [isAdminLogin, setIsAdminLogin] = useState(true); // true --> should be false
    const [adminError, setAdminError] = useState({});
    const [haveError, setHaveError] = useState(false);
    const [admin, setAdmin] = useState({ username: '', password: '' });

    const handleChange = (e) => {
        const { name, value } = e.target;

        setAdmin((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = () => {
        const error = adminValidation(admin.username, admin.password);

        setAdminError(error);

        if (Object.keys(error).length === 0) {
            setIsAdminLogin(true);
            setHaveError(false);
        } else {
            setIsAdminLogin(false);
            setHaveError(true);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSubmit();
        }
    };

    return (
        <div className="admin-login-panel-box">
            {!isAdminLogin ? (
                <div className="admin-login-wrapper">
                    <div className="form-box">
                        <div className="login-brand-header">
                            <p className="login-eyebrow">Luxury Fashion Studio</p>
                            <h1>LAKME <span>Admin</span></h1>
                            <hr />
                        </div>

                        <div className="input-field-box">
                            <label htmlFor="admin-login-username">Username</label>
                            <input
                                id="admin-login-username"
                                type="text"
                                name="username"
                                value={admin.username}
                                onChange={handleChange}
                                onKeyDown={handleKeyDown}
                                placeholder="Admin name or email"
                            />
                        </div>
                        <div className="error-box">
                            <small className={haveError && adminError.usernameError ? 'have-error' : ''}>
                                {adminError.usernameError}
                            </small>
                        </div>

                        <div className="input-field-box">
                            <label htmlFor="admin-login-password">Password</label>
                            <input
                                id="admin-login-password"
                                type="password"
                                name="password"
                                value={admin.password}
                                onChange={handleChange}
                                onKeyDown={handleKeyDown}
                                placeholder="Enter admin password"
                            />
                        </div>
                        <div className="error-box">
                            <small className={haveError && adminError.passwordError ? 'have-error' : ''}>
                                {adminError.passwordError}
                            </small>
                        </div>

                        <button
                            className="admin-submit-btn"
                            onClick={handleSubmit}
                        >
                            Sign In
                        </button>

                        <a href="/" className="login-back-link">
                            ← Back to Storefront
                        </a>
                    </div>
                </div>
            ) : (
                <AdminPanel />
            )}
        </div>
    );
}
