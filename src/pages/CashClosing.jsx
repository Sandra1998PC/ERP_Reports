
import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    Container,
    Row,
    Col,
    Card,
    Form,
    Button,
    Spinner,
    Alert
} from "react-bootstrap";

import {
    ArrowLeft,
    CalendarDays,
    RefreshCw,
    Store
} from "lucide-react";

import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import "./CashClosing.css";
import { cashClosingAPI } from "../services/allAPIs";

// Today's date in YYYY-MM-DD format
const getToday = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// Convert YYYY-MM-DD to DD/Mon/YYYY for API
const formatApiDate = (date) => {
    if (!date) return "";

    const [year, month, day] = date.split("-");

    const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    return `${day}/${monthNames[Number(month) - 1]}/${year}`;
};

// Convert date string to Date object for DatePicker
const getDateObject = (date) => {
    return date ? new Date(`${date}T00:00:00`) : null;
};

function CashClosing() {

    const location = useLocation();
    const navigate = useNavigate();
    console.log("CashClosing Location State:", location.state);

    // Values received from Home page
    const reportName = location.state?.reportName || "Cash Closing";
    const dbCode = location.state?.dbCode;

    const initialCompId = String(
        location.state?.COMPID ??
        location.state?.compId ??
        "2"
    );

    const [compId, setCompId] = useState(initialCompId);

    const compName =
        location.state?.compName ||
        location.state?.COMPNAME ||
        "CASH CLOSING";

    // Date states
    const today = getToday();

    const [fromDate, setFromDate] = useState(today);
    const [toDate, setToDate] = useState(today);

    // Report states
    const [cashClosingData, setCashClosingData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Fetch Cash Closing Report
    const fetchCashClosing = useCallback(async (from, to, companyId) => {

        try {

            setLoading(true);
            setError("");
            setCashClosingData([]);

            // API request body
            const reqBody = {
                FRomDate: formatApiDate(from),
                ToDate: formatApiDate(to),
                COMPID: String(companyId)
            };

            console.log("Cash Closing Request:", reqBody);

            const response = await cashClosingAPI(
                dbCode,
                reqBody
            );

            // Extract response data
            const result = response?.data ?? response;

            const rows = Array.isArray(result)
                ? result
                : Array.isArray(result?.data)
                    ? result.data
                    : Array.isArray(result?.Data)
                        ? result.Data
                        : [];

            setCashClosingData(rows);

            if (rows.length === 0) {
                setError("No Cash Closing records found for the selected dates.");
            }

        } catch (err) {

            console.error("Cash Closing API Error:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to generate Cash Closing Report."
            );

        } finally {

            setLoading(false);

        }

    }, [dbCode]);

    // Automatically generate today's report on page load
    useEffect(() => {

        if (dbCode && initialCompId) {
            fetchCashClosing(today, today, initialCompId);
        } else {
            setError("Database Code or Company ID is missing.");
        }

    }, [dbCode, fetchCashClosing, today, initialCompId]);

    // Generate report
    const handleGenerateReport = () => {

        if (!fromDate || !toDate) {
            setError("Please select both From Date and To Date.");
            return;
        }

        if (fromDate > toDate) {
            setError("From Date cannot be greater than To Date.");
            return;
        }

        if (!compId.trim()) {
            setError("Please enter a Company ID.");
            return;
        }

        fetchCashClosing(fromDate, toDate, compId);

    };

    const formatAmount = (value) => {
    if (value === "" || value == null) return "";

    const number = Number(value);

    if (!Number.isFinite(number)) return "";

    return number.toFixed(2);
};

// Identify row types for styling
    const getRowType = (description) => {

        const value = description?.trim().toLowerCase();

        if (value === "cash in" || value === "cash out") {
            return "cash-section";
        }

        if (
            value === "sales" ||
            value === "add other receipts"
        ) {
            return "cash-subsection";
        }

        if (
            value.includes("total cash in") ||
            value.includes("total cash out") ||
            value.includes("total (cash in")
        ) {
            return "cash-total";
        }

        if (
            value.includes("total sales")
        ) {
            return "cash-summary";
        }

        return "cash-normal";
    };

    return (

        <div className="cash-closing-page">

            {/* Header */}
            <div className="cash-closing-header">

                <Container fluid className="px-3 px-lg-5">

                    <div className="d-flex align-items-center gap-3">

                        <button
                            className="cash-back-button"
                            onClick={() => navigate('/shop-status', { state: { reportName: 'Shop Status', dbCode: dbCode } })}
                        >
                            <ArrowLeft size={23} />
                        </button>

                        <div className="cash-header-title">
                            <h4>{reportName.toUpperCase()}</h4>
                            <span>{compName}</span>
                        </div>

                    </div>

                </Container>

            </div>

            <Container fluid className="cash-closing-content px-3 px-lg-5">

                {/* Date and Company Filters */}
                {/* <Card className="cash-filter-card">

                    <Card.Body>

                        <Row className="align-items-end g-3">
                            <Col xs={12} md={4} lg={3}>

                                <Form.Group>

                                    <Form.Label>
                                        <CalendarDays size={15} />
                                        From Date
                                    </Form.Label>

                                    <DatePicker
                                        selected={getDateObject(fromDate)}
                                        onChange={(date) => {
                                            setFromDate(
                                                date
                                                    ? [
                                                        date.getFullYear(),
                                                        String(date.getMonth() + 1).padStart(2, "0"),
                                                        String(date.getDate()).padStart(2, "0")
                                                    ].join("-")
                                                    : ""
                                            );
                                        }}
                                        dateFormat="dd/MMM/yyyy"
                                        maxDate={getDateObject(toDate)}
                                        className="form-control"
                                        placeholderText="Select From Date"
                                        showMonthDropdown
                                        showYearDropdown
                                        dropdownMode="select"
                                    />

                                </Form.Group>

                            </Col>
                            <Col xs={12} md={4} lg={3}>

                                <Form.Group>

                                    <Form.Label>
                                        <CalendarDays size={15} />
                                        To Date
                                    </Form.Label>

                                    <DatePicker
                                        selected={getDateObject(toDate)}
                                        onChange={(date) => {
                                            setToDate(
                                                date
                                                    ? [
                                                        date.getFullYear(),
                                                        String(date.getMonth() + 1).padStart(2, "0"),
                                                        String(date.getDate()).padStart(2, "0")
                                                    ].join("-")
                                                    : ""
                                            );
                                        }}
                                        dateFormat="dd/MMM/yyyy"
                                        minDate={getDateObject(fromDate)}
                                        className="form-control"
                                        placeholderText="Select To Date"
                                        showMonthDropdown
                                        showYearDropdown
                                        dropdownMode="select"
                                    />

                                </Form.Group>

                            </Col>
                            <Col xs={12} md={4} lg={2}>

                                <Form.Group>

                                    <Form.Label>
                                        Company ID
                                    </Form.Label>

                                    <Form.Control
                                        type="text"
                                        value={compId}
                                        onChange={(e) =>
                                            setCompId(e.target.value)
                                        }
                                        placeholder="Enter Company ID"
                                    />

                                </Form.Group>

                            </Col>
                            <Col xs={12} lg={2}>

                                <Button
                                    className="cash-generate-btn"
                                    onClick={handleGenerateReport}
                                    disabled={loading}
                                >

                                    {loading ? (
                                        <Spinner animation="border" size="sm" />
                                    ) : (
                                        <RefreshCw size={17} />
                                    )}

                                    Generate Report

                                </Button>

                            </Col>

                        </Row>

                    </Card.Body>

                </Card> */}

                {/* Report Information */}
                {!loading && cashClosingData.length > 0 && (

                    <div className="cash-report-info">

                        <h5 className="cash-shop-name">
                            <span className="cash-shop-mark" aria-hidden="true">
                                <Store size={16} />
                            </span>
                            {compName.toUpperCase()}
                        </h5>

                        <div className="cash-report-dates">

                            <span>
                                From Date: {formatApiDate(fromDate)}
                            </span>

                            <span>
                                To Date: {formatApiDate(toDate)}
                            </span>

                        </div>

                    </div>

                )}

                {/* Loading */}
                {loading && (

                    <div className="cash-loading">

                        <Spinner animation="border" variant="primary" />

                        <p>Generating Cash Closing Report...</p>

                    </div>

                )}

                {/* Error */}
                {!loading && error && (

                    <Alert variant="warning">
                        {error}
                    </Alert>

                )}

                {/* Cash Closing Statement */}
                {!loading && cashClosingData.length > 0 && (

                    <Card className="cash-statement-card">

                        <div className="cash-table-wrapper">

                            <table className="cash-statement-table">

                                <thead>
                                    <tr>
                                        <th>Particulars</th>
                                        <th>Amount</th>
                                        <th>Cash Amt</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {cashClosingData.map((item, index) => {

                                        const rowType = getRowType(
                                            item.DESCRIPTION || ""
                                        );

                                        return (

                                            <tr
                                                key={index}
                                                className={rowType}
                                            >

                                                {rowType === "cash-section" ? (
                                                    <td colSpan={3}>
                                                        {item.DESCRIPTION}
                                                    </td>
                                                ) : (
                                                    <>
                                                        <td>
                                                            {item.DESCRIPTION}
                                                        </td>

                                                        <td>
                                                            {formatAmount(item.AMOUNT)}
                                                        </td>

                                                        <td>
                                                            {formatAmount(item.CASH)}
                                                        </td>
                                                    </>
                                                )}

                                            </tr>

                                        );

                                    })}

                                </tbody>

                            </table>

                        </div>

                    </Card>

                )}

            </Container>

        </div>

    );
}

export default CashClosing;
