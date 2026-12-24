import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Row, Col } from "react-bootstrap";
import { ChevronRight } from "lucide-react";
import WelcomeSection from "./components/WelcomeSection";
import ReportCard from "./components/ReportCard";
import { AppShellContext } from "./components/AppShell";
import { opticalReports } from "./opticalReports";
import "./Homepage.css";

const reports = [
    {
        name: "DayBook",
        description: "View and analyse daily transactions.",
        path: "/daybook",
        tone: "violet",
        spark: "violet",
        sparkLabel: "Daily trend",
        featured: true,
        phoneSpan: 12,
        phoneKicker: "Today's summary"
    },
    {
        name: "Shop Status",
        description: "Monitor shop-wise business status.",
        path: "/shop-status",
        tone: "orange",
        status: "Shop overview",
        phoneDash: true
    },
    {
        name: "Stocks",
        description: "Explore available stock information.",
        path: "/stocks",
        tone: "green",
        spark: "green",
        sparkLabel: "Stock levels",
        phoneBadge: "Stock levels"
    },
    {
        name: "Sales Statement",
        description: "View detailed sales transactions.",
        path: "/sales-statement",
        tone: "blue",
        spark: "blue",
        sparkLabel: "Sales volume",
        phoneSpark: true
    },
    {
        name: "Bank Cash",
        description: "Manage bank accounts & cash flows.",
        path: "/bank-cash",
        tone: "sky",
        spark: "sky",
        phoneDash: true
    },
    {
        name: "GRN Statement",
        description: "Goods Received Note logs & summaries.",
        path: "/grn-statement",
        tone: "pink"
    },
    {
        name: "Products",
        description: "Catalog inventory & product analytics.",
        path: "/products",
        tone: "cyan",
        phoneBadge: "Inventory list"
    },
    {
        name: "About",
        description: "Database code, year and company details.",
        path: "/about",
        tone: "amber",
        phoneSpan: 12,
        wide: true,
        phoneAbout: "System & Support Info"
    }
];

const transactions = [
    {
        name: "Stock Take",
        description: "Enter a stock take transaction.",
        path: "/stock-take",
        tone: "teal",
        phoneBadge: "Enter count"
    },
    {
        name: "Shop Order",
        description: "Create and update shop orders.",
        path: "/shop-order",
        tone: "violet",
        phoneBadge: "Shop orders"
    },
    {
        name: "Party Order",
        description: "Create and update party orders.",
        path: "/party-order",
        tone: "blue",
        phoneBadge: "Party orders"
    }
];

const HomePage = () => {
    const { databaseCode, openDatabase, isOpticals } = useContext(AppShellContext);
    const navigate = useNavigate();
    const aboutReport = reports[reports.length - 1];
    const visibleReports = isOpticals
        ? [...reports.slice(0, -1), ...opticalReports, aboutReport]
        : reports;

    const openReport = (item) => {
        navigate(item.path, {
            state: { reportName: item.name, dbCode: databaseCode }
        });
    };

    return (
        <div className="home-dashboard">
            <Container fluid className="home-content-wrapper">
                {/* <WelcomeSection /> */}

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
                                            onClick={openDatabase}
                                            title="Click to switch database"
                                        >
                                            <span className="db-status-dot" />
                                            DB: <strong>{databaseCode}</strong>
                                        </button>
                                    )}

                                    <span className="modules-pill">
                                        {visibleReports.filter((item) => item.path !== "/about").length} Reports
                                    </span>
                                </div>
                            </div>

                            <Row className="g-4 report-grid">
                                {visibleReports.map((report) => (
                                    <Col key={report.name} xs={report.phoneSpan || 6} sm={6} xl={3}>
                                        <ReportCard
                                            report={report}
                                            onClick={() => openReport(report)}
                                        />
                                    </Col>
                                ))}
                            </Row>
                        </section>

                        <section className="reports-section transactions-section">
                            <div className="reports-heading">
                                <div>
                                    <h4>Explore Transactions</h4>
                                    <p>Enter and update business transactions.</p>
                                </div>
                                <span className="modules-pill">
                                    {transactions.length} {transactions.length === 1 ? "Transaction" : "Transactions"}
                                </span>
                                <ChevronRight className="section-phone-chevron" size={20} aria-hidden="true" />
                            </div>

                            <Row className="g-4 report-grid">
                                {transactions.map((item) => (
                                    <Col key={item.name} xs={item.phoneSpan || 6} sm={6} xl={3}>
                                        <ReportCard
                                            report={item}
                                            onClick={() => openReport(item)}
                                        />
                                    </Col>
                                ))}
                            </Row>
                        </section>
            </Container>
        </div>
    );
};

export default HomePage;
