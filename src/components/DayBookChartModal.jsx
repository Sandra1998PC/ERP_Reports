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

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const formatAmount = (value) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

const buildChart = (items) => {
    const rows = (items || []).map((item, index) => {
        const amount = Math.max(Number(item.amount) || 0, 0);

        return {
            id: item.id ?? index,
            name: item.name || "Item",
            amount,
            color: COLORS[index % COLORS.length]
        };
    });

    const total = rows.reduce((sum, row) => sum + row.amount, 0);
    const activeCount = rows.filter((row) => row.amount > 0).length;
    const gap = activeCount > 1 ? 2.4 : 0;
    let cursor = 0;

    const arcs = rows.map((row) => {
        const percent = total > 0 ? (row.amount / total) * 100 : 0;
        const sweep = total > 0 ? (row.amount / total) * CIRCUMFERENCE : 0;
        const length = sweep > gap + 0.4 ? sweep - gap : sweep;
        const arc = {
            ...row,
            percent,
            length,
            offset: cursor
        };

        cursor += sweep;
        return arc;
    });

    return { total, rows: arcs };
};

function DayBookChartModal({
    items,
    show,
    onClose,
    title = "Branch Wise Report",
    subtitle = "Share of branch sales",
    chartLabel = "Sales pie chart"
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

    const chart = buildChart(displayedItems);
    const visibleSlices = chart.rows.filter((row) => row.length > 0);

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

                <div className="daybook-chart-layout">
                    <div className="daybook-chart-stage">
                        <svg
                            className={`daybook-chart-svg${activeId != null ? " is-focused" : ""}`}
                            viewBox="0 0 120 120"
                            role="img"
                            aria-label={displayedLabel}
                        >
                            <circle className="daybook-chart-track" cx="60" cy="60" r={RADIUS} />
                            {visibleSlices.map((row) => (
                                <circle
                                    key={row.id}
                                    className={`daybook-chart-slice${activeId === row.id ? " is-active" : ""}`}
                                    cx="60"
                                    cy="60"
                                    r={RADIUS}
                                    stroke={row.color}
                                    strokeDasharray={`${drawn ? row.length : 0} ${CIRCUMFERENCE}`}
                                    strokeDashoffset={-row.offset}
                                    onMouseEnter={() => setActiveId(row.id)}
                                    onMouseLeave={() => setActiveId(null)}
                                />
                            ))}
                        </svg>
                        <div className="daybook-chart-center">
                            <strong>DayBook</strong>
                            <span>Report</span>
                        </div>
                    </div>

                    <div className="daybook-chart-legend">
                        {chart.rows.map((row, index) => (
                            <button
                                type="button"
                                className={`daybook-chart-legend-row${activeId === row.id ? " is-active" : ""}`}
                                key={row.id}
                                style={{ animationDelay: `${index * 40}ms` }}
                                onMouseEnter={() => setActiveId(row.id)}
                                onMouseLeave={() => setActiveId(null)}
                            >
                                <span
                                    className="daybook-chart-swatch"
                                    style={{ background: row.color }}
                                />
                                <span className="daybook-chart-name">{row.name}</span>
                                <strong>{formatAmount(row.amount)}</strong>
                            </button>
                        ))}
                    </div>
                </div>
            </Modal.Body>
        </Modal>
    );
}

export default DayBookChartModal;
