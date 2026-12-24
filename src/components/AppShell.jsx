import { createContext, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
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
    Balloon,
    Store,
    ChartNoAxesCombined
} from "lucide-react";

import AppNavbar from "./Navbar";
import Footer from "./Footer";
import DatabaseModal from "./DatabaseModal";
import { getShopTypeAPI } from "../services/allAPIs";
import { isOpticalClient, opticalReports } from "../opticalReports";
import "../Homepage.css";

const readStoredYear = () => {
    try {
        const stored = localStorage.getItem("yearId");
        if (!stored) return String(new Date().getFullYear());
        const year = String(JSON.parse(stored));
        return /^\d{4}$/.test(year) ? year : String(new Date().getFullYear());
    } catch {
        return String(new Date().getFullYear());
    }
};

const readRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

export const AppShellContext = createContext({
    databaseCode: "",
    year: "",
    shopTypes: [],
    isOpticals: false,
    shopTypeReady: false,
    openDatabase: () => {},
    updateDatabase: () => {},
    updateYear: () => {}
});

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
    { name: "Stock Take", path: "/stock-take", icon: ClipboardCheck },
    { name: "Shop Order", path: "/shop-order", icon: Store },
    { name: "Party Order", path: "/party-order", icon: Balloon }
];

const isCurrent = (path, pathname) => {
    if (path === "/") return pathname === "/";
    if (path === "/shop-status" && pathname.startsWith("/cash-closing")) return true;
    return pathname === path || pathname.startsWith(`${path}/`);
};

const AppShell = () => {
    const [showModal, setShowModal] = useState(false);
    const [databaseCode, setDatabaseCode] = useState("");
    const [year, setYear] = useState(readStoredYear);
    const [shopTypes, setShopTypes] = useState([]);
    const [shopTypeReady, setShopTypeReady] = useState(false);
    const isOpticals = isOpticalClient(shopTypes);
    const [collapsed, setCollapsed] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const handleDatabaseContinue = (code) => {
        setDatabaseCode(code);
        setShowModal(false);
        localStorage.setItem("dbCode", JSON.stringify(code));
        navigate(`${location.pathname}${location.search}`, {
            replace: true,
            state: { ...(location.state || {}), dbCode: code }
        });
    };

    const updateYear = (nextYear) => {
        const next = String(nextYear).trim();
        setYear(next);
        localStorage.setItem("yearId", JSON.stringify(next));
    };

    const openItem = (item) => {
        setMenuOpen(false);
        if (item.path === location.pathname) return;
        navigate(item.path, {
            state: { reportName: item.name, dbCode: databaseCode }
        });
    };

    useEffect(() => {
        const storedDbCode = localStorage.getItem("dbCode");
        if (!storedDbCode) {
            setShowModal(true);
            return;
        }

        const code = JSON.parse(storedDbCode);
        setDatabaseCode(code);

        if (!location.state?.dbCode) {
            navigate(`${location.pathname}${location.search}`, {
                replace: true,
                state: { ...(location.state || {}), dbCode: code }
            });
        }
    }, []);

    useEffect(() => {
        if (!databaseCode) {
            setShopTypes([]);
            setShopTypeReady(false);
            return undefined;
        }

        let active = true;
        setShopTypeReady(false);

        const loadShopTypes = async () => {
            try {
                const response = await getShopTypeAPI(databaseCode, {
                    Criteria: "CLIENTTYPE"
                });
                if (active) setShopTypes(readRows(response));
            } catch (err) {
                console.error("Shop type API Error:", err);
                if (active) setShopTypes([]);
            } finally {
                if (active) setShopTypeReady(true);
            }
        };

        loadShopTypes();
        return () => {
            active = false;
        };
    }, [databaseCode]);

    return (
        <AppShellContext.Provider
            value={{
                databaseCode,
                year,
                shopTypes,
                isOpticals,
                shopTypeReady,
                openDatabase: () => setShowModal(true),
                updateDatabase: handleDatabaseContinue,
                updateYear
            }}
        >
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
                            className={`sidebar-link ${isCurrent("/", location.pathname) ? "active" : ""}`}
                            onClick={() => openItem({ name: "Dashboard", path: "/" })}
                            title="Dashboard"
                        >
                            <LayoutDashboard size={18} strokeWidth={1.9} />
                            <span>Dashboard</span>
                        </button>

                        <p className="sidebar-label">Reports</p>
                        {(isOpticals ? [...reportNav, ...opticalReports] : reportNav).map((item) => {
                            const Icon = item.icon;
                            return (
                                <button
                                    key={item.name}
                                    type="button"
                                    className={`sidebar-link ${isCurrent(item.path, location.pathname) ? "active" : ""}`}
                                    onClick={() => openItem(item)}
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
                                    className={`sidebar-link ${isCurrent(item.path, location.pathname) ? "active" : ""}`}
                                    onClick={() => openItem(item)}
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
                        <Outlet />
                        <Footer />
                    </main>

                    <DatabaseModal
                        show={showModal}
                        onContinue={handleDatabaseContinue}
                    />
                </div>
            </div>
        </AppShellContext.Provider>
    );
};

export default AppShell;
