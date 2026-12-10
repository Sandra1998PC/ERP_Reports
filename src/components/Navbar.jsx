import { Navbar, Container } from "react-bootstrap";
import { ChartNoAxesCombined, UserCircle } from "lucide-react";

const AppNavbar = () => {
    return (
        <Navbar className="erp-navbar">
            <Container fluid className="home-content-wrapper">

                <Navbar.Brand className="d-flex align-items-center gap-3">

                    <div className="brand-icon">
                        <ChartNoAxesCombined size={23} />
                    </div>

                    <div>
                        <h5 className="brand-title">
                            ERP_Reports
                        </h5>

                        <span className="brand-subtitle">
                            Business Reporting Portal
                        </span>
                    </div>

                </Navbar.Brand>

                <div className="navbar-right">
                    <div className="navbar-divider"></div>

                    <div className="user-info">
                        <div className="user-avatar">
                            <UserCircle size={23} />
                        </div>

                        <div className="user-text">
                            <span>Welcome</span>
                            <strong>Administrator</strong>
                        </div>
                    </div>
                </div>

            </Container>
        </Navbar>
    );
};

export default AppNavbar;