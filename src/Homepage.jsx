import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Row, Col } from "react-bootstrap";

import AppNavbar from "./components/Navbar";
import WelcomeSection from "./components/WelcomeSection";
import ReportCard from "./components/ReportCard";
import DatabaseModal from "./components/DatabaseModal";

import "./Homepage.css";

const reports = [
    {
        name: "DayBook",
        description: "View and analyse daily transactions.",
        path: "/daybook"
    },
    {
        name: "Shop Status",
        description: "Monitor shop-wise business status.",
        path: "/shop-status"
    },
    {
        name: "Stocks",
        description: "Explore available stock information.",
        path: "/stocks"
    },
    {
        name: "Sales Statement",
        description: "View detailed sales transactions.",
        path: "/sales-statement"
    },
    {
        name: "Bank Cash",
        description: "Monitor bank and cash activities.",
        path: "/bank-cash"
    },
    {
        name: "GRN Statement",
        description: "View goods receipt information.",
        path: "/grn-statement"
    },
    {
        name: "Products",
        description: "Explore product details and records.",
        path: "/products"
    },
    {
        name: "About",
        description: "Information about ERP Reports.",
        path: "/about"
    }
];

const HomePage = () => {
    const [showModal, setShowModal] = useState(false);
    const [databaseCode, setDatabaseCode] = useState("");
    const navigate = useNavigate();

    const handleDatabaseContinue = (code) => {
        setDatabaseCode(code);
        setShowModal(false);
        localStorage.setItem("dbCode", JSON.stringify(code));
    };

    const handleReportClick = (report) => {
        navigate(`${report.path}`, {
            state: { reportName: report.name, dbCode: databaseCode }
        });
    };

    useEffect(() => {
        const storedDbCode = localStorage.getItem("dbCode");
        if (storedDbCode) {
            setDatabaseCode(JSON.parse(storedDbCode));
        } else {
            setShowModal(true);
        }
    }, []);

    return (
        <div className="home-container">
            <AppNavbar
                databaseCode={databaseCode}
                onSwitchDatabase={() => setShowModal(true)}
            />

            <main className="home-main">
                <Container fluid className="home-content-wrapper">
                    <WelcomeSection />

                    <section className="reports-section">
                        <div className="reports-heading">
                            <div>
                                <h4>Explore Reports</h4>
                                <p>Select a report to view its details and analytics.</p>
                            </div>

                            <div className="reports-meta">
                                {databaseCode && (
                                    <button
                                        type="button"
                                        className="db-status-badge"
                                        onClick={() => setShowModal(true)}
                                        title="Click to switch database"
                                    >
                                        <span className="db-status-dot" />
                                        DB: <strong>{databaseCode}</strong>
                                    </button>
                                )}

                                <span className="report-count">
                                    {reports.length} Reports Available
                                </span>
                            </div>
                        </div>

                        <Row className="g-4">
                            {reports.map((report) => (
                                <Col key={report.name} xs={12} sm={6} lg={3}>
                                    <ReportCard
                                        report={report}
                                        onClick={() => handleReportClick(report)}
                                    />
                                </Col>
                            ))}
                        </Row>
                    </section>
                </Container>
            </main>

            <footer className="home-footer">
                <span className="footer-brand">
                    <strong>ERP_Reports</strong>
                    <span>© {new Date().getFullYear()}</span>
                </span>
                <span className="footer-tagline">Business Reporting Portal</span>
            </footer>

            <DatabaseModal
                show={showModal}
                onContinue={handleDatabaseContinue}
            />
        </div>
    );
};

export default HomePage;