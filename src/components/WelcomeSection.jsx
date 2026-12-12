import { ArrowRight, BarChart3, LayoutDashboard, TrendingUp } from "lucide-react";

const WelcomeSection = () => {
    return (
        <section className="welcome-section">
            <div className="welcome-content">
                <div className="welcome-label">
                    <LayoutDashboard size={15} />
                    REPORTING DASHBOARD
                </div>

                <h1>
                    Welcome to <span>ERP Reports</span>
                </h1>

                <p>
                    Access your business reports, monitor
                    transactions and explore important
                    business information in one place.
                </p>

                <div className="welcome-note">
                    <span className="welcome-dot"></span>
                    Choose a report below to get started
                    <ArrowRight size={16} />
                </div>
            </div>

            <div className="welcome-art" aria-hidden="true">
                <div className="welcome-orb">ERP</div>
                <div className="welcome-float welcome-float-trend">
                    <TrendingUp size={16} />
                </div>
                <div className="welcome-float welcome-float-bars">
                    <BarChart3 size={16} />
                </div>
            </div>
        </section>
    );
};

export default WelcomeSection;
