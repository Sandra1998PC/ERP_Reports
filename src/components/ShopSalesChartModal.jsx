import { useEffect, useMemo, useState } from "react";
import { Modal } from "react-bootstrap";
import { X } from "lucide-react";
import "./ShopSalesChartModal.css";

const DEFAULT_SERIES = [
    { key: "advance", label: "Advance", color: "#7c3aed" },
    { key: "balance", label: "Balance", color: "#c4b5fd" },
    { key: "bill", label: "Bill Amount", color: "#94a3b8" }
];

const formatAmount = (value) => new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2
}).format(Number(value) || 0);

const niceScale = (maxValue) => {
    if (maxValue <= 0) return { max: 100, step: 20 };

    const rough = maxValue / 6;
    const power = 10 ** Math.floor(Math.log10(rough));
    const residual = rough / power;
    const niceResidual = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 3 ? 3 : residual <= 5 ? 5 : 10;
    const step = niceResidual * power;
    const max = Math.ceil(maxValue / step) * step;
    return { max, step };
};

function ShopSalesChartModal({
    rows,
    show,
    onClose,
    title = "Shop Sales Breakdown",
    amountLabel = "Bill Amount",
    emptyMessage = "No shops with sales amounts for this period.",
    chartLabel = "Shop sales breakdown chart"
}) {
    const [hideZero, setHideZero] = useState(true);
    const [drawn, setDrawn] = useState(false);
    const SERIES = DEFAULT_SERIES.map((series) => (
        series.key === "bill" ? { ...series, label: amountLabel } : series
    ));

    useEffect(() => {
        if (!show) {
            setDrawn(false);
            return undefined;
        }

        setHideZero(true);
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    }, [show]);

    const shops = useMemo(() => {
        const prepared = (rows || []).map((row) => {
            const bill = Math.max(Number(row.bill) || 0, 0);
            const advance = Math.max(Number(row.advance) || 0, 0);
            const balance = Math.max(Number(row.balance) || 0, 0);
            const name = row.shopName || row.shopAlias || "Shop";
            const alias = row.shopAlias && row.shopAlias !== row.shopName ? row.shopAlias : "";
            return {
                id: row.shopId,
                name,
                alias,
                label: alias ? `${name} (${alias})` : name,
                bill,
                advance,
                balance,
                total: bill + advance + balance
            };
        });

        return prepared
            .filter((shop) => !hideZero || shop.total > 0)
            .sort((left, right) => right.total - left.total || String(left.label).localeCompare(String(right.label)));
    }, [rows, hideZero]);

    const peak = shops.reduce((highest, shop) => Math.max(highest, shop.total), 0);
    const scale = niceScale(peak);
    const ticks = [];
    for (let value = 0; value <= scale.max + scale.step / 2; value += scale.step) {
        ticks.push(value);
    }

    const activeCount = (rows || []).filter((row) => (
        Math.max(Number(row.bill) || 0, 0)
        + Math.max(Number(row.advance) || 0, 0)
        + Math.max(Number(row.balance) || 0, 0)
    ) > 0).length;

    return (
        <Modal
            show={show}
            onHide={onClose}
            centered
            dialogClassName="shop-sales-chart-dialog"
        >
            <Modal.Body className={`shop-sales-chart-body${drawn ? " is-drawn" : ""}`}>
                <div className="shop-sales-chart-top">
                    <div>
                        <h5>{title}</h5>
                        <span>
                            Showing {hideZero ? activeCount : (rows || []).length} {hideZero
                                ? ((hideZero ? activeCount : 0) === 1 ? "active shop" : "active shops")
                                : ((rows || []).length === 1 ? "shop" : "shops")}
                            {" · "}Sorted highest to lowest
                        </span>
                    </div>
                    <button
                        type="button"
                        className="shop-sales-chart-close"
                        onClick={onClose}
                        aria-label="Close chart"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="shop-sales-chart-tools">
                    <ul className="shop-sales-chart-legend">
                        {SERIES.map((series) => (
                            <li key={series.key}>
                                <i style={{ background: series.color }} />
                                {series.label}
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        className={`shop-sales-chart-toggle${hideZero ? " is-on" : ""}`}
                        role="switch"
                        aria-checked={hideZero}
                        onClick={() => setHideZero((current) => !current)}
                    >
                        <span className="shop-sales-chart-switch" />
                        Hide zero-value shops
                    </button>
                </div>

                {shops.length === 0 ? (
                    <p className="shop-sales-chart-empty">{emptyMessage}</p>
                ) : (
                    <div className="shop-sales-chart-plot" role="img" aria-label={chartLabel}>
                        <div className="shop-sales-chart-rows">
                            {shops.map((shop) => (
                                <div className="shop-sales-chart-row" key={shop.id}>
                                    <span className="shop-sales-chart-name" title={shop.label}>
                                        <strong>{shop.name}</strong>
                                        {shop.alias ? <em>{shop.alias}</em> : null}
                                    </span>
                                    <div className="shop-sales-chart-track">
                                        <div
                                            className="shop-sales-chart-stack"
                                            style={{ width: drawn && scale.max > 0 ? `${(shop.total / scale.max) * 100}%` : "0%" }}
                                        >
                                            {SERIES.map((series) => (
                                                shop[series.key] > 0 ? (
                                                    <span
                                                        key={series.key}
                                                        style={{
                                                            width: `${(shop[series.key] / shop.total) * 100}%`,
                                                            background: series.color
                                                        }}
                                                        title={`${shop.label}: ${series.label} ${formatAmount(shop[series.key])}`}
                                                    />
                                                ) : null
                                            ))}
                                        </div>
                                        <strong>{formatAmount(shop.total)}</strong>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="shop-sales-chart-axis">
                            <span />
                            <div>
                                {ticks.map((tick) => (
                                    <em
                                        key={tick}
                                        style={{ left: `${(tick / scale.max) * 100}%` }}
                                    >
                                        {formatAmount(tick)}
                                    </em>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </Modal.Body>
        </Modal>
    );
}

export default ShopSalesChartModal;
