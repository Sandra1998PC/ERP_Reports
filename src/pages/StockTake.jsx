import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppShellContext } from "../components/AppShell";
import { Container, Spinner } from "react-bootstrap";
import {
    ArrowLeft,
    CalendarDays,
    Copy,
    Plus,
    RefreshCw,
    SquarePen,
    RotateCcw,
    Save,
    Search,
    Trash2,
    X
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import BranchModal from "../components/BranchModal";
import ReportDatePicker from "../components/ReportDatePicker";
import { getProductListAPI } from "../services/allAPIs";
import StockTakeMobile from "./StockTakeMobile";
import "./StockTake.css";

const usePhoneLayout = () => {
    const query = "(max-width: 768px)";
    const [isPhone, setIsPhone] = useState(() => window.matchMedia(query).matches);

    useEffect(() => {
        const media = window.matchMedia(query);
        const onChange = () => setIsPhone(media.matches);
        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, []);

    return isPhone;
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

const SEARCH_LIMIT = 30;

const getFinancialYearId = (date = new Date()) => {
    const year = date.getFullYear();
    return String(date.getMonth() >= 3 ? year : year - 1);
};

const readRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

const mapProduct = (row) => ({
    id: row.PRDID,
    code: String(row.PRDCODE ?? "").trim(),
    name: String(row.PRDNAME ?? "").trim(),
    barcode: String(row.BARCODE ?? "").trim(),
    group: String(row.GROUP ?? "").trim(),
    closing: row.STOCK == null ? "" : String(row.STOCK),
    mrp: Number(row.MRP) || 0,
    srate: Number(row.SRATE) || 0
});

const matchesField = (product, field, needle) => {
    if (field === "code") {
        return product.code.toLowerCase().includes(needle)
            || product.barcode.toLowerCase().includes(needle);
    }
    return product.name.toLowerCase().includes(needle);
};

const blankLine = (id) => ({
    id,
    code: "",
    codeSearch: "",
    showCodeResults: false,
    name: "",
    nameSearch: "",
    showNameResults: false,
    unit: "NOS",
    closing: "",
    actual: ""
});

const toNumber = (value) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? amount : 0;
};

const formatQty = (value) => {
    return toNumber(value).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};

const BRANCH_STORAGE_KEY = "stockTakeBranch";

const readStoredBranch = () => {
    try {
        const stored = JSON.parse(localStorage.getItem(BRANCH_STORAGE_KEY) || "null");
        if (!stored || stored.SHOPID == null || stored.SHOPID === "" || !stored.dbCode) return null;
        return stored;
    } catch {
        return null;
    }
};

function StockTake() {
    const navigate = useNavigate();
    const location = useLocation();
    const { databaseCode } = useContext(AppShellContext);
    const isPhone = usePhoneLayout();
    const dbCode = location.state?.dbCode || databaseCode;
    const storedBranch = readStoredBranch();
    const initialBranch = storedBranch?.dbCode === dbCode ? storedBranch : null;
    const [branch, setBranch] = useState(initialBranch);
    const [askBranch, setAskBranch] = useState(() => Boolean(dbCode) && !initialBranch);
    const shopName = branch?.SHOPNAME || "";
    const shopId = branch?.SHOPID;
    const [transNo, setTransNo] = useState("");
    const [transDate, setTransDate] = useState(getToday);
    const [stockType, setStockType] = useState("Running Stock");
    const [groupSearch, setGroupSearch] = useState("");
    const [showGroupResults, setShowGroupResults] = useState(false);
    const [description, setDescription] = useState("");
    const [notice, setNotice] = useState("");
    const [lines, setLines] = useState([blankLine(1)]);
    const [nextId, setNextId] = useState(2);
    const [nameQuery, setNameQuery] = useState("");
    const [products, setProducts] = useState([]);
    const [productsLoading, setProductsLoading] = useState(
        () => Boolean(initialBranch) && Boolean(dbCode)
    );
    const [productsReady, setProductsReady] = useState(false);
    const [productRequest, setProductRequest] = useState(0);
    const [productsError, setProductsError] = useState("");
    const nameSearchRef = useRef(null);
    const actualRefs = useRef({});
    const pendingActualFocus = useRef(null);

    const itemCount = useMemo(
        () => lines.filter((line) => line.code.trim() || line.name.trim()).length,
        [lines]
    );

    useEffect(() => {
        if (!dbCode) {
            setAskBranch(false);
            return;
        }
        const stored = readStoredBranch();
        if (stored?.dbCode === dbCode) {
            setBranch(stored);
            setAskBranch(false);
            return;
        }
        setBranch(null);
        setProducts([]);
        setProductsReady(false);
        setProductsLoading(false);
        setAskBranch(true);
    }, [dbCode]);

    const chooseBranch = (shop) => {
        const saved = {
            dbCode,
            SHOPID: shop.SHOPID,
            SHOPCODE: shop.SHOPCODE,
            SHOPNAME: shop.SHOPNAME,
            SHOPALIAS: shop.SHOPALIAS
        };
        localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(saved));
        const changed = String(saved.SHOPID) !== String(shopId ?? "");
        setAskBranch(false);
        setBranch(saved);
        setProducts([]);
        setProductsError("");
        setProductsReady(false);
        setProductsLoading(true);
        setProductRequest((current) => current + 1);
        if (!changed) return;
        setLines([blankLine(1)]);
        setNextId(2);
        setGroupSearch("");
        setShowGroupResults(false);
        setNameQuery("");
        setNotice("");
    };

    useEffect(() => {
        if (shopId == null || shopId === "" || !dbCode) return undefined;
        let ignore = false;
        const loadProducts = async () => {
            setProductsLoading(true);
            setProductsReady(false);
            setProductsError("");
            try {
                const parsed = transDate ? new Date(`${transDate}T00:00:00`) : new Date();
                const yearDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
                const response = await getProductListAPI(dbCode, {
                    MODE: "SAPRDNew",
                    SHOPID: String(shopId),
                    YEARID: getFinancialYearId(yearDate)
                });
                if (ignore) return;
                if (!response) throw new Error("No response");
                setProducts(
                    readRows(response)
                        .map(mapProduct)
                        .filter((product) => product.code || product.name)
                );
                setProductsReady(true);
            } catch {
                if (ignore) return;
                setProducts([]);
                setProductsReady(false);
                setProductsError("Could not load products.");
            } finally {
                if (!ignore) setProductsLoading(false);
            }
        };
        loadProducts();
        return () => {
            ignore = true;
        };
    }, [dbCode, productRequest, shopId, transDate]);

    const groupNeedle = groupSearch.trim().toLowerCase();
    const allGroups = [...new Set(products.map((product) => product.group).filter(Boolean))]
        .sort((left, right) => left.localeCompare(right));
    const matchingGroups = groupNeedle
        ? allGroups.filter((group) => group.toLowerCase().includes(groupNeedle))
        : allGroups;
    const catalogue = groupNeedle
        ? products.filter((product) => product.group.toLowerCase().includes(groupNeedle))
        : products;

    const nameSearch = nameQuery.trim().toLowerCase();
    const visibleLines = nameSearch
        ? lines.filter((line) => line.name.toLowerCase().includes(nameSearch))
        : lines;

    const updateLine = (id, field, value) => {
        setLines((current) => current.map((line) => (
            line.id === id ? { ...line, [field]: value } : line
        )));
    };

    const addLine = () => {
        const id = nextId;
        setNextId(id + 1);
        setLines((current) => [...current, blankLine(id)]);
    };

    const copyNumber = async () => {
        try {
            await navigator.clipboard.writeText(transNo);
            setNotice("Transaction number copied.");
        } catch {
            setNotice("Could not copy the transaction number.");
        }
    };

    const refreshSheet = () => {
        setTransNo("");
        setTransDate(getToday());
        setStockType("Running Stock");
        setGroupSearch("");
        setShowGroupResults(false);
        setDescription("");
        setLines([blankLine(1)]);
        setNextId(2);
        setNameQuery("");
        setNotice("Entry reset.");
    };

    const clearProduct = (line, searchField, value) => ({
        ...line,
        code: "",
        name: "",
        unit: "NOS",
        closing: "",
        actual: "",
        codeSearch: searchField === "code" ? value : "",
        nameSearch: searchField === "name" ? value : "",
        showCodeResults: searchField === "code",
        showNameResults: searchField === "name"
    });

    const changeCodeSearch = (lineId, value) => {
        setLines((current) => current.map((line) => (
            line.id === lineId ? clearProduct(line, "code", value) : line
        )));
    };

    const changeNameSearch = (lineId, value) => {
        setLines((current) => current.map((line) => (
            line.id === lineId ? clearProduct(line, "name", value) : line
        )));
    };

    const showCodeList = (lineId) => {
        setLines((current) => current.map((line) => (
            line.id === lineId
                ? { ...line, showCodeResults: true, showNameResults: false }
                : line
        )));
    };

    const showNameList = (lineId) => {
        setLines((current) => current.map((line) => (
            line.id === lineId
                ? { ...line, showNameResults: true, showCodeResults: false }
                : line
        )));
    };

    const selectProduct = (lineId, product) => {
        const duplicate = lines.find((line) => (
            line.id !== lineId &&
            line.code.trim().toLowerCase() === product.code.toLowerCase()
        ));

        if (duplicate) {
            setLines((current) => current.map((line) => (
                line.id === lineId
                    ? {
                        ...line,
                        codeSearch: line.code,
                        nameSearch: line.name,
                        showCodeResults: false,
                        showNameResults: false
                    }
                    : line
            )));
            Swal.fire({
                icon: "info",
                title: "Product already added",
                text: `${product.name} is already added.`,
                confirmButtonText: "OK",
                confirmButtonColor: "#6d28d9"
            });
            return false;
        }

        const needsLine = !lines.some((line) => (
            line.id !== lineId && !line.code.trim() && !line.name.trim()
        ));
        setLines((current) => {
            const next = current.map((line) => (
                line.id === lineId
                    ? {
                        ...line,
                        code: product.code,
                        codeSearch: product.code,
                        name: product.name,
                        nameSearch: product.name,
                        unit: product.unit || line.unit,
                        closing: product.closing,
                        actual: line.code.trim().toLowerCase() === product.code.toLowerCase()
                            ? line.actual
                            : "1",
                        showCodeResults: false,
                        showNameResults: false
                    }
                    : line
            ));
            if (!needsLine) return next;
            return [...next, blankLine(nextId)];
        });
        if (needsLine) setNextId(nextId + 1);
        return true;
    };

    const matchProduct = (field, value) => {
        const needle = value.trim().toLowerCase();
        if (!needle) return null;
        const exact = catalogue.find((product) => (
            field === "code"
                ? product.code.toLowerCase() === needle || product.barcode.toLowerCase() === needle
                : product.name.toLowerCase() === needle
        ));
        if (exact) return exact;
        const matches = catalogue.filter((product) => matchesField(product, field, needle));
        return matches.length === 1 ? matches[0] : null;
    };

    const chooseProduct = (lineId, product) => {
        if (selectProduct(lineId, product)) pendingActualFocus.current = lineId;
    };

    const confirmSearch = (lineId, field, value) => {
        const product = matchProduct(field, value);
        if (!product) return;
        chooseProduct(lineId, product);
    };

    const chooseGroup = (group) => {
        setGroupSearch(group);
        setShowGroupResults(false);
    };

    const confirmGroup = () => {
        if (!groupNeedle) return;
        const exact = matchingGroups.filter((group) => group.toLowerCase() === groupNeedle);
        const group = exact.length === 1 ? exact[0] : (matchingGroups.length === 1 ? matchingGroups[0] : null);
        if (group) chooseGroup(group);
    };

    useEffect(() => {
        const lineId = pendingActualFocus.current;
        if (lineId == null) return;
        pendingActualFocus.current = null;
        const input = actualRefs.current[lineId];
        if (!input) return;
        input.focus();
        input.select();
    }, [lines]);

    const removeLine = async (line) => {
        const label = line.name.trim() || line.code.trim() || "this item";
        const result = await Swal.fire({
            title: "Remove item?",
            text: `Remove ${label} from this stock take?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Remove",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#e11d48",
            cancelButtonColor: "#64748b",
            focusCancel: true
        });

        if (!result.isConfirmed) return;

        setLines((current) => {
            const remaining = current.filter((item) => item.id !== line.id);
            if (remaining.length > 0) return remaining;
            return [blankLine(line.id)];
        });
        setNotice("");
    };

    const goBack = () => {
        navigate("/", { state: { dbCode } });
    };

    const branchModal = (
        <BranchModal
            show={askBranch}
            dbCode={dbCode}
            dismissible={Boolean(branch)}
            onClose={() => setAskBranch(false)}
            onSelect={chooseBranch}
        />
    );

    if (isPhone) {
        return (
            <>
                {branchModal}
                <StockTakeMobile
                    shopName={shopName}
                    onBack={goBack}
                    products={products}
                    productsLoading={productsLoading}
                    productsError={productsError}
                    catalogReady={Boolean(branch)}
                    shopId={shopId}
                    onUpdateBranch={() => setAskBranch(true)}
                />
            </>
        );
    }

    return (
        <div className="take-page">
            {branchModal}
            <Container fluid className="take-wrap">
                <header className="take-heading">
                    <button
                        type="button"
                        className="take-back"
                        onClick={goBack}
                        aria-label="Back to home"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="take-kicker">Transaction</p>
                        <h1>Stock Take</h1>
                        <p>{shopName || "Record physical stock count and adjust inventory levels"}</p>
                    </div>
                    {branch && (
                        <button type="button" className="take-update" onClick={() => setAskBranch(true)}>
                            <SquarePen size={18} />
                            Update branch info
                        </button>
                    )}
                </header>

                <section className={`take-card take-master${showGroupResults ? " is-searching" : ""}`}>
                    <h2>Transaction Details (Master Info)</h2>
                    <div className="take-fields">
                        {/* <label>
                            <span>Trans Number</span>
                            <span className="take-field">
                                <input value={transNo} onChange={(event) => setTransNo(event.target.value)} />
                                <button type="button" aria-label="Copy transaction number" onClick={copyNumber}>
                                    <Copy size={15} />
                                </button>
                            </span>
                        </label> */}
                        <label>
                            <span>Trans Date</span>
                            <span className="take-field take-date">
                                <ReportDatePicker
                                    dialogTitle="Trans Date"
                                    selected={transDate ? new Date(`${transDate}T00:00:00`) : null}
                                    onConfirm={(date) => setTransDate(toIsoDate(date))}
                                    placeholderText="Select date"
                                    disabled
                                />
                                <CalendarDays size={16} />
                            </span>
                        </label>
                        <label>
                            <span>Stock Type</span>
                            <span className="take-field take-select">
                                <RefreshCw size={15} />
                                <select value={stockType} onChange={(event) => setStockType(event.target.value)}>
                                    <option>Running Stock</option>
                                    <option>Opening Stock</option>
                                </select>
                            </span>
                        </label>
                        <label className="take-group-search">
                            <span>Group</span>
                            <span className="take-field">
                                <input
                                    value={groupSearch}
                                    placeholder="Search group..."
                                    aria-label="Search group"
                                    onChange={(event) => {
                                        setGroupSearch(event.target.value);
                                        setShowGroupResults(true);
                                    }}
                                    onFocus={() => setShowGroupResults(true)}
                                    onBlur={() => setShowGroupResults(false)}
                                    onKeyDown={(event) => {
                                        if (event.key !== "Enter") return;
                                        event.preventDefault();
                                        confirmGroup();
                                    }}
                                />
                                {showGroupResults && (
                                    <ul className="list-group position-absolute w-100 product-dropdown z-3">
                                        {matchingGroups.length > 0 ? (
                                            matchingGroups.map((group) => (
                                                <li
                                                    key={group}
                                                    className="list-group-item list-group-item-action"
                                                    onMouseDown={(event) => event.preventDefault()}
                                                    onClick={() => chooseGroup(group)}
                                                >
                                                    {group}
                                                </li>
                                            ))
                                        ) : (
                                            <li className="list-group-item text-muted">
                                                {productsLoading ? "Loading groups..." : "No groups found"}
                                            </li>
                                        )}
                                    </ul>
                                )}
                            </span>
                        </label>
                        <label>
                            <span>Shop</span>
                            <span className="take-field">
                                <input
                                    value={shopName}
                                    disabled
                                    aria-label="Selected shop"
                                />
                            </span>
                        </label>
                        <label className="take-note">
                            <span>Description</span>
                            <span className="take-field">
                                <textarea
                                    value={description}
                                    onChange={(event) => setDescription(event.target.value)}
                                    placeholder="Transaction note"
                                    rows={2}
                                />
                            </span>
                        </label>
                        <div className="take-actions">
                            <button
                                type="button"
                                className="take-save"
                                onClick={() => setNotice("Stock take kept for this session.")}
                            >
                                <Save size={16} />
                                Save
                            </button>
                            <button type="button" className="take-quiet take-reset" onClick={refreshSheet}>
                                <RotateCcw size={16} />
                                Reset
                            </button>
                            <button type="button" className="take-quiet" onClick={goBack}>
                                <X size={16} />
                                Close
                            </button>
                        </div>
                    </div>
                    {notice && <p className="take-notice">{notice}</p>}
                </section>

                {productsLoading && (
                    <div className="take-loading" role="status">
                        <Spinner animation="border" />
                        <p>Loading products...</p>
                    </div>
                )}
                {!productsLoading && productsError && <p className="take-notice">{productsError}</p>}
                {productsReady && !productsLoading && (
                <section className="take-card">
                    <div className="take-sheet-head">
                        <h2>Line Items</h2>
                        <label className="take-line-search">
                            <span className="take-field">
                                <input
                                    ref={nameSearchRef}
                                    value={nameQuery}
                                    onChange={(event) => setNameQuery(event.target.value)}
                                    placeholder="Search product name"
                                    aria-label="Search product name"
                                />
                                <button
                                    type="button"
                                    aria-label="Search product name"
                                    onClick={() => nameSearchRef.current?.focus()}
                                >
                                    <Search size={15} />
                                </button>
                            </span>
                        </label>
                        <span className="take-count">
                            {itemCount} {itemCount === 1 ? "item" : "items"}
                        </span>
                    </div>
                    <div className="take-sheet-scroll">
                        <table>
                            <thead>
                                <tr>
                                    <th>SL No.</th>
                                    <th>Product Code</th>
                                    <th>Product Name</th>
                                    <th>Unit</th>
                                    <th>Closing Stock</th>
                                    <th>Actual Stock</th>
                                    <th>Balance</th>
                                    <th className="take-remove-col" />
                                </tr>
                            </thead>
                            <tbody>
                                {visibleLines.length === 0 && (
                                    <tr>
                                        <td className="take-empty" colSpan={8}>
                                            No items match this product name.
                                        </td>
                                    </tr>
                                )}
                                {visibleLines.map((line) => {
                                    const index = lines.findIndex((item) => item.id === line.id);
                                    const balance = toNumber(line.actual) - toNumber(line.closing);
                                    const hasAmounts = line.closing !== "" || line.actual !== "";
                                    const codeQuery = line.codeSearch.trim().toLowerCase();
                                    const filteredCodes = codeQuery
                                        ? catalogue.filter((product) => matchesField(product, "code", codeQuery))
                                        : [];
                                    const nameQueryText = line.nameSearch.trim().toLowerCase();
                                    const filteredNames = nameQueryText
                                        ? catalogue.filter((product) => matchesField(product, "name", nameQueryText))
                                        : [];
                                    const searchStatus = productsLoading
                                        ? "Loading products..."
                                        : productsError || "No products found";
                                    return (
                                        <tr key={line.id}>
                                            <td className="take-sl">{index + 1}</td>
                                            <td>
                                                <div className="position-relative">
                                                    <input
                                                        type="text"
                                                        className="form-control"
                                                        placeholder="Search Code..."
                                                        aria-label={`Product code ${index + 1}`}
                                                        value={line.codeSearch}
                                                        onChange={(event) => changeCodeSearch(line.id, event.target.value)}
                                                        onFocus={() => showCodeList(line.id)}
                                                        onKeyDown={(event) => {
                                                            if (event.key !== "Enter") return;
                                                            event.preventDefault();
                                                            confirmSearch(line.id, "code", event.currentTarget.value);
                                                        }}
                                                    />
                                                    {line.showCodeResults && line.codeSearch.trim() !== "" && (
                                                        <ul className="list-group position-absolute w-100 product-dropdown z-3">
                                                            {filteredCodes.length > 0 ? (
                                                                filteredCodes.slice(0, SEARCH_LIMIT).map((product) => (
                                                                    <li
                                                                        key={product.id ?? product.code}
                                                                        className="list-group-item list-group-item-action"
                                                                        onMouseDown={(event) => event.preventDefault()}
                                                                        onClick={() => chooseProduct(line.id, product)}
                                                                    >
                                                                        {product.code}
                                                                        <span>{product.name}</span>
                                                                    </li>
                                                                ))
                                                            ) : (
                                                                <li className="list-group-item text-muted">
                                                                    {searchStatus}
                                                                </li>
                                                            )}
                                                            {filteredCodes.length > SEARCH_LIMIT && (
                                                                <li className="list-group-item text-muted">
                                                                    Showing first {SEARCH_LIMIT} matches
                                                                </li>
                                                            )}
                                                        </ul>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="position-relative">
                                                    <input
                                                        type="text"
                                                        className="form-control"
                                                        placeholder="Search Product..."
                                                        aria-label={`Product name ${index + 1}`}
                                                        value={line.nameSearch}
                                                        onChange={(event) => changeNameSearch(line.id, event.target.value)}
                                                        onFocus={() => showNameList(line.id)}
                                                        onKeyDown={(event) => {
                                                            if (event.key !== "Enter") return;
                                                            event.preventDefault();
                                                            confirmSearch(line.id, "name", event.currentTarget.value);
                                                        }}
                                                    />
                                                    {line.showNameResults && line.nameSearch.trim() !== "" && (
                                                        <ul className="list-group position-absolute w-100 product-dropdown z-3">
                                                            {filteredNames.length > 0 ? (
                                                                filteredNames.slice(0, SEARCH_LIMIT).map((product) => (
                                                                    <li
                                                                        key={product.id ?? product.code}
                                                                        className="list-group-item list-group-item-action"
                                                                        onMouseDown={(event) => event.preventDefault()}
                                                                        onClick={() => chooseProduct(line.id, product)}
                                                                    >
                                                                        {product.name}
                                                                        <span>{product.code}</span>
                                                                    </li>
                                                                ))
                                                            ) : (
                                                                <li className="list-group-item text-muted">
                                                                    {searchStatus}
                                                                </li>
                                                            )}
                                                            {filteredNames.length > SEARCH_LIMIT && (
                                                                <li className="list-group-item text-muted">
                                                                    Showing first {SEARCH_LIMIT} matches
                                                                </li>
                                                            )}
                                                        </ul>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="take-unit">
                                                <input
                                                    aria-label={`Unit ${index + 1}`}
                                                    value={line.unit}
                                                    onChange={(event) => updateLine(line.id, "unit", event.target.value)}
                                                />
                                            </td>
                                            <td className="take-closing">
                                                {line.closing !== "" ? formatQty(line.closing) : ""}
                                            </td>
                                            <td>
                                                <input
                                                    className="take-num"
                                                    aria-label={`Actual stock ${index + 1}`}
                                                    inputMode="decimal"
                                                    ref={(node) => {
                                                        if (node) actualRefs.current[line.id] = node;
                                                        else delete actualRefs.current[line.id];
                                                    }}
                                                    value={line.actual}
                                                    onChange={(event) => updateLine(line.id, "actual", event.target.value)}
                                                />
                                            </td>
                                            <td className={`take-balance ${balance < 0 ? "is-short" : ""} ${!hasAmounts ? "is-empty" : ""}`}>
                                                {hasAmounts ? formatQty(balance) : ""}
                                            </td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="take-remove"
                                                    aria-label={`Remove item ${index + 1}`}
                                                    onClick={() => removeLine(line)}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <button type="button" className="take-add" onClick={addLine}>
                        <Plus size={16} />
                        Add Line
                    </button>
                </section>
                )}

            </Container>
        </div>
    );
}

export default StockTake;
