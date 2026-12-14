import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Row, Col } from "react-bootstrap";
import {
    BookOpen,
    Boxes,
    ChevronLeft,
    ClipboardCheck,
    ClipboardList,
    Landmark,
    LayoutDashboard,
    Package,
    Settings,
    Store,
    ChartNoAxesCombined
} from "lucide-react";

import AppNavbar from "./components/Navbar";
import Footer from "./components/Footer";
import WelcomeSection from "./components/WelcomeSection";
import ReportCard from "./components/ReportCard";
import DatabaseModal from "./components/DatabaseModal";

import "./Homepage.css";

const reports = [
    {
        name: "DayBook",
        description: "View and analyse daily transactions.",
        path: "/daybook",
        tone: "violet",
        spark: "violet",
        sparkLabel: "Daily trend"
    },
    {
        name: "Shop Status",
        description: "Monitor shop-wise business status.",
        path: "/shop-status",
        tone: "orange",
        status: "Shop overview"
    },
    {
        name: "Stocks",
        description: "Explore available stock information.",
        path: "/stocks",
        tone: "green",
        spark: "green",
        sparkLabel: "Stock levels"
    },
    {
        name: "Sales Statement",
        description: "View detailed sales transactions.",
        path: "/sales-statement",
        tone: "blue",
        spark: "blue",
        sparkLabel: "Sales volume"
    },
    {
        name: "Bank Cash",
        description: "Manage bank accounts & cash flows.",
        path: "/bank-cash",
        tone: "sky",
        spark: "sky"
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
        tone: "cyan"
    },
    {
        name: "About & Help",
        description: "System documentation and portal info.",
        path: "/about",
        tone: "amber"
    }
];

const transactions = [
    {
        name: "Stock Take",
        description: "Enter a stock take transaction.",
        path: "/stock-take",
        tone: "teal"
    }
];

const reportNav = [
    { name: "Shop Status", path: "/shop-status", icon: Store },
    { name: "DayBook", path: "/daybook", icon: BookOpen },
    { name: "Stocks", path: "/stocks", icon: Boxes },
    { name: "Sales Statement", path: "/sales-statement", icon: ChartNoAxesCombined },
    { name: "Bank Cash", path: "/bank-cash", icon: Landmark },
    { name: "GRN Statement", path: "/grn-statement", icon: ClipboardList },
    { name: "Products", path: "/products", icon: Package }
];

const transactionNav = [
    { name: "Stock Take", path: "/stock-take", icon: ClipboardCheck }
];

const HomePage = () => {
    const [showModal, setShowModal] = useState(false);
    const [databaseCode, setDatabaseCode] = useState("");
    const [collapsed, setCollapsed] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();

    const handleDatabaseContinue = (code) => {
        setDatabaseCode(code);
        setShowModal(false);
        localStorage.setItem("dbCode", JSON.stringify(code));
    };

    const openReport = (item) => {
        setMenuOpen(false);
        if (item.path === "/") return;
        navigate(item.path, {
            state: { reportName: item.name, dbCode: databaseCode }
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
        <div className={`home-shell ${collapsed ? "is-collapsed" : ""} ${menuOpen ? "menu-open" : ""}`}>
            <aside className="home-sidebar">
                <button
                    type="button"
                    className="sidebar-collapse"
                    onClick={() => setCollapsed((open) => !open)}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    <ChevronLeft size={18} />
                </button>

                <nav className="sidebar-nav" aria-label="Reports and transactions">
                    <button
                        type="button"
                        className="sidebar-link active"
                        onClick={() => openReport({ path: "/" })}
                        title="Dashboard"
                    >
                        <LayoutDashboard size={18} strokeWidth={1.9} />
                        <span>Dashboard</span>
                    </button>

                    <p className="sidebar-label">Reports</p>
                    {reportNav.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.name}
                                type="button"
                                className="sidebar-link"
                                onClick={() => openReport(item)}
                                title={item.name}
                            >
                                <Icon size={18} strokeWidth={1.9} />
                                <span>{item.name}</span>
                            </button>
                        );
                    })}

                    <p className="sidebar-label">Transactions</p>
                    {transactionNav.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.name}
                                type="button"
                                className="sidebar-link"
                                onClick={() => openReport(item)}
                                title={item.name}
                            >
                                <Icon size={18} strokeWidth={1.9} />
                                <span>{item.name}</span>
                            </button>
                        );
                    })}
                </nav>

                <button
                    type="button"
                    className="sidebar-link sidebar-settings"
                    onClick={() => {
                        setMenuOpen(false);
                        setShowModal(true);
                    }}
                    title="Database settings"
                >
                    <Settings size={18} strokeWidth={1.9} />
                    <span>Settings</span>
                </button>
            </aside>

            {menuOpen && (
                <button
                    type="button"
                    className="sidebar-backdrop"
                    aria-label="Close menu"
                    onClick={() => setMenuOpen(false)}
                />
            )}
            <div className="home-container">
                <AppNavbar
                    onAccount={() => setShowModal(true)}
                    onMenu={() => setMenuOpen((open) => !open)}
                />

                <main className="home-main">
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
                                            onClick={() => setShowModal(true)}
                                            title="Click to switch database"
                                        >
                                            <span className="db-status-dot" />
                                            DB: <strong>{databaseCode}</strong>
                                        </button>
                                    )}

                                    <span className="modules-pill">
                                        {reports.length} Reports
                                    </span>
                                </div>
                            </div>

                            <Row className="g-4 report-grid">
                                {reports.map((report) => (
                                    <Col key={report.name} xs={4} sm={6} xl={3}>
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
                            </div>

                            <Row className="g-4 report-grid">
                                {transactions.map((item) => (
                                    <Col key={item.name} xs={4} sm={6} xl={3}>
                                        <ReportCard
                                            report={item}
                                            onClick={() => openReport(item)}
                                        />
                                    </Col>
                                ))}
                            </Row>
                        </section>
                    </Container>
                </main>

                <Footer />

                <DatabaseModal
                    show={showModal}
                    onContinue={handleDatabaseContinue}
                />
            </div>
        </div>
    );
};

export default HomePage;
