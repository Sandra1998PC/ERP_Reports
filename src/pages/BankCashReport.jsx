import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { ArrowLeft, Banknote, CalendarDays, Landmark, Receipt, Store } from "lucide-react";
import ReportDatePicker from "../components/ReportDatePicker";
import { getBankCashReportDataAPI } from "../services/allAPIs";
import "./BankCashReport.css";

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

const extractRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

const parseAmount = (value) => {
    if (value == null || value === "" || typeof value === "object") return null;
    const amount = Number(String(value).replace(/,/g, ""));
    return Number.isFinite(amount) ? amount : null;
};

const formatMoney = (value) => {
    const amount = typeof value === "number" ? value : parseAmount(value);
    if (amount == null) return "";
    return `₹ ${amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
};

const isHeaderRow = (row) => String(row?.SlNo ?? "").trim().toLowerCase() === "sl.no";

const isTotalRow = (row) => String(row?.Particulars ?? "").trim().toLowerCase() === "total";

const isSectionRow = (row) => {
    const particulars = String(row?.Particulars ?? "").trim();
    const serial = String(row?.SlNo ?? "").trim();
    return particulars !== "" && serial === "" && !isTotalRow(row) && parseAmount(row?.Amount) == null && (row?.Amount === "" || row?.Amount == null || typeof row?.Amount === "object");
};

const sectionIcon = (title) => (
    String(title).toLowerCase().includes("cash") ? Banknote : Landmark
);

const groupSections = (rows) => {
    const ordered = [...rows].sort((left, right) => Number(left?.ordid) - Number(right?.ordid));
    const sections = [];
    let current = null;

    ordered.forEach((row) => {
        if (isSectionRow(row)) {
            current = {
                title: String(row.Particulars).trim(),
                lines: [],
                total: null
            };
            sections.push(current);
            return;
        }

        if (!current) {
            current = { title: "", lines: [], total: null };
            sections.push(current);
        }

        if (isHeaderRow(row)) return;

        if (isTotalRow(row)) {
            current.total = row.Amount;
            return;
        }

        current.lines.push(row);
    });

    return sections;
};

function BankCashReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const reportName = location.state?.reportName || "Bank Cash";
    const dbCode = location.state?.dbCode;
    const shopName = location.state?.SHOPNAME || "";
    const compId = location.state?.SHOPID;
    const backPath = location.state?.backPath || "/bank-cash";

    const [fromDate, setFromDate] = useState(getToday);
    const [toDate, setToDate] = useState(getToday);
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const toDatePickerRef = useRef(null);
    const loadSeq = useRef(0);

    const fetchReport = useCallback(async (from, to) => {
        if (!dbCode || compId == null || compId === "") {
            setError("Select a branch to view the bank cash report.");
            setSections([]);
            return;
        }

        const seq = loadSeq.current + 1;
        loadSeq.current = seq;

        try {
            setLoading(true);
            setError("");

            const response = await getBankCashReportDataAPI(dbCode, {
                FromDate: formatApiDate(from),
                ToDate: formatApiDate(to),
                COMPID: String(compId)
            });

            if (seq !== loadSeq.current) return;

            const nextSections = groupSections(extractRows(response));
            setSections(nextSections);

            if (nextSections.length === 0) {
                setError("No bank or cash payments for these dates.");
            }
        } catch (err) {
            if (seq !== loadSeq.current) return;
            setSections([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load the bank cash report."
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
            setError("Select a branch to view the bank cash report.");
            return;
        }

        const today = getToday();
        setFromDate(today);
        setToDate(today);
        fetchReport(today, today);
    }, [compId, dbCode, fetchReport]);

    const totalPayments = useMemo(
        () => sections.reduce((sum, section) => sum + (parseAmount(section.total) || 0), 0),
        [sections]
    );

    const applyDates = (nextFrom, nextTo) => {
        if (!nextFrom || !nextTo) {
            setError("Please select both From Date and To Date.");
            setSections([]);
            return;
        }

        if (nextFrom > nextTo) {
            setError("From Date cannot be greater than To Date.");
            setSections([]);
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

    return (
        <div className="bank-cash-page">
            <Container fluid className="bank-cash-content px-3 px-lg-5">
                <header className="bank-cash-heading">
                    <button
                        type="button"
                        className="bank-cash-back"
                        onClick={goBack}
                        aria-label="Back to branches"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <h1>{reportName}</h1>
                </header>

                <Card className="bank-cash-filter-card">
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

                <section className="bank-cash-sheet">
                    <h2>
                        <Store size={16} />
                        {shopName || "Branch"}
                    </h2>
                    <div className="bank-cash-dates">
                        <span>
                            <CalendarDays size={15} />
                            {formatApiDate(fromDate)}
                        </span>
                        <em>to</em>
                        <span>
                            <CalendarDays size={15} />
                            {formatApiDate(toDate)}
                        </span>
                    </div>

                    {loading && (
                        <div className="bank-cash-loading">
                            <Spinner animation="border" variant="primary" />
                            <p>Loading bank cash report...</p>
                        </div>
                    )}

                    {!loading && error && (
                        <Alert variant={sections.length ? "light" : "danger"} className="bank-cash-alert">
                            {error}
                        </Alert>
                    )}

                    {!loading && sections.length > 0 && (
                        <>
                            <p className="bank-cash-total-bar">
                                <Receipt size={16} />
                                <span>Total Payments:</span>
                                <strong>{formatMoney(totalPayments)}</strong>
                            </p>
                            {sections.map((section, sectionIndex) => {
                                const SectionIcon = sectionIcon(section.title);
                                return (
                                <div className="bank-cash-section" key={`${section.title}-${sectionIndex}`}>
                                    {section.title && (
                                        <h3>
                                            <SectionIcon size={15} />
                                            {section.title}
                                        </h3>
                                    )}
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>SLNo</th>
                                                <th>Particulars</th>
                                                <th>Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {section.lines.map((line, lineIndex) => (
                                                <tr key={`${line.ordid ?? "line"}-${lineIndex}`}>
                                                    <td>{line.SlNo || ""}</td>
                                                    <td>{String(line.Particulars ?? "").trim()}</td>
                                                    <td>{formatMoney(line.Amount)}</td>
                                                </tr>
                                            ))}
                                            <tr className="is-total">
                                                <td colSpan={3}>
                                                    <span>Total</span>
                                                    <strong>{formatMoney(section.total)}</strong>
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                );
                            })}
                        </>
                    )}
                </section>
            </Container>
        </div>
    );
}

export default BankCashReport;
