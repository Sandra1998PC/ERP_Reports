import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Container, Spinner } from "react-bootstrap";
import { ArrowLeft, ChevronLeft, ChevronRight, FileText, Search } from "lucide-react";
import { getStockReportDataAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";
import "./StocksReport.css";

const getFinancialYearId = (date = new Date()) => {
    const year = date.getFullYear();
    return String(date.getMonth() >= 3 ? year : year - 1);
};

const formatFinancialYear = (yearId) => {
    const start = Number(yearId);
    if (!Number.isFinite(start)) return "";
    const end = String(start + 1).slice(-2);
    return `${start}-${end}`;
};

const formatNumber = (value) => {
    const amount = Number(value);
    return new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number.isFinite(amount) ? amount : 0);
};

const stockValue = (row) => {
    const amount = Number(row?.STOCK);
    return Number.isFinite(amount) ? amount : 0;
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

function StocksReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const reportName = location.state?.reportName || "Stocks";
    const dbCode = location.state?.dbCode;
    const shopName = location.state?.SHOPNAME || "";
    const shopId = location.state?.SHOPID;
    const backPath = location.state?.backPath || "/stocks";
    const yearId = useMemo(() => getFinancialYearId(), []);

    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState("");
    const [groupSearch, setGroupSearch] = useState("");
    const [showGroups, setShowGroups] = useState(false);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const loadSeq = useRef(0);

    const fetchReport = useCallback(async () => {
        if (!dbCode || shopId == null || shopId === "") {
            setError("Select a branch to view stocks.");
            setRows([]);
            return;
        }

        const seq = loadSeq.current + 1;
        loadSeq.current = seq;

        try {
            setLoading(true);
            setError("");

            const response = await getStockReportDataAPI(dbCode, {
                MODE: "SAPRDNew",
                SHOPID: String(shopId),
                YEARID: yearId
            });

            if (seq !== loadSeq.current) return;
            setRows(extractRows(response));
        } catch (err) {
            if (seq !== loadSeq.current) return;
            setRows([]);
            const data = err.response?.data;
            const serverMessage = typeof data === "string" ? data : data?.message;
            setError(serverMessage || err.message || "Unable to load stocks.");
        } finally {
            if (seq === loadSeq.current) setLoading(false);
        }
    }, [dbCode, shopId, yearId]);

    useEffect(() => {
        if (!dbCode) {
            setError("Database code not found. Please return to the home page.");
            return;
        }

        if (shopId == null || shopId === "") {
            setError("Select a branch to view stocks.");
            return;
        }

        fetchReport();
    }, [dbCode, fetchReport, shopId]);

    const visibleRows = useMemo(() => {
        const query = search.trim().toLowerCase();
        const groupQuery = groupSearch.trim().toLowerCase();
        if (!query && !groupQuery) return rows;
        return rows.filter((row) => {
            const matchesProduct = !query || [row.PRDNAME, row.PRDCODE, row.BARCODE, row.GROUP]
                .join(" ")
                .toLowerCase()
                .includes(query);
            const matchesGroup = !groupQuery || String(row.GROUP || "").toLowerCase().includes(groupQuery);
            return matchesProduct && matchesGroup;
        });
    }, [groupSearch, rows, search]);

    const groups = useMemo(() => {
        const names = new Set();
        rows.forEach((row) => {
            const name = String(row.GROUP || "").trim();
            if (name) names.add(name);
        });
        return [...names].sort((left, right) => left.localeCompare(right, undefined, { sensitivity: "base" }));
    }, [rows]);

    const matchingGroups = useMemo(() => {
        const query = groupSearch.trim().toLowerCase();
        if (!query) return groups;
        return groups.filter((group) => group.toLowerCase().includes(query));
    }, [groupSearch, groups]);

    const chooseGroup = (group) => {
        setGroupSearch(group);
        setShowGroups(false);
    };

    useEffect(() => {
        if (!showGroups) return undefined;

        const close = (event) => {
            if (event.target.closest(".stocks-group-search")) return;
            setShowGroups(false);
        };

        document.addEventListener("pointerdown", close);
        return () => document.removeEventListener("pointerdown", close);
    }, [showGroups]);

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
    }, [groupSearch, search, rows]);

    const withStock = rows.filter((row) => stockValue(row) !== 0).length;

    const goBack = () => {
        navigate(backPath, {
            state: {
                reportName,
                dbCode
            }
        });
    };

    const handlePrint = () => {
        const previousTitle = document.title;
        document.title = "\u00a0";
        window.print();
        document.title = previousTitle;
    };

    return (
        <div className="sales-page stocks-page">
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
                        <p>{shopName || "Stock report"}</p>
                    </div>
                </header>

                <div className="sales-tools">
                    <label className="sales-search">
                        <Search size={18} />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search product, code or group"
                            aria-label="Search product, code or group"
                        />
                    </label>
                    <label
                        className={`sales-search stocks-group-search${showGroups ? " is-open" : ""}`}
                        onMouseDown={() => setShowGroups(true)}
                    >
                        <Search size={18} />
                        <input
                            type="search"
                            value={groupSearch}
                            onChange={(event) => {
                                setGroupSearch(event.target.value);
                                setShowGroups(true);
                            }}
                            onFocus={() => setShowGroups(true)}
                            onBlur={() => setShowGroups(false)}
                            onKeyDown={(event) => {
                                if (event.key === "Escape") {
                                    setShowGroups(false);
                                    return;
                                }
                                if (event.key !== "Enter") return;
                                event.preventDefault();
                                const query = groupSearch.trim().toLowerCase();
                                const exact = matchingGroups.find((group) => group.toLowerCase() === query);
                                const chosen = exact || (matchingGroups.length === 1 ? matchingGroups[0] : null);
                                if (chosen) chooseGroup(chosen);
                            }}
                            placeholder="Search group..."
                            aria-label="Search group"
                            aria-expanded={showGroups}
                            aria-controls="stocks-group-list"
                            autoComplete="off"
                        />
                        {showGroups && (
                            <ul id="stocks-group-list" className="stocks-group-menu" role="listbox">
                                {matchingGroups.length > 0 ? (
                                    matchingGroups.map((group) => (
                                        <li key={group}>
                                            <button
                                                type="button"
                                                role="option"
                                                onMouseDown={(event) => event.preventDefault()}
                                                onClick={() => chooseGroup(group)}
                                            >
                                                {group}
                                            </button>
                                        </li>
                                    ))
                                ) : (
                                    <li className="stocks-group-empty">No groups found</li>
                                )}
                            </ul>
                        )}
                    </label>
                    <span className="stocks-year">{formatFinancialYear(yearId)}</span>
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
                            <h5>{shopName || "Stocks"}</h5>
                            <p>
                                {rows.length
                                    ? `${rows.length} ${rows.length === 1 ? "product" : "products"} · ${withStock} with stock`
                                    : "No products for this year"}
                                {(search.trim() || groupSearch.trim()) && rows.length > 0
                                    ? ` · ${visibleRows.length} shown`
                                    : ""}
                            </p>
                        </div>
                        <div className="sales-summary-total">
                            <span>Products</span>
                            <strong>{rows.length}</strong>
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="sales-loading">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading stocks...</p>
                    </div>
                )}

                {!loading && error && (
                    <Alert variant={rows.length ? "light" : "danger"} className="sales-alert">
                        {error}
                    </Alert>
                )}

                {!loading && rows.length > 0 && visibleRows.length === 0 && (
                    <Alert variant="light" className="sales-alert">
                        No products match your search.
                    </Alert>
                )}

                {!loading && visibleRows.length > 0 && (
                    <div className="sales-list">
                        {pageRows.map((row) => {
                            const stock = stockValue(row);
                            const detail = [row.PRDCODE, row.GROUP].filter(Boolean).join(" · ");
                            return (
                                <article
                                    className="sales-bill"
                                    key={row.PRDID ?? `${row.PRDCODE}-${row.PRDNAME}`}
                                >
                                    <div>
                                        <strong>{row.PRDNAME || "—"}</strong>
                                        <span>{detail || "—"}</span>
                                    </div>
                                    <div className="sales-bill-side">
                                        <strong className={stock < 0 ? "is-short" : ""}>
                                            {formatNumber(row.STOCK)}
                                        </strong>
                                        <span>MRP ₹ {formatNumber(row.MRP)}</span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                {!loading && pageCount > 1 && (
                    <nav className="stocks-pager" aria-label="Stock pages">
                        <p>
                            {pageStart + 1}–{pageStart + pageRows.length} of {visibleRows.length}
                        </p>
                        <div className="stocks-pager-controls">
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
                        <h2>Stocks</h2>
                        <strong>{shopName || "Branch"}</strong>
                    </div>
                    <div className="sales-print-total">
                        <span>Products</span>
                        <strong>{visibleRows.length}</strong>
                    </div>
                </header>
                <div className="sales-print-meta">
                    <div>
                        <span>Year</span>
                        <strong>{formatFinancialYear(yearId)}</strong>
                    </div>
                    <div>
                        <span>Shop</span>
                        <strong>{shopId ?? "—"}</strong>
                    </div>
                    <div>
                        <span>Shown</span>
                        <strong>{visibleRows.length}</strong>
                    </div>
                </div>
                <table>
                    <colgroup>
                        <col className="stocks-print-no" />
                        <col className="stocks-print-code" />
                        <col className="stocks-print-product" />
                        <col className="stocks-print-group" />
                        <col className="stocks-print-stock" />
                        <col className="stocks-print-mrp" />
                    </colgroup>
                    <thead>
                        <tr>
                            <th>No.</th>
                            <th>Code</th>
                            <th>Product</th>
                            <th>Group</th>
                            <th>Stock</th>
                            <th>MRP</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleRows.map((row, index) => (
                            <tr key={`print-${row.PRDID ?? index}`}>
                                <td>{index + 1}</td>
                                <td>{row.PRDCODE || "—"}</td>
                                <td>{row.PRDNAME || "—"}</td>
                                <td>{row.GROUP || "—"}</td>
                                <td>{formatNumber(row.STOCK)}</td>
                                <td>₹ {formatNumber(row.MRP)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
        </div>
    );
}

export default StocksReport;
