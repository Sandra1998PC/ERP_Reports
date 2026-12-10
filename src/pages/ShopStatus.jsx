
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
    ChartPie,
    CalendarDays,
    ChevronRight,
    RefreshCw
} from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import "./ShopStatus.css";
import { getShopStatusAPI } from "../services/allAPIs";

// Get today's date
const getToday = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// Currency formatting
const formatCurrency = (value) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

function ShopStatus() {

    const location = useLocation();
    const navigate = useNavigate();
    console.log("ShopStatus Location State:", location.state);

    // Values received from Home page
    const reportName = location.state?.reportName || "Shop Status";
    const dbCode = location.state?.dbCode;

    // Default dates
    const today = getToday();

    const [fromDate, setFromDate] = useState(today);
    const [toDate, setToDate] = useState(today);

    // Report states
    const [shopData, setShopData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Fetch Shop Status Report
    const fetchShopStatus = useCallback(async (from, to) => {

        try {

            setLoading(true);
            setError("");
            setShopData([]);

            const reqBody = {
                "FromDate": from,
                "ToDate": to
            };

            const response = await getShopStatusAPI(
                dbCode,
                reqBody
            );

            // Extract API response
            const result = response?.data ?? response;

            const rows = Array.isArray(result)
                ? result
                : Array.isArray(result?.data)
                    ? result.data
                    : Array.isArray(result?.Data)
                        ? result.Data
                        : [];

            setShopData(rows);

            if (rows.length === 0) {
                setError("No shop records found for the selected dates.");
            }

        } catch (err) {

            console.error("Shop Status API Error:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to generate Shop Status Report."
            );

        } finally {

            setLoading(false);

        }

    }, [dbCode]);

    // Automatically generate today's report on page load
    useEffect(() => {

        if (dbCode) {
            fetchShopStatus(today, today);
        } else {
            setError("Database code not found. Please return to the home page.");
        }

    }, [dbCode, fetchShopStatus, today]);

    // Generate report for selected dates
    const handleGenerateReport = () => {

        if (!fromDate || !toDate) {
            setError("Please select both From Date and To Date.");
            return;
        }

        if (fromDate > toDate) {
            setError("From Date cannot be greater than To Date.");
            return;
        }

        fetchShopStatus(fromDate, toDate);
    };

    // Report fields
    const reportFields = [
        { label: "Cash In", key: "CASHIN" },
        { label: "Cash Out", key: "CASHOUT" },
        { label: "Cash Balance", key: "BALANCE" },
        { label: "Sales", key: "SALES" },
        { label: "Sales Order", key: "SALESORDER" }
    ];

    return (

        <div className="shop-status-page">

            {/* Report Header */}
            <div className="shop-status-header">

                <Container fluid className="px-3 px-lg-5">

                    <div className="d-flex align-items-center gap-3">

                        <button
                            className="report-back-button"
                            onClick={() => navigate("/")}
                        >
                            <ArrowLeft size={23} />
                        </button>

                        <div>
                            <h4>{reportName.toUpperCase()} REPORT</h4>
                            <span>Shop-wise financial overview</span>
                        </div>

                    </div>

                </Container>

            </div>

            <Container fluid className="shop-status-content px-3 px-lg-5">

                {/* Date Filter Section */}
                <Card className="date-filter-card">

                    <Card.Body>

                        <Row className="align-items-end g-3">

                            <Col xs={12} md={4} lg={3}>

                                <Form.Group>

                                    <Form.Label>
                                        <CalendarDays size={15} />
                                        From Date
                                    </Form.Label>

                                    <DatePicker
                                        selected={
                                            fromDate
                                                ? new Date(`${fromDate}T00:00:00`)
                                                : null
                                        }
                                        onChange={(date) =>
                                            {
                                                setFromDate(
                                                date
                                                    ? date.getFullYear() + "-" +
                                                    String(date.getMonth() + 1).padStart(2, "0") + "-" +
                                                    String(date.getDate()).padStart(2, "0")
                                                    : ""
                                            );
                                            handleGenerateReport()
                                        }
                                        }
                                        dateFormat="dd/MMM/yyyy"
                                        maxDate={toDate ? new Date(`${toDate}T00:00:00`) : null}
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
                                        selected={
                                            toDate
                                                ? new Date(`${toDate}T00:00:00`)
                                                : null
                                        }
                                        onChange={(date) =>
                                            {setToDate(
                                                date
                                                    ? date.getFullYear() + "-" +
                                                    String(date.getMonth() + 1).padStart(2, "0") + "-" +
                                                    String(date.getDate()).padStart(2, "0")
                                                    : ""
                                            );
                                            handleGenerateReport()}
                                        }
                                        dateFormat="dd/MMM/yyyy"
                                        minDate={fromDate ? new Date(`${fromDate}T00:00:00`) : null}
                                        className="form-control"
                                        placeholderText="Select To Date"
                                        showMonthDropdown
                                        showYearDropdown
                                        dropdownMode="select"
                                    />

                                </Form.Group>

                            </Col>

                            {/* <Col xs={12} md={4} lg={3}>

                                <Button
                                    className="generate-report-btn"
                                    onClick={handleGenerateReport}
                                    disabled={loading}
                                >

                                    {loading ? (
                                        <Spinner
                                            animation="border"
                                            size="sm"
                                        />
                                    ) : (
                                        <RefreshCw size={17} />
                                    )}

                                    Generate Report

                                </Button>

                            </Col> */}

                        </Row>

                    </Card.Body>

                </Card>

                {/* Report Heading */}
                <div className="shop-report-heading">

                    <div>
                        <h5>Shop Overview</h5>

                        <p>
                            Financial summary of individual shops
                        </p>
                    </div>

                    {!loading && shopData.length > 0 && (
                        <span className="shop-count">
                            {shopData.length} Shops
                        </span>
                    )}

                </div>

                {/* Loading */}
                {loading && (

                    <div className="report-loading">

                        <Spinner animation="border" variant="primary" />

                        <p>Generating Shop Status Report...</p>

                    </div>

                )}

                {/* Error */}
                {!loading && error && (

                    <Alert variant="warning">
                        {error}
                    </Alert>

                )}

                {/* Shop Cards */}
                {!loading && shopData.length > 0 && (

                    <Row className="g-4">

                        {shopData.map((shop) => (

                            <Col
                                key={shop.COMPID}
                                xs={12}
                                md={6}
                                xl={6}
                            >

                                <Card className="shop-status-card h-100" onClick={() =>
                                    navigate("/cash-closing", {
                                        state: {
                                            reportName: "Cash Closing",
                                            dbCode: dbCode,
                                            COMPID: shop.COMPID,
                                            compName: shop.COMPNAME
                                        }
                                    })
                                }
                                    style={{ cursor: "pointer" }}>
                                    <Card.Body >

                                        {/* Shop Name and Icon */}
                                        <div className="shop-card-header">

                                            <div className="shop-card-icon">
                                                <ChartPie size={22} />
                                            </div>

                                            <div className="shop-card-title">
                                                <h5>{shop.COMPNAME}</h5>
                                            </div>

                                            <span className="shop-card-arrow" aria-hidden="true">
                                                <ChevronRight size={18} />
                                            </span>

                                        </div>

                                        {/* Shop Financial Details */}
                                        <div className="shop-financial-details">

                                            {reportFields.map((field) => (

                                                <div
                                                    className={`shop-financial-row${field.key === "BALANCE" ? " is-highlight" : ""}`}
                                                    key={field.key}
                                                >

                                                    <span>
                                                        {field.label}
                                                    </span>

                                                    <strong>
                                                        {formatCurrency(
                                                            shop[field.key]
                                                        )}
                                                    </strong>

                                                </div>

                                            ))}

                                        </div>

                                    </Card.Body>

                                </Card>

                            </Col>

                        ))}

                    </Row>

                )}

            </Container>

        </div>
    );
}

export default ShopStatus;
