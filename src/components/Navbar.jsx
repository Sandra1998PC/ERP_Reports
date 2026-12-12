import { ChevronDown, Menu, User } from "lucide-react";

const AppNavbar = ({ onAccount, onMenu }) => {
    return (
        <header className="erp-navbar">
            <div className="navbar-shell">
                <button
                    type="button"
                    className="navbar-menu"
                    onClick={onMenu}
                    aria-label="Open menu"
                >
                    <Menu size={20} />
                </button>

                <div className="navbar-brand">
                    <div className="brand-icon" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 22 22">
                            <rect x="2" y="11" width="4.2" height="9" rx="1.4" fill="#fb923c" />
                            <rect x="8.9" y="6" width="4.2" height="14" rx="1.4" fill="#f43f5e" />
                            <rect x="15.8" y="2" width="4.2" height="18" rx="1.4" fill="#818cf8" />
                        </svg>
                    </div>
                    <div>
                        <h5 className="brand-title">ERP Reports</h5>
                        <span className="brand-subtitle">Business Reporting Portal</span>
                    </div>
                </div>

                <div className="navbar-right">
                    <button
                        type="button"
                        className="user-info"
                        onClick={onAccount}
                        title="Switch database"
                    >
                        <span className="user-avatar" aria-hidden="true">
                            <User size={16} />
                        </span>
                        <span className="user-text">
                            <span>Welcome,</span>
                            <strong>Administrator</strong>
                        </span>
                        <ChevronDown size={16} />
                    </button>
                </div>
            </div>
        </header>
    );
};

export default AppNavbar;
