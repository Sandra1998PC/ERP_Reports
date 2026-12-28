import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { ArrowLeft, CalendarDays, ChevronRight, Search } from "lucide-react";
import ReportDatePicker from "../components/ReportDatePicker";
import { AppShellContext } from "../components/AppShell";
import { getSalesStatementReportDataAPI, getShopsDataAPI } from "../services/allAPIs";
import "../components/BranchSelect.css";
import "./SalesStatementReport.css";
import "./SalesStatement.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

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

const formatAmount = (value) => (
    new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0)
);

const extractRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

const shopKey = (shopId) => String(shopId ?? "");

function SalesStatement() {
    const location = useLocation();
    const navigate = useNavigate();
    const { databaseCode } = useContext(AppShellContext);
    const reportName = location.state?.reportName || "Sales Statement";
    const dbCode = location.state?.dbCode || databaseCode;

    const [fromDate, setFromDate] = useState(() => location.state?.fromDate || getToday());
    const [toDate, setToDate] = useState(() => location.state?.toDate || getToday());
    const [shops, setShops] = useState([]);
    const [totals, setTotals] = useState({});
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [totalsLoading, setTotalsLoading] = useState(false);
    const [error, setError] = useState("");
    const toDatePickerRef = useRef(null);
    const loadSeq = useRef(0);
    const rangeRef = useRef({ fromDate, toDate });

    useEffect(() => {
        rangeRef.current = { fromDate, toDate };
    }, [fromDate, toDate]);

    const loadShops = useCallback(async () => {
        const response = await getShopsDataAPI(dbCode, { Criteria: "Shops" });
        return extractRows(response)
            .map((shop) => ({
                SHOPID: shop.SHOPID,
                SHOPCODE: String(shop.SHOPCODE ?? "").trim(),
                SHOPNAME: String(shop.SHOPNAME ?? "").trim() || "Unknown Branch",
                SHOPALIAS: String(shop.SHOPALIAS ?? "").trim()
            }))
            .sort((left, right) => Number(left.SHOPID) - Number(right.SHOPID));
    }, [dbCode]);

    const loadTotals = useCallback(async (shopList, from, to) => {
        if (!dbCode || shopList.length === 0 || !from || !to || from > to) return;

        const seq = loadSeq.current + 1;
        loadSeq.current = seq;
        setTotalsLoading(true);
        setTotals({});

        await Promise.all(shopList.map(async (shop) => {
            const key = shopKey(shop.SHOPID);
            try {
                const response = await getSalesStatementReportDataAPI(dbCode, {
                    FromDate: formatApiDate(from),
                    ToDate: formatApiDate(to),
                    COMPID: String(shop.SHOPID)
                });
                if (seq !== loadSeq.current) return;
                const amount = extractRows(response).reduce(
                    (sum, row) => sum + (Number(row.AMOUNT) || 0),
                    0
                );
                setTotals((current) => ({
                    ...current,
                    [key]: { amount, failed: false }
                }));
            } catch (err) {
                console.error("Sales Statement total API Error:", err);
                if (seq !== loadSeq.current) return;
                setTotals((current) => ({
                    ...current,
                    [key]: { amount: 0, failed: true }
                }));
            }
        }));

        if (seq === loadSeq.current) setTotalsLoading(false);
    }, [dbCode]);

    useEffect(() => {
        if (!dbCode) {
            setError("Database code not found. Please return to the home page.");
            setShops([]);
            return undefined;
        }

        let active = true;

        const start = async () => {
            try {
                setLoading(true);
                setError("");
                setShops([]);
                setTotals({});
                const nextShops = await loadShops();
                if (!active) return;
                setShops(nextShops);
                if (nextShops.length === 0) {
                    setError("No branches found.");
                    return;
                }
                await loadTotals(nextShops, rangeRef.current.fromDate, rangeRef.current.toDate);
            } catch (err) {
                console.error("Shops API Error:", err);
                if (!active) return;
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load branches."
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        start();
        return () => {
            active = false;
        };
    }, [dbCode, loadShops, loadTotals]);

    const applyDates = (nextFrom, nextTo) => {
        if (!nextFrom || !nextTo) {
            setError("Please select both From Date and To Date.");
            return;
        }
        if (nextFrom > nextTo) {
            setError("From Date cannot be greater than To Date.");
            return;
        }
        setError("");
        loadTotals(shops, nextFrom, nextTo);
    };

    const handleFromDate = (date) => {
        const nextFrom = toIsoDate(date);
        setFromDate(nextFrom);
        if (nextFrom) {
            window.setTimeout(() => toDatePickerRef.current?.open(), 0);
        }
        applyDates(nextFrom, toDate);
    };

    const handleToDate = (date) => {
        const nextTo = toIsoDate(date);
        setToDate(nextTo);
        applyDates(fromDate, nextTo);
    };

    const visibleShops = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return shops;
        return shops.filter((shop) =>
            [shop.SHOPNAME, shop.SHOPALIAS, shop.SHOPCODE, String(shop.SHOPID ?? "")]
                .join(" ")
                .toLowerCase()
                .includes(query)
        );
    }, [search, shops]);

    const grandTotal = visibleShops.reduce((sum, shop) => {
        const entry = totals[shopKey(shop.SHOPID)];
        return sum + (entry && !entry.failed ? entry.amount : 0);
    }, 0);

    const openShop = (shop) => {
        navigate("/sales-statement/branch", {
            state: {
                reportName,
                dbCode,
                backPath: "/sales-statement",
                SHOPID: shop.SHOPID,
                SHOPCODE: shop.SHOPCODE,
                SHOPNAME: shop.SHOPNAME,
                SHOPALIAS: shop.SHOPALIAS,
                fromDate,
                toDate
            }
        });
    };

    return (
        <div className="sales-statement-page">
            <header className="ss-hero">
                <div className="ss-hero-inner">
                    <button
                        type="button"
                        className="ss-back"
                        onClick={() => navigate("/")}
                        aria-label="Back to home"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="ss-kicker">Report</p>
                        <h1>{reportName}</h1>
                        <p>Sales statement</p>
                    </div>
                </div>
            </header>

            <Container fluid className="ss-content">
                <div className="ss-toolbar">
                    <Card className="sales-filter-card ss-date-card">
                        <Card.Body>
                            <p className="ss-date-range-label">Date Range</p>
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

                    {!loading && shops.length > 0 && (
                        <div className="ss-total-card">
                            <p className="ss-total-kicker">Total Revenue Summary</p>
                            <div className="ss-total-main">
                                <div>
                                    <h5>All branches</h5>
                                    <p>
                                        {totalsLoading
                                            ? "Loading totals..."
                                            : `${visibleShops.length} ${visibleShops.length === 1 ? "branch" : "branches"}`}
                                    </p>
                                </div>
                                <div className="ss-total-amount">
                                    <span>Total</span>
                                    <strong>₹ {formatAmount(grandTotal)}</strong>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <label className="ss-search">
                    <Search size={18} />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by name or code"
                        aria-label="Search branches"
                    />
                </label>

                {loading && (
                    <div className="branch-select-loading">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading branches...</p>
                    </div>
                )}

                {!loading && error && (
                    <Alert variant="danger" className="branch-select-alert">
                        {error}
                    </Alert>
                )}

                {!loading && !error && visibleShops.length === 0 && (
                    <Alert variant="light" className="branch-select-alert">
                        No branches match your search.
                    </Alert>
                )}

                {!loading && visibleShops.length > 0 && (
                    <div className="ss-branch-list">
                        {visibleShops.map((shop, index) => {
                            const entry = totals[shopKey(shop.SHOPID)];
                            return (
                                <button
                                    type="button"
                                    key={shop.SHOPID ?? shop.SHOPCODE ?? shop.SHOPNAME}
                                    className="ss-branch-line"
                                    onClick={() => openShop(shop)}
                                >
                                    <span className="ss-branch-index">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>
                                    <span className="ss-branch-copy">
                                        <strong>{shop.SHOPNAME}</strong>
                                        {shop.SHOPALIAS && <em>{shop.SHOPALIAS}</em>}
                                    </span>
                                    <span className="ss-branch-amount">
                                        {!entry ? "…" : entry.failed ? "—" : `₹ ${formatAmount(entry.amount)}`}
                                    </span>
                                    <ChevronRight size={18} />
                                </button>
                            );
                        })}
                    </div>
                )}
            </Container>
        </div>
    );
}

export default SalesStatement;
