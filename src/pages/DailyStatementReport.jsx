import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import {
    ArrowLeft,
    CalendarDays,
    ChartColumn,
    ChartPie,
    ChevronDown,
    ChevronsDownUp,
    ChevronsUpDown,
    Coffee,
    CreditCard,
    Droplets,
    Fuel,
    HeartHandshake,
    Landmark,
    Package,
    Printer,
    Receipt,
    TrendingUp,
    SprayCan,
    Truck,
    Users,
    Wallet
} from "lucide-react";
import ReportDatePicker from "../components/ReportDatePicker";
import { AppShellContext } from "../components/AppShell";
import { getDailyStatementSummaryAPI, getSalesAndOrderAPI, getShopsDataAPI } from "../services/allAPIs";
import "./SalesStatementReport.css";
import "./DailyStatementReport.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const MODE_META = {
    UPI: { label: "UPI", color: "#5b4dff" },
    ONLINE: { label: "Online", color: "#5b4dff" },
    CASH: { label: "Cash", color: "#3b82f6" },
    "CREDIT CARD": { label: "Credit Card", color: "#ec4899" },
    CHEQUE: { label: "Cheque", color: "#f59e0b" }
};

const FALLBACK_MODE_COLORS = ["#0ea5e9", "#14b8a6", "#a855f7", "#f97316", "#64748b"];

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

