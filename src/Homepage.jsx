import { useEffect, useState } from "react";

import AppNavbar from "./components/Navbar";
import WelcomeSection from "./components/WelcomeSection";
import ReportCard from "./components/ReportCard";
import DatabaseModal from "./components/DatabaseModal";

import { Container, Row, Col } from "react-bootstrap";

import "./Homepage.css";
import { useNavigate } from "react-router-dom";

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
        console.log("Selected Report:", report.name);
        console.log("Database Code:", databaseCode);
        navigate(`${report.path}`, { state: { reportName: report.name, dbCode: databaseCode } });
        // Report navigation can be added here.
    };

    useEffect(() => {
        const storedDbCode = localStorage.getItem("dbCode");
        if (storedDbCode) {
            setDatabaseCode(JSON.parse(storedDbCode));
        }
        else {
            setShowModal(true);
        }
    },[]);


    return (
        <div className="home-container">

            <AppNavbar />

            <main className="home-main">

                <Container fluid>

                    <WelcomeSection />

                    <section className="reports-section">

                        <div className="reports-heading">

                            <div>
                                <h4>Explore Reports</h4>

                                <p>
                                    Select a report to view its details.
                                </p>
                            </div>

                            <span className="report-count">
                                {reports.length} Reports Available
                            </span>

                        </div>

                        <Row className="g-4">

                            {reports.map((report) => (

                                <Col
                                    key={report.name}
                                    xs={12}
                                    sm={6}
                                    lg={3}
                                >

                                    <ReportCard
                                        report={report}
                                        onClick={() =>
                                            handleReportClick(report)
                                        }
                                    />

                                </Col>

                            ))}

                        </Row>

                    </section>

                </Container>

            </main>

            <footer className="home-footer">
                ERP_Reports © {new Date().getFullYear()}
                <span>Business Reporting Portal</span>
            </footer>

            <DatabaseModal
                show={showModal}
                onContinue={handleDatabaseContinue}
            />

        </div>
    );
};

export default HomePage;