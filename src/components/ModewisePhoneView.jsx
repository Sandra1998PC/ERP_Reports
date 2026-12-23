import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Filter, Search } from "lucide-react";
import "./ModewisePhoneView.css";

const PAGE_SIZE = 10;
const PAYMENT_KEYS = ["Cash", "Card", "Online", "Cheque"];
const MONTHS = {
    Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
    Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11
};

const formatPhoneAmount = (value) => (
    `₹${new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0)}`
);

const parseRowDate = (value) => {
    const text = String(value ?? "").trim();
    const named = text.match(/^(\d{1,2})[\/\-]([A-Za-z]{3})[\/\-](\d{2,4})$/);
    if (named) {
        const year = named[3].length === 2 ? 2000 + Number(named[3]) : Number(named[3]);
        const month = MONTHS[named[2].slice(0, 1).toUpperCase() + named[2].slice(1, 3).toLowerCase()];
        if (month != null) return new Date(year, month, Number(named[1])).getTime();
    }
    const iso = Date.parse(text);
    return Number.isFinite(iso) ? iso : 0;
};

const paymentEntries = (row, toAmount) => {
    const entries = PAYMENT_KEYS
        .map((key) => ({ key, amount: toAmount(row[key]) }))
        .filter((entry) => entry.amount > 0);
    return entries;
};

export function ModewisePhoneHeader({ title, shopName, shopAlias, countLabel, onBack }) {
    return (
        <header className="modewise-phone-header">
            <button type="button" className="modewise-phone-back" onClick={onBack} aria-label="Back">
                <ArrowLeft size={20} />
            </button>
            <div>
                <h1>{title}</h1>
                <p>
                    <span>{shopName || "Shop"}</span>
                    {shopAlias ? <em>{shopAlias}</em> : null}
                    <span>• {countLabel}</span>
                </p>
            </div>
        </header>
    );
}