const formatPillDate = (date) => {
    if (!date) return "";
    const [year, month, day] = date.split("-");
    return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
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

const salesShopXml = (shopId) => (
    `<root><row><shopid>${String(shopId).replace(/[<>&]/g, "")}</shopid></row></root>`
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

const formatRupee = (value) => {
    const amount = Number(value);
    const safe = Number.isFinite(amount) ? amount : 0;
    const formatted = formatAmount(Math.abs(safe)) || "0.00";
    return `${safe < 0 ? "-" : ""}₹${formatted}`;
};

const formatSignedRupee = (value) => {
    const amount = Number(value);
    const safe = Number.isFinite(amount) ? amount : 0;
    if (safe > 0) return `+${formatRupee(safe)}`;
    return formatRupee(safe);
};

const parseAmount = (value) => {
    const text = cellText(value).replace(/,/g, "");
    if (!text || /^-{3,}$/.test(text)) return null;
    const amount = Number(text);
    return Number.isFinite(amount) ? amount : null;
};

const parseCount = (value) => {
    const text = cellText(value).replace(/,/g, "");
    if (!text || /^-{3,}$/.test(text)) return null;
    const count = Number(text);
    return Number.isFinite(count) ? count : null;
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

const shopKey = (shopId) => String(shopId);

const titleCaseMode = (mode) => {
    const key = String(mode || "").trim().toUpperCase();
    if (MODE_META[key]) return MODE_META[key].label;
    return String(mode || "")
        .trim()
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const modeColor = (mode, index) => {
    const key = String(mode || "").trim().toUpperCase();
    return MODE_META[key]?.color || FALLBACK_MODE_COLORS[index % FALLBACK_MODE_COLORS.length];
};

const expenseIcon = (name) => {
    const text = String(name || "").toLowerCase();
    if (/postage|courier/.test(text)) return Package;
    if (/tea|refresh/.test(text)) return Coffee;
    if (/clean/.test(text)) return SprayCan;
    if (/print|station/.test(text)) return Printer;
    if (/donat/.test(text)) return HeartHandshake;
    if (/bank|deposit|sbi|federal/.test(text)) return Landmark;
    if (/fuel|petrol/.test(text)) return Fuel;
    if (/water/.test(text)) return Droplets;
    if (/salary|staff|labour|labor/.test(text)) return Users;
    if (/travel/.test(text)) return Truck;
    if (/cash/.test(text)) return Wallet;
    return Receipt;
};

const emptyGroup = (title) => ({ title, count: null, amount: null, modes: [] });

const addModeAmount = (bucket, mode, amount, count) => {
    const key = String(mode || "").trim().toUpperCase();
    if (!key) return;
    if (!bucket[key]) bucket[key] = { mode: key, amount: 0, count: 0 };
    bucket[key].amount += Number(amount) || 0;
    bucket[key].count += Number(count) || 0;
};

const buildDashboard = (salesRows, summaryRows) => {
    const ordered = [...(salesRows || [])].sort((left, right) => Number(left.RptID) - Number(right.RptID));
    const model = {
        orders: emptyGroup("Orders"),
        advance: emptyGroup("Orders Advance"),
        sales: emptyGroup("Sales (Ord Sales & Direct Sales)"),
        bill: emptyGroup("Bill of Supply"),
        expenses: [],
        inflowTotal: null,
        outflowTotal: null,
        dailyBalance: null,
        openingCash: null,
        netCash: null,
        creditBranch: { count: 0, amount: 0 },
        creditOther: { count: 0, amount: 0 },
        settlements: []
    };
    const paymentTotals = {};
    const type50Totals = {};
    let section = "";

    ordered.forEach((row) => {
        const type = Number(row.RptRowType);
        const desc = cellText(row.RptDesc);
        const mode = cellText(row.RptMode);
        const descKey = desc.toLowerCase();
        const amount = parseAmount(row.RptAmount);
        const count = parseCount(row.RptNos);

        if (isDash(mode) || isDash(cellText(row.RptNos)) || isDash(cellText(row.RptAmount))) return;
        if (!desc && !mode && amount == null && count == null) return;

        if (type === 1 || descKey === "orders") {
            model.orders = { title: desc || "Orders", count, amount, modes: [] };
            section = "orders";
            return;
        }
        if (descKey.includes("orders advance") || (type === 3 && desc && !mode)) {
            model.advance.title = desc || "Orders Advance";
            section = "advance";
            return;
        }
        if (descKey.includes("bill of supply")) {
            model.bill.title = desc || "Bill of Supply";
            model.bill.count = count;
            model.bill.amount = amount;
            section = "bill";
            return;
        }
        if (desc && !mode && (descKey.includes("sales") || type === 6) && !descKey.includes("credit")) {
            model.sales.title = desc;
            model.sales.count = count;
            model.sales.amount = amount;
            section = "sales";
            return;
        }
        if (type === 8 && /^total$/i.test(desc)) {
            model.inflowTotal = amount;
            return;
        }
        if (type === 41 || type === 44) {
            if (!desc || amount == null) return;
            model.expenses.push({
                id: row.RptID,
                name: desc,
                amount,
                deposit: type === 44 || /bank|deposit/i.test(desc),
                mode: type === 44 || /bank|deposit/i.test(desc) ? "Bank Transfer" : ""
            });
            return;
        }
        if (type === 46 && /^total$/i.test(desc)) {
            model.outflowTotal = amount;
            return;
        }
        if (type === 50) {
            if (amount == null && !mode) return;
            const settlementMode = mode || "CASH";
            model.settlements.push({
                id: row.RptID,
                mode: settlementMode,
                label: titleCaseMode(settlementMode),
                amount: amount ?? 0
            });
            if (mode) addModeAmount(type50Totals, mode, amount, count);
            return;
        }
        if (/^balance$/i.test(desc)) {
            model.dailyBalance = amount;
            return;
        }
        if (/op\.?\s*cash/i.test(desc)) {
            model.openingCash = amount;
            return;
        }
        if (/net cash/i.test(desc)) {
            model.netCash = amount;
            return;
        }
        if (type === 95 || descKey === "credit sales") {
            section = "credit";
            if (descKey === "credit sales") return;
        }
        if (section === "credit") {
            const creditName = `${mode} ${desc}`.toLowerCase();
            if (creditName.includes("branch credit")) {
                model.creditBranch = { count: count ?? 0, amount: amount ?? 0 };
                return;
            }
            if (creditName.includes("other credit")) {
                model.creditOther = { count: count ?? 0, amount: amount ?? 0 };
                return;
            }
        }
        if (mode && !desc && (type === 3 || type === 6) && (section === "advance" || section === "sales" || section === "bill")) {
            const target = model[section];
            target.modes.push({
                id: row.RptID,
                mode,
                count,
                amount: amount ?? 0
            });
            addModeAmount(paymentTotals, mode, amount, count);
        }
    });

    const paymentSource = Object.keys(paymentTotals).length ? paymentTotals : type50Totals;
    const payments = Object.values(paymentSource)
        .filter((item) => item.amount)
        .sort((left, right) => right.amount - left.amount)
        .map((item, index) => ({
            ...item,
            label: titleCaseMode(item.mode),
            color: modeColor(item.mode, index)
        }));
    const paymentTotal = payments.reduce((sum, item) => sum + item.amount, 0);

    const modeInflow = ["advance", "sales", "bill"].reduce((sum, key) => (
        sum + model[key].modes.reduce((inner, item) => inner + (Number(item.amount) || 0), 0)
    ), 0);
    const inflowTotal = model.inflowTotal ?? modeInflow;
    const outflowTotal = model.outflowTotal ?? model.expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    (summaryRows || []).forEach((row) => {
        const desc = cellText(row.RptDesc).toLowerCase();
        const amount = parseAmount(row.RptAmount);
        if (amount == null) return;
        if (model.openingCash == null && desc.includes("opening cash")) model.openingCash = amount;
        if (model.netCash == null && (desc.includes("cash balance") || Number(row.RptRowType) === 5)) {
            model.netCash = amount;
        }
    });

    if (model.dailyBalance == null && model.netCash != null && model.openingCash != null) {
        model.dailyBalance = model.netCash - model.openingCash;
    }

    const deposits = model.expenses.filter((item) => item.deposit);
    const outflowNote = deposits.length
        ? `Includes ${deposits.map((item) => `${formatRupee(item.amount)} ${item.name}`).join(", ")}`
        : (model.expenses.length ? `${model.expenses.length} expense lines` : "No expenses in this period");

    const inflowBits = [];
    if (model.orders.count != null) inflowBits.push(`${model.orders.count} Orders`);
    if (model.sales.count != null) inflowBits.push(`${model.sales.count} Sales`);

    const itemCount = (model.orders.count != null || model.sales.count != null)
        ? (Number(model.orders.count) || 0) + (Number(model.sales.count) || 0)
        : ["advance", "sales", "bill"].reduce((sum, key) => (
            sum + model[key].modes.reduce((inner, item) => inner + (Number(item.count) || 0), 0)
        ), 0);

    return {
        ...model,
        payments,
        paymentTotal,
        inflowTotal,
        outflowTotal,
        outflowNote,
        inflowSubtitle: inflowBits.join(" · ") || "Sales and order collections",
        itemCount,
        creditTotal: (model.creditBranch.amount || 0) + (model.creditOther.amount || 0)
    };
};

function PaymentDonut({ slices, total }) {
    const radius = 54;
    const stroke = 16;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return (
        <svg viewBox="0 0 140 140" className="dash-donut" role="img" aria-label="Payment methods split">
            <circle cx="70" cy="70" r={radius} fill="none" stroke="#eef2ff" strokeWidth={stroke} />
            {slices.map((slice) => {
                const length = total > 0 ? (slice.amount / total) * circumference : 0;
                const circle = (
                    <circle
                        key={slice.mode}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={slice.color}
                        strokeWidth={stroke}
                        strokeDasharray={`${length} ${circumference - length}`}
                        strokeDashoffset={-offset}
                        transform="rotate(-90 70 70)"
                    />
                );
                offset += length;
                return circle;
            })}
        </svg>
    );
}

function ModeRows({ modes }) {
    if (!modes.length) return null;
    return modes.map((item) => (
        <tr className="is-child" key={item.id ?? `${item.mode}-${item.amount}`}>
            <td>• {titleCaseMode(item.mode)}</td>
            <td />
            <td className="num">{item.count ?? ""}</td>
            <td className="num">{formatRupee(item.amount)}</td>
        </tr>
    ));
}

function MobileBreakdown({ dashboard }) {
    const salesTitle = /sales/i.test(dashboard.sales.title) ? "Sales (Ord & Direct)" : dashboard.sales.title;
    const billAmount = dashboard.bill.amount
        ?? dashboard.bill.modes.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    const modeLines = (modes) => modes.map((item) => (
        <div className="dash-break-line is-child" key={item.id ?? `${item.mode}-${item.amount}`}>
            <span>{titleCaseMode(item.mode)}{item.count != null ? ` (${item.count})` : ""}</span>
            <strong>{formatRupee(item.amount)}</strong>
        </div>
    ));

    return (
        <div className="dash-break-mobile">
            <div className="dash-break-line is-group">
                <span>Orders{dashboard.orders.count != null ? ` (${dashboard.orders.count})` : ""}</span>
                <strong>{dashboard.orders.amount != null ? formatRupee(dashboard.orders.amount) : ""}</strong>
            </div>
            <div className="dash-break-line is-group">
                <span>{dashboard.advance.title}</span>
            </div>
            {modeLines(dashboard.advance.modes)}
            <div className="dash-break-line is-group">
                <span>{salesTitle}{dashboard.sales.count != null ? ` (${dashboard.sales.count})` : ""}</span>
                <strong>{dashboard.sales.amount != null ? formatRupee(dashboard.sales.amount) : ""}</strong>
            </div>
            {modeLines(dashboard.sales.modes)}
            <div className="dash-break-line is-group">
                <span>{dashboard.bill.title}</span>
                <strong>{formatRupee(billAmount)}</strong>
            </div>
            {modeLines(dashboard.bill.modes)}
            <div className="dash-break-line is-total">
                <span>Total Inflow{dashboard.itemCount ? ` (${dashboard.itemCount})` : ""}</span>
                <strong>{formatRupee(dashboard.inflowTotal)}</strong>
            </div>
        </div>
    );
}

function DailyStatementDashboard({ dashboard, fromDate, toDate, shopName, shopAlias }) {
    const [breakdownOpen, setBreakdownOpen] = useState(true);
    const deposit = dashboard.expenses.find((item) => item.deposit);
    const phoneOrders = [
        dashboard.orders.count != null ? `${dashboard.orders.count} Ord` : "",
        dashboard.sales.count != null ? `${dashboard.sales.count} Sales` : ""
    ].filter(Boolean).join(" · ");

    return (
        <div className="statement-dashboard">
            <div className="dash-range-pill">
                <CalendarDays size={15} />
                <span>{formatPillDate(fromDate)} – {formatPillDate(toDate)}</span>
                <ChevronDown size={15} />
            </div>
            <div className="dash-kpis">
                <article className="dash-kpi is-inflow">
                    <div className="dash-kpi-top">
                        <p>
                            <span className="dash-kpi-icon" aria-hidden="true"><TrendingUp size={16} /></span>
                            Total Inflow / Sales
                        </p>
                    </div>
                    <strong>{formatRupee(dashboard.inflowTotal)}</strong>
                    <span className="dash-kpi-desk">{dashboard.inflowSubtitle}</span>
                    <span className="dash-kpi-phone">{phoneOrders || dashboard.inflowSubtitle}</span>
                </article>
                <article className="dash-kpi is-expense">
                    <div className="dash-kpi-top">
                        <p className="dash-kpi-desk">
                            <span className="dash-kpi-icon" aria-hidden="true"><Receipt size={16} /></span>
                            Total Expenses &amp; Outflow
                        </p>
                        <p className="dash-kpi-phone">
                            <span className="dash-kpi-icon" aria-hidden="true"><Receipt size={16} /></span>
                            Total Expenses
                        </p>
                    </div>
                    <strong>{formatRupee(dashboard.outflowTotal)}</strong>
                    <span className="dash-kpi-desk">{dashboard.outflowNote}</span>
                    <span className="dash-kpi-phone">{deposit ? `Incl. ${deposit.name}` : dashboard.outflowNote}</span>
                </article>
                <article className="dash-kpi is-cash">
                    <div className="dash-kpi-top">
                        <p>
                            <span className="dash-kpi-icon" aria-hidden="true"><Wallet size={16} /></span>
                            Net Cash Balance
                        </p>
                    </div>
                    <strong>{formatRupee(dashboard.netCash)}</strong>
                    <span className="dash-kpi-desk">
                        Opening: {formatRupee(dashboard.openingCash)} · Daily: {formatSignedRupee(dashboard.dailyBalance)}
                    </span>
                    <span className="dash-kpi-phone">
                        Op: {formatRupee(dashboard.openingCash)} + {formatRupee(dashboard.dailyBalance)}
                    </span>
                </article>
                <article className="dash-kpi is-credit">
                    <div className="dash-kpi-top">
                        <p>
                            <span className="dash-kpi-icon" aria-hidden="true"><CreditCard size={16} /></span>
                            Credit Sales
                        </p>
                        <b className="dash-kpi-phone">{formatRupee(dashboard.creditTotal)}</b>
                    </div>
                    <strong>{formatRupee(dashboard.creditTotal)}</strong>
                    <span className="dash-kpi-desk">
                        Branch: {formatRupee(dashboard.creditBranch.amount)} · Others: {formatRupee(dashboard.creditOther.amount)}
                    </span>
                    <span className="dash-kpi-phone">
                        Branch &amp; Other: {formatRupee(dashboard.creditTotal)}
                    </span>
                </article>
            </div>

            <div className="dash-grid">
                <div className="dash-main">
                    <section className="dash-card dash-breakdown">
                        <header>
                            <h2>
                                <ChartColumn className="dash-card-icon" size={16} />
                                Sales &amp; Orders Breakdown
                            </h2>
                            <p className="dash-shop">
                                <strong>{shopName}</strong>
                                {shopAlias && <em>{shopAlias}</em>}
                                <span>{formatApiDate(fromDate)} – {formatApiDate(toDate)}</span>
                            </p>
                            <button
                                type="button"
                                className="dash-break-toggle"
                                aria-expanded={breakdownOpen}
                                onClick={() => setBreakdownOpen((open) => !open)}
                            >
                                <ChevronDown size={18} />
                            </button>
                        </header>
                        <div className="dash-table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Category / Description</th>
                                        <th>Mode</th>
                                        <th>Count</th>
                                        <th>Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="is-summary">
                                        <td colSpan={4}>
                                            Sales &amp; Orders Summary ({formatApiDate(fromDate)} – {formatApiDate(toDate)})
                                        </td>
                                    </tr>
                                    <tr className="is-group">
                                        <td>{dashboard.orders.title}</td>
                                        <td><span className="dash-mode is-all">ALL</span></td>
                                        <td className="num">{dashboard.orders.count ?? ""}</td>
                                        <td className="num">{dashboard.orders.amount != null ? formatRupee(dashboard.orders.amount) : ""}</td>
                                    </tr>
                                    <tr className="is-group">
                                        <td>{dashboard.advance.title}</td>
                                        <td />
                                        <td className="num">{dashboard.advance.count ?? ""}</td>
                                        <td className="num">{dashboard.advance.amount != null ? formatRupee(dashboard.advance.amount) : ""}</td>
                                    </tr>
                                    <ModeRows modes={dashboard.advance.modes} />
                                    <tr className="is-group">
                                        <td>{dashboard.sales.title}</td>
                                        <td />
                                        <td className="num">
                                            {dashboard.sales.count != null ? `${dashboard.sales.count} items` : ""}
                                        </td>
                                        <td className="num">{dashboard.sales.amount != null ? formatRupee(dashboard.sales.amount) : ""}</td>
                                    </tr>
                                    <ModeRows modes={dashboard.sales.modes} />
                                    <tr className="is-group">
                                        <td>{dashboard.bill.title}</td>
                                        <td>{dashboard.bill.modes.length ? "" : "—"}</td>
                                        <td className="num">{dashboard.bill.count ?? ""}</td>
                                        <td className="num">
                                            {formatRupee(
                                                dashboard.bill.amount
                                                ?? dashboard.bill.modes.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
                                            )}
                                        </td>
                                    </tr>
                                    <ModeRows modes={dashboard.bill.modes} />
                                    <tr className="is-total">
                                        <td>Total Inflow</td>
                                        <td />
                                        <td className="num">{dashboard.itemCount ? `${dashboard.itemCount} items` : ""}</td>
                                        <td className="num">{formatRupee(dashboard.inflowTotal)}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        {breakdownOpen && <MobileBreakdown dashboard={dashboard} />}
                    </section>

                    <section className="dash-card dash-expenses-card">
                        <header>
                            <h2>Operating Expenses &amp; Deposits</h2>
                        </header>
                        {dashboard.expenses.length === 0 ? (
                            <p className="dash-empty">No operating expenses or deposits for this period.</p>
                        ) : (
                            <ul className="dash-expenses">
                                {dashboard.expenses.map((item) => {
                                    const Icon = expenseIcon(item.name);
                                    return (
                                        <li key={item.id ?? item.name} className={item.deposit ? "is-deposit" : ""}>
                                            <span className="dash-expense-name">
                                                <Icon size={16} />
                                                {item.name}
                                            </span>
                                            {item.mode && <em>{item.mode}</em>}
                                            <strong>{formatRupee(item.amount)}</strong>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        <div className="dash-outflow-total">
                            <span>Total Outflow</span>
                            <strong>{formatRupee(dashboard.outflowTotal)}</strong>
                        </div>
                    </section>
                </div>

                <aside className="dash-side">
                    <section className="dash-card dash-payments-card">
                        <header>
                            <h2>
                                <ChartPie className="dash-card-icon" size={16} />
                                Payment Methods Split
                            </h2>
                        </header>
                        {dashboard.payments.length === 0 ? (
                            <p className="dash-empty">No payment amounts for this period.</p>
                        ) : (
                            <>
                            <div className="dash-pay-mobile">
                                <div className="dash-pay-stack" aria-hidden="true">
                                    {dashboard.payments.map((item) => (
                                        <span
                                            key={item.mode}
                                            style={{
                                                width: `${dashboard.paymentTotal ? (item.amount / dashboard.paymentTotal) * 100 : 0}%`,
                                                background: item.color
                                            }}
                                        />
                                    ))}
                                </div>
                                <ul>
                                    {dashboard.payments.map((item) => {
                                        const share = dashboard.paymentTotal
                                            ? ((item.amount / dashboard.paymentTotal) * 100).toFixed(1)
                                            : "0.0";
                                        return (
                                            <li key={item.mode}>
                                                <span>
                                                    <i style={{ background: item.color }} />
                                                    {item.label}
                                                </span>
                                                <strong>{formatRupee(item.amount)}</strong>
                                                <em>{share}%</em>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                            <div className="dash-payments">
                                <PaymentDonut slices={dashboard.payments} total={dashboard.paymentTotal} />
                                <ul>
                                    {dashboard.payments.map((item) => {
                                        const share = dashboard.paymentTotal
                                            ? ((item.amount / dashboard.paymentTotal) * 100).toFixed(1)
                                            : "0.0";
                                        return (
                                            <li key={item.mode}>
                                                <div className="dash-pay-row">
                                                    <span>
                                                        <i style={{ background: item.color }} />
                                                        {item.label}
                                                    </span>
                                                    <b>{share}%</b>
                                                </div>
                                                <strong>{formatRupee(item.amount)}</strong>
                                                <div className="dash-pay-bar">
                                                    <span style={{ width: `${share}%`, background: item.color }} />
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                            </>
                        )}
                    </section>

                    <section className="dash-card dash-cash-card">
                        <header>
                            <h2>Cash Flow Reconciliation</h2>
                        </header>
                        <div className="dash-cash">
                            <div>
                                <span>Opening Cash Balance</span>
                                <strong>{formatRupee(dashboard.openingCash)}</strong>
                            </div>
                            {dashboard.settlements.map((item) => (
                                <div key={item.id ?? `${item.mode}-${item.amount}`}>
                                    <span>{item.label}</span>
                                    <strong>{formatRupee(item.amount)}</strong>
                                </div>
                            ))}
                            <div>
                                <span className="dash-kpi-desk">Daily Cash Balance</span>
                                <span className="dash-kpi-phone">Daily Balance</span>
                                <strong className={Number(dashboard.dailyBalance) >= 0 ? "is-up" : "is-down"}>
                                    {formatSignedRupee(dashboard.dailyBalance)}
                                </strong>
                            </div>
                            <div className="is-net">
                                <span>Net Cash Balance</span>
                                <strong>{formatRupee(dashboard.netCash)}</strong>
                            </div>
                        </div>
                    </section>

                    <section className="dash-card dash-credit-card">
                        <header>
                            <h2>Credit Sales Summary</h2>
                        </header>
                        <div className="dash-credit">
                            <div>
                                <span>Branch Credit Sales</span>
                                <strong>{formatRupee(dashboard.creditBranch.amount)}</strong>
                            </div>
                            <div>
                                <span>Other Credit Sales</span>
                                <strong>{formatRupee(dashboard.creditOther.amount)}</strong>
                            </div>
                        </div>
                    </section>
                </aside>
            </div>
        </div>
    );
}

function DailyStatementReport() {
    const location = useLocation();
    const navigate = useNavigate();
    const { databaseCode } = useContext(AppShellContext);
    const reportName = location.state?.reportName || "Daily statement";
    const dbCode = location.state?.dbCode || databaseCode;

    const [fromDate, setFromDate] = useState(getToday);
    const [toDate, setToDate] = useState(getToday);
    const [shops, setShops] = useState([]);
    const [shopsLoading, setShopsLoading] = useState(false);
    const [shopsError, setShopsError] = useState("");
    const [openShopIds, setOpenShopIds] = useState(() => new Set());
    const [reports, setReports] = useState({});
    const [salesShop, setSalesShop] = useState(null);
    const [salesRows, setSalesRows] = useState([]);
    const [salesLoading, setSalesLoading] = useState(false);
    const [salesError, setSalesError] = useState("");
    const toDatePickerRef = useRef(null);
    const shopsSeq = useRef(0);
    const reportSeq = useRef({});
    const salesSeq = useRef(0);
    const rangeRef = useRef({ fromDate: getToday(), toDate: getToday() });

    rangeRef.current = { fromDate, toDate };

    const loadShops = useCallback(async () => {
        if (!dbCode) {
            setShops([]);
            setShopsError("Database code not found. Please return to the home page.");
            return;
        }

        const seq = shopsSeq.current + 1;
        shopsSeq.current = seq;

        try {
            setShopsLoading(true);
            setShopsError("");
            const response = await getShopsDataAPI(dbCode, { Criteria: "Shops" });
            if (seq !== shopsSeq.current) return;
            const nextShops = extractRows(response)
                .map((shop) => ({
                    SHOPID: shop.SHOPID,
                    SHOPNAME: String(shop.SHOPNAME ?? "").trim() || "Unknown Branch",
                    SHOPALIAS: String(shop.SHOPALIAS ?? "").trim()
                }))
                .filter((shop) => shop.SHOPID != null && shop.SHOPID !== "")
                .sort((left, right) => Number(left.SHOPID) - Number(right.SHOPID));
            setShops(nextShops);
            if (nextShops.length === 0) setShopsError("No branches found.");
        } catch (err) {
            if (seq !== shopsSeq.current) return;
            console.error("Shops API Error:", err);
            setShops([]);
            setShopsError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load branches."
            );
        } finally {
            if (seq === shopsSeq.current) setShopsLoading(false);
        }
    }, [dbCode]);

    const fetchReport = useCallback(async (shopId, from, to) => {
        if (!dbCode || shopId == null || shopId === "") return;
        if (!from || !to || from > to) return;

        const key = shopKey(shopId);
        const seq = (reportSeq.current[key] || 0) + 1;
        reportSeq.current[key] = seq;

        setReports((current) => ({
            ...current,
            [key]: { rows: current[key]?.rows || [], loading: true, error: "" }
        }));

        try {
            const response = await getDailyStatementSummaryAPI(dbCode, {
                parYearID: getFinancialYearId(from),
                parSDate: formatApiDate(from),
                parEDate: formatApiDate(to),
                parShopID: shopXml(shopId)
            });
            if (reportSeq.current[key] !== seq) return;
            setReports((current) => ({
                ...current,
                [key]: { rows: extractRows(response), loading: false, error: "" }
            }));
        } catch (err) {
            if (reportSeq.current[key] !== seq) return;
            console.error("Daily Statement Summary API Error:", err);
            setReports((current) => ({
                ...current,
                [key]: {
                    rows: [],
                    loading: false,
                    error: err.response?.data?.message || err.message || "Unable to load the daily statement."
                }
            }));
        }
    }, [dbCode]);

    const fetchSales = useCallback(async (shopId, from, to) => {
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
                parShopID: salesShopXml(shopId)
            });
            if (seq !== salesSeq.current) return;
            setSalesRows(extractRows(response).sort(
                (left, right) => Number(left.RptID) - Number(right.RptID)
            ));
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
    }, [dbCode]);

    useEffect(() => {
        setOpenShopIds(new Set());
        setReports({});
        setSalesShop(null);
        loadShops();
    }, [loadShops]);

    const reloadOpenReports = (from, to) => {
        setReports({});
        shops.forEach((shop) => {
            if (openShopIds.has(shopKey(shop.SHOPID))) {
                fetchReport(shop.SHOPID, from, to);
            }
        });
        if (salesShop) fetchSales(salesShop.SHOPID, from, to);
    };

    const handleFromDate = (date) => {
        const nextFrom = toIsoDate(date);
        setFromDate(nextFrom);
        if (nextFrom) {
            window.setTimeout(() => toDatePickerRef.current?.open(), 0);
        }
        reloadOpenReports(nextFrom, toDate);
    };

    const handleToDate = (date) => {
        const nextTo = toIsoDate(date);
        setToDate(nextTo);
        reloadOpenReports(fromDate, nextTo);
    };

    const toggleShop = (shop) => {
        const key = shopKey(shop.SHOPID);
        const opening = !openShopIds.has(key);
        setOpenShopIds((current) => {
            const next = new Set(current);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
        if (!opening) return;
        const cached = reports[key];
        if (!cached || cached.error) {
            fetchReport(shop.SHOPID, rangeRef.current.fromDate, rangeRef.current.toDate);
        }
    };

    const allShopsOpen = shops.length > 0 && shops.every((shop) => openShopIds.has(shopKey(shop.SHOPID)));

    const toggleAllShops = () => {
        if (allShopsOpen) {
            setOpenShopIds(new Set());
            return;
        }
        setOpenShopIds(new Set(shops.map((shop) => shopKey(shop.SHOPID))));
        const { fromDate: from, toDate: to } = rangeRef.current;
        shops.forEach((shop) => {
            const key = shopKey(shop.SHOPID);
            const cached = reports[key];
            if (!cached || cached.error) {
                fetchReport(shop.SHOPID, from, to);
            }
        });
    };

    const openSales = (shop) => {
        setSalesShop(shop);
        fetchSales(shop.SHOPID, fromDate, toDate);
        const key = shopKey(shop.SHOPID);
        const cached = reports[key];
        if (!cached || cached.error) {
            fetchReport(shop.SHOPID, fromDate, toDate);
        }
    };

    const closeSales = () => {
        setSalesShop(null);
        setSalesError("");
        setSalesRows([]);
    };

    const goBack = () => {
        navigate("/");
    };

    const salesSummaryRows = salesShop ? (reports[shopKey(salesShop.SHOPID)]?.rows || []) : [];
    const dashboard = useMemo(
        () => buildDashboard(salesRows, salesSummaryRows),
        [salesRows, salesSummaryRows]
    );

    return (
        <div className={`sales-page statement-page${salesShop ? " is-dash-open" : ""}`}>
            <Container fluid className={`sales-content px-3 px-lg-5${salesShop ? " is-dashboard" : ""}`}>
                <header className="sales-heading">
                    <button
                        type="button"
                        className="sales-back"
                        onClick={salesShop ? closeSales : goBack}
                        aria-label={salesShop ? "Back to daily summary" : "Back to dashboard"}
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="sales-kicker">Report</p>
                        <h1>{salesShop ? "Daily Statement" : reportName}</h1>
                        {!salesShop && <p>Daily Statement Summary</p>}
                        {salesShop && (
                            <p className="dash-header-alias">
                                <strong>{salesShop.SHOPNAME}</strong>
                                {salesShop.SHOPALIAS ? <em>{salesShop.SHOPALIAS}</em> : null}
                            </p>
                        )}
                    </div>
                </header>

                {!salesShop && (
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

                {salesShop && (
                    <section className="sales-order is-dashboard" aria-label="Sales and sales order">
                        <button type="button" className="sales-order-back" onClick={closeSales}>
                            <ArrowLeft size={16} />
                            Daily summary
                        </button>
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
                        {!salesLoading && !salesError && salesRows.length > 0 && (
                            <DailyStatementDashboard
                                dashboard={dashboard}
                                fromDate={fromDate}
                                toDate={toDate}
                                shopName={salesShop.SHOPNAME}
                                shopAlias={salesShop.SHOPALIAS}
                            />
                        )}
                    </section>
                )}

                {!salesShop && shopsLoading && (
                    <div className="sales-loading" role="status">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading branches...</p>
                    </div>
                )}

                {!salesShop && !shopsLoading && shopsError && (
                    <Alert variant="danger" className="sales-alert">
                        {shopsError}
                    </Alert>
                )}

                {!salesShop && !shopsLoading && !shopsError && shops.length > 0 && (
                    <>
                    <div className="statement-toolbar">
                        <button
                            type="button"
                            className="statement-expand-all"
                            onClick={toggleAllShops}
                            aria-expanded={allShopsOpen}
                        >
                            {allShopsOpen ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
                            {allShopsOpen ? "Collapse all" : "Expand all"}
                        </button>
                    </div>
                    <div className="statement-accordion">
                        {shops.map((shop) => {
                            const key = shopKey(shop.SHOPID);
                            const open = openShopIds.has(key);
                            const report = reports[key];
                            const sections = open ? groupRows(report?.rows || []) : [];
                            return (
                                <section className={`statement-accordion-item${open ? " is-open" : ""}`} key={key}>
                                    <button
                                        type="button"
                                        className="statement-accordion-head"
                                        aria-expanded={open}
                                        onClick={() => toggleShop(shop)}
                                    >
                                        <span className="statement-accordion-identity">
                                            <strong>{shop.SHOPNAME}</strong>
                                            {shop.SHOPALIAS ? <em>{shop.SHOPALIAS}</em> : null}
                                        </span>
                                        <ChevronDown size={20} />
                                    </button>
                                    {open && (
                                        <div className="statement-accordion-body">
                                            {report?.loading && (
                                                <div className="sales-loading" role="status">
                                                    <Spinner animation="border" variant="primary" />
                                                    <p>Loading daily statement...</p>
                                                </div>
                                            )}
                                            {!report?.loading && report?.error && (
                                                <Alert variant="danger" className="sales-alert">
                                                    {report.error}
                                                </Alert>
                                            )}
                                            {!report?.loading && !report?.error && sections.length === 0 && (
                                                <Alert variant="light" className="sales-alert">
                                                    No statement rows for this period.
                                                </Alert>
                                            )}
                                            {!report?.loading && sections.length > 0 && (
                                                <div className="statement-list">
                                                    {sections.map((section, sectionIndex) => (
                                                        <section
                                                            className="statement-section is-action"
                                                            key={`${section.title}-${sectionIndex}`}
                                                            role="button"
                                                            tabIndex={0}
                                                            aria-label={`Open sales and sales order for ${section.title || shop.SHOPNAME}`}
                                                            onClick={() => openSales(shop)}
                                                            onKeyDown={(event) => {
                                                                if (event.key !== "Enter" && event.key !== " ") return;
                                                                event.preventDefault();
                                                                openSales(shop);
                                                            }}
                                                        >
                                                            <header>
                                                                <h2>{section.title || shop.SHOPNAME}</h2>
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
                                        </div>
                                    )}
                                </section>
                            );
                        })}
                    </div>
                    </>
                )}
            </Container>
        </div>
    );
}

export default DailyStatementReport;
