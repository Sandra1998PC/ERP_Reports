import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    Container,
    Row,
    Col,
    Card,
    Form,
    Spinner,
    Alert
} from "react-bootstrap";

import {
    ArrowLeft,
    CalendarDays,
    ChartBar,
    ChevronLeft,
    ChevronRight,
    Search
} from "lucide-react";

import ReportDatePicker from "../components/ReportDatePicker";
import DayBookChartModal from "../components/DayBookChartModal";

import "./DayBook.css";
import { getDayBookFirstPageDataAPI } from "../services/allAPIs";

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

// Sales Day Book uses the same DD/Mon/YYYY values shown on the report.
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

const BRANCH_PAGE_SIZE = 10;

const formatQty = (value) => {
    return new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

const buildBranches = (rows) => {
    const order = [];
    const branches = new Map();

    rows.forEach((row) => {
        const id = row.COMPID;

        if (!branches.has(id)) {
            branches.set(id, {
                COMPID: id,
                COMPNAME: row.COMPNAME || "Unknown Branch",
                COMPCODE: row.COMPCODE || "",
                QTY: 0,
                AMOUNT: 0,
                items: []
            });
            order.push(id);
        }

        const branch = branches.get(id);
        branch.QTY += Number(row.QTY) || 0;
        branch.AMOUNT += Number(row.AMOUNT) || 0;
        branch.items.push(row);
    });

    return order.map((id) => branches.get(id));
};

const buildGroups = (items) => {
    const order = [];
    const groups = new Map();

    items.forEach((row) => {
        const groupId = row.PGID ?? row.PGNAME ?? "other";

        if (!groups.has(groupId)) {
            groups.set(groupId, {
                PGID: row.PGID,
                PGNAME: row.PGNAME || "Other",
                QTY: 0,
                AMOUNT: 0,
                products: new Map()
            });
            order.push(groupId);
        }

        const group = groups.get(groupId);
        const productId = row.PRDID ?? row.PRDNAME;

        if (!group.products.has(productId)) {
            group.products.set(productId, {
                PRDID: row.PRDID,
                PRDCODE: row.PRDCODE,
                PRDNAME: row.PRDNAME || "Product",
                QTY: 0,
                AMOUNT: 0
            });
        }

        const product = group.products.get(productId);
        const qty = Number(row.QTY) || 0;
        const amount = Number(row.AMOUNT) || 0;

        product.QTY += qty;
        product.AMOUNT += amount;
        group.QTY += qty;
        group.AMOUNT += amount;
    });

    return order.map((groupId) => {
        const group = groups.get(groupId);

        return {
            PGID: group.PGID,
            PGNAME: group.PGNAME,
            QTY: group.QTY,
            AMOUNT: group.AMOUNT,
            products: Array.from(group.products.values())
        };
    });
};

const buildProducts = (rows) => {
    const order = [];
    const products = new Map();

    rows.forEach((row) => {
        const productId = row.PRDID ?? row.PRDNAME ?? "product";

        if (!products.has(productId)) {
            products.set(productId, {
                PRDID: row.PRDID,
                PRDCODE: row.PRDCODE,
                PRDNAME: row.PRDNAME || "Product",
                QTY: 0,
                AMOUNT: 0
            });
            order.push(productId);
        }

        const product = products.get(productId);
        product.QTY += Number(row.QTY) || 0;
        product.AMOUNT += Number(row.AMOUNT) || 0;
    });

    return order.map((productId) => products.get(productId));
};

const extractRows = (response) => {
    const result = response?.data ?? response;

    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;

    return [];
};

function DayBook() {

    const location = useLocation();
    const navigate = useNavigate();
    console.log("DayBook Location State:", location.state);

    // Values received from Home page
    const reportName = location.state?.reportName || "DayBook";
    const dbCode = location.state?.dbCode;

    // Date states
    const today = getToday();

    const [fromDate, setFromDate] = useState(today);
    const [toDate, setToDate] = useState(today);
    const toDatePickerRef = useRef(null);

    // Report states
    const [dayBookData, setDayBookData] = useState([]);
    const [groupRows, setGroupRows] = useState([]);
    const [productRows, setProductRows] = useState([]);
    const [selectedBranch, setSelectedBranch] = useState(null);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [groupSearch, setGroupSearch] = useState("");
    const [productSearch, setProductSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [chartView, setChartView] = useState(null);
    const [branchPage, setBranchPage] = useState(1);
    const [groupPage, setGroupPage] = useState(1);
    const loadSeq = useRef(0);

    const reportError = (err) => {
        return err.response?.data?.message ||
            err.message ||
            "Unable to generate Day Book Report.";
    };

    // Each level uses the same procedure with a different company and group id.
    const fetchDayBookLevel = useCallback(async (from, to, compId = "0", prdId = "0") => {
        const reqBody = {
            FromDate: formatApiDate(from),
            ToDate: formatApiDate(to),
            PRDID: String(prdId ?? "0"),
            COMPID: String(compId ?? "0")
        };

        console.log("Day Book Request:", reqBody);

        const response = await getDayBookFirstPageDataAPI(
            dbCode,
            reqBody
        );

        console.log("Day Book Response:", response);

        return extractRows(response);
    }, [dbCode]);

    // Branch wise report: PRDID 0, COMPID 0
    const fetchDayBook = useCallback(async (from, to) => {
        const seq = ++loadSeq.current;

        try {

            setLoading(true);
            setError("");
            setDayBookData([]);
            setGroupRows([]);
            setProductRows([]);
            setSelectedBranch(null);
            setSelectedGroup(null);
            setGroupSearch("");
            setProductSearch("");
            setChartView(null);

            const rows = await fetchDayBookLevel(from, to, "0", "0");

            if (seq !== loadSeq.current) return;

            setDayBookData(rows);

            if (rows.length === 0) {
                setError("No Day Book records found for the selected dates.");
            }

        } catch (err) {

            if (seq !== loadSeq.current) return;

            console.error("Day Book API Error:", err);
            setError(reportError(err));

        } finally {

            if (seq === loadSeq.current) {
                setLoading(false);
            }

        }

    }, [fetchDayBookLevel]);

    // Automatically generate today's report on page load
    useEffect(() => {

        if (dbCode) {
            fetchDayBook(today, today);
        } else {
            setError("Database code not found. Please return to the home page.");
        }

    }, [dbCode, fetchDayBook, today]);

    const branches = buildBranches(dayBookData);
    const branchPageCount = Math.max(1, Math.ceil(branches.length / BRANCH_PAGE_SIZE));
    const currentBranchPage = Math.min(branchPage, branchPageCount);
    const branchPageStart = (currentBranchPage - 1) * BRANCH_PAGE_SIZE;
    const pageBranches = branches.slice(branchPageStart, branchPageStart + BRANCH_PAGE_SIZE);
    const branchPageNumbers = useMemo(() => {
        const windowSize = 5;
        const endPage = Math.min(
            branchPageCount,
            Math.max(currentBranchPage + 2, windowSize)
        );
        const startPage = Math.max(1, endPage - windowSize + 1);
        return Array.from(
            { length: endPage - startPage + 1 },
            (_, index) => startPage + index
        );
    }, [branchPageCount, currentBranchPage]);

    useEffect(() => {
        setBranchPage(1);
    }, [dayBookData]);

    useEffect(() => {
        setGroupPage(1);
    }, [groupRows, groupSearch, selectedBranch]);

    const grandTotal = branches.reduce(
        (sum, branch) => sum + branch.AMOUNT,
        0
    );

    const productGroups = selectedBranch
        ? buildGroups(groupRows)
        : [];

    const groupTotal = groupRows.reduce(
        (sum, row) => sum + (Number(row.AMOUNT) || 0),
        0
    );

    const groupQuery = groupSearch.trim().toLowerCase();
    const visibleGroups = productGroups.filter((group) =>
        group.PGNAME.toLowerCase().includes(groupQuery)
    );
    const groupPageCount = Math.max(1, Math.ceil(visibleGroups.length / BRANCH_PAGE_SIZE));
    const currentGroupPage = Math.min(groupPage, groupPageCount);
    const groupPageStart = (currentGroupPage - 1) * BRANCH_PAGE_SIZE;
    const pageGroups = visibleGroups.slice(groupPageStart, groupPageStart + BRANCH_PAGE_SIZE);
    const groupPageNumbers = useMemo(() => {
        const windowSize = 5;
        const endPage = Math.min(
            groupPageCount,
            Math.max(currentGroupPage + 2, windowSize)
        );
        const startPage = Math.max(1, endPage - windowSize + 1);
        return Array.from(
            { length: endPage - startPage + 1 },
            (_, index) => startPage + index
        );
    }, [currentGroupPage, groupPageCount]);

    const productQuery = productSearch.trim().toLowerCase();
    const products = selectedGroup ? buildProducts(productRows) : [];
    const visibleProducts = products.filter((product) =>
        (product.PRDNAME || "").toLowerCase().includes(productQuery)
    );
    const productTotal = productRows.reduce(
        (sum, row) => sum + (Number(row.AMOUNT) || 0),
        0
    );

    const handleBack = () => {
        loadSeq.current += 1;
        setLoading(false);
        setError("");
        setChartView(null);

        if (selectedGroup) {
            setSelectedGroup(null);
            setProductRows([]);
            setProductSearch("");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        if (selectedBranch) {
            setSelectedBranch(null);
            setGroupRows([]);
            setGroupSearch("");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        navigate("/");
    };

    const openBranch = async (branch) => {
        const seq = ++loadSeq.current;

        setSelectedBranch(branch);
        setSelectedGroup(null);
        setGroupRows([]);
        setProductRows([]);
        setGroupSearch("");
        setProductSearch("");
        setError("");
        setChartView(null);
        setLoading(true);
        window.scrollTo({ top: 0, behavior: "smooth" });

        try {
            // Product group wise report: PRDID 0, COMPID of the branch
            const rows = await fetchDayBookLevel(
                fromDate,
                toDate,
                branch.COMPID,
                "0"
            );

            if (seq !== loadSeq.current) return;

            setGroupRows(rows);
        } catch (err) {
            if (seq !== loadSeq.current) return;

            console.error("Day Book API Error:", err);
            setError(reportError(err));
        } finally {
            if (seq === loadSeq.current) {
                setLoading(false);
            }
        }
    };

    const openGroup = async (group) => {
        const seq = ++loadSeq.current;
        const groupId = group.PGID == null || group.PGID === ""
            ? "0"
            : String(group.PGID);

        setSelectedGroup(group);
        setProductRows([]);
        setProductSearch("");
        setError("");
        setChartView(null);
        setLoading(true);
        window.scrollTo({ top: 0, behavior: "smooth" });

        try {
            // Product wise report: PRDID is the product group id
            const rows = await fetchDayBookLevel(
                fromDate,
                toDate,
                selectedBranch?.COMPID,
                groupId
            );

            if (seq !== loadSeq.current) return;

            // The procedure returns the group's products for this PRDID.
            // If it returns none, use the branch rows already loaded for that group.
            const groupLines = groupRows.filter(
                (row) => String(row.PGID) === groupId
            );

            setProductRows(rows.length > 0 ? rows : groupLines);
        } catch (err) {
            if (seq !== loadSeq.current) return;

            console.error("Day Book API Error:", err);
            setError(reportError(err));
        } finally {
            if (seq === loadSeq.current) {
                setLoading(false);
            }
        }
    };

    // Generate report for the selected dates
    const handleFromDate = (date) => {

        const nextFromDate = toIsoDate(date);
        setFromDate(nextFromDate);

        if (nextFromDate) {
            window.setTimeout(() => toDatePickerRef.current?.open(), 0);
        }

        if (!nextFromDate || !toDate) {
            setError("Please select both From Date and To Date.");
            return;
        }

        if (nextFromDate > toDate) {
            setError("From Date cannot be greater than To Date.");
            setDayBookData([]);
            return;
        }

        fetchDayBook(nextFromDate, toDate);

    };

    const handleToDate = (date) => {

        const nextToDate = toIsoDate(date);
        setToDate(nextToDate);

        if (!fromDate || !nextToDate) {
            setError("Please select both From Date and To Date.");
            return;
        }

        if (fromDate > nextToDate) {
            setError("From Date cannot be greater than To Date.");
            setDayBookData([]);
            return;
        }

        fetchDayBook(fromDate, nextToDate);

    };

    return (
        <div className="daybook-page">

            <Container fluid className="daybook-content px-3 px-lg-5">

                <header className="daybook-heading">
                    <button
                        type="button"
                        className="daybook-back-button"
                        onClick={handleBack}
                        aria-label={
                            selectedGroup
                                ? "Back to product groups"
                                : selectedBranch
                                    ? "Back to branches"
                                    : "Back to home"
                        }
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="daybook-kicker">Report</p>
                        <h1>{reportName}</h1>
                        <p>
                            {selectedGroup
                                ? "Product wise report"
                                : selectedBranch
                                    ? "Product group wise report"
                                    : "Branch wise sales report"}
                        </p>
                    </div>
                </header>

                {!selectedBranch && (
                    <Card className="daybook-filter-card">
                        <Card.Body>
                            <Row className="align-items-end g-3">
                                <Col xs={6} md={4} lg={3}>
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

                                <Col xs={6} md={4} lg={3}>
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

                {!selectedBranch && (
                    <div className="daybook-report-heading">
                        <div>
                            <h5>Branch Wise Report</h5>
                            <p>
                                {branches.length > 0
                                    ? `${branches.length} ${branches.length === 1 ? "branch" : "branches"}`
                                    : "Sales summary of each branch"}
                            </p>
                        </div>

                        {branches.length > 0 && (
                            <div className="daybook-heading-tools">
                                <span className="daybook-inline-total">
                                    <span>Total</span>
                                    <strong>₹ {formatAmount(grandTotal)}</strong>
                                </span>
                                <button
                                    type="button"
                                    className="daybook-chart-button"
                                    aria-label="Show branch sales chart"
                                    onClick={() => setChartView("branch")}
                                >
                                    <ChartBar size={20} strokeWidth={2.4} />
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {selectedBranch && !selectedGroup && (
                    <>
                        <div className="daybook-report-heading">
                            <div>
                                <h5>Product Group Wise Report</h5>
                            </div>

                            {productGroups.length > 0 && (
                                <button
                                    type="button"
                                    className="daybook-chart-button"
                                    aria-label="Show product group sales chart"
                                    onClick={() => setChartView("group")}
                                >
                                    <ChartBar size={20} strokeWidth={2.4} />
                                </button>
                            )}
                        </div>

                        <div className="daybook-context">
                            <h6>{selectedBranch.COMPNAME}</h6>
                            <span className="daybook-inline-total">
                                <span>Total</span>
                                <strong>
                                    ₹ {formatAmount(
                                        loading ? selectedBranch.AMOUNT : groupTotal
                                    )}
                                </strong>
                            </span>
                        </div>

                        <label className="daybook-search">
                            <Search size={18} />
                            <input
                                type="search"
                                value={groupSearch}
                                onChange={(event) => setGroupSearch(event.target.value)}
                                placeholder="Search Groups"
                                aria-label="Search Groups"
                            />
                        </label>
                    </>
                )}

                {selectedGroup && (
                    <>
                        <div className="daybook-report-heading">
                            <div>
                                <h5>Product Wise Report</h5>
                            </div>

                            {products.length > 0 && (
                                <button
                                    type="button"
                                    className="daybook-chart-button"
                                    aria-label="Show product sales chart"
                                    onClick={() => setChartView("product")}
                                >
                                    <ChartBar size={20} strokeWidth={2.4} />
                                </button>
                            )}
                        </div>

                        <div className="daybook-context daybook-context-stack">
                            <h6>{selectedBranch.COMPNAME}</h6>
                            <div className="daybook-context-row">
                                <span className="daybook-group-label">
                                    {selectedGroup.PGNAME}
                                </span>
                                <span className="daybook-inline-total">
                                    <span>Total</span>
                                    <strong>
                                        ₹ {formatAmount(
                                            productRows.length
                                                ? productTotal
                                                : selectedGroup.AMOUNT
                                        )}
                                    </strong>
                                </span>
                            </div>
                        </div>

                        <label className="daybook-search">
                            <Search size={18} />
                            <input
                                type="search"
                                value={productSearch}
                                onChange={(event) => setProductSearch(event.target.value)}
                                placeholder="Search Products"
                                aria-label="Search Products"
                            />
                        </label>
                    </>
                )}

                {loading && (
                    <div className="daybook-loading">
                        <Spinner animation="border" variant="primary" />
                        <p>Generating Day Book Report...</p>
                    </div>
                )}

                {!loading && error && (
                    <Alert variant="warning">
                        {error}
                    </Alert>
                )}

                {!loading && !selectedBranch && branches.length > 0 && (
                    <>
                        <div className="daybook-list-card">
                            {pageBranches.map((branch) => (
                                <button
                                    type="button"
                                    key={branch.COMPID}
                                    className="daybook-branch-row"
                                    onClick={() => openBranch(branch)}
                                >
                                    <span className="daybook-branch-name">
                                        {branch.COMPNAME}
                                    </span>

                                    <span className="daybook-branch-amount">
                                        ₹ {formatAmount(branch.AMOUNT)}
                                    </span>

                                    <ChevronRight size={18} />
                                </button>
                            ))}
                        </div>

                        {branchPageCount > 1 && (
                            <nav className="daybook-pager" aria-label="Branch pages">
                                <p>
                                    {branchPageStart + 1}–{branchPageStart + pageBranches.length} of {branches.length}
                                </p>
                                <div className="daybook-pager-controls">
                                    <button
                                        type="button"
                                        onClick={() => setBranchPage(currentBranchPage - 1)}
                                        disabled={currentBranchPage === 1}
                                        aria-label="Previous page"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    {branchPageNumbers.map((number) => (
                                        <button
                                            type="button"
                                            key={number}
                                            className={number === currentBranchPage ? "is-current" : ""}
                                            onClick={() => setBranchPage(number)}
                                            aria-label={`Page ${number}`}
                                            aria-current={number === currentBranchPage ? "page" : undefined}
                                        >
                                            {number}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setBranchPage(currentBranchPage + 1)}
                                        disabled={currentBranchPage === branchPageCount}
                                        aria-label="Next page"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </nav>
                        )}
                    </>
                )}

                {!loading && selectedBranch && !selectedGroup && (
                    <>
                        <div className="daybook-statement-card">
                            <div className="daybook-table-wrapper">
                                <table className="daybook-table daybook-drill-table">
                                    <thead>
                                        <tr>
                                            <th>Product Group Name</th>
                                            <th>Qty</th>
                                            <th>Amount</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {pageGroups.map((group) => (
                                            <tr
                                                key={group.PGID ?? group.PGNAME}
                                                className="daybook-clickable"
                                                onClick={() => openGroup(group)}
                                                onKeyDown={(event) => {
                                                    if (event.key === "Enter" || event.key === " ") {
                                                        event.preventDefault();
                                                        openGroup(group);
                                                    }
                                                }}
                                                tabIndex={0}
                                                role="button"
                                                aria-label={`View ${group.PGNAME}`}
                                            >
                                                <td>{group.PGNAME}</td>
                                                <td>{formatQty(group.QTY)}</td>
                                                <td>
                                                    <span className="daybook-amount-cell">
                                                        <span>₹ {formatAmount(group.AMOUNT)}</span>
                                                        <ChevronRight size={16} />
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}

                                        {visibleGroups.length === 0 && (
                                            <tr>
                                                <td className="daybook-empty" colSpan={3}>
                                                    No product groups found.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {groupPageCount > 1 && (
                            <nav className="daybook-pager" aria-label="Product group pages">
                                <p>
                                    {groupPageStart + 1}–{groupPageStart + pageGroups.length} of {visibleGroups.length}
                                </p>
                                <div className="daybook-pager-controls">
                                    <button
                                        type="button"
                                        onClick={() => setGroupPage(currentGroupPage - 1)}
                                        disabled={currentGroupPage === 1}
                                        aria-label="Previous page"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    {groupPageNumbers.map((number) => (
                                        <button
                                            type="button"
                                            key={number}
                                            className={number === currentGroupPage ? "is-current" : ""}
                                            onClick={() => setGroupPage(number)}
                                            aria-label={`Page ${number}`}
                                            aria-current={number === currentGroupPage ? "page" : undefined}
                                        >
                                            {number}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setGroupPage(currentGroupPage + 1)}
                                        disabled={currentGroupPage === groupPageCount}
                                        aria-label="Next page"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </nav>
                        )}
                    </>
                )}

                {!loading && selectedGroup && (
                    <div className="daybook-statement-card">
                        <div className="daybook-table-wrapper">
                            <table className="daybook-table daybook-drill-table">
                                <thead>
                                    <tr>
                                        <th>Product Name</th>
                                        <th>Qty</th>
                                        <th>Amount</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {visibleProducts.map((product) => (
                                        <tr key={product.PRDID ?? product.PRDNAME}>
                                            <td>{product.PRDNAME}</td>
                                            <td>{formatQty(product.QTY)}</td>
                                            <td>₹ {formatAmount(product.AMOUNT)}</td>
                                        </tr>
                                    ))}

                                    {visibleProducts.length === 0 && (
                                        <tr>
                                            <td className="daybook-empty" colSpan={3}>
                                                No products found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </Container>

            <DayBookChartModal
                items={
                    chartView === "product"
                        ? products.map((product, index) => ({
                            id: product.PRDID ?? product.PRDNAME ?? index,
                            name: product.PRDNAME,
                            amount: product.AMOUNT
                        }))
                        : chartView === "group"
                            ? productGroups.map((group, index) => ({
                                id: group.PGID ?? group.PGNAME ?? index,
                                name: group.PGNAME,
                                amount: group.AMOUNT
                            }))
                            : branches.map((branch, index) => ({
                                id: branch.COMPID ?? index,
                                name: branch.COMPNAME,
                                amount: branch.AMOUNT
                            }))
                }
                show={chartView != null}
                title={
                    chartView === "product"
                        ? "Product Wise Report"
                        : chartView === "group"
                            ? "Product Group Wise Report"
                            : "Branch Wise Report"
                }
                subtitle={
                    chartView === "product"
                        ? "Share of product sales"
                        : chartView === "group"
                            ? "Share of product group sales"
                            : "Share of branch sales"
                }
                chartLabel={
                    chartView === "product"
                        ? "Product sales bar chart"
                        : chartView === "group"
                            ? "Product group sales bar chart"
                            : "Branch wise sales bar chart"
                }
                summaryLabel={
                    chartView === "product"
                        ? "Products"
                        : chartView === "group"
                            ? "Groups"
                            : "Branches"
                }
                onClose={() => setChartView(null)}
            />

        </div>
    );
}

export default DayBook;
