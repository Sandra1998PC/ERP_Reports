import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import {
    ArrowDownLeft,
    ArrowLeft,
    Calculator,
    CalendarDays,
    ChartBar,
    ChevronRight,
    Receipt,
    Wallet
} from "lucide-react";
import ReportDatePicker from "../components/ReportDatePicker";
import ShopSalesChartModal from "../components/ShopSalesChartModal";
import { AppShellContext } from "../components/AppShell";
import { getShopOrdersReportAPI, getShopsDataAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";
import "./ShopSalesReport.css";
import "./ShopOrdersReport.css";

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

const getFinancialYearId = (date) => {
    const value = getDateObject(date);
    if (!value) return "";
    const year = value.getFullYear();
    return String(value.getMonth() >= 3 ? year : year - 1);
};

const shopXml = (shopId) => (
    `<Root><Row><SHOPID>${String(shopId).replace(/[<>&]/g, "")}</SHOPID></Row></Root>`
);

const extractRows = (response) => {
    let result = response?.data ?? response;
    if (typeof result === "string") {
        try {
            result = JSON.parse(result);
        } catch {
            return [];
        }
    }
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

const toAmount = (value) => {
    if (value == null || value === "") return 0;
    const amount = Number(String(value).replace(/,/g, ""));
    return Number.isFinite(amount) ? amount : 0;
};

const formatAmount = (value) => toAmount(value).toFixed(2);

const formatPhoneAmount = (value) => (
    `₹${new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(toAmount(value))}`
);

const sumShopRows = (rows) => rows.reduce(
    (total, row) => ({
        bill: total.bill + toAmount(row["Order Amt"]),
        advance: total.advance + toAmount(row.Advance),
        balance: total.balance + toAmount(row.Balance)
    }),
    { bill: 0, advance: 0, balance: 0 }
);

function ShopOrdersReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const { databaseCode } = useContext(AppShellContext);
    const reportName = location.state?.reportName || "Sales orders";
    const dbCode = location.state?.dbCode || databaseCode;

    const [fromDate, setFromDate] = useState(() => location.state?.fromDate || getToday());
    const [toDate, setToDate] = useState(() => location.state?.toDate || getToday());
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [chartOpen, setChartOpen] = useState(false);
    const toDatePickerRef = useRef(null);
    const loadSeq = useRef(0);
    const shopsRef = useRef([]);

    const loadShops = useCallback(async () => {
        const response = await getShopsDataAPI(dbCode, { Criteria: "Shops" });
        const nextShops = extractRows(response)
            .map((shop) => ({
                SHOPID: shop.SHOPID,
                SHOPNAME: String(shop.SHOPNAME ?? "").trim() || "Unknown Branch",
                SHOPALIAS: String(shop.SHOPALIAS ?? "").trim()
            }))
            .filter((shop) => shop.SHOPID != null && shop.SHOPID !== "")
            .sort((left, right) => Number(left.SHOPID) - Number(right.SHOPID));
        shopsRef.current = nextShops;
        return nextShops;
    }, [dbCode]);

    const fetchReport = useCallback(async (from, to) => {
        if (!dbCode) {
            setRows([]);
            setError("Select a database to load order reports.");
            return;
        }
        if (!from || !to) {
            setRows([]);
            setError("Please select both From Date and To Date.");
            return;
        }
        if (from > to) {
            setRows([]);
            setError("From Date cannot be greater than To Date.");
            return;
        }

        const seq = loadSeq.current + 1;
        loadSeq.current = seq;

        try {
            setLoading(true);
            setError("");
            const shopList = shopsRef.current.length ? shopsRef.current : await loadShops();
            if (seq !== loadSeq.current) return;
            if (shopList.length === 0) {
                setRows([]);
                setError("No shops found.");
                return;
            }

            const nextRows = await Promise.all(shopList.map(async (shop) => {
                try {
                    const response = await getShopOrdersReportAPI(dbCode, {
                        parYearID: getFinancialYearId(from),
                        parSDate: formatApiDate(from),
                        parEDate: formatApiDate(to),
                        parShopID: shopXml(shop.SHOPID)
                    });
                    const amounts = sumShopRows(extractRows(response));
                    return {
                        shopId: shop.SHOPID,
                        shopName: shop.SHOPNAME,
                        shopAlias: shop.SHOPALIAS,
                        bill: amounts.bill,
                        advance: amounts.advance,
                        balance: amounts.balance,
                        failed: false
                    };
                } catch (shopError) {
                    console.error("Shop Orders Report API Error:", shopError);
                    return {
                        shopId: shop.SHOPID,
                        shopName: shop.SHOPNAME,
                        shopAlias: shop.SHOPALIAS,
                        bill: 0,
                        advance: 0,
                        balance: 0,
                        failed: true
                    };
                }
            }));

            if (seq !== loadSeq.current) return;
            setRows(nextRows);
            if (nextRows.every((row) => row.failed)) {
                setRows([]);
                setError("Unable to load order reports.");
            }
        } catch (err) {
            if (seq !== loadSeq.current) return;
            console.error("Shop Orders Report API Error:", err);
            setRows([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load order reports."
            );
        } finally {
            if (seq === loadSeq.current) setLoading(false);
        }
    }, [dbCode, loadShops]);

    useEffect(() => {
        const nextFrom = location.state?.fromDate || getToday();
        const nextTo = location.state?.toDate || getToday();
        shopsRef.current = [];
        setFromDate(nextFrom);
        setToDate(nextTo);
        fetchReport(nextFrom, nextTo);
    }, [dbCode, fetchReport, location.state?.fromDate, location.state?.toDate]);

    const openModewiseReport = (row) => {
        navigate("/sales-orders/modewise", {
            state: {
                reportName,
                dbCode,
                shopId: row.shopId,
                shopName: row.shopName,
                shopAlias: row.shopAlias,
                fromDate,
                toDate,
                backPath: "/sales-orders"
            }
        });
    };

    const handleFromDate = (date) => {
        const nextFrom = toIsoDate(date);
        setFromDate(nextFrom);
        toDatePickerRef.current?.open();
        fetchReport(nextFrom, toDate);
    };

    const handleToDate = (date) => {
        const nextTo = toIsoDate(date);
        setToDate(nextTo);
        fetchReport(fromDate, nextTo);
    };

    const totals = rows.reduce(
        (total, row) => ({
            bill: total.bill + row.bill,
            advance: total.advance + row.advance,
            balance: total.balance + row.balance
        }),
        { bill: 0, advance: 0, balance: 0 }
    );
    const highestBalance = rows.reduce((highest, row) => Math.max(highest, row.balance), 0);

    return (
        <div className="sales-page shop-orders-page">
            <Container fluid className="sales-content px-3 px-lg-5">
                <header className="sales-heading">
                    <button
                        type="button"
                        className="sales-back"
                        onClick={() => navigate("/")}
                        aria-label="Back to dashboard"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="sales-kicker">Report</p>
                        <h1>{reportName}</h1>
                        <p>Shop order report</p>
                    </div>
                </header>

                <Card className="sales-filter-card">
                    <Card.Body>
                        <Row className="align-items-end g-3">
                            <Col xs={6}>
                                <Form.Group className="shop-sales-date-card">
                                    <Form.Label>
                                        <CalendarDays size={15} />
                                        <span className="shop-sales-date-desktop">From Date</span>
                                        <span className="shop-sales-date-phone">From</span>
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
                                <Form.Group className="shop-sales-date-card">
                                    <Form.Label>
                                        <CalendarDays size={15} />
                                        <span className="shop-sales-date-desktop">To Date</span>
                                        <span className="shop-sales-date-phone">To</span>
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

                {loading && (
                    <div className="sales-loading" role="status">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading order reports...</p>
                    </div>
                )}

                {!loading && error && (
                    <Alert variant="danger" className="sales-alert">
                        {error}
                    </Alert>
                )}

                {!loading && !error && rows.length === 0 && (
                    <Alert variant="light" className="sales-alert">
                        No order rows for this period.
                    </Alert>
                )}

                {!loading && rows.length > 0 && (
                    <>
                    <div className="shop-sales-toolbar">
                        <div>
                            <h2>
                                Shop Order Report
                                <span className="shop-sales-count">
                                    {rows.length} {rows.length === 1 ? "shop" : "shops"}
                                </span>
                            </h2>
                            <p className="shop-sales-desk-note">{rows.length} {rows.length === 1 ? "shop" : "shops"}</p>
                            <p className="shop-sales-phone-note">Showing detailed card breakdown</p>
                        </div>
                        <button
                            type="button"
                            className="shop-sales-chart-button"
                            aria-label="Show shop orders breakdown chart"
                            onClick={() => setChartOpen(true)}
                        >
                            <ChartBar size={20} strokeWidth={2.4} />
                        </button>
                    </div>
                    <div className="shop-sales-card">
                        <table>
                            <thead>
                                <tr>
                                    <th>Shop Name</th>
                                    <th>Order Amt.</th>
                                    <th>Advance</th>
                                    <th>Balance</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.shopId}>
                                        <td
                                            className="shop-sales-name-cell"
                                            onClick={() => openModewiseReport(row)}
                                        >
                                            <button
                                                type="button"
                                                className="shop-sales-name-link"
                                                onClick={() => openModewiseReport(row)}
                                            >
                                                <span className="shop-sales-identity">
                                                    <strong>{row.shopName}</strong>
                                                    {row.shopAlias ? <em>{row.shopAlias}</em> : null}
                                                </span>
                                            </button>
                                        </td>
                                        <td>{formatAmount(row.bill)}</td>
                                        <td>{formatAmount(row.advance)}</td>
                                        <td>{formatAmount(row.balance)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td>Total Amount</td>
                                    <td>{formatAmount(totals.bill)}</td>
                                    <td>{formatAmount(totals.advance)}</td>
                                    <td>{formatAmount(totals.balance)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                    <div className="shop-sales-phone">
                        <article className="shop-sales-hero">
                            <div>
                                <span>Total balance</span>
                                <strong>{formatPhoneAmount(totals.balance)}</strong>
                            </div>
                            <span className="shop-sales-hero-icon">
                                <Wallet size={22} />
                            </span>
                        </article>
                        <div className="shop-sales-kpis">
                            <article className="shop-sales-kpi-advance">
                                <span><ArrowDownLeft size={14} /> Total advance</span>
                                <strong>{formatPhoneAmount(totals.advance)}</strong>
                            </article>
                            <article>
                                <span><Receipt size={14} /> Order amt</span>
                                <strong>{formatPhoneAmount(totals.bill)}</strong>
                            </article>
                        </div>
                        <div className="shop-sales-phone-list">
                            {rows.map((row, index) => (
                                <article className="shop-sales-phone-card" key={row.shopId}>
                                    <button
                                        type="button"
                                        className="shop-sales-phone-head"
                                        onClick={() => openModewiseReport(row)}
                                    >
                                        <span className="shop-sales-rank">#{index + 1}</span>
                                        <span className="shop-sales-identity">
                                            <strong>{row.shopName}</strong>
                                            {row.shopAlias ? <em>{row.shopAlias}</em> : null}
                                        </span>
                                        <ChevronRight size={18} />
                                    </button>
                                    <div>
                                        <span className="shop-sales-metric-bill">
                                            <em>Order amt</em>
                                            <b>{formatPhoneAmount(row.bill)}</b>
                                        </span>
                                        <span className="shop-sales-metric-advance">
                                            <em>Advance</em>
                                            <b>{formatPhoneAmount(row.advance)}</b>
                                        </span>
                                        <span className="shop-sales-metric-balance">
                                            <em>Balance</em>
                                            <b className={highestBalance > 0 && row.balance === highestBalance ? "is-top" : ""}>
                                                {formatPhoneAmount(row.balance)}
                                            </b>
                                        </span>
                                    </div>
                                </article>
                            ))}
                        </div>
                        <article className="shop-sales-grand">
                            <header>
                                <span><Calculator size={16} /> Grand total</span>
                                <em>{rows.length} {rows.length === 1 ? "Shop" : "Shops"}</em>
                            </header>
                            <div>
                                <span>
                                    <em>Order amt</em>
                                    <strong>{formatPhoneAmount(totals.bill)}</strong>
                                </span>
                                <span>
                                    <em>Advance</em>
                                    <strong>{formatPhoneAmount(totals.advance)}</strong>
                                </span>
                                <span>
                                    <em>Balance</em>
                                    <strong>{formatPhoneAmount(totals.balance)}</strong>
                                </span>
                            </div>
                        </article>
                    </div>
                    </>
                )}
            </Container>
            <ShopSalesChartModal
                rows={rows}
                show={chartOpen}
                onClose={() => setChartOpen(false)}
                title="Shop Orders Breakdown"
                amountLabel="Order Amt."
                emptyMessage="No shops with order amounts for this period."
                chartLabel="Shop orders breakdown chart"
            />
        </div>
    );
}

export default ShopOrdersReport;
