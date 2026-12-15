import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Minus, Pencil, Plus, QrCode, RotateCcw, Search, ShoppingCart, Trash2, X } from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import "./StockTakeMobile.css";

// Demonstration products for the phone stock take. Remove when an API is connected.
const MOBILE_PRODUCTS = [
    { code: "PRD-1001", name: "Choco Fudge Cake", group: "Cakes", mrp: 450, srate: 420 },
    { code: "PRD-1002", name: "Vanilla Muffin", group: "Bakery", mrp: 80, srate: 70 },
    { code: "PRD-1003", name: "Butter Croissant", group: "Bakery", mrp: 90, srate: 75 },
    { code: "PRD-1004", name: "Red Velvet Slice", group: "Cakes", mrp: 160, srate: 140 },
    { code: "PRD-1005", name: "Chicken Puff", group: "Snacks", mrp: 45, srate: 40 },
    { code: "PRD-1006", name: "Black Forest Cake", group: "Cakes", mrp: 650, srate: 600 },
    { code: "PRD-1007", name: "Salted Chips", group: "Snacks", mrp: 30, srate: 25 }
];

const PRODUCT_GROUPS = [
    "ALL",
    ...new Set(MOBILE_PRODUCTS.map((product) => product.group))
];

const formatMoney = (value) => `₹ ${Number(value).toFixed(2)}`;

const formatQty = (value) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return "0.0";
    return number.toLocaleString("en-IN", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2
    });
};

const formatLineQty = (value) => {
    const number = Number(value);
    return Number.isInteger(number) ? String(number) : formatQty(number);
};