function ModewisePhoneView({
    title,
    shopName,
    itemNoun,
    itemNounPlural,
    searchPlaceholder,
    amountLabel,
    typeLabel,
    numberKey,
    numberLabel,
    dateKey,
    patientKey,
    totalKey,
    advanceKey,
    balanceKey,
    rows,
    formatDisplayDate,
    toAmount,
    cellText,
    onBack,
    showHeader = true,
    query: queryProp,
    onQueryChange,
    paymentFilter: paymentFilterProp,
    onPaymentFilterChange,
    sortOrder: sortOrderProp,
    onSortOrderChange
}) {
    const [internalQuery, setInternalQuery] = useState("");
    const [internalPaymentFilter, setInternalPaymentFilter] = useState("all");
    const [internalSortOrder, setInternalSortOrder] = useState("latest");
    const [page, setPage] = useState(1);
    const query = queryProp ?? internalQuery;
    const paymentFilter = paymentFilterProp ?? internalPaymentFilter;
    const sortOrder = sortOrderProp ?? internalSortOrder;
    const setQuery = onQueryChange ?? setInternalQuery;
    const setPaymentFilter = onPaymentFilterChange ?? setInternalPaymentFilter;
    const setSortOrder = onSortOrderChange ?? setInternalSortOrder;

    const paymentOptions = useMemo(() => {
        const found = new Set();
        rows.forEach((row) => {
            paymentEntries(row, toAmount).forEach((entry) => found.add(entry.key));
        });
        return ["all", ...PAYMENT_KEYS.filter((key) => found.has(key))];
    }, [cellText, rows, toAmount]);

    const visibleRows = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const filtered = rows.filter((row) => {
            const haystack = `${cellText(row[patientKey])} ${cellText(row[numberKey])}`.toLowerCase();
            if (needle && !haystack.includes(needle)) return false;
            if (paymentFilter === "all") return true;
            if (toAmount(row[paymentFilter]) > 0) return true;
            return cellText(row.PAYMENTTYPE).toLowerCase() === paymentFilter.toLowerCase();
        });

        return [...filtered].sort((left, right) => {
            const dateDiff = parseRowDate(left[dateKey]) - parseRowDate(right[dateKey]);
            const numberDiff = String(cellText(left[numberKey])).localeCompare(String(cellText(right[numberKey])), undefined, { numeric: true });
            const result = dateDiff || numberDiff;
            return sortOrder === "latest" ? -result : result;
        });
    }, [cellText, dateKey, numberKey, patientKey, paymentFilter, query, rows, sortOrder, toAmount]);

    const totals = useMemo(() => visibleRows.reduce(
        (sum, row) => ({
            total: sum.total + toAmount(row[totalKey]),
            advance: sum.advance + toAmount(row[advanceKey]),
            balance: sum.balance + toAmount(row[balanceKey])
        }),
        { total: 0, advance: 0, balance: 0 }
    ), [advanceKey, balanceKey, toAmount, totalKey, visibleRows]);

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
    }, [paymentFilter, query, rows, sortOrder]);

    const countLabel = `${visibleRows.length} ${visibleRows.length === 1 ? itemNoun : itemNounPlural}`;

    return (
        <div className="modewise-phone">
            {showHeader && (
                <ModewisePhoneHeader
                    title={title}
                    shopName={shopName}
                    countLabel={countLabel}
                    onBack={onBack}
                />
            )}

            <label className="modewise-phone-search">
                <Search size={16} />
                <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                />
            </label>

            <div className="modewise-phone-filters">
                <label className="modewise-phone-chip">
                    <Filter size={14} />
                    <select
                        value={paymentFilter}
                        onChange={(event) => setPaymentFilter(event.target.value)}
                        aria-label="Filter by payment type"
                    >
                        {paymentOptions.map((option) => (
                            <option key={option} value={option}>
                                {option === "all" ? "Filter by Payment Type" : option}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div className="modewise-phone-kpis">
                <article>
                    <span>Total {itemNounPlural}</span>
                    <strong>{formatPhoneAmount(totals.total)}</strong>
                    <em>{countLabel}</em>
                </article>
                <article>
                    <span>Advance Paid</span>
                    <strong>{formatPhoneAmount(totals.advance)}</strong>
                </article>
                <article className="is-pending">
                    <span>Bal. Pending</span>
                    <strong>{formatPhoneAmount(totals.balance)}</strong>
                </article>
            </div>

            <div className="modewise-phone-toolbar">
                <p>
                    {visibleRows.length === 0
                        ? `Showing 0 ${itemNounPlural}`
                        : `Showing ${pageStart + 1}–${pageStart + pageRows.length} of ${visibleRows.length} ${itemNounPlural}`}
                </p>
                <label>
                    <select
                        value={sortOrder}
                        onChange={(event) => setSortOrder(event.target.value)}
                        aria-label="Sort order"
                    >
                        <option value="latest">Latest first</option>
                        <option value="oldest">Oldest first</option>
                    </select>
                </label>
            </div>

            {visibleRows.length === 0 ? (
                <p className="modewise-phone-empty">No matching {itemNounPlural} for this search.</p>
            ) : (
                <div className="modewise-phone-list">
                    {pageRows.map((row, index) => {
                        const balance = toAmount(row[balanceKey]);
                        const payments = paymentEntries(row, toAmount);
                        const paymentType = cellText(row.PAYMENTTYPE);
                        return (
                            <article className="modewise-phone-card" key={`${cellText(row[numberKey]) || pageStart + index}`}>
                                <header>
                                    {numberLabel ? (
                                        <strong className="modewise-phone-order-no">
                                            <span>{numberLabel} :</span>
                                            <b>{cellText(row[numberKey]) || "—"}</b>
                                        </strong>
                                    ) : (
                                        <strong>#{cellText(row[numberKey]) || "—"}</strong>
                                    )}
                                    <span>
                                        <CalendarDays size={12} />
                                        {formatDisplayDate(row[dateKey]) || "—"}
                                    </span>
                                    <em>{typeLabel}</em>
                                </header>
                                <h2>{cellText(row[patientKey]) || "—"}</h2>
                                <div className="modewise-phone-metrics">
                                    <span>
                                        <em>{amountLabel}</em>
                                        <b>{formatPhoneAmount(toAmount(row[totalKey]))}</b>
                                    </span>
                                    <span>
                                        <em>Advance</em>
                                        <b>{formatPhoneAmount(toAmount(row[advanceKey]))}</b>
                                    </span>
                                    <span>
                                        <em>Balance</em>
                                        <b className={balance > 0 ? "is-due" : "is-paid"}>
                                            {formatPhoneAmount(balance)}
                                            {balance === 0 ? <i>Paid</i> : null}
                                        </b>
                                    </span>
                                </div>
                                {(payments.length > 0 || paymentType) && (
                                    <footer>
                                        {payments.length > 0
                                            ? payments.map((entry) => (
                                                <span key={entry.key} className={`is-${entry.key.toLowerCase()}`}>
                                                    {entry.key}: {formatPhoneAmount(entry.amount)}
                                                </span>
                                            ))
                                            : <span>{paymentType}</span>}
                                    </footer>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {pageCount > 1 && (
                <nav className="modewise-phone-pager" aria-label={`${title} pages`}>
                    <p>
                        Showing {pageStart + 1}–{pageStart + pageRows.length} of {visibleRows.length}
                    </p>
                    <div>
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
        </div>
    );
}

export default ModewisePhoneView;
