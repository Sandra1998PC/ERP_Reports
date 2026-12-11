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

const formatCurrency = (value) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

const buildChart = (shop) => {
    const rows = METRICS.map((metric) => ({
        ...metric,
        amount: Number(shop?.[metric.key]) || 0
    }));

    const max = rows.reduce(
        (highest, row) => Math.max(highest, Math.abs(row.amount)),
        0
    );

    return rows.map((row) => ({
        ...row,
        percent: max > 0 ? (Math.abs(row.amount) / max) * 100 : 0
    }));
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
    const shopName = displayedShop?.COMPNAME || "Shop";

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

                <div
                    className={`shop-chart-bars${activeKey ? " is-focused" : ""}`}
                    role="img"
                    aria-label={`Sales summary for ${shopName}`}
                >
                    {rows.map((row, index) => (
                        <button
                            type="button"
                            key={row.key}
                            className={`shop-chart-bar-row${activeKey === row.key ? " is-active" : ""}`}
                            style={{ animationDelay: `${index * 40}ms` }}
                            onMouseEnter={() => setActiveKey(row.key)}
                            onMouseLeave={() => setActiveKey(null)}
                        >
                            <span className="shop-chart-bar-label">
                                <span>
                                    <i style={{ background: row.color }} />
                                    {row.label}
                                </span>
                                <strong>{formatCurrency(row.amount)}</strong>
                            </span>
                            <span className="shop-chart-bar-track">
                                <span
                                    className="shop-chart-bar-fill"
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

export default ShopChartModal;
