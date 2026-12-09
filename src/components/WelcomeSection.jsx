import { ArrowRight, LayoutDashboard } from "lucide-react";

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

            <div className="welcome-decoration">
                <div className="decoration-circle circle-one">
                    <LayoutDashboard size={45} />
                </div>

                <div className="decoration-circle circle-two">
                    <span>ERP</span>
                </div>
            </div>

        </section>
    );
};

export default WelcomeSection;