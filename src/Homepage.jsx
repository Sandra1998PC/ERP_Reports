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
        name: "Stock Take",
        description: "Enter a stock take transaction.",
        path: "/stock-take",
        tone: "teal",
        kind: "Transaction"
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

const sidebarItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Shop Status", path: "/shop-status", icon: Store },
    { name: "DayBook", path: "/daybook", icon: BookOpen },
    { name: "Stocks", path: "/stocks", icon: Boxes },
    { name: "Stock Take", path: "/stock-take", icon: ClipboardCheck },
    { name: "Sales Statement", path: "/sales-statement", icon: ChartNoAxesCombined },
    { name: "Bank Cash", path: "/bank-cash", icon: Landmark },
    { name: "GRN Statement", path: "/grn-statement", icon: ClipboardList },
    { name: "Products", path: "/products", icon: Package }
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

                <nav className="sidebar-nav" aria-label="Reports">
                    {sidebarItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.name}
                                type="button"
                                className={`sidebar-link ${item.path === "/" ? "active" : ""}`}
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
                                        {reports.length} Modules Active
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
                    </Container>
                </main>

                <footer className="home-footer">
                    <span className="footer-brand">
                        <strong>ERP Reports</strong>
                        <span>© {new Date().getFullYear()}</span>
                    </span>
                    <span className="footer-tagline">Business Reporting Portal</span>
                </footer>

                <DatabaseModal
                    show={showModal}
                    onContinue={handleDatabaseContinue}
                />
            </div>
        </div>
    );
};

export default HomePage;
