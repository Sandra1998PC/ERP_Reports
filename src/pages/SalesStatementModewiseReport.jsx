import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Filter, Search } from "lucide-react";
import ReportDatePicker from "../components/ReportDatePicker";
import ModewisePhoneView, { ModewisePhoneHeader } from "../components/ModewisePhoneView";
import { getSalesStatementModewiseReportAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";
import "./SalesStatementModewiseReport.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HIDDEN_KEYS = new Set(["SHOPID", "YEARID", "SAID"]);
const IDENTITY_KEYS = ["Bill Date", "Bill No", "Patient"];
const AMOUNT_KEYS = ["Bill Amt", "Advance", "Bal.Sales Amt", "Cash", "Card", "Online", "Cheque"];
const TEXT_KEYS = ["PAYMENTTYPE"];
const PAGE_SIZE = 10;
const PAYMENT_KEYS = ["Cash", "Card", "Online", "Cheque"];
const MONTH_INDEX = {
    Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
    Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11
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

const formatKpiAmount = (value) => `₹${formatAmount(value)}`;

const isAmountKey = (key) => AMOUNT_KEYS.includes(key) || /amt|amount|cash|card|online|cheque|credit|gpay|advance/i.test(key);

const parseRowDate = (value) => {
    const text = String(value ?? "").trim();
    const named = text.match(/^(\d{1,2})[\/\-]([A-Za-z]{3})[\/\-](\d{2,4})$/);
    if (named) {
        const year = named[3].length === 2 ? 2000 + Number(named[3]) : Number(named[3]);
        const month = MONTH_INDEX[named[2].slice(0, 1).toUpperCase() + named[2].slice(1, 3).toLowerCase()];
        if (month != null) return new Date(year, month, Number(named[1])).getTime();
    }
    const iso = Date.parse(text);
    return Number.isFinite(iso) ? iso : 0;
};

const paymentEntries = (row) => (
    PAYMENT_KEYS
        .map((key) => ({ key, amount: toAmount(row[key]) }))
        .filter((entry) => entry.amount > 0)
);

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

function SalesStatementModewiseReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const reportName = location.state?.reportName || "Sales reports";
    const dbCode = location.state?.dbCode;
    const shopId = location.state?.shopId;
    const shopName = location.state?.shopName || "";
    const shopAlias = location.state?.shopAlias || "";
    const backPath = location.state?.backPath || "/sales-reports";

    const [fromDate, setFromDate] = useState(() => location.state?.fromDate || getToday());
    const [toDate, setToDate] = useState(() => location.state?.toDate || getToday());
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState("");
    const [paymentFilter, setPaymentFilter] = useState("all");
    const [sortOrder, setSortOrder] = useState("latest");
    const toDatePickerRef = useRef(null);
    const loadSeq = useRef(0);

    const fetchReport = useCallback(async (from, to) => {
        if (!dbCode || shopId == null || shopId === "") {
            setRows([]);
            setError("Select a shop to view the sales statement mode wise report.");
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
            const response = await getSalesStatementModewiseReportAPI(dbCode, {
                parYearID: getFinancialYearId(from),
                parSDate: formatApiDate(from),
                parEDate: formatApiDate(to),
                parShopID: shopXml(shopId)
            });
            if (seq !== loadSeq.current) return;
            setRows(extractRows(response));
        } catch (err) {
            if (seq !== loadSeq.current) return;
            console.error("Sales Statement Modewise Report API Error:", err);
            setRows([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load sales statement mode wise report."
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
    const paymentOptions = useMemo(() => {
        const found = new Set();
        rows.forEach((row) => {
            paymentEntries(row).forEach((entry) => found.add(entry.key));
        });
        return ["all", ...PAYMENT_KEYS.filter((key) => found.has(key))];
    }, [rows]);
    const visibleRows = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const filtered = rows.filter((row) => {
            const haystack = `${cellText(row.Patient)} ${cellText(row["Bill No"])}`.toLowerCase();
            if (needle && !haystack.includes(needle)) return false;
            if (paymentFilter === "all") return true;
            if (toAmount(row[paymentFilter]) > 0) return true;
            return cellText(row.PAYMENTTYPE).toLowerCase() === paymentFilter.toLowerCase();
        });

        return [...filtered].sort((left, right) => {
            const dateDiff = parseRowDate(left["Bill Date"]) - parseRowDate(right["Bill Date"]);
            const numberDiff = String(cellText(left["Bill No"])).localeCompare(String(cellText(right["Bill No"])), undefined, { numeric: true });
            const result = dateDiff || numberDiff;
            return sortOrder === "latest" ? -result : result;
        });
    }, [paymentFilter, query, rows, sortOrder]);
    const totals = useMemo(() => {
        const next = {};
        columns.forEach((key) => {
            if (isAmountKey(key)) {
                next[key] = visibleRows.reduce((sum, row) => sum + toAmount(row[key]), 0);
            }
        });
        return next;
    }, [columns, visibleRows]);
    const kpiTotals = useMemo(() => visibleRows.reduce(
        (sum, row) => ({
            total: sum.total + toAmount(row["Bill Amt"]),
            advance: sum.advance + toAmount(row.Advance),
            balance: sum.balance + toAmount(row["Bal.Sales Amt"])
        }),
        { total: 0, advance: 0, balance: 0 }
    ), [visibleRows]);
    const pageCount = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const pageStart = (currentPage - 1) * PAGE_SIZE;
    const pageRows = visibleRows.slice(pageStart, pageStart + PAGE_SIZE);
    const pageNumbers = useMemo(() => {
        const windowSize = 5;
        const endPage = Math.min(pageCount, Math.max(currentPage + 2, windowSize));
        const startPage = Math.max(1, endPage - windowSize + 1);
        return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
    }, [currentPage, pageCount]);

    useEffect(() => {
        setPage(1);
    }, [rows, fromDate, toDate, query, paymentFilter, sortOrder]);

    const renderCell = (row, key) => {
        if (key === "Bill Date") return formatDisplayDate(row[key]);
        if (key === "Bill No") return cellText(row[key]);
        if (key === "Patient") return cellText(row[key]);
        if (isAmountKey(key)) {
            const blankZero = !["Bill Amt", "Bal.Sales Amt"].includes(key);
            return formatAmount(row[key], blankZero);
        }
        return cellText(row[key]);
    };

    return (
        <div className="sales-page modewise-page">
            <Container fluid className="sales-content modewise-content px-3 px-lg-5">
                <header className="sales-heading">
                    <button
                        type="button"
                        className="sales-back"
                        onClick={goBack}
                        aria-label="Back to sales reports"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="sales-kicker">Report</p>
                        <h1>Sales Statement Mode Wise</h1>
                        <p className="modewise-shop">
                            <strong>{shopName || "Shop"}</strong>
                            {shopAlias && <em>{shopAlias}</em>}
                            {fromDate && toDate ? <span>From {formatRangeDate(fromDate)} To {formatRangeDate(toDate)}</span> : null}
                        </p>
                    </div>
                </header>

                <ModewisePhoneHeader
                    title="Sales Statement"
                    shopName={shopName}
                    shopAlias={shopAlias}
                    countLabel={`${rows.length} ${rows.length === 1 ? "Bill" : "Bills"}`}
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
                        <p>Loading sales statement mode wise...</p>
                    </div>
                )}

                {!loading && error && (
                    <Alert variant="danger" className="sales-alert">
                        {error}
                    </Alert>
                )}

                {!loading && !error && rows.length === 0 && (
                    <Alert variant="light" className="sales-alert">
                        No sales rows for this period.
                    </Alert>
                )}

                {!loading && rows.length > 0 && (
                    <ModewisePhoneView
                        title="Sales Statement"
                        shopName={shopName}
                        itemNoun="Bill"
                        itemNounPlural="Bills"
                        searchPlaceholder="Search patient, bill no..."
                        amountLabel="Bill Amt"
                        typeLabel="Sales"
                        numberKey="Bill No"
                        numberLabel="Bill No"
                        dateKey="Bill Date"
                        patientKey="Patient"
                        totalKey="Bill Amt"
                        advanceKey="Advance"
                        balanceKey="Bal.Sales Amt"
                        rows={rows}
                        formatDisplayDate={formatDisplayDate}
                        toAmount={toAmount}
                        cellText={cellText}
                        onBack={goBack}
                        showHeader={false}
                        query={query}
                        onQueryChange={setQuery}
                        paymentFilter={paymentFilter}
                        onPaymentFilterChange={setPaymentFilter}
                        sortOrder={sortOrder}
                        onSortOrderChange={setSortOrder}
                    />
                )}

                {!loading && rows.length > 0 && (
                    <div className="sales-modewise-kpis">
                        <article>
                            <span>Total Bills</span>
                            <strong>{formatKpiAmount(kpiTotals.total)}</strong>
                            <em>{visibleRows.length} {visibleRows.length === 1 ? "Bill" : "Bills"}</em>
                        </article>
                        <article>
                            <span>Advance Paid</span>
                            <strong>{formatKpiAmount(kpiTotals.advance)}</strong>
                        </article>
                        <article className="is-pending">
                            <span>Bal. Pending</span>
                            <strong>{formatKpiAmount(kpiTotals.balance)}</strong>
                        </article>
                    </div>
                )}

                {!loading && rows.length > 0 && (
                    <div className="sales-modewise-filters">
                        <label className="sales-modewise-search">
                            <Search size={16} />
                            <input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search patient, bill no..."
                                aria-label="Search patient, bill no..."
                            />
                        </label>
                        <label className="sales-modewise-chip">
                            <Filter size={14} />
                            <select
                                value={paymentFilter}
                                onChange={(event) => setPaymentFilter(event.target.value)}
                                aria-label="Filter by payment type"
                            >
                                {paymentOptions.map((option) => (
                                    <option key={option} value={option}>
                                        {option === "all" ? "Filter by Payment Type" : option}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="sales-modewise-chip">
                            <select
                                value={sortOrder}
                                onChange={(event) => setSortOrder(event.target.value)}
                                aria-label="Sort order"
                            >
                                <option value="latest">Latest first</option>
                                <option value="oldest">Oldest first</option>
                            </select>
                        </label>
                    </div>
                )}

                {!loading && rows.length > 0 && visibleRows.length === 0 && (
                    <Alert variant="light" className="sales-alert sales-modewise-empty">
                        No matching bills for this search.
                    </Alert>
                )}

                {!loading && visibleRows.length > 0 && (
                    <div className="modewise-card">
                        <table>
                            <thead>
                                <tr>
                                    {columns.map((key) => (
                                        <th key={key} className={isAmountKey(key) ? "is-amount" : ""}>
                                            {key === "Bal.Sales Amt" ? "Bal. Sales Amt." : key === "PAYMENTTYPE" ? "Payment Type" : key}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {pageRows.map((row, index) => (
                                    <tr key={`${row.SAID ?? row["Bill No"] ?? pageStart + index}`}>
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

                {!loading && !error && visibleRows.length > 0 && pageCount > 1 && (
                    <nav className="modewise-pager" aria-label="Sales statement pages">
                        <p>
                            {pageStart + 1}–{pageStart + pageRows.length} of {visibleRows.length}
                        </p>
                        <div className="modewise-pager-controls">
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

export default SalesStatementModewiseReport;
