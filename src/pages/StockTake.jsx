import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Container } from "react-bootstrap";
import {
    ArrowLeft,
    CalendarDays,
    Copy,
    Plus,
    RefreshCw,
    RotateCcw,
    Save,
    Search,
    Trash2,
    X
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import ReportDatePicker from "../components/ReportDatePicker";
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

// Demonstration catalogue only. Remove when product search is connected to the API.
const DEMO_PRODUCTS = [
    { code: "PRD-1001", name: "Choco Fudge Cake", unit: "NOS", closing: "12", group: "Cakes" },
    { code: "PRD-1002", name: "Vanilla Muffin", unit: "NOS", closing: "30", group: "Bakery" },
    { code: "PRD-1003", name: "Butter Croissant", unit: "NOS", closing: "18", group: "Bakery" },
    { code: "PRD-1004", name: "Red Velvet Slice", unit: "NOS", closing: "8", group: "Cakes" },
    { code: "PRD-1005", name: "Chicken Puff", unit: "NOS", closing: "22", group: "Snacks" },
    { code: "PRD-1006", name: "Black Forest Cake", unit: "KG", closing: "4", group: "Cakes" },
    { code: "PRD-1008", name: "Chocolate Brownie", unit: "NOS", closing: "6", group: "Cakes" },
    { code: "PRD-1009", name: "Blueberry Muffin", unit: "NOS", closing: "9", group: "Bakery" },
    { code: "PRD-1010", name: "Garlic Bread", unit: "NOS", closing: "14", group: "Bakery" },
    { code: "PRD-1011", name: "Pineapple Pastry", unit: "NOS", closing: "3", group: "Cakes" },
    { code: "PRD-1012", name: "Veg Puff", unit: "NOS", closing: "25", group: "Snacks" },
    { code: "PRD-1013", name: "Samosa", unit: "NOS", closing: "40", group: "Snacks" },
    { code: "PRD-1014", name: "Donut", unit: "NOS", closing: "11", group: "Bakery" },
    { code: "PRD-1015", name: "Strawberry Cake", unit: "KG", closing: "2", group: "Cakes" },
    { code: "PRD-1016", name: "Cheese Sandwich", unit: "NOS", closing: "7", group: "Snacks" },
    { code: "PRD-1017", name: "Almond Cookie", unit: "NOS", closing: "50", group: "Bakery" },
    { code: "PRD-1018", name: "Fruit Cake", unit: "NOS", closing: "5", group: "Cakes" },
    { code: "PRD-1019", name: "Masala Peanuts", unit: "NOS", closing: "36", group: "Snacks" },
    { code: "PRD-1020", name: "Cream Roll", unit: "NOS", closing: "15", group: "Bakery" },
    { code: "PRD-1021", name: "Truffle Cake", unit: "NOS", closing: "1", group: "Cakes" },
    { code: "PRD-1022", name: "Banana Chips", unit: "NOS", closing: "28", group: "Snacks" },
    { code: "PRD-1023", name: "Mango Drink", unit: "LTR", closing: "20", group: "Beverages" },
    { code: "PRD-1024", name: "Fresh Milk", unit: "LTR", closing: "24", group: "Dairy" },
    { code: "PRD-1025", name: "Vanilla Scoop", unit: "NOS", closing: "13", group: "Ice Cream" },
    { code: "PRD-1026", name: "White Bread", unit: "NOS", closing: "17", group: "Breads" },
    { code: "PRD-1027", name: "Butter Cookies", unit: "NOS", closing: "32", group: "Cookies" },
    { code: "PRD-1028", name: "Milk Chocolate", unit: "NOS", closing: "19", group: "Chocolates" },
    { code: "PRD-1029", name: "Gulab Jamun", unit: "NOS", closing: "45", group: "Sweets" },
    { code: "PRD-1030", name: "Namkeen Mixture", unit: "NOS", closing: "27", group: "Savouries" },
    { code: "PRD-1031", name: "Orange Juice", unit: "LTR", closing: "10", group: "Juices" },
    { code: "PRD-1032", name: "Frozen Paratha", unit: "NOS", closing: "21", group: "Frozen" },
    { code: "PRD-1033", name: "Cashew Nuts", unit: "KG", closing: "8", group: "Dry Fruits" },
    { code: "PRD-1034", name: "Garam Masala", unit: "KG", closing: "6", group: "Spices" },
    { code: "PRD-1035", name: "Basmati Rice", unit: "KG", closing: "35", group: "Rice" },
    { code: "PRD-1036", name: "Sunflower Oil", unit: "LTR", closing: "12", group: "Oils" },
    { code: "PRD-1037", name: "Assam Tea", unit: "NOS", closing: "16", group: "Tea" }
];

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

function StockTake() {
    const navigate = useNavigate();
    const isPhone = usePhoneLayout();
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
    const nameSearchRef = useRef(null);
    const actualRefs = useRef({});
    const pendingActualFocus = useRef(null);

    const itemCount = useMemo(
        () => lines.filter((line) => line.code.trim() || line.name.trim()).length,
        [lines]
    );

    const groupNeedle = groupSearch.trim().toLowerCase();
    const allGroups = [...new Set(DEMO_PRODUCTS.map((product) => product.group))];
    const matchingGroups = groupNeedle
        ? allGroups.filter((group) => group.toLowerCase().includes(groupNeedle))
        : allGroups;
    const catalogue = groupNeedle
        ? DEMO_PRODUCTS.filter((product) => product.group.toLowerCase().includes(groupNeedle))
        : DEMO_PRODUCTS;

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
            setLines((current) => current.map((line) => {
                if (line.id === duplicate.id) {
                    return { ...line, actual: String(toNumber(line.actual) + 1) };
                }
                if (line.id === lineId) {
                    return {
                        ...line,
                        codeSearch: line.code,
                        nameSearch: line.name,
                        showCodeResults: false,
                        showNameResults: false
                    };
                }
                return line;
            }));
            Swal.fire({
                icon: "info",
                title: "Product already added",
                text: `${product.name} is already added. Quantity increased by 1.`,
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
                        unit: product.unit,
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
        const exact = catalogue.find((product) => product[field].toLowerCase() === needle);
        if (exact) return exact;
        const matches = catalogue.filter((product) => product[field].toLowerCase().includes(needle));
        return matches.length === 1 ? matches[0] : null;
    };

    const confirmSearch = (lineId, field, value) => {
        const product = matchProduct(field, value);
        if (!product) return;
        if (selectProduct(lineId, product)) pendingActualFocus.current = lineId;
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

    if (isPhone) {
        return <StockTakeMobile />;
    }

    return (
        <div className="take-page">
            <Container fluid className="take-wrap">
                <header className="take-heading">
                    <button
                        type="button"
                        className="take-back"
                        onClick={() => navigate("/")}
                        aria-label="Back to dashboard"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="take-kicker">Transaction</p>
                        <h1>Stock Take</h1>
                        <p>Record physical stock count and adjust inventory levels</p>
                    </div>
                </header>

                <section className={`take-card take-master${showGroupResults ? " is-searching" : ""}`}>
                    <h2>Transaction Details (Master Info)</h2>
                    <div className="take-fields">
                        <label>
                            <span>Trans Number</span>
                            <span className="take-field">
                                <input value={transNo} onChange={(event) => setTransNo(event.target.value)} />
                                <button type="button" aria-label="Copy transaction number" onClick={copyNumber}>
                                    <Copy size={15} />
                                </button>
                            </span>
                        </label>
                        <label>
                            <span>Trans Date</span>
                            <span className="take-field take-date">
                                <ReportDatePicker
                                    dialogTitle="Trans Date"
                                    selected={transDate ? new Date(`${transDate}T00:00:00`) : null}
                                    onConfirm={(date) => setTransDate(toIsoDate(date))}
                                    placeholderText="Select date"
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
                                                No groups found
                                            </li>
                                        )}
                                    </ul>
                                )}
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
                    </div>
                </section>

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
                        <span className="take-count">{itemCount} {itemCount === 1 ? "item" : "items"}</span>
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
                                    const filteredCodes = catalogue.filter((product) => (
                                        product.code.toLowerCase().includes(codeQuery)
                                    ));
                                    const nameQueryText = line.nameSearch.trim().toLowerCase();
                                    const filteredNames = catalogue.filter((product) => (
                                        product.name.toLowerCase().includes(nameQueryText)
                                    ));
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
                                                                filteredCodes.map((product) => (
                                                                    <li
                                                                        key={product.code}
                                                                        className="list-group-item list-group-item-action"
                                                                        onClick={() => selectProduct(line.id, product)}
                                                                    >
                                                                        {product.code}
                                                                        <span>{product.name}</span>
                                                                    </li>
                                                                ))
                                                            ) : (
                                                                <li className="list-group-item text-muted">
                                                                    No products found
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
                                                                filteredNames.map((product) => (
                                                                    <li
                                                                        key={product.code}
                                                                        className="list-group-item list-group-item-action"
                                                                        onClick={() => selectProduct(line.id, product)}
                                                                    >
                                                                        {product.name}
                                                                        <span>{product.code}</span>
                                                                    </li>
                                                                ))
                                                            ) : (
                                                                <li className="list-group-item text-muted">
                                                                    No products found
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
                    <button type="button" className="take-quiet" onClick={() => navigate("/")}>
                        <X size={16} />
                        Close
                    </button>
                </div>
                {notice && <p className="take-notice">{notice}</p>}
            </Container>
        </div>
    );
}

export default StockTake;
