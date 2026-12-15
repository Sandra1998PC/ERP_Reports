import { useMemo, useRef, useState } from "react";
import { Minus, Plus, QrCode, Search } from "lucide-react";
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

const formatQty = (value) => Number(value).toFixed(1);

function StockTakeMobile() {
    const searchRef = useRef(null);
    const [group, setGroup] = useState("ALL");
    const [query, setQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const [cart, setCart] = useState({});
    const [draft, setDraft] = useState(null);
    const [draftQty, setDraftQty] = useState(1);
    const [viewCart, setViewCart] = useState(false);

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

    const cartProducts = MOBILE_PRODUCTS.filter((product) => Number(cart[product.code]) > 0);
    const shownProducts = viewCart ? cartProducts : visibleProducts;
    const itemCount = cartProducts.length;
    const totalQty = cartProducts.reduce((sum, product) => sum + Number(cart[product.code]), 0);

    const openSearch = () => {
        setViewCart(false);
        setSearchOpen(true);
        window.setTimeout(() => searchRef.current?.focus(), 0);
    };

    const openProduct = (product) => {
        setDraft(product);
        setDraftQty(Number(cart[product.code]) > 0 ? Number(cart[product.code]) : 1);
    };

    const addToCart = () => {
        if (!draft) return;
        setCart((current) => ({ ...current, [draft.code]: draftQty }));
        setDraft(null);
    };

    return (
        <div className="take-phone">
            <header className="take-phone-bar">
                <h1>Stock Take</h1>
            </header>

            <div className="take-phone-tools">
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
                <button type="button" className="take-phone-search-launch" onClick={openSearch}>
                    <Search size={18} />
                    <span>Search</span>
                </button>
            </div>

            {searchOpen && (
                <label className="take-phone-search">
                    <span className="take-phone-sr">Search by product code or name</span>
                    <input
                        ref={searchRef}
                        type="search"
                        value={query}
                        placeholder="Search code or name"
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </label>
            )}

            <div className="take-phone-list">
                {shownProducts.length === 0 && (
                    <p className="take-phone-empty">
                        {viewCart ? "No products in the cart." : "No products found."}
                    </p>
                )}
                {shownProducts.map((product, index) => (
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
                <button type="button" className="take-phone-scan" aria-label="Search product" onClick={openSearch}>
                    <QrCode size={22} />
                </button>
                <div>
                    <p><span>Items:</span> {itemCount}</p>
                    <p><span>Total Qty:</span> {formatQty(totalQty)}</p>
                </div>
                <button type="button" onClick={() => setViewCart((current) => !current)}>
                    {viewCart ? "Products" : "View cart"}
                    <span aria-hidden="true">&gt;</span>
                </button>
            </div>

            {draft && (
                <div className="take-phone-shade" role="presentation" onClick={() => setDraft(null)}>
                    <div
                        className="take-phone-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="take-phone-dialog-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h2 id="take-phone-dialog-title">Add to cart</h2>
                        <div className="take-phone-dialog-product">
                            <strong>{draft.name}</strong>
                            <span>{formatMoney(draft.srate)}</span>
                            <span>{draft.code}</span>
                        </div>
                        <div className="take-phone-stepper">
                            <button
                                type="button"
                                className="is-minus"
                                aria-label="Decrease quantity"
                                onClick={() => setDraftQty((qty) => Math.max(1, qty - 1))}
                            >
                                <Minus size={18} />
                            </button>
                            <strong>{draftQty}</strong>
                            <button
                                type="button"
                                className="is-plus"
                                aria-label="Increase quantity"
                                onClick={() => setDraftQty((qty) => qty + 1)}
                            >
                                <Plus size={18} />
                            </button>
                        </div>
                        <div className="take-phone-dialog-actions">
                            <button type="button" onClick={() => setDraft(null)}>Cancel</button>
                            <button type="button" onClick={addToCart}>Add to cart</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default StockTakeMobile;
