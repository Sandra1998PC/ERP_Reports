import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Container } from "react-bootstrap";
import {
    ArrowLeft,
    CalendarDays,
    Copy,
    Plus,
    RefreshCw,
    Save,
    Search,
    Trash2,
    X
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import ReportDatePicker from "../components/ReportDatePicker";
import "./StockTake.css";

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

const blankLine = (id) => ({
    id,
    code: "",
    name: "",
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
    const [transNo, setTransNo] = useState("");
    const [transDate, setTransDate] = useState(getToday);
    const [stockType, setStockType] = useState("Running Stock");
    const [description, setDescription] = useState("");
    const [notice, setNotice] = useState("");
    const [lines, setLines] = useState([blankLine(1)]);
    const [nextId, setNextId] = useState(2);
    const [nameQuery, setNameQuery] = useState("");
    const nameSearchRef = useRef(null);

    const itemCount = useMemo(
        () => lines.filter((line) => line.code.trim() || line.name.trim()).length,
        [lines]
    );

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
        setDescription("");
        setLines([blankLine(1)]);
        setNextId(2);
        setNameQuery("");
        setNotice("Entry cleared.");
    };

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

                <section className="take-card">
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
                                </select>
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
                                    return (
                                        <tr key={line.id}>
                                            <td className="take-sl">{index + 1}</td>
                                            <td>
                                                <span className="take-code">
                                                    <input
                                                        aria-label={`Product code ${index + 1}`}
                                                        value={line.code}
                                                        onChange={(event) => updateLine(line.id, "code", event.target.value)}
                                                    />
                                                    <Search size={14} />
                                                </span>
                                            </td>
                                            <td>
                                                <span className="take-name">
                                                    <input
                                                        aria-label={`Product name ${index + 1}`}
                                                        value={line.name}
                                                        onChange={(event) => updateLine(line.id, "name", event.target.value)}
                                                    />
                                                    <Search size={14} />
                                                </span>
                                            </td>
                                            <td className="take-unit">
                                                <input
                                                    aria-label={`Unit ${index + 1}`}
                                                    value={line.unit}
                                                    onChange={(event) => updateLine(line.id, "unit", event.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    className="take-num"
                                                    aria-label={`Closing stock ${index + 1}`}
                                                    inputMode="decimal"
                                                    value={line.closing}
                                                    onChange={(event) => updateLine(line.id, "closing", event.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    className="take-num"
                                                    aria-label={`Actual stock ${index + 1}`}
                                                    inputMode="decimal"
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
                    <button type="button" className="take-quiet" onClick={refreshSheet}>
                        <RefreshCw size={16} />
                        Refresh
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
