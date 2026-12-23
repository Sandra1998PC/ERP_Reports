import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import ReportDatePicker from "../components/ReportDatePicker";
import ModewisePhoneView, { ModewisePhoneHeader } from "../components/ModewisePhoneView";
import { getOrdersStatementModewiseReportAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";
import "./OrdersStatementModewiseReport.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HIDDEN_KEYS = new Set(["SHOPID", "YEARID", "SOPID", "SHOPNAME"]);
const IDENTITY_KEYS = ["Order Date", "Order No", "Patient"];
const AMOUNT_KEYS = ["Order Amt", "Advance Amt", "Balance Amt", "Cash", "Card", "Online", "Cheque"];
const TEXT_KEYS = ["PAYMENTTYPE"];
const ALWAYS_SHOW_AMOUNTS = new Set(["Order Amt", "Balance Amt"]);
const PAGE_SIZE = 10;
const HEADER_LABELS = {
    "Order Date": "Order Date",
    "Order No": "Order No",
    Patient: "Patient",
    "Order Amt": "Order Amt",
    "Advance Amt": "Advance",
    "Balance Amt": "Bal. Order Amt.",
    Cash: "Cash",
    Card: "Card",
    Online: "Online",
    Cheque: "Cheque",
    PAYMENTTYPE: "Payment Type"
};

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

const formatDisplayDate = (value) => {
    const text = String(value ?? "").trim();
    const match = text.match(/^(\d{1,2})\/([A-Za-z]{3})\/(\d{4})$/);
    if (!match) return text;
    return `${match[1].padStart(2, "0")}-${match[2]}-${match[3].slice(-2)}`;
};

const formatRangeDate = (date) => {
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

const toAmount = (value) => {
    const text = cellText(value).replace(/,/g, "");
    if (!text) return 0;
    const amount = Number(text);
    return Number.isFinite(amount) ? amount : 0;
};

const formatAmount = (value, blankZero = false) => {
    const amount = toAmount(value);
    if (blankZero && amount === 0) return "";
    return new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
};

const isAmountKey = (key) => AMOUNT_KEYS.includes(key) || /amt|amount|cash|card|online|cheque|credit|gpay|advance/i.test(key);
const isDateKey = (key) => /date/i.test(key);

const buildColumns = (rows) => {
    const keys = [];
    rows.forEach((row) => {
        Object.keys(row || {}).forEach((key) => {
            if (!HIDDEN_KEYS.has(key) && !keys.includes(key)) keys.push(key);
        });
    });

    const preferred = [...IDENTITY_KEYS, ...AMOUNT_KEYS, ...TEXT_KEYS];
    const ordered = preferred.filter((key) => keys.includes(key));
    keys.forEach((key) => {
        if (!ordered.includes(key)) ordered.push(key);
    });
    return ordered;
};

function OrdersStatementModewiseReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const reportName = location.state?.reportName || "Sales orders";
    const dbCode = location.state?.dbCode;
    const shopId = location.state?.shopId;
    const shopName = location.state?.shopName || "";
    const shopAlias = location.state?.shopAlias || "";
    const backPath = location.state?.backPath || "/sales-orders";

    const [fromDate, setFromDate] = useState(() => location.state?.fromDate || getToday());
    const [toDate, setToDate] = useState(() => location.state?.toDate || getToday());
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [page, setPage] = useState(1);
    const toDatePickerRef = useRef(null);
    const loadSeq = useRef(0);

    const fetchReport = useCallback(async (from, to) => {
        if (!dbCode || shopId == null || shopId === "") {
            setRows([]);
            setError("Select a shop to view the order statement mode wise report.");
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
            const response = await getOrdersStatementModewiseReportAPI(dbCode, {
                parYearID: getFinancialYearId(from),
                parSDate: formatApiDate(from),
                parEDate: formatApiDate(to),
                parShopID: shopXml(shopId)
            });
            if (seq !== loadSeq.current) return;
            setRows(extractRows(response));
        } catch (err) {
            if (seq !== loadSeq.current) return;
            console.error("Orders Statement Modewise Report API Error:", err);
            setRows([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load order statement mode wise report."
            );
        } finally {
            if (seq === loadSeq.current) setLoading(false);
        }
    }, [dbCode, shopId]);

    useEffect(() => {
        fetchReport(fromDate, toDate);
    }, [fetchReport, fromDate, toDate]);

    const handleFromDate = (date) => {
        const nextFrom = toIsoDate(date);
        setFromDate(nextFrom);
        toDatePickerRef.current?.open();
    };

    const handleToDate = (date) => {
        setToDate(toIsoDate(date));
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

    const columns = useMemo(() => buildColumns(rows), [rows]);
    const totals = useMemo(() => {
        const next = {};
        columns.forEach((key) => {
            if (isAmountKey(key)) {
                next[key] = rows.reduce((sum, row) => sum + toAmount(row[key]), 0);
            }
        });
        return next;
    }, [columns, rows]);
    const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const pageStart = (currentPage - 1) * PAGE_SIZE;
    const pageRows = rows.slice(pageStart, pageStart + PAGE_SIZE);
    const pageNumbers = useMemo(() => {
        const windowSize = 5;
        const endPage = Math.min(pageCount, Math.max(currentPage + 2, windowSize));
        const startPage = Math.max(1, endPage - windowSize + 1);
        return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
    }, [currentPage, pageCount]);

    useEffect(() => {
        setPage(1);
    }, [rows, fromDate, toDate]);

    const renderCell = (row, key) => {
        if (isDateKey(key)) return formatDisplayDate(row[key]);
        if (isAmountKey(key)) {
            return formatAmount(row[key], !ALWAYS_SHOW_AMOUNTS.has(key));
        }
        return cellText(row[key]);
    };

    return (
        <div className="sales-page orders-modewise-page">
            <Container fluid className="sales-content orders-modewise-content px-3 px-lg-5">
                <header className="sales-heading">
                    <button
                        type="button"
                        className="sales-back"
                        onClick={goBack}
                        aria-label="Back to sales orders"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="sales-kicker">Report</p>
                        <h1>Order Statement Mode Wise</h1>
                        <p className="modewise-shop">
                            <strong>{shopName || "Shop"}</strong>
                            {shopAlias && <em>{shopAlias}</em>}
                            {fromDate && toDate ? <span>From {formatRangeDate(fromDate)} To {formatRangeDate(toDate)}</span> : null}
                        </p>
                    </div>
                </header>

                <ModewisePhoneHeader
                    title="Order Statement"
                    shopName={shopName}
                    countLabel={`${rows.length} ${rows.length === 1 ? "Order" : "Orders"}`}
                    onBack={goBack}
                />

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

                {loading && (
                    <div className="sales-loading" role="status">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading order statement mode wise...</p>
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
                    <ModewisePhoneView
                        title="Order Statement"
                        shopName={shopName}
                        itemNoun="Order"
                        itemNounPlural="Orders"
                        searchPlaceholder="Search patient, order no..."
                        amountLabel="Order Amt"
                        typeLabel="Order"
                        numberKey="Order No"
                        dateKey="Order Date"
                        patientKey="Patient"
                        totalKey="Order Amt"
                        advanceKey="Advance Amt"
                        balanceKey="Balance Amt"
                        rows={rows}
                        formatDisplayDate={formatDisplayDate}
                        toAmount={toAmount}
                        cellText={cellText}
                        onBack={goBack}
                        showHeader={false}
                    />
                )}

                {!loading && rows.length > 0 && (
                    <div className="orders-modewise-card">
                        <table>
                            <thead>
                                <tr>
                                    {columns.map((key) => (
                                        <th key={key} className={isAmountKey(key) ? "is-amount" : ""}>
                                            {HEADER_LABELS[key] || key}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {pageRows.map((row, index) => (
                                    <tr key={`${row.SOPID ?? row["Order No"] ?? pageStart + index}`}>
                                        {columns.map((key) => (
                                            <td key={key} className={isAmountKey(key) ? "is-amount" : ""}>
                                                {renderCell(row, key)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    {columns.map((key, index) => (
                                        <td key={key} className={isAmountKey(key) ? "is-amount" : ""}>
                                            {index === 0
                                                ? "Total -->"
                                                : isAmountKey(key)
                                                    ? formatAmount(totals[key])
                                                    : ""}
                                        </td>
                                    ))}
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}

                {!loading && !error && pageCount > 1 && (
                    <nav className="orders-modewise-pager" aria-label="Order statement pages">
                        <p>
                            {pageStart + 1}–{pageStart + pageRows.length} of {rows.length}
                        </p>
                        <div className="orders-modewise-pager-controls">
                            <button
                                type="button"
                                onClick={() => setPage(currentPage - 1)}
                                disabled={currentPage === 1}
                                aria-label="Previous page"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            {pageNumbers.map((number) => (
                                <button
                                    type="button"
                                    key={number}
                                    className={number === currentPage ? "is-current" : ""}
                                    onClick={() => setPage(number)}
                                    aria-label={`Page ${number}`}
                                    aria-current={number === currentPage ? "page" : undefined}
                                >
                                    {number}
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={() => setPage(currentPage + 1)}
                                disabled={currentPage === pageCount}
                                aria-label="Next page"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </nav>
                )}
            </Container>
        </div>
    );
}

export default OrdersStatementModewiseReport;
