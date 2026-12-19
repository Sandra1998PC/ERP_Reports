import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { ArrowLeft, CalendarDays } from "lucide-react";
import ReportDatePicker from "../components/ReportDatePicker";
import { getDailyStatementSummaryAPI, getSalesAndOrderAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";
import "./DailyStatementReport.css";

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

const cellText = (value) => {
    if (value == null || value === "") return "";
    if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
    if (typeof value === "string") return value.trim();
    if (typeof value === "boolean") return value ? "1" : "0";
    if (Array.isArray(value)) return value.length ? cellText(value[0]) : "";
    if (typeof value === "object") {
        if (typeof value.valueOf === "function") {
            const primitive = value.valueOf();
            if (primitive !== value && primitive != null && typeof primitive !== "object") {
                return cellText(primitive);
            }
        }
        const preferred = ["value", "Value", "$value", "amount", "Amount", "RptAmount"];
        for (const key of preferred) {
            if (Object.prototype.hasOwnProperty.call(value, key)) {
                const text = cellText(value[key]);
                if (text) return text;
            }
        }
        for (const nested of Object.values(value)) {
            if (nested == null || typeof nested === "object") continue;
            const text = cellText(nested);
            if (text) return text;
        }
    }
    return "";
};

const formatAmount = (value) => {
    const text = cellText(value).replace(/,/g, "");
    if (!text) return "";
    const amount = Number(text);
    if (!Number.isFinite(amount)) return cellText(value);
    return new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
};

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

const isDash = (value) => /^-{3,}$/.test(String(value ?? "").trim());

const isSeparator = (row) => (
    isDash(cellText(row?.RptMode)) || isDash(cellText(row?.RptNos)) || isDash(cellText(row?.RptAmount))
);

const isBlankSalesRow = (row) => (
    !cellText(row?.RptDesc) &&
    !cellText(row?.RptMode) &&
    !cellText(row?.RptNos) &&
    !cellText(row?.RptAmount)
);

const GROUP_ROW_TYPES = new Set([1, 3, 6, 8, 46, 62, 63, 64, 95]);

const formatCount = (value) => {
    const text = cellText(value);
    if (!text || isDash(text)) return "";
    return text;
};

const formatPlainAmount = (value) => {
    const text = cellText(value);
    if (!text || isDash(text)) return "";
    const amount = Number(text.replace(/,/g, ""));
    if (!Number.isFinite(amount)) return text;
    return amount.toFixed(2);
};

const groupRows = (rows) => {
    const ordered = [...rows].sort((left, right) => Number(left.RptID) - Number(right.RptID));
    const sections = [];
    let current = { title: "", rows: [] };

    ordered.forEach((row) => {
        if (Number(row.RptRowType) === 1) {
            if (current.title || current.rows.length) sections.push(current);
            current = { title: String(row.RptDesc ?? "").trim(), rows: [] };
            return;
        }
        current.rows.push(row);
    });

    if (current.title || current.rows.length) sections.push(current);
    return sections;
};

function DailyStatementReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const reportName = location.state?.reportName || "Daily statement";
    const dbCode = location.state?.dbCode;
    const shopName = location.state?.SHOPNAME || "";
    const shopId = location.state?.SHOPID;
    const backPath = location.state?.backPath || "/daily-statement";

    const [fromDate, setFromDate] = useState(getToday);
    const [toDate, setToDate] = useState(getToday);
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [salesOpen, setSalesOpen] = useState(false);
    const [salesRows, setSalesRows] = useState([]);
    const [salesLoading, setSalesLoading] = useState(false);
    const [salesError, setSalesError] = useState("");
    const toDatePickerRef = useRef(null);
    const loadSeq = useRef(0);
    const salesSeq = useRef(0);
    const salesOpenRef = useRef(false);

    const fetchReport = useCallback(async (from, to) => {
        if (!dbCode || shopId == null || shopId === "") {
            setError("Select a branch to view the daily statement.");
            setRows([]);
            return;
        }

        if (!from || !to) {
            setError("Please select both From Date and To Date.");
            setRows([]);
            return;
        }

        if (from > to) {
            setError("From Date cannot be greater than To Date.");
            setRows([]);
            return;
        }

        const seq = loadSeq.current + 1;
        loadSeq.current = seq;

        try {
            setLoading(true);
            setError("");

            const response = await getDailyStatementSummaryAPI(dbCode, {
                parYearID: getFinancialYearId(from),
                parSDate: formatApiDate(from),
                parEDate: formatApiDate(to),
                parShopID: shopXml(shopId)
            });

            if (seq !== loadSeq.current) return;
            setRows(extractRows(response));
        } catch (err) {
            if (seq !== loadSeq.current) return;
            console.error("Daily Statement Summary API Error:", err);
            setRows([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load the daily statement."
            );
        } finally {
            if (seq === loadSeq.current) setLoading(false);
        }
    }, [dbCode, shopId]);

    const fetchSales = useCallback(async (from, to) => {
        if (!dbCode || shopId == null || shopId === "" || !from || !to || from > to) {
            setSalesRows([]);
            setSalesError("Select a branch and a valid date range.");
            return;
        }

        const seq = salesSeq.current + 1;
        salesSeq.current = seq;

        try {
            setSalesLoading(true);
            setSalesError("");
            const response = await getSalesAndOrderAPI(dbCode, {
                parYearID: getFinancialYearId(from),
                parSDate: formatApiDate(from),
                parEDate: formatApiDate(to),
                parShopID: shopXml(shopId)
            });
            if (seq !== salesSeq.current) return;
            const nextRows = extractRows(response).sort(
                (left, right) => Number(left.RptID) - Number(right.RptID)
            );
            setSalesRows(nextRows);
        } catch (err) {
            if (seq !== salesSeq.current) return;
            console.error("Sales and Order API Error:", err);
            setSalesRows([]);
            setSalesError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load sales and sales order."
            );
        } finally {
            if (seq === salesSeq.current) setSalesLoading(false);
        }
    }, [dbCode, shopId]);

    const openSales = () => {
        salesOpenRef.current = true;
        setSalesOpen(true);
        fetchSales(fromDate, toDate);
    };

    const closeSales = () => {
        salesOpenRef.current = false;
        setSalesOpen(false);
        setSalesError("");
    };

    useEffect(() => {
        if (!dbCode) {
            setError("Database code not found. Please return to the home page.");
            return;
        }

        if (shopId == null || shopId === "") {
            setError("Select a branch to view the daily statement.");
            return;
        }

        const today = getToday();
        salesOpenRef.current = false;
        setSalesOpen(false);
        setFromDate(today);
        setToDate(today);
        fetchReport(today, today);
    }, [dbCode, fetchReport, shopId]);

    const handleFromDate = (date) => {
        const nextFrom = toIsoDate(date);
        setFromDate(nextFrom);
        if (nextFrom) {
            window.setTimeout(() => toDatePickerRef.current?.open(), 0);
        }
        fetchReport(nextFrom, toDate);
        if (salesOpenRef.current) fetchSales(nextFrom, toDate);
    };

    const handleToDate = (date) => {
        const nextTo = toIsoDate(date);
        setToDate(nextTo);
        fetchReport(fromDate, nextTo);
        if (salesOpenRef.current) fetchSales(fromDate, nextTo);
    };

    const goBack = () => {
        navigate(backPath, {
            state: {
                reportName,
                dbCode
            }
        });
    };

    const sections = groupRows(rows);

    return (
        <div className="sales-page statement-page">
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
                        <p>{shopName || "Daily statement"}</p>
                    </div>
                </header>

                {!salesOpen && (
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
                )}

                {!salesOpen && loading && (
                    <div className="sales-loading" role="status">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading daily statement...</p>
                    </div>
                )}

                {!salesOpen && !loading && error && (
                    <Alert variant="danger" className="sales-alert">
                        {error}
                    </Alert>
                )}

                {!salesOpen && !loading && !error && sections.length === 0 && (
                    <Alert variant="light" className="sales-alert">
                        No statement rows for this period.
                    </Alert>
                )}

                {salesOpen && (
                    <section className="sales-order" aria-label="Sales and sales order">
                        <button type="button" className="sales-order-back" onClick={closeSales}>
                            <ArrowLeft size={16} />
                            Daily summary
                        </button>
                        <h2>
                            Sales &amp; Sales Order From {formatApiDate(fromDate)} To {formatApiDate(toDate)}
                        </h2>
                        {salesLoading && (
                            <div className="sales-loading" role="status">
                                <Spinner animation="border" variant="primary" />
                                <p>Loading sales and sales order...</p>
                            </div>
                        )}
                        {!salesLoading && salesError && (
                            <Alert variant="danger" className="sales-alert">{salesError}</Alert>
                        )}
                        {!salesLoading && !salesError && salesRows.length === 0 && (
                            <Alert variant="light" className="sales-alert">
                                No sales and sales order rows for this period.
                            </Alert>
                        )}
                        {!salesLoading && salesRows.length > 0 && (
                            <div className="sales-order-scroll">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Desc</th>
                                            <th>Mode</th>
                                            <th>Count</th>
                                            <th>Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {salesRows.map((row) => {
                                            if (isSeparator(row)) {
                                                return (
                                                    <tr className="is-rule" key={row.RptID}>
                                                        <td colSpan={4}><span /></td>
                                                    </tr>
                                                );
                                            }
                                            if (isBlankSalesRow(row)) {
                                                return (
                                                    <tr className="is-gap" key={row.RptID}>
                                                        <td colSpan={4} />
                                                    </tr>
                                                );
                                            }
                                            const rawDesc = typeof row.RptDesc === "string" ? row.RptDesc : cellText(row.RptDesc);
                                            const indent = rawDesc.match(/^ */)?.[0].length ?? 0;
                                            const desc = rawDesc.trim();
                                            const mode = cellText(row.RptMode);
                                            const group = Boolean(desc) && !mode && GROUP_ROW_TYPES.has(Number(row.RptRowType));
                                            return (
                                                <tr className={group ? "is-group" : ""} key={row.RptID}>
                                                    <td style={indent > 1 ? { paddingLeft: `${12 + Math.min(indent, 12) * 3}px` } : undefined}>
                                                        {desc}
                                                    </td>
                                                    <td>{isDash(mode) ? "" : mode}</td>
                                                    <td className="num">{formatCount(row.RptNos)}</td>
                                                    <td className="num">{formatPlainAmount(row.RptAmount)}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                )}

                {!salesOpen && !loading && sections.length > 0 && (
                    <div className="statement-list">
                        {sections.map((section, sectionIndex) => (
                            <section
                                className="statement-section is-action"
                                key={`${section.title}-${sectionIndex}`}
                                role="button"
                                tabIndex={0}
                                aria-label={`Open sales and sales order for ${section.title || shopName || "this branch"}`}
                                onClick={openSales}
                                onKeyDown={(event) => {
                                    if (event.key !== "Enter" && event.key !== " ") return;
                                    event.preventDefault();
                                    openSales();
                                }}
                            >
                                <header>
                                    <h2>{section.title || shopName || "Summary"}</h2>
                                    <p>{formatApiDate(fromDate)} – {formatApiDate(toDate)}</p>
                                </header>
                                {section.rows.map((row) => {
                                    const amount = formatAmount(row.RptAmount);
                                    const negative = Number(cellText(row.RptAmount).replace(/,/g, "")) < 0;
                                    const balance = Number(row.RptRowType) === 5;
                                    const shown = amount
                                        ? `${negative ? "-" : ""}₹ ${amount.replace("-", "")}`
                                        : "";
                                    return (
                                        <div
                                            className={`statement-row${balance ? " is-balance" : ""}${negative ? " is-negative" : ""}`}
                                            key={row.RptID ?? `${row.RptDesc}-${row.RptRowType}`}
                                        >
                                            <span>{row.RptDesc}</span>
                                            <strong>{shown}</strong>
                                        </div>
                                    );
                                })}
                            </section>
                        ))}
                    </div>
                )}
            </Container>
        </div>
    );
}

export default DailyStatementReport;
