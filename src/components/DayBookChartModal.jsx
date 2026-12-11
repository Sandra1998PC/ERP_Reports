import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { X } from "lucide-react";
import "./DayBookChartModal.css";

const COLORS = [
    "#c026d3",
    "#84cc16",
    "#facc15",
    "#2dd4bf",
    "#166534",
    "#7c3aed",
    "#f97316",
    "#3b82f6",
    "#ec4899",
    "#22c55e",
    "#0ea5e9",
    "#e11d48"
];

const formatAmount = (value) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

const buildChart = (items) => {
    const rows = (items || []).map((item, index) => ({
        id: item.id ?? index,
        name: item.name || "Item",
        amount: Math.max(Number(item.amount) || 0, 0),
        color: COLORS[index % COLORS.length]
    }));

    const max = rows.reduce((highest, row) => Math.max(highest, row.amount), 0);

    return rows.map((row) => ({
        ...row,
        percent: max > 0 ? (row.amount / max) * 100 : 0
    }));
};

function DayBookChartModal({
    items,
    show,
    onClose,
    title = "Branch Wise Report",
    subtitle = "Share of branch sales",
    chartLabel = "Sales bar chart",
    summaryLabel = "Branches"
}) {
    const [displayedItems, setDisplayedItems] = useState(items);
    const [displayedTitle, setDisplayedTitle] = useState(title);
    const [displayedSubtitle, setDisplayedSubtitle] = useState(subtitle);
    const [displayedLabel, setDisplayedLabel] = useState(chartLabel);
    const [drawn, setDrawn] = useState(false);
    const [activeId, setActiveId] = useState(null);

    useEffect(() => {
        if (!show || !items?.length) return;

        setDisplayedItems(items);
        setDisplayedTitle(title);
        setDisplayedSubtitle(subtitle);
        setDisplayedLabel(chartLabel);
    }, [show, items, title, subtitle, chartLabel]);

    useEffect(() => {
        if (!show) {
            setDrawn(false);
            setActiveId(null);
            return undefined;
        }

        const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        if (reduceMotion) {
            setDrawn(true);
            return undefined;
        }

        setDrawn(false);
        let innerFrame = 0;
        const outerFrame = requestAnimationFrame(() => {
            innerFrame = requestAnimationFrame(() => setDrawn(true));
        });

        return () => {
            cancelAnimationFrame(outerFrame);
            cancelAnimationFrame(innerFrame);
        };
    }, [show, items]);

    const rows = buildChart(displayedItems);
    const total = rows.reduce((sum, row) => sum + row.amount, 0);
    const top = rows.reduce(
        (best, row) => (row.amount > best.amount ? row : best),
        rows[0]
    );

    return (
        <Modal
            show={show}
            onHide={onClose}
            centered
            dialogClassName="daybook-chart-dialog"
        >
            <Modal.Body className={`daybook-chart-body${drawn ? " is-drawn" : ""}`}>
                <div className="daybook-chart-top">
                    <div>
                        <h5>{displayedTitle}</h5>
                        <span>{displayedSubtitle}</span>
                    </div>
                    <button
                        type="button"
                        className="daybook-chart-close"
                        onClick={onClose}
                        aria-label="Close chart"
                    >
                        <X size={18} />
                    </button>
                </div>

                {rows.length > 0 && (
                    <div className="daybook-kpi-grid">
                        <article className="daybook-kpi-card">
                            <span>{summaryLabel}</span>
                            <strong>{rows.length}</strong>
                        </article>
                        <article className="daybook-kpi-card">
                            <span>Total</span>
                            <strong>{formatAmount(total)}</strong>
                        </article>
                        <article className="daybook-kpi-card">
                            <span>Highest</span>
                            <strong>{top ? formatAmount(top.amount) : formatAmount(0)}</strong>
                            <em>{top?.name || "—"}</em>
                        </article>
                    </div>
                )}

                <div
                    className={`daybook-bars${activeId != null ? " is-focused" : ""}`}
                    role="img"
                    aria-label={displayedLabel}
                >
                    {rows.map((row, index) => (
                        <button
                            type="button"
                            key={row.id}
                            className={`daybook-bar-row${activeId === row.id ? " is-active" : ""}`}
                            style={{ animationDelay: `${index * 35}ms` }}
                            onMouseEnter={() => setActiveId(row.id)}
                            onMouseLeave={() => setActiveId(null)}
                        >
                            <span className="daybook-bar-label">
                                <span className="daybook-bar-name">
                                    <span
                                        className="daybook-bar-swatch"
                                        style={{ background: row.color }}
                                    />
                                    {row.name}
                                </span>
                                <strong>{formatAmount(row.amount)}</strong>
                            </span>
                            <span className="daybook-bar-track">
                                <span
                                    className="daybook-bar-fill"
                                    style={{
                                        width: drawn ? `${row.percent}%` : "0%",
                                        background: row.color
                                    }}
                                />
                            </span>
                        </button>
                    ))}
                </div>
            </Modal.Body>
        </Modal>
    );
}

export default DayBookChartModal;
