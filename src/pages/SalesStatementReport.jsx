import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { ArrowLeft, Building, CalendarDays, Clock, CornerDownRight, FileText, Printer, Search, User } from "lucide-react";
import ShopShareSheet from "../components/ShopShareSheet";
import ReportDatePicker from "../components/ReportDatePicker";
import { getSalesStatementReportDataAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";

const getToday = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const toIsoDate = (date) => {
    if (!date) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getDateObject = (date) => {
    return date ? new Date(`${date}T00:00:00`) : null;
};

const formatApiDate = (date) => {
    if (!date) return "";

    const [year, month, day] = date.split("-");
    const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    return `${day}/${monthNames[Number(month) - 1]}/${year}`;
};

const formatAmount = (value) => {
    return new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

const formatBillDate = (value) => {
    const text = String(value || "").trim();
    if (!text) return "—";

    const match = text.match(/^(\d{1,2})\/([A-Za-z]{3})\/(\d{4})\s+(.+)$/);
    if (!match) return text;

    const month = match[2].charAt(0).toUpperCase() + match[2].slice(1).toLowerCase();
    return `${match[1].padStart(2, "0")}/${month}/${match[3]} • ${match[4]}`;
};

const formatShareAmount = (value) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
};

const buildShareMessage = (row, branchName) => {
    return `Hello Sir/Madam,
Branch Name ${branchName}
BillNo: ${row?.SABILLNO || ""}
BillDate: ${row?.TRANSDATE || ""}
PartyName ${row?.PARTYNAME?.trim() || ""}
Amount ${formatShareAmount(row?.AMOUNT)}


Thank You.`;
};

const extractRows = (response) => {
    const result = response?.data ?? response;

    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;

    return [];
};

function SalesStatementReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const reportName = location.state?.reportName || "Sales Statement";
    const dbCode = location.state?.dbCode;
    const shopName = location.state?.SHOPNAME || "";
    const compId = location.state?.SHOPID;
    const backPath = location.state?.backPath || "/sales-statement";

    const [fromDate, setFromDate] = useState(() => location.state?.fromDate || getToday());
    const [toDate, setToDate] = useState(() => location.state?.toDate || getToday());
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [shareTarget, setShareTarget] = useState(null);
    const toDatePickerRef = useRef(null);
    const loadSeq = useRef(0);

    const fetchReport = useCallback(async (from, to) => {
        if (!dbCode || compId == null || compId === "") {
            setError("Select a branch to view the sales statement.");
            setRows([]);
            return;
        }

        const seq = loadSeq.current + 1;
        loadSeq.current = seq;

        try {
            setLoading(true);
            setError("");

            const reqBody = {
                FromDate: formatApiDate(from),
                ToDate: formatApiDate(to),
                COMPID: String(compId)
            };

            const response = await getSalesStatementReportDataAPI(dbCode, reqBody);

            if (seq !== loadSeq.current) return;

            setRows(extractRows(response));
        } catch (err) {
            if (seq !== loadSeq.current) return;

            console.error("Sales Statement API Error:", err);
            setRows([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load the sales statement."
            );
        } finally {
            if (seq === loadSeq.current) {
                setLoading(false);
            }
        }
    }, [compId, dbCode]);

    useEffect(() => {
        if (!dbCode) {
            setError("Database code not found. Please return to the home page.");
            return;
        }

        if (compId == null || compId === "") {
            setError("Select a branch to view the sales statement.");
            return;
        }

        fetchReport(fromDate, toDate);
    }, [compId, dbCode, fetchReport, fromDate, toDate]);

    const visibleRows = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return rows;

        return rows.filter((row) =>
            [row.SABILLNO, row.PARTYNAME, row.TRANSDATE]
                .join(" ")
                .toLowerCase()
                .includes(query)
        );
    }, [rows, search]);

    const total = rows.reduce(
        (sum, row) => sum + (Number(row.AMOUNT) || 0),
        0
    );
    const listedTotal = visibleRows.reduce(
        (sum, row) => sum + (Number(row.AMOUNT) || 0),
        0
    );

    const applyDates = (nextFrom, nextTo) => {
        if (!nextFrom || !nextTo) {
            setError("Please select both From Date and To Date.");
            setRows([]);
            return;
        }

        if (nextFrom > nextTo) {
            setError("From Date cannot be greater than To Date.");
            setRows([]);
            return;
        }

        fetchReport(nextFrom, nextTo);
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
                if (err?.name === "AbortError") {
                    return;
                }
            }
        }

        setShareTarget(row);
    };

    const handlePrint = () => {
        const previousTitle = document.title;
        document.title = "\u00a0";
        window.print();
        document.title = previousTitle;
    };

    return (
        <div className="sales-page sales-statement-report-page">
            <Container fluid className="sales-content px-3 px-lg-5">
                <header className="sales-heading">
                    <button
                        type="button"
                        className="sales-back"
                        onClick={goBack}
                        aria-label="Back to branches"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="sales-kicker">
                            <span className="sales-kicker-desktop">Report</span>
                            <span className="sales-kicker-phone">Report / Sales Statement</span>
                        </p>
                        <h1>{reportName}</h1>
                        <p className="sales-branch-name">
                            <Building className="sales-branch-icon" size={14} />
                            {shopName || "Sales statement"}
                        </p>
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

                {!loading && (
                    <div className="sales-tools">
                        <label className="sales-search">
                            <Search size={18} />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search Bill No."
                                aria-label="Search bill no."
                            />
                        </label>

                        <button
                            type="button"
                            className="sales-print-button"
                            onClick={handlePrint}
                            disabled={visibleRows.length === 0}
                        >
                            <Printer className="sales-print-icon-desktop" size={18} />
                            <FileText className="sales-print-icon-phone" size={18} />
                            <span>Print</span>
                        </button>
                    </div>
                )}

                {!loading && (shopName || rows.length > 0) && (
                    <div className="sales-summary">
                        <div>
                            <h5>{shopName || "Sales Statement"}</h5>
                            <p>
                                {rows.length ? (
                                    <>
                                        <span className="sales-bill-count-text">
                                            {`${rows.length} ${rows.length === 1 ? "bill" : "bills"}`}
                                            {search.trim() && rows.length > 0
                                                ? ` · ${visibleRows.length} shown`
                                                : ""}
                                        </span>
                                        <span className="sales-bill-pill">
                                            {rows.length} {rows.length === 1 ? "Bill" : "Bills"}
                                        </span>
                                    </>
                                ) : "No bills in this period"}
                            </p>
                        </div>
                        <div className="sales-summary-total">
                            <span className="sales-total-desktop">Total</span>
                            <span className="sales-total-phone">Total Sales</span>
                            <strong>₹ {formatAmount(total)}</strong>
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="sales-loading">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading sales statement...</p>
                    </div>
                )}

                {!loading && error && (
                    <Alert variant={rows.length ? "light" : "danger"} className="sales-alert">
                        {error}
                    </Alert>
                )}

                {!loading && rows.length > 0 && visibleRows.length === 0 && (
                    <Alert variant="light" className="sales-alert">
                        No bills match your search.
                    </Alert>
                )}

                {!loading && visibleRows.length > 0 && (
                    <div className="sales-list">
                        {visibleRows.map((row, index) => (
                            <article
                                className="sales-bill"
                                key={`${row.SABILLNO ?? "bill"}-${index}`}
                            >
                                <div className="sales-bill-main">
                                    <div className="sales-bill-top">
                                        <strong>{row.SABILLNO || "—"}</strong>
                                        <em className="sales-bill-invoice">Invoice</em>
                                    </div>
                                    <span className="sales-bill-party">
                                        <User size={13} />
                                        {row.PARTYNAME?.trim() || "—"}
                                    </span>
                                </div>
                                <div className="sales-bill-actions">
                                    <div className="sales-bill-side">
                                        <strong>₹ {formatAmount(row.AMOUNT)}</strong>
                                        <span className="sales-bill-date">
                                            <Clock size={13} />
                                            {formatBillDate(row.TRANSDATE)}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        className="sales-bill-share"
                                        aria-label={`Share ${row.SABILLNO || "bill"}`}
                                        onClick={() => shareBill(row)}
                                    >
                                        <CornerDownRight
                                            className="sales-bill-turn"
                                            size={18}
                                            strokeWidth={2.6}
                                        />
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

            </Container>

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
                    <colgroup>
                        <col className="sales-print-col-no" />
                        <col className="sales-print-col-bill" />
                        <col className="sales-print-col-date" />
                        <col className="sales-print-col-party" />
                        <col className="sales-print-col-amount" />
                    </colgroup>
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
                subject={shareTarget
                    ? `Sales Statement - ${shareTarget.SABILLNO || shopName || "Bill"}`
                    : ""}
                show={Boolean(shareTarget)}
                onClose={() => setShareTarget(null)}
            />
        </div>
    );
}

export default SalesStatementReport;
