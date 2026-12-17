import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, CornerDownRight, FileText, Search } from "lucide-react";
import ShopShareSheet from "../components/ShopShareSheet";
import ReportDatePicker from "../components/ReportDatePicker";
import { getGRNStatementReportDataAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";
import "./GrnStatementReport.css";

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
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${day}/${monthNames[Number(month) - 1]}/${year}`;
};

const formatAmount = (value) => {
    return new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

const formatShareAmount = (value) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
};

const buildShareMessage = (row, branchName) => {
    return `Hello Sir/Madam,
Branch Name ${branchName}
GRN Bill No: ${row?.GRNBILLNO || ""}
Bill Date: ${row?.TRANSDATE || ""}
Party Name ${row?.PARTYNAME?.trim() || ""}
Amount ${formatShareAmount(row?.AMOUNT)}


Thank You.`;
};

const PAGE_SIZE = 7;

const extractRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

function GrnStatementReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const reportName = location.state?.reportName || "GRN Statement";
    const dbCode = location.state?.dbCode;
    const shopName = location.state?.SHOPNAME || "";
    const compId = location.state?.SHOPID;
    const backPath = location.state?.backPath || "/grn-statement";

    const [fromDate, setFromDate] = useState(getToday);
    const [toDate, setToDate] = useState(getToday);
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [shareTarget, setShareTarget] = useState(null);
    const toDatePickerRef = useRef(null);
    const loadSeq = useRef(0);

    const fetchReport = useCallback(async (from, to) => {
        if (!dbCode || compId == null || compId === "") {
            setError("Select a branch to view the GRN statement.");
            setRows([]);
            return;
        }

        const seq = loadSeq.current + 1;
        loadSeq.current = seq;

        try {
            setLoading(true);
            setError("");

            const response = await getGRNStatementReportDataAPI(dbCode, {
                FromDate: formatApiDate(from),
                ToDate: formatApiDate(to),
                COMPID: String(compId)
            });

            if (seq !== loadSeq.current) return;

            setRows(extractRows(response));
        } catch (err) {
            if (seq !== loadSeq.current) return;
            setRows([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load the GRN statement."
            );
        } finally {
            if (seq === loadSeq.current) setLoading(false);
        }
    }, [compId, dbCode]);

    useEffect(() => {
        if (!dbCode) {
            setError("Database code not found. Please return to the home page.");
            return;
        }

        if (compId == null || compId === "") {
            setError("Select a branch to view the GRN statement.");
            return;
        }

        const today = getToday();
        setFromDate(today);
        setToDate(today);
        fetchReport(today, today);
    }, [compId, dbCode, fetchReport]);

    const visibleRows = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return rows;
        return rows.filter((row) =>
            [row.GRNBILLNO, row.PARTYNAME, row.TRANSDATE]
                .join(" ")
                .toLowerCase()
                .includes(query)
        );
    }, [rows, search]);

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
    }, [search, rows]);

    const total = rows.reduce((sum, row) => sum + (Number(row.AMOUNT) || 0), 0);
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
            return;
        }

        fetchReport(nextFrom, nextTo);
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

    const goBack = () => {
        navigate(backPath, {
            state: {
                reportName,
                dbCode
            }
        });
    };

    const shareBill = async (row) => {
        const message = buildShareMessage(row, shopName);
        const payload = {
            title: `GRN Statement - ${row.GRNBILLNO || shopName || "Bill"}`,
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
        document.title = "\u00a0";
        window.print();
        document.title = previousTitle;
    };

    return (
        <div className="sales-page grn-page">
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
                        <p className="sales-kicker">Report</p>
                        <h1>{reportName}</h1>
                        <p>{shopName || "GRN statement"}</p>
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

                <div className="sales-tools">
                    <label className="sales-search">
                        <Search size={18} />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search GRN Bill No."
                            aria-label="Search GRN bill no."
                        />
                    </label>
                    <button
                        type="button"
                        className="sales-print-button"
                        onClick={handlePrint}
                        disabled={visibleRows.length === 0}
                        aria-label="PDF"
                    >
                        <FileText size={18} />
                        <span>PDF</span>
                    </button>
                </div>

                {!loading && (shopName || rows.length > 0) && (
                    <div className="sales-summary">
                        <div>
                            <h5>{shopName || "GRN Statement"}</h5>
                            <p>
                                {rows.length
                                    ? `${rows.length} ${rows.length === 1 ? "bill" : "bills"}`
                                    : "No bills in this period"}
                                {search.trim() && rows.length > 0
                                    ? ` · ${visibleRows.length} shown`
                                    : ""}
                            </p>
                        </div>
                        <div className="sales-summary-total">
                            <span>Total</span>
                            <strong>₹ {formatAmount(total)}</strong>
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="sales-loading">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading GRN statement...</p>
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
                        {pageRows.map((row, index) => (
                            <article
                                className="sales-bill"
                                key={`${row.GRNBILLNO ?? "bill"}-${pageStart + index}`}
                            >
                                <div>
                                    <strong>{row.GRNBILLNO || "—"}</strong>
                                    <span>{row.PARTYNAME?.trim() || "—"}</span>
                                </div>
                                <div className="sales-bill-actions">
                                    <div className="sales-bill-side">
                                        <strong>₹ {formatAmount(row.AMOUNT)}</strong>
                                        <span>{row.TRANSDATE || "—"}</span>
                                    </div>
                                    <button
                                        type="button"
                                        className="sales-bill-share"
                                        aria-label={`Share ${row.GRNBILLNO || "bill"}`}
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

                {!loading && pageCount > 1 && (
                    <nav className="grn-pager" aria-label="GRN pages">
                        <p>
                            {pageStart + 1}–{pageStart + pageRows.length} of {visibleRows.length}
                        </p>
                        <div className="grn-pager-controls">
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

            <section className="sales-print-sheet">
                <header className="sales-print-banner">
                    <div>
                        <span>ERP Reports</span>
                        <h2>GRN Statement</h2>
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
                            <th>GRN bill no.</th>
                            <th>Bill date</th>
                            <th>Party name</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleRows.map((row, index) => (
                            <tr key={`print-${row.GRNBILLNO ?? "bill"}-${index}`}>
                                <td>{index + 1}</td>
                                <td>{row.GRNBILLNO || "—"}</td>
                                <td>{row.TRANSDATE || "—"}</td>
                                <td>{row.PARTYNAME?.trim() || "—"}</td>
                                <td>₹ {formatAmount(row.AMOUNT)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <ShopShareSheet
                shop={shareTarget ? { COMPNAME: shareTarget.GRNBILLNO || shopName } : null}
                message={shareTarget ? buildShareMessage(shareTarget, shopName) : ""}
                heading={shareTarget ? `Share ${shareTarget.GRNBILLNO || "bill"}` : ""}
                subject={shareTarget
                    ? `GRN Statement - ${shareTarget.GRNBILLNO || shopName || "Bill"}`
                    : ""}
                show={Boolean(shareTarget)}
                onClose={() => setShareTarget(null)}
            />
        </div>
    );
}

export default GrnStatementReport;
