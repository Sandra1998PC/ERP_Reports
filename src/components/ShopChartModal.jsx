import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import {
    ArrowUpRight,
    Banknote,
    ClipboardList,
    ShoppingBag,
    Wallet,
    X
} from "lucide-react";
import "./ShopChartModal.css";

const METRICS = [
    { label: "Cash In", key: "CASHIN", color: "#f43f5e", icon: Banknote },
    { label: "Cash Out", key: "CASHOUT", color: "#fb923c", icon: ArrowUpRight },
    { label: "Cash Balance", key: "BALANCE", color: "#3b82f6", icon: Wallet },
    { label: "Sales", key: "SALES", color: "#ca8a04", icon: ShoppingBag },
    { label: "Sales Order", key: "SALESORDER", color: "#64748b", icon: ClipboardList }
];

const RADIUS = 78;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const formatCurrency = (value) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

const formatShare = (share) => {
    const percent = share * 100;

    if (percent === 0 || percent >= 99.95) {
        return `${Math.round(percent)}%`;
    }

    return `${percent.toFixed(1)}%`;
};

const buildChart = (shop) => {
    const rows = METRICS.map((metric) => ({
        ...metric,
        amount: Number(shop?.[metric.key]) || 0
    }));

    const total = rows.reduce((sum, row) => sum + Math.abs(row.amount), 0);
    const drawnRows = rows.filter((row) => Math.abs(row.amount) > 0);
    const gap = drawnRows.length > 1 ? 4 : 0;
    let offset = 0;

    const slices = drawnRows.map((row) => {
        const share = total > 0 ? Math.abs(row.amount) / total : 0;
        const length = Math.max(share * CIRCUMFERENCE - gap, 0);
        const slice = { ...row, share, length, offset };
        offset += length + gap;
        return slice;
    });

    return rows.map((row) => {
        const slice = slices.find((item) => item.key === row.key);

        return {
            ...row,
            share: total > 0 ? Math.abs(row.amount) / total : 0,
            length: slice?.length ?? 0,
            offset: slice?.offset ?? 0
        };
    });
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

    const rows = buildChart(displayedShop);
    const slices = rows.filter((row) => row.length > 0);
    const shopName = displayedShop?.COMPNAME || "Shop";
    const active = rows.find((row) => row.key === activeKey) || null;
    const largest = rows.reduce(
        (best, row) => (
            Math.abs(row.amount) > Math.abs(best?.amount || 0) ? row : best
        ),
        null
    );
    const center = active || (Math.abs(largest?.amount || 0) > 0 ? largest : null);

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
                        <span>Shop summary</span>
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

                <div className="shop-chart-kpis">
                    {rows.map((row) => {
                        const Icon = row.icon;

                        return (
                            <article className="shop-chart-kpi" key={row.key}>
                                <span
                                    className="shop-chart-kpi-icon"
                                    style={{
                                        color: row.color,
                                        background: `${row.color}18`
                                    }}
                                >
                                    <Icon size={16} />
                                </span>
                                <div>
                                    <span>{row.label}</span>
                                    <strong>{formatCurrency(row.amount)}</strong>
                                </div>
                            </article>
                        );
                    })}
                </div>

                <div className="shop-chart-panel">
                    <div
                        className={`shop-chart-pie${activeKey ? " is-focused" : ""}`}
                    >
                        <svg
                            viewBox="0 0 200 200"
                            role="img"
                            aria-label={`Pie chart for ${shopName}`}
                        >
                            <g transform="rotate(-90 100 100)">
                                <circle
                                    className="shop-chart-ring"
                                    cx="100"
                                    cy="100"
                                    r={RADIUS}
                                />
                                {slices.map((slice) => (
                                    <circle
                                        key={slice.key}
                                        className={`shop-chart-slice${activeKey === slice.key ? " is-active" : ""}`}
                                        cx="100"
                                        cy="100"
                                        r={RADIUS}
                                        stroke={slice.color}
                                        strokeDasharray={`${drawn ? slice.length : 0} ${CIRCUMFERENCE}`}
                                        strokeDashoffset={-slice.offset}
                                        onMouseEnter={() => setActiveKey(slice.key)}
                                        onMouseLeave={() => setActiveKey(null)}
                                    />
                                ))}
                            </g>
                        </svg>
                        <div className="shop-chart-center">
                            <span>{center ? center.label : "No amounts"}</span>
                            <strong>
                                {formatCurrency(center ? center.amount : 0)}
                            </strong>
                        </div>
                    </div>

                    <div
                        className={`shop-chart-legend${activeKey ? " is-focused" : ""}`}
                    >
                        {rows.map((row) => (
                            <button
                                type="button"
                                key={row.key}
                                className={`shop-chart-legend-row${activeKey === row.key ? " is-active" : ""}`}
                                onMouseEnter={() => setActiveKey(row.key)}
                                onMouseLeave={() => setActiveKey(null)}
                                onFocus={() => setActiveKey(row.key)}
                                onBlur={() => setActiveKey(null)}
                            >
                                <span>
                                    <i style={{ background: row.color }} />
                                    {row.label}
                                </span>
                                <strong>
                                    {formatCurrency(row.amount)}
                                    <em>{formatShare(row.share)}</em>
                                </strong>
                            </button>
                        ))}
                    </div>
                </div>
            </Modal.Body>
        </Modal>
    );
}

export default ShopChartModal;
