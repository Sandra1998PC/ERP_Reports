import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Form, Row, Spinner } from "react-bootstrap";
import {
    ArrowLeft,
    CalendarDays,
    ChevronDown,
    ClipboardCheck,
    CornerDownRight,
    CreditCard,
    IndianRupee,
    MapPin,
    Printer,
    RefreshCw,
    Search
} from "lucide-react";
import ShopShareSheet from "../components/ShopShareSheet";
import ReportDatePicker from "../components/ReportDatePicker";
import { AppShellContext } from "../components/AppShell";
import { cashClosingAPI, getSalesStatementReportDataAPI, getShopsDataAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";
import "./SalesStatementDashboard.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const AVATAR_TONES = ["#7c3aed", "#2563eb", "#db2777", "#059669", "#d97706", "#0891b2"];
const PAYMENT_TONES = {
    Cash: { pill: "is-cash", bar: "#22c55e" },
    Card: { pill: "is-card", bar: "#8b5cf6" },
    UPI: { pill: "is-upi", bar: "#7c3aed" }
};
const PAYMENT_KEYS = ["PAYMODE", "PAYMENTMODE", "PAYMENT", "PAYTYPE", "MODE", "CASHTYPE"];
const STATUS_KEYS = ["STATUS", "BILLSTATUS", "PAYSTATUS"];

const getToday = () => {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${today.getFullYear()}-${month}-${day}`;
};

const toIsoDate = (date) => {
    if (!date) return "";
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
};

const getDateObject = (date) => (date ? new Date(`${date}T00:00:00`) : null);

const formatApiDate = (date) => {
    if (!date) return "";
    const [year, month, day] = date.split("-");
    return `${day}/${MONTHS[Number(month) - 1]}/${year}`;
};

const formatFileDate = (date) => {
    if (!date) return "";
    const [year, month, day] = date.split("-");
    return `${day}-${MONTHS[Number(month) - 1]}-${year}`;
};

const salesStatementFileName = (name, from, to) => {
    const shop = String(name || "Shop")
        .replace(/[^A-Za-z0-9]+/g, "")
        .replace(/^OHMYCAKE/i, "OMC")
        .toUpperCase() || "Shop";
    return `${shop}_Sales_Statement_${formatFileDate(from)}_to_${formatFileDate(to)}`;
};

const formatAmount = (value) => (
    new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0)
);

const formatShareAmount = (value) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
};

const cellText = (value) => {
    if (value == null || value === "") return "";
    if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
    if (typeof value === "string") return value.trim();
    if (typeof value === "boolean") return value ? "1" : "0";
    if (Array.isArray(value)) return value.length ? cellText(value[0]) : "";
    if (typeof value === "object") {
        const preferred = ["value", "Value", "$value", "amount", "Amount"];
        for (const key of preferred) {
            if (Object.prototype.hasOwnProperty.call(value, key)) {
                const text = cellText(value[key]);
                if (text) return text;
            }
        }
    }
    return "";
};

const cellAmount = (value) => {
    const amount = Number(cellText(value).replace(/,/g, ""));
    return Number.isFinite(amount) ? amount : 0;
};

const formatBillDate = (value) => {
    const text = String(value || "").trim();
    if (!text) return "—";
    const match = text.match(/^(\d{1,2})\/([A-Za-z]{3})\/(\d{4})\s+(.+)$/);
    if (!match) return text;
    const month = match[2].charAt(0).toUpperCase() + match[2].slice(1).toLowerCase();
    return `${match[1].padStart(2, "0")} ${month} ${match[3]} • ${match[4]}`;
};

const titleCase = (value) => {
    const text = String(value || "").trim();
    if (!text) return "—";
    return text.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
};

const initials = (value) => {
    const parts = String(value || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    return parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("");
};

const avatarTone = (value) => {
    const text = String(value || "");
    let hash = 0;
    for (let index = 0; index < text.length; index += 1) {
        hash = (hash + text.charCodeAt(index) * (index + 1)) % AVATAR_TONES.length;
    }
    return AVATAR_TONES[hash];
};

const extractRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

const addDays = (isoDate, days) => {
    const date = getDateObject(isoDate);
    if (!date) return "";
    date.setDate(date.getDate() + days);
    return toIsoDate(date);
};

const rangeLength = (from, to) => {
    const start = getDateObject(from);
    const end = getDateObject(to);
    if (!start || !end) return 1;
    return Math.max(1, Math.round((end - start) / 86400000) + 1);
};

const firstFilled = (row, keys) => {
    for (const key of keys) {
        const text = cellText(row?.[key]);
        if (text) return text;
    }
    return "";
};

const normalizePayment = (value) => {
    const text = String(value || "").replace(/[()]/g, " ").trim();
    if (!text) return "";
    const upper = text.toUpperCase();
    if (upper.includes("GPAY") || upper.includes("G PAY") || upper.includes("UPI") || upper.includes("ONLINE")) return "UPI";
    if (upper.includes("CARD")) return "Card";
    if (upper.includes("CASH")) return "Cash";
    return titleCase(text);
};

const billPayment = (row) => normalizePayment(firstFilled(row, PAYMENT_KEYS));
const billStatus = (row) => {
    const text = firstFilled(row, STATUS_KEYS);
    return text ? titleCase(text) : "Paid";
};
const paymentTone = (mode) => PAYMENT_TONES[mode] || { pill: "is-other", bar: "#94a3b8" };

const parsePaymentModes = (rows) => {
    const modes = [];
    rows.forEach((row) => {
        const match = cellText(row.DESCRIPTION).match(/^Sales\s*\(\s*(.+?)\s*\)$/i);
        if (!match) return;
        const amount = cellAmount(row.AMOUNT) || cellAmount(row.CASH);
        if (amount <= 0) return;
        const name = normalizePayment(match[1]);
        const existing = modes.find((mode) => mode.name === name);
        if (existing) existing.amount += amount;
        else modes.push({ name, amount });
    });
    const total = modes.reduce((sum, mode) => sum + mode.amount, 0);
    return modes
        .map((mode) => ({ ...mode, pct: total ? (mode.amount / total) * 100 : 0 }))
        .sort((left, right) => right.amount - left.amount);
};

const buildShareMessage = (row, branchName) => (
    `Hello Sir/Madam,
Branch Name ${branchName}
BillNo: ${row?.SABILLNO || ""}
BillDate: ${row?.TRANSDATE || ""}
PartyName ${row?.PARTYNAME?.trim() || ""}
Amount ${formatShareAmount(row?.AMOUNT)}


Thank You.`
);

function Sparkline({ values }) {
    const points = values.length > 1 ? values : [0, ...(values.length ? values : [0])];
    const max = Math.max(...points, 1);
    const width = 88;
    const height = 28;
    const path = points.map((value, index) => {
        const x = (index / (points.length - 1)) * width;
        const y = height - ((Number(value) || 0) / max) * (height - 4) - 2;
        return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(" ");

    return (
        <svg className="ss-sparkline" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            <path d={path} fill="none" stroke="#7c3aed" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function SalesStatementReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const { databaseCode } = useContext(AppShellContext);
    const reportName = location.state?.reportName || "Sales Statement";
    const dbCode = location.state?.dbCode || databaseCode;
    const backPath = location.state?.backPath || "/sales-statement";

    const [fromDate, setFromDate] = useState(() => location.state?.fromDate || getToday());
    const [toDate, setToDate] = useState(() => location.state?.toDate || getToday());
    const [shops, setShops] = useState([]);
    const [shopId, setShopId] = useState(() => location.state?.SHOPID != null ? String(location.state.SHOPID) : "");
    const [shopName, setShopName] = useState(() => location.state?.SHOPNAME || "");
    const [rows, setRows] = useState([]);
    const [paymentModes, setPaymentModes] = useState([]);
    const [previousTotal, setPreviousTotal] = useState(null);
    const [search, setSearch] = useState("");
    const [paymentFilter, setPaymentFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [shopOpen, setShopOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [shareTarget, setShareTarget] = useState(null);
    const toDatePickerRef = useRef(null);
    const shopWrapRef = useRef(null);
    const loadSeq = useRef(0);

    const fetchReport = useCallback(async (from, to, nextShopId) => {
        if (!dbCode || nextShopId == null || nextShopId === "") {
            setError("Select a branch to view the sales statement.");
            setRows([]);
            return;
        }

        const seq = loadSeq.current + 1;
        loadSeq.current = seq;

        try {
            setLoading(true);
            setError("");
            const response = await getSalesStatementReportDataAPI(dbCode, {
                FromDate: formatApiDate(from),
                ToDate: formatApiDate(to),
                COMPID: String(nextShopId)
            });
            if (seq !== loadSeq.current) return;
            setRows(extractRows(response));

            try {
                const cashResponse = await cashClosingAPI(dbCode, {
                    FRomDate: formatApiDate(from),
                    ToDate: formatApiDate(to),
                    COMPID: String(nextShopId)
                });
                if (seq !== loadSeq.current) return;
                setPaymentModes(parsePaymentModes(extractRows(cashResponse)));
            } catch (cashError) {
                console.error("Sales Statement payment modes API Error:", cashError);
                if (seq === loadSeq.current) setPaymentModes([]);
            }

            const days = rangeLength(from, to);
            const previousTo = addDays(from, -1);
            const previousFrom = addDays(previousTo, 1 - days);
            try {
                const previousResponse = await getSalesStatementReportDataAPI(dbCode, {
                    FromDate: formatApiDate(previousFrom),
                    ToDate: formatApiDate(previousTo),
                    COMPID: String(nextShopId)
                });
                if (seq !== loadSeq.current) return;
                setPreviousTotal(extractRows(previousResponse).reduce(
                    (sum, row) => sum + (Number(row.AMOUNT) || 0),
                    0
                ));
            } catch (previousError) {
                console.error("Sales Statement previous total API Error:", previousError);
                if (seq === loadSeq.current) setPreviousTotal(null);
            }
        } catch (err) {
            if (seq !== loadSeq.current) return;
            console.error("Sales Statement API Error:", err);
            setRows([]);
            setPaymentModes([]);
            setPreviousTotal(null);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load the sales statement."
            );
        } finally {
            if (seq === loadSeq.current) setLoading(false);
        }
    }, [dbCode]);

    useEffect(() => {
        if (!dbCode) {
            setError("Database code not found. Please return to the home page.");
            return undefined;
        }

        let active = true;
        getShopsDataAPI(dbCode, { Criteria: "Shops" })
            .then((response) => {
                if (!active) return;
                const nextShops = extractRows(response)
                    .map((shop) => ({
                        SHOPID: shop.SHOPID,
                        SHOPNAME: String(shop.SHOPNAME ?? "").trim() || "Unknown Branch"
                    }))
                    .sort((left, right) => Number(left.SHOPID) - Number(right.SHOPID));
                setShops(nextShops);
                if (!shopName && shopId) {
                    const match = nextShops.find((shop) => String(shop.SHOPID) === String(shopId));
                    if (match) setShopName(match.SHOPNAME);
                }
            })
            .catch((err) => {
                console.error("Shops API Error:", err);
            });

        return () => {
            active = false;
        };
    }, [dbCode, shopId, shopName]);

    useEffect(() => {
        if (!dbCode) {
            setError("Database code not found. Please return to the home page.");
            return;
        }
        if (!shopId) {
            setError("Select a branch to view the sales statement.");
            return;
        }
        if (!fromDate || !toDate || fromDate > toDate) return;
        fetchReport(fromDate, toDate, shopId);
    }, [dbCode, fetchReport, fromDate, shopId, toDate]);

    useEffect(() => {
        const closeMenus = (event) => {
            if (!shopWrapRef.current?.contains(event.target)) setShopOpen(false);
        };
        document.addEventListener("mousedown", closeMenus);
        return () => document.removeEventListener("mousedown", closeMenus);
    }, []);

    const paymentOptions = useMemo(() => {
        const found = new Set(rows.map(billPayment).filter(Boolean));
        return ["all", ...found];
    }, [rows]);

    const statusOptions = useMemo(() => {
        const found = new Set(rows.map(billStatus).filter(Boolean));
        return ["all", ...found];
    }, [rows]);

    const visibleRows = useMemo(() => {
        const query = search.trim().toLowerCase();
        return rows.filter((row) => {
            const payment = billPayment(row);
            const status = billStatus(row);
            if (paymentFilter !== "all" && payment !== paymentFilter) return false;
            if (statusFilter !== "all" && status !== statusFilter) return false;
            if (!query) return true;
            return [row.SABILLNO, row.PARTYNAME, row.TRANSDATE, payment, status]
                .join(" ")
                .toLowerCase()
                .includes(query);
        });
    }, [paymentFilter, rows, search, statusFilter]);

    const totalSales = rows.reduce((sum, row) => sum + (Number(row.AMOUNT) || 0), 0);
    const billCount = rows.length;
    const averageBill = billCount ? totalSales / billCount : 0;
    const changePct = previousTotal == null || previousTotal === 0
        ? null
        : ((totalSales - previousTotal) / previousTotal) * 100;
    const sparkValues = rows.map((row) => Number(row.AMOUNT) || 0);
    const listedTotal = visibleRows.reduce((sum, row) => sum + (Number(row.AMOUNT) || 0), 0);

    const applyDates = (nextFrom, nextTo) => {
        if (!nextFrom || !nextTo) {
            setError("Please select both From Date and To Date.");
            setRows([]);
            return;
        }
        if (nextFrom > nextTo) {
            setError("From Date cannot be greater than To Date.");
            setRows([]);
        }
    };

    const handleFromDate = (date) => {
        const nextFromDate = toIsoDate(date);
        setFromDate(nextFromDate);
        if (nextFromDate) {
            window.setTimeout(() => toDatePickerRef.current?.open(), 0);
        }
        applyDates(nextFromDate, toDate);
    };

    const handleToDate = (date) => {
        const nextToDate = toIsoDate(date);
        setToDate(nextToDate);
        applyDates(fromDate, nextToDate);
    };

    const goBack = () => {
        navigate(backPath, {
            state: {
                reportName,
                dbCode,
                fromDate,
                toDate
            }
        });
    };

    const chooseShop = (shop) => {
        setShopId(String(shop.SHOPID));
        setShopName(shop.SHOPNAME);
        setShopOpen(false);
        setSearch("");
        setPaymentFilter("all");
        setStatusFilter("all");
        navigate("/sales-statement/branch", {
            replace: true,
            state: {
                ...location.state,
                reportName,
                dbCode,
                backPath,
                SHOPID: shop.SHOPID,
                SHOPNAME: shop.SHOPNAME,
                fromDate,
                toDate
            }
        });
    };

    const shareBill = async (row) => {
        const message = buildShareMessage(row, shopName);
        const payload = {
            title: `Sales Statement - ${row.SABILLNO || shopName || "Bill"}`,
            text: message
        };

        if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) {
            try {
                await navigator.share(payload);
                return;
            } catch (err) {
                if (err?.name === "AbortError") return;
            }
        }

        setShareTarget(row);
    };

    const handlePrint = () => {
        const previousTitle = document.title;
        const restoreTitle = () => {
            document.title = previousTitle;
            window.removeEventListener("afterprint", restoreTitle);
        };
        document.title = salesStatementFileName(shopName, fromDate, toDate);
        window.addEventListener("afterprint", restoreTitle);
        window.print();
        restoreTitle();
    };

    return (
        <div className="sales-statement-report-page ss-dashboard-page">
            <div className="ss-shell">
                <p className="ss-crumb">
                    <button type="button" onClick={() => navigate("/")}>Reports</button>
                    <span>›</span>
                    <button type="button" onClick={goBack}>{reportName}</button>
                </p>

                <header className="ss-top">
                    <div className="ss-title-block">
                        <button
                            type="button"
                            className="ss-header-back"
                            onClick={goBack}
                            aria-label="Back to sales statement"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <h1>{reportName}</h1>
                        <div className="ss-shop-wrap" ref={shopWrapRef}>
                            <button
                                type="button"
                                className="ss-shop-btn"
                                onClick={() => setShopOpen((open) => !open)}
                                disabled={shops.length === 0}
                            >
                                <MapPin size={14} />
                                <span>{shopName || "Select a branch"}</span>
                                <ChevronDown size={15} />
                            </button>
                            {shopOpen && (
                                <div className="ss-shop-menu">
                                    {shops.map((shop) => (
                                        <button
                                            type="button"
                                            key={shop.SHOPID ?? shop.SHOPNAME}
                                            className={String(shop.SHOPID) === String(shopId) ? "is-active" : ""}
                                            onClick={() => chooseShop(shop)}
                                        >
                                            {shop.SHOPNAME}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="ss-top-actions">
                        <button type="button" className="ss-print-btn" onClick={handlePrint} disabled={visibleRows.length === 0}>
                            <Printer size={16} />
                            Print Report
                        </button>
                    </div>
                </header>

                <Card className="sales-filter-card">
                    <Card.Body>
                        <Row className="align-items-end g-3">
                            <Col xs={6}>
                                <Form.Group>
                                    <Form.Label>
                                        <CalendarDays size={15} />
                                        From Date
                                    </Form.Label>
                                    <ReportDatePicker
                                        dialogTitle="Select From Date"
                                        selected={getDateObject(fromDate)}
                                        onConfirm={handleFromDate}
                                        maxDate={getDateObject(toDate)}
                                        placeholderText="Select From Date"
                                    />
                                </Form.Group>
                            </Col>
                            <Col xs={6}>
                                <Form.Group>
                                    <Form.Label>
                                        <CalendarDays size={15} />
                                        To Date
                                    </Form.Label>
                                    <ReportDatePicker
                                        ref={toDatePickerRef}
                                        dialogTitle="Select To Date"
                                        selected={getDateObject(toDate)}
                                        onConfirm={handleToDate}
                                        minDate={getDateObject(fromDate)}
                                        placeholderText="Select To Date"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Card.Body>
                </Card>

                <section className="ss-filter-bar">
                    <div className="ss-filter-tools">
                        <label className="ss-search">
                            <Search size={16} />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search bill no., customer name..."
                                aria-label="Search bill no. or customer name"
                            />
                        </label>

                        <label className="ss-select">
                            <span>Payment:</span>
                            <select
                                value={paymentFilter}
                                onChange={(event) => setPaymentFilter(event.target.value)}
                                aria-label="Filter by payment method"
                            >
                                {paymentOptions.map((option) => (
                                    <option key={option} value={option}>
                                        {option === "all" ? "All" : option}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} />
                        </label>

                        <label className="ss-select">
                            <span>Status:</span>
                            <select
                                value={statusFilter}
                                onChange={(event) => setStatusFilter(event.target.value)}
                                aria-label="Filter by status"
                            >
                                {statusOptions.map((option) => (
                                    <option key={option} value={option}>
                                        {option === "all" ? "All" : option}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} />
                        </label>

                        <button
                            type="button"
                            className="ss-refresh-btn"
                            onClick={() => fetchReport(fromDate, toDate, shopId)}
                            disabled={!shopId || loading}
                            aria-label="Refresh sales statement"
                        >
                            <RefreshCw size={16} className={loading ? "is-spinning" : ""} />
                        </button>
                    </div>
                </section>

                {error && (
                    <Alert variant={rows.length ? "light" : "danger"} className="sales-alert">
                        {error}
                    </Alert>
                )}

                {shopId && (
                    <>
                        <section className="ss-kpis">
                            <article className="ss-kpi ss-kpi-sales">
                                <span className="ss-kpi-icon" aria-hidden="true">
                                    <IndianRupee size={16} />
                                </span>
                                <p>Total Sales</p>
                                <strong>₹{formatAmount(totalSales)}</strong>
                                <span className="ss-kpi-sales-meta">
                                    {changePct != null && (
                                        <em className={changePct >= 0 ? "is-up" : "is-down"}>
                                            {changePct >= 0 ? "▲" : "▼"} {changePct >= 0 ? "+" : ""}{changePct.toFixed(1)}%
                                        </em>
                                    )}
                                    <span>• {billCount} {billCount === 1 ? "Bill" : "Bills"}</span>
                                </span>
                            </article>
                            <article className="ss-kpi ss-kpi-bills">
                                <span className="ss-kpi-icon" aria-hidden="true">
                                    <ClipboardCheck size={16} />
                                </span>
                                <p>Total Bills</p>
                                <strong>{billCount} {billCount === 1 ? "Bill" : "Bills"}</strong>
                                <span className="ss-complete">
                                    <i />
                                    {billCount ? "100% Completed" : "No bills"}
                                </span>
                            </article>
                            <article className="ss-kpi ss-kpi-avg">
                                <div>
                                    <p>Avg. Bill Value</p>
                                    <strong>₹{formatAmount(averageBill)}</strong>
                                    <span>per transaction</span>
                                </div>
                                <Sparkline values={sparkValues} />
                            </article>
                            <article className="ss-kpi ss-kpi-pay">
                                <span className="ss-kpi-icon" aria-hidden="true">
                                    <CreditCard size={16} />
                                </span>
                                <p>Payment Modes</p>
                                <div className="ss-pay-list">
                                    {paymentModes.length
                                        ? paymentModes.map((mode) => (
                                            <span
                                                key={mode.name}
                                                className={paymentTone(mode.name).pill}
                                            >
                                                • {mode.name}: ₹{Math.round(mode.amount).toLocaleString("en-IN")}
                                            </span>
                                        ))
                                        : <span>No payment split</span>}
                                </div>
                                {paymentModes.length > 0 && (
                                    <div className="ss-pay-bar" aria-hidden="true">
                                        {paymentModes.map((mode) => (
                                            <i
                                                key={mode.name}
                                                style={{
                                                    width: `${mode.pct}%`,
                                                    background: paymentTone(mode.name).bar
                                                }}
                                            />
                                        ))}
                                    </div>
                                )}
                            </article>
                        </section>

                        <section className="ss-list-card">
                            <div className="ss-list-head">
                                <h2>
                                    Sales List ({visibleRows.length} {visibleRows.length === 1 ? "bill" : "bills"})
                                    {shopName ? <span className="ss-list-shop"> — {shopName}</span> : null}
                                </h2>
                            </div>

                            {loading && (
                                <div className="sales-loading">
                                    <Spinner animation="border" variant="primary" />
                                    <p>Loading sales statement...</p>
                                </div>
                            )}

                            {!loading && rows.length === 0 && !error && (
                                <Alert variant="light" className="sales-alert">
                                    No bills in this period.
                                </Alert>
                            )}

                            {!loading && rows.length > 0 && visibleRows.length === 0 && (
                                <Alert variant="light" className="sales-alert">
                                    No bills match your search.
                                </Alert>
                            )}

                            {!loading && visibleRows.length > 0 && (
                                <div className="ss-bill-cards">
                                    {visibleRows.map((row, index) => {
                                        const payment = billPayment(row);
                                        const status = billStatus(row);
                                        return (
                                            <article
                                                className="ss-bill-card"
                                                key={`card-${row.SABILLNO ?? "bill"}-${index}`}
                                            >
                                                <span className="ss-bill-card-top">
                                                    <strong>{row.SABILLNO || "—"}</strong>
                                                    <em>₹{formatAmount(row.AMOUNT)}</em>
                                                </span>
                                                <span className="ss-bill-card-mid">
                                                    <span className="ss-customer">
                                                        <i style={{ background: avatarTone(row.PARTYNAME) }}>
                                                            {initials(row.PARTYNAME)}
                                                        </i>
                                                        {titleCase(row.PARTYNAME)}
                                                    </span>
                                                    <span className="ss-bill-card-date">{formatBillDate(row.TRANSDATE)}</span>
                                                </span>
                                                <span className="ss-bill-card-bottom">
                                                    <span className="ss-bill-card-pills">
                                                        {payment ? (
                                                            <span className={`ss-pay-pill ${paymentTone(payment).pill}`}>
                                                                {payment}
                                                            </span>
                                                        ) : null}
                                                        <span className="ss-status-pill">
                                                            <i />
                                                            {status}
                                                        </span>
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="ss-share-btn"
                                                        onClick={() => shareBill(row)}
                                                        aria-label={`Share ${row.SABILLNO || "bill"}`}
                                                    >
                                                        <CornerDownRight className="ss-share-turn" size={16} />
                                                    </button>
                                                </span>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}

                            {!loading && visibleRows.length > 0 && (
                                <div className="ss-table-wrap">
                                    <table className="ss-table">
                                        <thead>
                                            <tr>
                                                <th>Bill No.</th>
                                                <th>Customer</th>
                                                <th>Date & Time</th>
                                                <th>Payment Method</th>
                                                <th>Status</th>
                                                <th>Total Amount</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {visibleRows.map((row, index) => {
                                                const billId = `${row.SABILLNO ?? "bill"}-${index}`;
                                                const payment = billPayment(row);
                                                const status = billStatus(row);
                                                return (
                                                    <tr key={billId}>
                                                        <td className="ss-bill-no">{row.SABILLNO || "—"}</td>
                                                        <td>
                                                            <span className="ss-customer">
                                                                <i style={{ background: avatarTone(row.PARTYNAME) }}>
                                                                    {initials(row.PARTYNAME)}
                                                                </i>
                                                                {titleCase(row.PARTYNAME)}
                                                            </span>
                                                        </td>
                                                        <td>{formatBillDate(row.TRANSDATE)}</td>
                                                        <td>
                                                            {payment ? (
                                                                <span className={`ss-pay-pill ${paymentTone(payment).pill}`}>
                                                                    {payment}
                                                                </span>
                                                            ) : "—"}
                                                        </td>
                                                        <td>
                                                            <span className="ss-status-pill">
                                                                <i />
                                                                {status}
                                                            </span>
                                                        </td>
                                                        <td className="ss-amount">₹{formatAmount(row.AMOUNT)}</td>
                                                        <td>
                                                            <div className="ss-row-actions">
                                                                <button
                                                                    type="button"
                                                                    className="ss-share-btn"
                                                                    onClick={() => shareBill(row)}
                                                                    aria-label={`Share ${row.SABILLNO || "bill"}`}
                                                                >
                                                                    <CornerDownRight className="ss-share-turn" size={16} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    </>
                )}
            </div>

            <section className="sales-print-sheet">
                <header className="sales-print-banner">
                    <div>
                        <span>ERP Reports</span>
                        <h2>Sales Statement</h2>
                        <strong>{shopName || "Branch"}</strong>
                    </div>
                    <div className="sales-print-total">
                        <span>Total</span>
                        <strong>₹ {formatAmount(listedTotal)}</strong>
                    </div>
                </header>
                <div className="sales-print-meta">
                    <div>
                        <span>From</span>
                        <strong>{formatApiDate(fromDate)}</strong>
                    </div>
                    <div>
                        <span>To</span>
                        <strong>{formatApiDate(toDate)}</strong>
                    </div>
                    <div>
                        <span>Bills</span>
                        <strong>{visibleRows.length}</strong>
                    </div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>No.</th>
                            <th>Bill no.</th>
                            <th>Bill date</th>
                            <th>Party name</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleRows.map((row, index) => (
                            <tr key={`print-${row.SABILLNO ?? "bill"}-${index}`}>
                                <td>{index + 1}</td>
                                <td>{row.SABILLNO || "—"}</td>
                                <td>{row.TRANSDATE || "—"}</td>
                                <td>{row.PARTYNAME?.trim() || "—"}</td>
                                <td>₹ {formatAmount(row.AMOUNT)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <ShopShareSheet
                shop={shareTarget ? { COMPNAME: shareTarget.SABILLNO || shopName } : null}
                message={shareTarget ? buildShareMessage(shareTarget, shopName) : ""}
                heading={shareTarget ? `Share ${shareTarget.SABILLNO || "bill"}` : ""}
                subject={shareTarget ? `Sales Statement - ${shareTarget.SABILLNO || shopName || "Bill"}` : ""}
                show={Boolean(shareTarget)}
                onClose={() => setShareTarget(null)}
            />
        </div>
    );
}

export default SalesStatementReport;
