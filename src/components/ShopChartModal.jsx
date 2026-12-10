import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { X } from "lucide-react";
import "./ShopChartModal.css";

const SLICES = [
    { label: "Cash In", key: "CASHIN", color: "#f43f5e" },
    { label: "Cash Out", key: "CASHOUT", color: "#fb923c" },
    { label: "Cash Balance", key: "BALANCE", color: "#3b82f6" },
    { label: "Sales", key: "SALES", color: "#eab308" },
    { label: "Sales Order", key: "SALESORDER", color: "#94a3b8" }
];

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const formatCurrency = (value) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

const buildChart = (shop) => {
    const rows = SLICES.map((slice) => {
        const amount = Number(shop?.[slice.key]) || 0;

        return {
            ...slice,
            amount,
            share: Math.abs(amount)
        };
    });

    const total = rows.reduce((sum, row) => sum + row.share, 0);
    const activeCount = rows.filter((row) => row.share > 0).length;
    const gap = activeCount > 1 ? 3 : 0;
    let cursor = 0;

    const arcs = rows.map((row) => {
        const percent = total > 0 ? (row.share / total) * 100 : 0;
        const sweep = total > 0 ? (row.share / total) * CIRCUMFERENCE : 0;
        const length = sweep > gap + 0.5 ? sweep - gap : sweep;
        const arc = {
            ...row,
            percent,
            length,
            offset: cursor
        };

        cursor += sweep;
        return arc;
    });

    const lead = arcs.reduce(
        (best, row) => (row.share > best.share ? row : best),
        arcs[0]
    );

    return { total, rows: arcs, lead };
};

function ShopChartModal({ shop, show, onClose }) {
    const [displayedShop, setDisplayedShop] = useState(shop);
    const [drawn, setDrawn] = useState(false);
    const [activeKey, setActiveKey] = useState(null);

    useEffect(() => {
        if (shop) {
            setDisplayedShop(shop);
        }
    }, [shop]);

    useEffect(() => {
        if (!show) {
            setDrawn(false);
            setActiveKey(null);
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
    }, [show, shop]);

    const chart = buildChart(displayedShop);
    const shopName = displayedShop?.COMPNAME || "Shop";
    const visibleSlices = chart.rows.filter((row) => row.length > 0);

    return (
        <Modal
            show={show}
            onHide={onClose}
            centered
            dialogClassName="shop-chart-dialog"
        >
            <Modal.Body className={`shop-chart-body${drawn ? " is-drawn" : ""}`}>

                <div className="shop-chart-top">
                    <div>
                        <h5>{shopName}</h5>
                        <span>Amount share</span>
                    </div>

                    <button
                        type="button"
                        className="shop-chart-close"
                        onClick={onClose}
                        aria-label="Close chart"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="shop-chart-stage">
                    <svg
                        className={`shop-chart-svg${activeKey ? " is-focused" : ""}`}
                        viewBox="0 0 120 120"
                        role="img"
                        aria-label={`Pie chart for ${shopName}`}
                    >
                        <circle
                            className="shop-chart-track"
                            cx="60"
                            cy="60"
                            r={RADIUS}
                        />
                        {visibleSlices.map((row) => (
                            <circle
                                key={row.key}
                                className={`shop-chart-slice${activeKey === row.key ? " is-active" : ""}`}
                                cx="60"
                                cy="60"
                                r={RADIUS}
                                stroke={row.color}
                                strokeDasharray={`${drawn ? row.length : 0} ${CIRCUMFERENCE}`}
                                strokeDashoffset={-row.offset}
                                onMouseEnter={() => setActiveKey(row.key)}
                                onMouseLeave={() => setActiveKey(null)}
                            />
                        ))}
                    </svg>

                    <div className="shop-chart-center">
                        <strong>
                            {chart.total > 0
                                ? `${chart.lead.percent.toFixed(0)}%`
                                : "0%"}
                        </strong>
                        <span>
                            {chart.total > 0 ? chart.lead.label : "No data"}
                        </span>
                    </div>
                </div>

                {chart.total <= 0 && (
                    <p className="shop-chart-empty">
                        No amounts recorded for this shop.
                    </p>
                )}

                <div className="shop-chart-legend">
                    {chart.rows.map((row, index) => (
                        <div
                            className={`shop-chart-legend-row${activeKey === row.key ? " is-active" : ""}`}
                            key={row.key}
                            style={{ animationDelay: `${index * 70}ms` }}
                            onMouseEnter={() => setActiveKey(row.key)}
                            onMouseLeave={() => setActiveKey(null)}
                        >
                            <span
                                className="shop-chart-swatch"
                                style={{ background: row.color }}
                            />

                            <div className="shop-chart-legend-main">
                                <div className="shop-chart-legend-line">
                                    <span className="shop-chart-label">
                                        {row.label}
                                    </span>
                                    <strong>{formatCurrency(row.amount)}</strong>
                                    <span className="shop-chart-percent">
                                        {row.percent.toFixed(1)}%
                                    </span>
                                </div>

                                <div className="shop-chart-bar">
                                    <span
                                        style={{
                                            width: drawn ? `${row.percent}%` : "0%",
                                            background: row.color
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

            </Modal.Body>
        </Modal>
    );
}

export default ShopChartModal;
