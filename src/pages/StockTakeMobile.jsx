import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Minus, Plus, QrCode, RotateCcw, Search, ShoppingCart, Trash2, X } from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import "./StockTakeMobile.css";

// Demonstration products for the phone stock take. Remove when an API is connected.
const MOBILE_PRODUCTS = [
    { code: "PRD-1001", name: "Choco Fudge Cake", group: "Cakes", mrp: 450, srate: 420, closing: 12 },
    { code: "PRD-1002", name: "Vanilla Muffin", group: "Bakery", mrp: 80, srate: 70, closing: 30 },
    { code: "PRD-1003", name: "Butter Croissant", group: "Bakery", mrp: 90, srate: 75, closing: 18 },
    { code: "PRD-1004", name: "Red Velvet Slice", group: "Cakes", mrp: 160, srate: 140, closing: 8 },
    { code: "PRD-1005", name: "Chicken Puff", group: "Snacks", mrp: 45, srate: 40, closing: 22 },
    { code: "PRD-1006", name: "Black Forest Cake", group: "Cakes", mrp: 650, srate: 600, closing: 4 },
    { code: "PRD-1007", name: "Salted Chips", group: "Snacks", mrp: 30, srate: 25, closing: 16 },
    { code: "PRD-1008", name: "Chocolate Brownie", group: "Cakes", mrp: 120, srate: 100, closing: 6 },
    { code: "PRD-1009", name: "Blueberry Muffin", group: "Bakery", mrp: 85, srate: 75, closing: 9 },
    { code: "PRD-1010", name: "Garlic Bread", group: "Bakery", mrp: 70, srate: 60, closing: 14 },
    { code: "PRD-1011", name: "Pineapple Pastry", group: "Cakes", mrp: 90, srate: 80, closing: 3 },
    { code: "PRD-1012", name: "Veg Puff", group: "Snacks", mrp: 35, srate: 30, closing: 25 },
    { code: "PRD-1013", name: "Samosa", group: "Snacks", mrp: 20, srate: 15, closing: 40 },
    { code: "PRD-1014", name: "Donut", group: "Bakery", mrp: 60, srate: 50, closing: 11 },
    { code: "PRD-1015", name: "Strawberry Cake", group: "Cakes", mrp: 700, srate: 650, closing: 2 },
    { code: "PRD-1016", name: "Cheese Sandwich", group: "Snacks", mrp: 80, srate: 70, closing: 7 },
    { code: "PRD-1017", name: "Almond Cookie", group: "Bakery", mrp: 25, srate: 20, closing: 50 },
    { code: "PRD-1018", name: "Fruit Cake", group: "Cakes", mrp: 550, srate: 500, closing: 5 },
    { code: "PRD-1019", name: "Masala Peanuts", group: "Snacks", mrp: 40, srate: 35, closing: 36 },
    { code: "PRD-1020", name: "Cream Roll", group: "Bakery", mrp: 45, srate: 40, closing: 15 },
    { code: "PRD-1021", name: "Truffle Cake", group: "Cakes", mrp: 800, srate: 750, closing: 1 },
    { code: "PRD-1022", name: "Banana Chips", group: "Snacks", mrp: 55, srate: 48, closing: 28 },
    { code: "PRD-1023", name: "Mango Drink", group: "Beverages", mrp: 40, srate: 35, closing: 20 },
    { code: "PRD-1024", name: "Fresh Milk", group: "Dairy", mrp: 60, srate: 56, closing: 24 },
    { code: "PRD-1025", name: "Vanilla Scoop", group: "Ice Cream", mrp: 80, srate: 70, closing: 13 },
    { code: "PRD-1026", name: "White Bread", group: "Breads", mrp: 45, srate: 40, closing: 17 },
    { code: "PRD-1027", name: "Butter Cookies", group: "Cookies", mrp: 90, srate: 80, closing: 32 },
    { code: "PRD-1028", name: "Milk Chocolate", group: "Chocolates", mrp: 120, srate: 100, closing: 19 },
    { code: "PRD-1029", name: "Gulab Jamun", group: "Sweets", mrp: 180, srate: 160, closing: 45 },
    { code: "PRD-1030", name: "Namkeen Mixture", group: "Savouries", mrp: 70, srate: 60, closing: 27 },
    { code: "PRD-1031", name: "Orange Juice", group: "Juices", mrp: 50, srate: 45, closing: 10 },
    { code: "PRD-1032", name: "Frozen Paratha", group: "Frozen", mrp: 110, srate: 95, closing: 21 },
    { code: "PRD-1033", name: "Cashew Nuts", group: "Dry Fruits", mrp: 900, srate: 850, closing: 8 },
    { code: "PRD-1034", name: "Garam Masala", group: "Spices", mrp: 75, srate: 65, closing: 6 },
    { code: "PRD-1035", name: "Basmati Rice", group: "Rice", mrp: 140, srate: 125, closing: 35 },
    { code: "PRD-1036", name: "Sunflower Oil", group: "Oils", mrp: 160, srate: 150, closing: 12 },
    { code: "PRD-1037", name: "Assam Tea", group: "Tea", mrp: 220, srate: 200, closing: 16 }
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

const formatStockDate = (date) => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${date.getDate()}/${months[date.getMonth()]}/${date.getFullYear()}`;
};

function StockTakeMobile() {
    const searchRef = useRef(null);
    const listRef = useRef(null);
    const qtyRef = useRef(null);
    const [stockType, setStockType] = useState("Running Stock");
    const [groupSearch, setGroupSearch] = useState("");
    const [showGroupResults, setShowGroupResults] = useState(false);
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
        if (!viewCart && !scannerOpen && !draft) searchRef.current?.focus();
    }, [viewCart, scannerOpen, draft]);

    useEffect(() => {
        if (!draft) return undefined;
        const frame = requestAnimationFrame(() => {
            qtyRef.current?.focus();
            qtyRef.current?.select();
        });
        return () => cancelAnimationFrame(frame);
    }, [draft]);

    useEffect(() => {
        const root = document.documentElement;
        const viewport = window.visualViewport;
        const keyboard = navigator.virtualKeyboard;
        const placeDialog = () => {
            const reported = keyboard?.boundingRect?.height ?? 0;
            const covered = viewport
                ? Math.max(0, window.innerHeight - viewport.offsetTop - viewport.height)
                : 0;
            const height = Math.max(reported, covered);
            const lift = height > 8 ? height + 24 : 0;
            root.style.setProperty("--take-keyboard", `${Math.ceil(lift)}px`);
        };
        if (keyboard) keyboard.overlaysContent = true;
        placeDialog();
        keyboard?.addEventListener("geometrychange", placeDialog);
        viewport?.addEventListener("resize", placeDialog);
        viewport?.addEventListener("scroll", placeDialog);
        const later = [window.setTimeout(placeDialog, 300), window.setTimeout(placeDialog, 700)];
        return () => {
            later.forEach((id) => window.clearTimeout(id));
            keyboard?.removeEventListener("geometrychange", placeDialog);
            viewport?.removeEventListener("resize", placeDialog);
            viewport?.removeEventListener("scroll", placeDialog);
            if (keyboard) keyboard.overlaysContent = false;
            root.style.removeProperty("--take-keyboard");
        };
    }, [draft]);

    const groupNeedle = groupSearch.trim().toLowerCase();
    const allGroups = [...new Set(MOBILE_PRODUCTS.map((product) => product.group))];
    const matchingGroups = groupNeedle
        ? allGroups.filter((group) => group.toLowerCase().includes(groupNeedle))
        : allGroups;
    const visibleProducts = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return MOBILE_PRODUCTS.filter((product) => {
            const inGroup = !groupNeedle || product.group.toLowerCase().includes(groupNeedle);
            if (!inGroup) return false;
            if (!needle) return true;
            return product.name.toLowerCase().includes(needle)
                || product.code.toLowerCase().includes(needle);
        });
    }, [groupNeedle, query]);
    const listedProducts = useMemo(() => {
        const addedOrder = Object.keys(cart).filter((code) => Number(cart[code]) > 0);
        const added = [];
        const remaining = [];
        visibleProducts.forEach((product) => {
            if (Number(cart[product.code]) > 0) added.push(product);
            else remaining.push(product);
        });
        added.sort((left, right) => (
            addedOrder.indexOf(right.code) - addedOrder.indexOf(left.code)
        ));
        return [...added, ...remaining];
    }, [cart, visibleProducts]);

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
        const current = Number(cart[product.code]);
        const editing = current > 0;
        setDraft(product);
        setDraftQty(editing ? current : 1);
        setDraftNote(editing ? notes[product.code] || "" : "");
    };

    const openProductByCode = async () => {
        const needle = query.trim().toLowerCase();
        if (!needle) return;
        const exact = visibleProducts.find((product) => (
            product.code.toLowerCase() === needle || product.name.toLowerCase() === needle
        ));
        const match = exact || (visibleProducts.length === 1 ? visibleProducts[0] : null);
        if (match) {
            openProduct(match);
            return;
        }
        if (visibleProducts.length > 0) return;
        const result = await Swal.fire({
            icon: "info",
            title: "Product not found",
            text: "No product matches that code or name.",
            confirmButtonText: "OK",
            confirmButtonColor: "#6d28d9"
        });
        if (!result.isConfirmed) return;
        setQuery("");
        setViewCart(false);
    };

    const chooseGroup = (group) => {
        setGroupSearch(group);
        setShowGroupResults(false);
    };

    const confirmGroup = () => {
        if (!groupNeedle) return;
        const exact = matchingGroups.filter((group) => group.toLowerCase() === groupNeedle);
        const group = exact.length === 1 ? exact[0] : (matchingGroups.length === 1 ? matchingGroups[0] : null);
        if (group) chooseGroup(group);
    };

    const quantityValue = (value) => {
        const amount = Number(String(value).replace(",", "."));
        if (!Number.isFinite(amount) || amount <= 0) return 1;
        return Math.min(9999.99, Math.round(amount * 100) / 100);
    };

    const stepQty = (value, delta) => {
        const next = Math.round((quantityValue(value) + delta) * 100) / 100;
        if (next > 9999.99) return 9999.99;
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
        setQuery("");
        window.requestAnimationFrame(() => {
            listRef.current?.scrollIntoView({ block: "start" });
        });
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
        setDraft(null);
        if (!viewCart) window.setTimeout(() => searchRef.current?.focus(), 50);
    };

    const placeStock = async () => {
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
        const result = await Swal.fire({
            icon: "success",
            title: "Stock take kept",
            text: "Stock take kept for this session.",
            confirmButtonText: "OK",
            confirmButtonColor: "#6d28d9"
        });
        if (!result.isConfirmed) return;
        setCart({});
        setNotes({});
        setCartQuery("");
        setQuery("");
        setDraft(null);
        setViewCart(false);
    };

    return (
        <div className="take-phone">
            <header className="take-phone-bar">
                <h1>Stock Take</h1>
                <button type="button" className="take-phone-clear-bar" onClick={clearCart}>
                    Clear
                </button>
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
                            <div className="take-phone-card has-qty has-tools" key={product.code}>
                                <button type="button" className="take-phone-card-main" onClick={() => openProduct(product)}>
                                    <span className="take-phone-card-copy">
                                        <strong>{index + 1}. {product.name}</strong>
                                        <span>PrdCode: {product.code}</span>
                                        <span>MRP : {formatMoney(product.mrp)}</span>
                                        <span>SRate : {formatMoney(product.srate)}</span>
                                    </span>
                                </button>
                                <span className="take-phone-card-side">
                                    <span className="take-phone-card-qty-row">
                                        <em>{formatQty(cart[product.code])}</em>
                                        <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeProduct(product)}>
                                            <Trash2 size={16} />
                                        </button>
                                    </span>
                                    <span>
                                        <small>Closing Stock</small>
                                        <strong>{formatQty(product.closing)}</strong>
                                    </span>
                                    <span className={Number(cart[product.code]) - Number(product.closing) < 0 ? "is-short" : ""}>
                                        <small>Balance</small>
                                        <strong>{formatQty(Number(cart[product.code]) - Number(product.closing))}</strong>
                                    </span>
                                </span>
                            </div>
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
                <label className="take-phone-group-search">
                    <span className="take-phone-sr">Search group</span>
                    <input
                        type="search"
                        value={groupSearch}
                        placeholder="Search group..."
                        aria-label="Search group"
                        onChange={(event) => {
                            setGroupSearch(event.target.value);
                            setShowGroupResults(true);
                        }}
                        onFocus={() => setShowGroupResults(true)}
                        onBlur={() => setShowGroupResults(false)}
                        onKeyDown={(event) => {
                            if (event.key !== "Enter") return;
                            event.preventDefault();
                            confirmGroup();
                        }}
                    />
                    {showGroupResults && (
                        <ul className="list-group product-dropdown">
                            {matchingGroups.length > 0 ? (
                                matchingGroups.map((group) => (
                                    <li
                                        key={group}
                                        className="list-group-item list-group-item-action"
                                        onMouseDown={(event) => event.preventDefault()}
                                        onClick={() => chooseGroup(group)}
                                    >
                                        {group}
                                    </li>
                                ))
                            ) : (
                                <li className="list-group-item text-muted">No groups found</li>
                            )}
                        </ul>
                    )}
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

            <div className="take-phone-list" ref={listRef}>
                {listedProducts.length === 0 && (
                    <p className="take-phone-empty">No products found.</p>
                )}
                {listedProducts.map((product) => {
                    const actual = Number(cart[product.code]);
                    const hasActual = actual > 0;
                    const productNumber = MOBILE_PRODUCTS.findIndex((item) => item.code === product.code) + 1;
                    return (
                    <div className={`take-phone-card${hasActual ? " has-qty" : ""}`} key={product.code}>
                        <button type="button" className="take-phone-card-main" onClick={() => openProduct(product)}>
                            <span className="take-phone-card-copy">
                                <strong>{productNumber}. {product.name}</strong>
                                <span>PrdCode: {product.code}</span>
                                <span>MRP : {formatMoney(product.mrp)}</span>
                                <span>SRate : {formatMoney(product.srate)}</span>
                            </span>
                        </button>
                        {hasActual && (
                            <span className="take-phone-card-side">
                                <span className="take-phone-card-qty-row">
                                    <em>{formatQty(actual)}</em>
                                    <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeProduct(product)}>
                                        <Trash2 size={16} />
                                    </button>
                                </span>
                                <span>
                                    <small>Closing Stock</small>
                                    <strong>{formatQty(product.closing)}</strong>
                                </span>
                                <span className={actual - Number(product.closing) < 0 ? "is-short" : ""}>
                                    <small>Balance</small>
                                    <strong>{formatQty(actual - Number(product.closing))}</strong>
                                </span>
                            </span>
                        )}
                    </div>
                    );
                })}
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
                    View stock
                    <span className="take-phone-stock-count" aria-label={`${itemCount} items`}>{itemCount}</span>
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
                        <div className="take-phone-dialog-body">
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
                                ref={qtyRef}
                                className="take-phone-qty-input"
                                inputMode="decimal"
                                aria-label="Quantity"
                                value={draftQty}
                                onFocus={(event) => event.target.select()}
                                onChange={(event) => {
                                    const next = event.target.value.replace(",", ".");
                                    if (next === "" || /^\d{0,4}(\.\d{0,2})?$/.test(next)) setDraftQty(next);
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