const formatStockDate = (date) => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${date.getDate()}/${months[date.getMonth()]}/${date.getFullYear()}`;
};

function StockTakeMobile() {
    const searchRef = useRef(null);
    const [stockType, setStockType] = useState("Running Stock");
    const [group, setGroup] = useState("ALL");
    const [query, setQuery] = useState("");
    const [cart, setCart] = useState({});
    const [notes, setNotes] = useState({});
    const [draft, setDraft] = useState(null);
    const [draftQty, setDraftQty] = useState(1);
    const [draftNote, setDraftNote] = useState("");
    const [viewCart, setViewCart] = useState(false);
    const [cartQuery, setCartQuery] = useState("");
    const [detailsOpen, setDetailsOpen] = useState(true);
    const [scannerOpen, setScannerOpen] = useState(false);
    const stockDate = useMemo(() => formatStockDate(new Date()), []);

    useEffect(() => {
        if (!viewCart && !scannerOpen) searchRef.current?.focus();
    }, [viewCart, scannerOpen]);

    const visibleProducts = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return MOBILE_PRODUCTS.filter((product) => {
            const inGroup = group === "ALL" || product.group === group;
            if (!inGroup) return false;
            if (!needle) return true;
            return product.name.toLowerCase().includes(needle)
                || product.code.toLowerCase().includes(needle);
        });
    }, [group, query]);

    const cartProducts = useMemo(
        () => MOBILE_PRODUCTS.filter((product) => Number(cart[product.code]) > 0),
        [cart]
    );
    const shownCart = useMemo(() => {
        const needle = cartQuery.trim().toLowerCase();
        if (!needle) return cartProducts;
        return cartProducts.filter((product) => (
            product.name.toLowerCase().includes(needle)
            || product.code.toLowerCase().includes(needle)
        ));
    }, [cartProducts, cartQuery]);
    const itemCount = cartProducts.length;
    const totalQty = cartProducts.reduce((sum, product) => sum + Number(cart[product.code]), 0);
    const totalAmount = cartProducts.reduce(
        (sum, product) => sum + Number(cart[product.code]) * product.srate,
        0
    );

    const openProduct = (product) => {
        const editing = Number(cart[product.code]) > 0;
        setDraft(product);
        setDraftQty(editing ? Number(cart[product.code]) : 1);
        setDraftNote(editing ? notes[product.code] || "" : "");
    };

    const openProductByCode = () => {
        const needle = query.trim().toLowerCase();
        if (!needle) return;
        const exact = visibleProducts.find((product) => product.code.toLowerCase() === needle);
        const byCode = visibleProducts.filter((product) => product.code.toLowerCase().includes(needle));
        const match = exact || (byCode.length === 1 ? byCode[0] : null);
        if (match) openProduct(match);
    };

    const quantityValue = (value) => {
        const amount = Number(String(value).replace(",", "."));
        if (!Number.isFinite(amount) || amount <= 0) return 1;
        return Math.round(amount * 100) / 100;
    };

    const stepQty = (value, delta) => {
        const next = Math.round((quantityValue(value) + delta) * 100) / 100;
        return next > 0 ? next : 0.01;
    };

    const addToCart = () => {
        if (!draft) return;
        const editing = Number(cart[draft.code]) > 0;
        const quantity = quantityValue(draftQty);
        setDraftQty(quantity);
        setCart((current) => ({ ...current, [draft.code]: quantity }));
        if (editing) {
            const narration = draftNote.trim();
            setNotes((current) => {
                const next = { ...current };
                if (narration) next[draft.code] = narration;
                else delete next[draft.code];
                return next;
            });
        }
        setDraft(null);
    };

    const removeProduct = async (product) => {
        const result = await Swal.fire({
            title: "Remove item?",
            text: `Remove ${product.name} from this stock take?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Remove",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#e11d48",
            cancelButtonColor: "#64748b",
            focusCancel: true
        });
        if (!result.isConfirmed) return;
        setCart((current) => {
            const next = { ...current };
            delete next[product.code];
            return next;
        });
        setNotes((current) => {
            const next = { ...current };
            delete next[product.code];
            return next;
        });
    };

    const clearCart = async () => {
        if (itemCount === 0) return;
        const result = await Swal.fire({
            title: "Clear products?",
            text: "Remove every product from this stock take?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Clear",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#e11d48",
            cancelButtonColor: "#64748b",
            focusCancel: true
        });
        if (!result.isConfirmed) return;
        setCart({});
        setNotes({});
        setCartQuery("");
    };

    const placeStock = () => {
        if (itemCount === 0) {
            Swal.fire({
                icon: "info",
                title: "No products",
                text: "Add products before placing stock.",
                confirmButtonText: "OK",
                confirmButtonColor: "#6d28d9"
            });
            return;
        }
        Swal.fire({
            icon: "success",
            title: "Stock take kept",
            text: "Stock take kept for this session.",
            confirmButtonText: "OK",
            confirmButtonColor: "#6d28d9"
        });
    };

    return (
        <div className="take-phone">
            <header className="take-phone-bar">
                <h1>Stock Take</h1>
            </header>

            {viewCart ? (
                <div className="take-phone-cart">
                    <div className="take-phone-cart-tools">
                        <span className="take-phone-cart-mark" aria-label={`${itemCount} products`}>
                            <ShoppingCart size={26} />
                            <strong>{itemCount}</strong>
                        </span>
                        <label className="take-phone-cart-search">
                            <Search size={18} />
                            <span className="take-phone-sr">Search cart by product code or name</span>
                            <input
                                type="search"
                                value={cartQuery}
                                placeholder="Search code or name"
                                onChange={(event) => setCartQuery(event.target.value)}
                            />
                        </label>
                        <button
                            type="button"
                            className="take-phone-refresh"
                            aria-label="Refresh"
                            onClick={() => {
                                setCartQuery("");
                                setDetailsOpen(true);
                            }}
                        >
                            <RotateCcw size={22} />
                        </button>
                    </div>

                    <div className="take-phone-actions">
                        <button type="button" className="take-phone-clear" aria-label="Clear products" onClick={clearCart}>
                            <Trash2 size={18} />
                        </button>
                        <button type="button" className="take-phone-add" onClick={() => setViewCart(false)}>
                            Add products
                        </button>
                        <button type="button" className="take-phone-place" onClick={placeStock}>
                            Place stock
                        </button>
                    </div>

                    <section className={`take-phone-details${detailsOpen ? " is-open" : ""}`}>
                        <button type="button" className="take-phone-details-toggle" onClick={() => setDetailsOpen((open) => !open)}>
                            <span>Stock Details</span>
                            <ChevronDown size={18} />
                        </button>
                        {detailsOpen && (
                            <div className="take-phone-stats">
                                <p><span>Date</span><strong>{stockDate}</strong></p>
                                <p><span>Qty</span><strong>{formatQty(totalQty)}</strong></p>
                                <p><span>Amount</span><strong>{formatMoney(totalAmount)}</strong></p>
                            </div>
                        )}
                    </section>

                    <div className="take-phone-list">
                        {shownCart.length === 0 && (
                            <p className="take-phone-empty">
                                {itemCount === 0 ? "No products in the cart." : "No products found."}
                            </p>
                        )}
                        {shownCart.map((product, index) => (
                            <article className="take-phone-line" key={product.code}>
                                <div className="take-phone-line-copy">
                                    <strong>
                                        <span>{index + 1}. {product.name}</span>
                                        <em>{formatLineQty(cart[product.code])}</em>
                                    </strong>
                                    <span>PrdCode : {product.code}</span>
                                    <span>MRP : {formatMoney(product.mrp)}</span>
                                    <span>SRATE : {formatMoney(product.srate)}</span>
                                    {notes[product.code] && (
                                        <span className="take-phone-line-note">{notes[product.code]}</span>
                                    )}
                                </div>
                                <div className="take-phone-line-actions">
                                    <button type="button" aria-label={`Edit ${product.name}`} onClick={() => openProduct(product)}>
                                        <Pencil size={18} />
                                    </button>
                                    <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeProduct(product)}>
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            ) : (
            <>
            <div className="take-phone-tools">
                <label className="take-phone-group">
                    <span className="take-phone-sr">Stock type</span>
                    <select
                        value={stockType}
                        aria-label="Stock type"
                        onChange={(event) => setStockType(event.target.value)}
                    >
                        <option>Running Stock</option>
                        <option>Opening Stock</option>
                    </select>
                </label>
                <label className="take-phone-group">
                    <span className="take-phone-sr">Group</span>
                    <select
                        value={group}
                        aria-label="Group"
                        onChange={(event) => {
                            setGroup(event.target.value);
                            setViewCart(false);
                        }}
                    >
                        {PRODUCT_GROUPS.map((item) => (
                            <option key={item} value={item}>{item === "ALL" ? "All" : item}</option>
                        ))}
                    </select>
                </label>
            </div>

            <label className="take-phone-search">
                <span className="take-phone-sr">Search by product code or name</span>
                <input
                    ref={searchRef}
                    type="search"
                    value={query}
                    placeholder="Search code or name"
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key !== "Enter") return;
                        event.preventDefault();
                        openProductByCode();
                    }}
                />
            </label>

            <div className="take-phone-list">
                {visibleProducts.length === 0 && (
                    <p className="take-phone-empty">No products found.</p>
                )}
                {visibleProducts.map((product, index) => (
                    <button
                        type="button"
                        className="take-phone-card"
                        key={product.code}
                        onClick={() => openProduct(product)}
                    >
                        <span className="take-phone-card-copy">
                            <strong>{index + 1}. {product.name}</strong>
                            <span>PrdCode: {product.code}</span>
                            <span>MRP : {formatMoney(product.mrp)}</span>
                            <span>SRATE : {formatMoney(product.srate)}</span>
                        </span>
                        {Number(cart[product.code]) > 0 && (
                            <span className="take-phone-qty">{formatQty(cart[product.code])}</span>
                        )}
                    </button>
                ))}
            </div>

            <div className="take-phone-summary">
                <button type="button" className="take-phone-scan" aria-label="Open scanner" onClick={() => setScannerOpen(true)}>
                    <QrCode size={22} />
                </button>
                <div>
                    <p><span>Items:</span> {itemCount}</p>
                    <p><span>Total Qty:</span> {formatQty(totalQty)}</p>
                </div>
                <button type="button" onClick={() => setViewCart(true)}>
                    View cart
                    <span aria-hidden="true">&gt;</span>
                </button>
            </div>
            </>
            )}

            {scannerOpen && (
                <div className="take-phone-scanner" role="dialog" aria-modal="true" aria-labelledby="take-phone-scanner-title">
                    <header>
                        <h2 id="take-phone-scanner-title">Scan product</h2>
                        <button type="button" aria-label="Close scanner" onClick={() => setScannerOpen(false)}>
                            <X size={20} />
                        </button>
                    </header>
                    <div className="take-phone-viewfinder" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                        <span />
                        <i />
                    </div>
                    <p>Point the camera at a barcode</p>
                </div>
            )}

            {draft && (
                <div className="take-phone-shade" role="presentation" onClick={() => setDraft(null)}>
                    <div
                        className="take-phone-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="take-phone-dialog-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h2 id="take-phone-dialog-title">
                            {Number(cart[draft.code]) > 0 ? "Edit quantity" : "Add to cart"}
                        </h2>
                        <div className="take-phone-dialog-product">
                            <strong>{draft.name}</strong>
                            <span>{formatMoney(draft.srate)}</span>
                            <span>{draft.code}</span>
                        </div>
                        {Number(cart[draft.code]) > 0 && (
                            <label className="take-phone-narration">
                                <span>Narration</span>
                                <textarea
                                    rows={2}
                                    value={draftNote}
                                    placeholder="Add a note for this product"
                                    onChange={(event) => setDraftNote(event.target.value)}
                                />
                            </label>
                        )}
                        <div className="take-phone-stepper">
                            <button
                                type="button"
                                className="is-minus"
                                aria-label="Decrease quantity"
                                onClick={() => setDraftQty((qty) => stepQty(qty, -1))}
                            >
                                <Minus size={18} />
                            </button>
                            <input
                                className="take-phone-qty-input"
                                inputMode="decimal"
                                aria-label="Quantity"
                                value={draftQty}
                                onFocus={(event) => event.target.select()}
                                onChange={(event) => {
                                    const next = event.target.value.replace(",", ".");
                                    if (next === "" || /^\d*\.?\d{0,2}$/.test(next)) setDraftQty(next);
                                }}
                                onBlur={() => setDraftQty(quantityValue(draftQty))}
                            />
                            <button
                                type="button"
                                className="is-plus"
                                aria-label="Increase quantity"
                                onClick={() => setDraftQty((qty) => stepQty(qty, 1))}
                            >
                                <Plus size={18} />
                            </button>
                        </div>
                        <div className="take-phone-dialog-actions">
                            <button type="button" onClick={() => setDraft(null)}>Cancel</button>
                            <button type="button" onClick={addToCart}>
                                {Number(cart[draft.code]) > 0 ? "Update" : "Add to cart"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default StockTakeMobile;
