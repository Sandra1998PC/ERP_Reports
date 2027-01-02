import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Spinner } from "react-bootstrap";
import {
    ArrowLeft,
    ArrowLeftRight,
    ArrowRight,
    Cake,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CupSoda,
    Factory,
    Funnel,
    Hand,
    Heart,
    LayoutGrid,
    MapPin,
    Milk,
    Minus,
    Package,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    ShoppingCart,
    SquarePen,
    StickyNote,
    Trash2,
    X
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import { AppShellContext } from "../components/AppShell";
import BranchModal from "../components/BranchModal";
import { getProductListAPI } from "../services/allAPIs";
import shopOrderHero from "../assets/shop-order-hero.png";
import "./ShopOrder.css";


const BRANCH_STORAGE_KEY = "shopOrderBranch";
const SHOP_SPARKLES = ["a", "b", "c", "d", "e", "f", "g", "h"];

const ShopArt = () => (
    <div className="so-hero-art" aria-hidden="true">
        <img className="so-hero-cart" src={shopOrderHero} alt="" />
        {SHOP_SPARKLES.map((id) => (
            <span key={id} className={`so-sparkle so-sparkle-${id}`} />
        ))}
    </div>
);
const ORDER_TYPES = ["Shop Delivery / Counter Order", "Pickup", "Home Delivery"];
const PRODUCTION_UNITS = ["Main Kitchen", "Cake Unit", "Bakery Unit"];
const DESKTOP_PAGE_SIZE = 12;
const ITEM_NOTE_LIMIT = 250;

// DEMO ONLY: sample product images for 50 codes. Remove this array after the demonstration.
const DEMO_PRODUCT_IMAGES = [
    { image: "/images/products/1076.jpg", code: "1076" },
    { image: "/images/products/1572.jpg", code: "1572" },
    { image: "/images/products/1175.jpg", code: "1175" },
    { image: "/images/products/1512.jpg", code: "1512" },
    { image: "/images/products/1062.jpg", code: "1062" },
    { image: "/images/products/1022.jpg", code: "1022" },
    { image: "/images/products/1484.jpg", code: "1484" },
    { image: "/images/products/1470.jpg", code: "1470" },
    { image: "/images/products/1526.jpg", code: "1526" },
    { image: "/images/products/1037.jpg", code: "1037" },
    { image: "/images/products/1270.jpg", code: "1270" },
    { image: "/images/products/1083.jpg", code: "1083" },
    { image: "/images/products/1229.jpg", code: "1229" },
    { image: "/images/products/1047.jpg", code: "1047" },
    { image: "/images/products/1296.jpg", code: "1296" },
    { image: "/images/products/1371.jpg", code: "1371" },
    { image: "/images/products/1086.jpg", code: "1086" },
    { image: "/images/products/1088.jpg", code: "1088" },
    { image: "/images/products/1249.jpg", code: "1249" },
    { image: "/images/products/1260.jpg", code: "1260" },
    { image: "/images/products/1038.jpg", code: "1038" },
    { image: "/images/products/1208.jpg", code: "1208" },
    { image: "/images/products/1525.jpg", code: "1525" },
    { image: "/images/products/1300.jpg", code: "1300" },
    { image: "/images/products/1433.jpg", code: "1433" },
    { image: "/images/products/1012.jpg", code: "1012" },
    { image: "/images/products/1079.jpg", code: "1079" },
    { image: "/images/products/1104.jpg", code: "1104" },
    { image: "/images/products/1498.jpg", code: "1498" },
    { image: "/images/products/1087.jpg", code: "1087" },
    { image: "/images/products/1513.jpg", code: "1513" },
    { image: "/images/products/1476.jpg", code: "1476" },
    { image: "/images/products/1150.jpg", code: "1150" },
    { image: "/images/products/1019.jpg", code: "1019" },
    { image: "/images/products/1297.jpg", code: "1297" },
    { image: "/images/products/1115.jpg", code: "1115" },
    { image: "/images/products/1032.jpg", code: "1032" },
    { image: "/images/products/1530.jpg", code: "1530" },
    { image: "/images/products/1310.jpg", code: "1310" },
    { image: "/images/products/1066.jpg", code: "1066" },
    { image: "/images/products/1570.jpg", code: "1570" },
    { image: "/images/products/1510.jpg", code: "1510" },
    { image: "/images/products/1201.jpg", code: "1201" },
    { image: "/images/products/1075.jpg", code: "1075" },
    { image: "/images/products/1252.jpg", code: "1252" },
    { image: "/images/products/1423.jpg", code: "1423" },
    { image: "/images/products/1155.jpg", code: "1155" },
    { image: "/images/products/1160.jpg", code: "1160" },
    { image: "/images/products/10579.jpg", code: "10579" },
    { image: "/images/products/1044.jpg", code: "1044" }
];

const demoProductImage = (code) => (
    DEMO_PRODUCT_IMAGES.find((item) => item.code === String(code || "").trim())?.image || ""
);

const productImageSrc = (value) => {
    const image = String(value || "").trim();
    if (!image) return "";
    if (/^(https?:|data:|\/)/i.test(image)) return image;
    if (/^[A-Za-z0-9+/=\s]+$/.test(image) && image.replace(/\s/g, "").length > 80) {
        return `data:image/jpeg;base64,${image.replace(/\s/g, "")}`;
    }
    return image;
};

const getFinancialYearId = (date = new Date()) => {
    const year = date.getFullYear();
    return String(date.getMonth() >= 3 ? year : year - 1);
};

const readRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

const mapProduct = (row) => ({
    id: String(row.PRDID ?? row.PRDCODE ?? "").trim(),
    code: String(row.PRDCODE ?? "").trim(),
    name: String(row.PRDNAME ?? "").trim(),
    barcode: String(row.BARCODE ?? "").trim(),
    group: String(row.GROUP ?? "").trim(),
    stock: Number(row.STOCK) || 0,
    mrp: Number(row.MRP) || 0,
    srate: Number(row.SRATE) || 0,
    image: productImageSrc(row.IMAGEDATA ?? row.IMAGE ?? row.IMAGEPATH ?? row.PRDIMAGE ?? "")
});

const formatMoney = (value) => `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
})}`;

const formatPopupMoney = (value) => `₹ ${Number(value || 0).toFixed(2)}`;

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

const scrollNoteIntoView = (event) => {
    const field = event.currentTarget;
    const reveal = () => field.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    reveal();
    window.setTimeout(reveal, 300);
};

const formatQty = (value) => {
    const amount = Number(value) || 0;
    return Number.isInteger(amount) ? String(amount) : amount.toLocaleString("en-IN", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2
    });
};

const PRODUCT_LOOKS = [
    { test: /glove/i, Icon: Hand },
    { test: /bin|garbage|trash/i, Icon: Trash2 },
    { test: /cake|fondant|tier/i, Icon: Cake },
    { test: /bottle|storys|syrup|essence/i, Icon: Milk },
    { test: /glass|cup/i, Icon: CupSoda },
    { test: /box|container|paper|basket/i, Icon: Package }
];

const productIcon = (product) => {
    const haystack = `${product.name} ${product.group}`;
    return PRODUCT_LOOKS.find((item) => item.test.test(haystack))?.Icon || Package;
};

const stockTone = (stock) => {
    if (stock <= 0) return "is-empty";
    if (stock <= 5) return "is-low";
    return "is-ok";
};

const stockLabel = (stock) => {
    if (stock <= 0) return `Stock: ${formatQty(stock)} units`;
    if (stock <= 5) return `Stock: ${formatQty(stock)} units`;
    return `In Stock • ${formatQty(stock)} units`;
};

const ProductThumb = ({ product, listing = false }) => {
    const image = product.image || demoProductImage(product.code);
    const [failedSrc, setFailedSrc] = useState("");
    const Icon = productIcon(product);
    const thumbClass = `so-thumb${listing ? " is-listing" : ""}`;

    if (image && failedSrc !== image) {
        return (
            <span className={`${thumbClass} has-image`}>
                <img
                    src={image}
                    alt=""
                    onError={() => setFailedSrc(image)}
                />
            </span>
        );
    }

    return (
        <span className={thumbClass} aria-hidden="true">
            <Icon size={listing ? 36 : 32} />
        </span>
    );
};

const readStoredBranch = () => {
    try {
        const stored = JSON.parse(localStorage.getItem(BRANCH_STORAGE_KEY) || "null");
        if (!stored || stored.SHOPID == null || stored.SHOPID === "" || !stored.dbCode) return null;
        return stored;
    } catch {
        return null;
    }
};

const storageKey = (kind, dbCode, shopId) => `shopOrder:${kind}:${dbCode}:${shopId}`;

const readStoredLines = (kind, dbCode, shopId) => {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey(kind, dbCode, shopId)) || "[]");
        return Array.isArray(stored) ? stored : [];
    } catch {
        return [];
    }
};

const writeStoredLines = (kind, dbCode, shopId, lines) => {
    const key = storageKey(kind, dbCode, shopId);
    if (!lines.length) {
        localStorage.removeItem(key);
        return;
    }
    localStorage.setItem(key, JSON.stringify(lines));
};

const pruneShopOrderStorage = () => {
    const keys = [];
    for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key?.startsWith("shopOrder:")) keys.push(key);
    }
    keys.forEach((key) => {
        try {
            const stored = JSON.parse(localStorage.getItem(key) || "[]");
            if (!Array.isArray(stored) || stored.length === 0) localStorage.removeItem(key);
        } catch {
            localStorage.removeItem(key);
        }
    });
};

const usePhoneLayout = () => {
    const query = "(max-width: 768px)";
    const [isPhone, setIsPhone] = useState(() => window.matchMedia(query).matches);

    useEffect(() => {
        const media = window.matchMedia(query);
        const onChange = () => setIsPhone(media.matches);
        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, []);

    return isPhone;
};

function ShopOrder() {
    const navigate = useNavigate();
    const location = useLocation();
    const { databaseCode } = useContext(AppShellContext);
    const isPhone = usePhoneLayout();
    const dbCode = location.state?.dbCode || databaseCode;
    const storedBranch = readStoredBranch();
    const initialBranch = storedBranch?.dbCode === dbCode ? storedBranch : null;
    const [branch, setBranch] = useState(initialBranch);
    const [askBranch, setAskBranch] = useState(() => Boolean(dbCode) && !initialBranch);
    const shopName = branch?.SHOPNAME || "";
    const shopId = branch?.SHOPID;
    const [tab, setTab] = useState("browse");
    const [products, setProducts] = useState([]);
    const [productsLoading, setProductsLoading] = useState(() => Boolean(initialBranch) && Boolean(dbCode));
    const [productsError, setProductsError] = useState("");
    const [productRequest, setProductRequest] = useState(0);
    const [productQuery, setProductQuery] = useState("");
    const [groupQuery, setGroupQuery] = useState("");
    const [selectedGroup, setSelectedGroup] = useState("");
    const [groupOpen, setGroupOpen] = useState(false);
    const [unitOpen, setUnitOpen] = useState(false);
    const [cartUnitOpen, setCartUnitOpen] = useState(false);
    const groupWrapRef = useRef(null);
    const unitWrapRef = useRef(null);
    const cartUnitWrapRef = useRef(null);
    const qtyRef = useRef(null);
    const noteRef = useRef(null);
    const productSearchRef = useRef(null);
    const [wishlist, setWishlist] = useState([]);
    const [cart, setCart] = useState([]);
    const [cartDraft, setCartDraft] = useState(null);
    const [cartDraftQty, setCartDraftQty] = useState(1);
    const [noteDraft, setNoteDraft] = useState(null);
    const [cartDraftNote, setCartDraftNote] = useState("");
    const [miniCartOpen, setMiniCartOpen] = useState(false);
    const [orderType, setOrderType] = useState(ORDER_TYPES[0]);
    const [productionUnit, setProductionUnit] = useState(PRODUCTION_UNITS[0]);
    const [narration, setNarration] = useState("");
    const [page, setPage] = useState(1);

    const productMap = useMemo(() => {
        const map = new Map();
        products.forEach((product) => map.set(product.id, product));
        return map;
    }, [products]);

    const allGroups = useMemo(
        () => [...new Set(products.map((product) => product.group).filter(Boolean))]
            .sort((left, right) => left.localeCompare(right)),
        [products]
    );

    const matchingGroups = useMemo(() => {
        const needle = groupQuery.trim().toLowerCase();
        return needle
            ? allGroups.filter((group) => group.toLowerCase().includes(needle))
            : allGroups;
    }, [allGroups, groupQuery]);

    const visibleProducts = useMemo(() => {
        const needle = productQuery.trim().toLowerCase();
        return products.filter((product) => {
            if (selectedGroup && product.group !== selectedGroup) return false;
            if (!needle) return true;
            return product.name.toLowerCase().includes(needle)
                || product.code.toLowerCase().includes(needle)
                || product.barcode.toLowerCase().includes(needle);
        });
    }, [products, productQuery, selectedGroup]);

    const pageCount = Math.max(1, Math.ceil(visibleProducts.length / DESKTOP_PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const pageStart = (currentPage - 1) * DESKTOP_PAGE_SIZE;
    const browseProducts = isPhone
        ? visibleProducts
        : visibleProducts.slice(pageStart, pageStart + DESKTOP_PAGE_SIZE);
    const pageNumbers = useMemo(() => {
        const windowSize = 5;
        const endPage = Math.min(pageCount, Math.max(currentPage + 2, windowSize));
        const startPage = Math.max(1, endPage - windowSize + 1);
        return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
    }, [currentPage, pageCount]);

    const wishlistItems = wishlist
        .map((line) => ({ ...line, product: productMap.get(line.id) }))
        .filter((line) => line.product);
    const cartItems = cart
        .map((line) => ({ ...line, product: productMap.get(line.id) }))
        .filter((line) => line.product);
    const cartQtyById = useMemo(() => {
        const quantities = new Map();
        cart.forEach((line) => quantities.set(line.id, line.qty));
        return quantities;
    }, [cart]);
    const cartNoteById = useMemo(() => {
        const notes = new Map();
        cart.forEach((line) => {
            const note = String(line.narration || "").trim();
            if (note) notes.set(line.id, note);
        });
        return notes;
    }, [cart]);

    const editingCartQty = Boolean(cartDraft && cartQtyById.has(cartDraft.id));
    const editingNote = Boolean(noteDraft && cartNoteById.has(noteDraft.id));
    const cartCount = cartItems.length;
    const cartQty = cartItems.reduce((sum, line) => sum + line.qty, 0);
    const cartTotal = cartItems.reduce((sum, line) => sum + (line.product.srate * line.qty), 0);
    const wishCount = wishlistItems.length;
    const wishTotal = wishlistItems.reduce((sum, line) => sum + (line.product.srate * line.qty), 0);

    useEffect(() => {
        pruneShopOrderStorage();
    }, []);

    useEffect(() => {
        if (!dbCode) {
            setAskBranch(false);
            return;
        }
        const stored = readStoredBranch();
        if (stored?.dbCode === dbCode) {
            setBranch(stored);
            setAskBranch(false);
            return;
        }
        setBranch(null);
        setProducts([]);
        setAskBranch(true);
    }, [dbCode]);

    useEffect(() => {
        if (!dbCode || shopId == null || shopId === "") {
            setWishlist([]);
            setCart([]);
            return;
        }
        setWishlist(readStoredLines("wish", dbCode, shopId));
        setCart(readStoredLines("cart", dbCode, shopId));
        setTab("browse");
        setProductQuery("");
        setGroupQuery("");
        setSelectedGroup("");
        setGroupOpen(false);
        setUnitOpen(false);
        setCartUnitOpen(false);
        setNarration("");
        setPage(1);
        setMiniCartOpen(false);
    }, [dbCode, shopId]);

    useEffect(() => {
        setPage(1);
    }, [productQuery, selectedGroup]);

    useEffect(() => {
        if (!dbCode || shopId == null || shopId === "") return;
        writeStoredLines("wish", dbCode, shopId, wishlist);
    }, [wishlist, dbCode, shopId]);

    useEffect(() => {
        if (!dbCode || shopId == null || shopId === "") return;
        writeStoredLines("cart", dbCode, shopId, cart);
    }, [cart, dbCode, shopId]);

    useEffect(() => {
        if (!cartDraft) return undefined;
        const frame = requestAnimationFrame(() => {
            qtyRef.current?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [cartDraft]);

    useEffect(() => {
        if (!noteDraft) return undefined;
        const frame = requestAnimationFrame(() => {
            noteRef.current?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [noteDraft]);

    useEffect(() => {
        if (!groupOpen) return undefined;
        const onPointer = (event) => {
            if (!groupWrapRef.current?.contains(event.target)) setGroupOpen(false);
        };
        document.addEventListener("mousedown", onPointer);
        return () => document.removeEventListener("mousedown", onPointer);
    }, [groupOpen]);

    useEffect(() => {
        if (!unitOpen && !cartUnitOpen) return undefined;
        const onPointer = (event) => {
            if (unitOpen && !unitWrapRef.current?.contains(event.target)) setUnitOpen(false);
            if (cartUnitOpen && !cartUnitWrapRef.current?.contains(event.target)) setCartUnitOpen(false);
        };
        const onKey = (event) => {
            if (event.key === "Escape") {
                setUnitOpen(false);
                setCartUnitOpen(false);
            }
        };
        document.addEventListener("mousedown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [unitOpen, cartUnitOpen]);

    useEffect(() => {
        if (shopId == null || shopId === "" || !dbCode) return undefined;
        let ignore = false;
        const loadProducts = async () => {
            setProductsLoading(true);
            setProductsError("");
            try {
                const response = await getProductListAPI(dbCode, {
                    MODE: "SAPRDNew",
                    SHOPID: String(shopId),
                    YEARID: getFinancialYearId()
                });
                if (ignore) return;
                if (!response) throw new Error("No response");
                setProducts(
                    readRows(response)
                        .map(mapProduct)
                        .filter((product) => product.id && (product.code || product.name))
                );
            } catch {
                if (ignore) return;
                setProducts([]);
                setProductsError("Could not load products.");
            } finally {
                if (!ignore) setProductsLoading(false);
            }
        };
        loadProducts();
        return () => {
            ignore = true;
        };
    }, [dbCode, productRequest, shopId]);

    const chooseBranch = (shop) => {
        const saved = {
            dbCode,
            SHOPID: shop.SHOPID,
            SHOPCODE: shop.SHOPCODE,
            SHOPNAME: shop.SHOPNAME,
            SHOPALIAS: shop.SHOPALIAS
        };
        localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(saved));
        setAskBranch(false);
        setBranch(saved);
        setProducts([]);
        setProductsError("");
        setProductsLoading(true);
        clearBrowseFilters();
        setCartDraft(null);
        setCartDraftQty(1);
        setNoteDraft(null);
        setCartDraftNote("");
        setProductRequest((current) => current + 1);
    };

    const upsertLine = (lines, id, qty, replace = false) => {
        const existing = lines.find((line) => line.id === id);
        if (!existing) return [...lines, { id, qty }];
        return lines.map((line) => (
            line.id === id ? { ...line, qty: replace ? qty : line.qty + qty } : line
        ));
    };

    const openCartPopup = (product, qty = 1) => {
        setNoteDraft(null);
        setCartDraftNote("");
        setCartDraft(product);
        setCartDraftQty(quantityValue(qty));
    };

    const closeCartPopup = () => {
        setCartDraft(null);
        setCartDraftQty(1);
    };

    const openNotePopup = (product) => {
        if (!cartQtyById.has(product.id)) return;
        const existing = cart.find((line) => line.id === product.id);
        setCartDraft(null);
        setCartDraftQty(1);
        setNoteDraft(product);
        setCartDraftNote(String(existing?.narration || "").slice(0, ITEM_NOTE_LIMIT));
    };

    const closeNotePopup = () => {
        setNoteDraft(null);
        setCartDraftNote("");
    };

    const focusProductSearch = () => {
        requestAnimationFrame(() => {
            const input = productSearchRef.current;
            if (!input) return;
            input.focus({ preventScroll: true });
            input.select();
        });
    };

    const confirmCartPopup = () => {
        if (!cartDraft) return;
        const quantity = quantityValue(cartDraftQty);
        setCart((current) => {
            const existing = current.find((line) => line.id === cartDraft.id);
            if (!existing) return [...current, { id: cartDraft.id, qty: quantity, narration: "" }];
            return current.map((line) => (
                line.id === cartDraft.id ? { ...line, qty: quantity } : line
            ));
        });
        closeCartPopup();
        if (tab === "browse") focusProductSearch();
    };

    const confirmNotePopup = () => {
        if (!noteDraft) return;
        const note = cartDraftNote.trim().slice(0, ITEM_NOTE_LIMIT);
        setCart((current) => current.map((line) => (
            line.id === noteDraft.id ? { ...line, narration: note } : line
        )));
        closeNotePopup();
    };

    const toggleWishlist = (id) => {
        setWishlist((current) => (
            current.some((line) => line.id === id)
                ? current.filter((line) => line.id !== id)
                : [...current, { id, qty: 1 }]
        ));
    };

    const addAllWishlistToCart = () => {
        if (!wishlist.length) return;
        setCart((current) => wishlist.reduce(
            (next, line) => upsertLine(next, line.id, line.qty),
            current
        ));
        setTab("cart");
    };

    const moveCartToWishlist = (id) => {
        const line = cart.find((item) => item.id === id);
        if (!line) return;
        setWishlist((current) => upsertLine(current, id, line.qty, true));
        setCart((current) => current.filter((item) => item.id !== id));
    };

    const removeCartItem = async (line) => {
        const result = await Swal.fire({
            title: "Remove item?",
            text: `${line.product.name} will be removed from the cart.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#7c3aed",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Remove",
            cancelButtonText: "Cancel"
        });
        if (!result.isConfirmed) return;
        setCart((current) => current.filter((item) => item.id !== line.id));
    };

    const confirmClear = async (title, text) => {
        const result = await Swal.fire({
            title,
            text,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#7c3aed",
            confirmButtonText: "Clear",
            cancelButtonText: "Keep"
        });
        return result.isConfirmed;
    };

    const clearWishlist = async () => {
        if (!wishlist.length) return;
        if (await confirmClear("Clear wishlist?", "Saved items will be removed.")) {
            setWishlist([]);
        }
    };

    const clearCart = async () => {
        if (!cart.length) return;
        if (await confirmClear("Clear cart?", "Cart items will be removed.")) {
            setCart([]);
            setMiniCartOpen(false);
        }
    };

    const placeOrder = async () => {
        if (!cartItems.length) return;
        const result = await Swal.fire({
            title: "Place shop order?",
            text: `${cartCount} items · ${formatMoney(cartTotal)} · ${productionUnit}`,
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#7c3aed",
            confirmButtonText: "Place order"
        });
        if (!result.isConfirmed) return;
        setCart([]);
        setNarration("");
        await Swal.fire({
            title: "Order saved on this screen",
            text: "The shop order layout is ready. Connect the save API when it is available.",
            icon: "success",
            confirmButtonColor: "#7c3aed"
        });
        setTab("browse");
    };

    const chooseGroup = (group) => {
        setSelectedGroup(group);
        setGroupQuery("");
        setGroupOpen(false);
    };

    const chooseProductionUnit = (unit) => {
        setProductionUnit(unit);
        setUnitOpen(false);
        setCartUnitOpen(false);
    };

    const productionUnitMenu = (open) => open && (
        <div className="so-production-menu" role="listbox" aria-label="Production Unit">
            {PRODUCTION_UNITS.map((unit) => (
                <button
                    type="button"
                    role="option"
                    aria-selected={productionUnit === unit}
                    key={unit}
                    className={productionUnit === unit ? "is-active" : ""}
                    onClick={() => chooseProductionUnit(unit)}
                >
                    {unit}
                </button>
            ))}
        </div>
    );

    const clearBrowseFilters = () => {
        setProductQuery("");
        setGroupQuery("");
        setSelectedGroup("");
        setGroupOpen(false);
        setPage(1);
    };

    const refreshProducts = () => {
        if (!dbCode || shopId == null || shopId === "" || productsLoading) return;
        clearBrowseFilters();
        setProductRequest((current) => current + 1);
    };

    const goBack = () => navigate("/", { state: { dbCode } });

    const branchModal = (
        <BranchModal
            show={askBranch}
            dbCode={dbCode}
            dismissible={Boolean(branch)}
            onClose={() => setAskBranch(false)}
            onSelect={chooseBranch}
        />
    );

    const productionUnitField = (
        <div className="so-production-unit-wrap" ref={unitWrapRef}>
            <button
                type="button"
                className="so-production-unit"
                aria-label="Production Unit"
                aria-haspopup="listbox"
                aria-expanded={unitOpen}
                onClick={() => {
                    setGroupOpen(false);
                    setCartUnitOpen(false);
                    setUnitOpen((open) => !open);
                }}
            >
                <span className="so-production-icon" aria-hidden="true">
                    <Factory size={22} />
                </span>
                <span className="so-production-copy">
                    <span className="so-production-kicker">Production Unit</span>
                    <strong>{productionUnit}</strong>
                    <span className="so-production-status">
                        <i aria-hidden="true" />
                        Active
                    </span>
                </span>
                <ChevronDown size={18} className={unitOpen ? "is-open" : ""} />
            </button>
            {productionUnitMenu(unitOpen)}
        </div>
    );

    const tabs = (
        <div className="so-tabs" role="tablist" aria-label="Shop order views">
            <button
                type="button"
                role="tab"
                aria-selected={tab === "browse"}
                className={tab === "browse" ? "is-active" : ""}
                onClick={() => {
                    setTab("browse");
                    setUnitOpen(false);
                    setCartUnitOpen(false);
                }}
            >
                <LayoutGrid size={16} />
                Browse Products
            </button>
            <button
                type="button"
                role="tab"
                aria-selected={tab === "wishlist"}
                className={tab === "wishlist" ? "is-active" : ""}
                onClick={() => {
                    setTab("wishlist");
                    setUnitOpen(false);
                    setCartUnitOpen(false);
                    setMiniCartOpen(false);
                }}
            >
                <Heart size={16} />
                Wishlist
                {isPhone ? ` (${wishCount})` : <span className="so-count">{wishCount}</span>}
            </button>
            <button
                type="button"
                role="tab"
                aria-selected={tab === "cart"}
                className={tab === "cart" ? "is-active" : ""}
                onClick={() => {
                    setTab("cart");
                    setUnitOpen(false);
                    setCartUnitOpen(false);
                    setMiniCartOpen(false);
                }}
            >
                <ShoppingCart size={16} />
                Cart
                {isPhone ? ` (${cartCount})` : <span className="so-count">{cartCount}</span>}
            </button>
        </div>
    );

    const groupMenu = groupOpen && (
        <div className="so-group-menu">
            <label className="so-search">
                <Search size={16} />
                <input
                    value={groupQuery}
                    onChange={(event) => setGroupQuery(event.target.value)}
                    placeholder="Search group name..."
                    aria-label="Search group name"
                />
            </label>
            <button
                type="button"
                className={!selectedGroup ? "is-active" : ""}
                onClick={() => chooseGroup("")}
            >
                All Groups
            </button>
            {matchingGroups.length > 0 ? matchingGroups.map((group) => (
                <button
                    type="button"
                    key={group}
                    className={selectedGroup === group ? "is-active" : ""}
                    onClick={() => chooseGroup(group)}
                >
                    {group}
                </button>
            )) : (
                <p>{productsLoading ? "Loading groups..." : "No groups found"}</p>
            )}
        </div>
    );

    const refreshButton = (
        <button
            type="button"
            className={`so-refresh${productsLoading ? " is-loading" : ""}`}
            aria-label="Refresh products"
            onClick={refreshProducts}
            disabled={productsLoading}
        >
            <RefreshCw size={18} />
        </button>
    );

    const browseFilters = isPhone ? (
        <div className="so-phone-filters">
            <div className="so-phone-search-row">
                <label className="so-search">
                    <Search size={16} />
                    <input
                        ref={productSearchRef}
                        value={productQuery}
                        onChange={(event) => setProductQuery(event.target.value)}
                        placeholder="Search product code or name..."
                        aria-label="Search product code or name"
                    />
                </label>
                <div className="so-group-wrap" ref={groupWrapRef}>
                    <button
                        type="button"
                        className="so-group-btn"
                        onClick={() => setGroupOpen((open) => !open)}
                    >
                        <Funnel size={15} />
                        <span>{selectedGroup || "All Groups"}</span>
                        <ChevronDown size={15} />
                    </button>
                    {groupMenu}
                </div>
            </div>
        </div>
    ) : (
        <div className="so-desktop-filters">
            <div className="so-group-wrap" ref={groupWrapRef}>
                <button
                    type="button"
                    className="so-group-btn"
                    onClick={() => setGroupOpen((open) => !open)}
                >
                    <Funnel size={16} />
                    <span>{selectedGroup || "Search or select group..."}</span>
                    <ChevronDown size={16} />
                </button>
                {groupMenu}
            </div>
            <label className="so-search">
                <Search size={16} />
                <input
                    ref={productSearchRef}
                    value={productQuery}
                    onChange={(event) => setProductQuery(event.target.value)}
                    placeholder="Search product code or name..."
                    aria-label="Search product code or name"
                />
            </label>
            {refreshButton}
        </div>
    );

    const browseList = (
        <>
            {!isPhone && browseFilters}
            {productsLoading ? (
                <div className="so-status"><Spinner animation="border" size="sm" /> Loading products...</div>
            ) : productsError ? (
                <div className="so-status is-error">{productsError}</div>
            ) : visibleProducts.length === 0 ? (
                <div className="so-status">No products found.</div>
            ) : (
                <>
                <div className="so-product-grid">
                    {browseProducts.map((product) => {
                        const wished = wishlist.some((line) => line.id === product.id);
                        const selectedQty = cartQtyById.get(product.id) || 0;
                        const selectedNote = cartNoteById.get(product.id) || "";
                        return (
                            <article
                                key={product.id}
                                className={`so-product-card${selectedQty ? " is-selected" : ""}`}
                            >
                                <button
                                    type="button"
                                    className="so-product-open"
                                    onClick={() => openCartPopup(product, selectedQty || 1)}
                                >
                                    <div className="so-product-media">
                                        <ProductThumb product={product} listing />
                                    </div>
                                    <div className="so-product-body">
                                        <h3>{product.name}</h3>
                                        <div className="so-product-details">
                                            <div className="so-product-details-main">
                                                <p>Code: {product.code || "—"}</p>
                                                {isPhone ? (
                                                    <>
                                                        <div className={`so-phone-price${selectedQty ? " is-cart" : ""}`}>
                                                            <strong className="so-product-price">{formatMoney(product.srate)}</strong>
                                                            {selectedQty ? (
                                                                <span className="so-qty-pill">Qty: {formatQty(selectedQty)}</span>
                                                            ) : (
                                                                <span className="so-product-mrp">MRP: {formatMoney(product.mrp)}</span>
                                                            )}
                                                        </div>
                                                        {selectedQty ? (
                                                            <span className="so-product-mrp">MRP: {formatMoney(product.mrp)}</span>
                                                        ) : null}
                                                        <span className={`so-stock so-stock-pill ${stockTone(product.stock)}`}>
                                                            Stock: {formatQty(product.stock)} units
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="so-price-qty">
                                                            <strong className="so-product-price">{formatMoney(product.srate)}</strong>
                                                            {selectedQty ? (
                                                                <span className="so-qty-pill">Qty: {formatQty(selectedQty)}</span>
                                                            ) : null}
                                                        </div>
                                                        <span className="so-product-mrp">MRP: {formatMoney(product.mrp)}</span>
                                                        <span className={`so-stock ${stockTone(product.stock)}`}>
                                                            <i aria-hidden="true" />
                                                            {stockLabel(product.stock)}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </button>
                                {selectedQty > 0 && (
                                    <span className="so-in-cart">
                                        <Check size={12} />
                                        In Cart: {formatQty(selectedQty)}
                                    </span>
                                )}
                                {selectedQty > 0 ? (
                                    <button
                                        type="button"
                                        className="so-note-btn"
                                        onClick={() => openNotePopup(product)}
                                    >
                                        <StickyNote size={14} />
                                        {selectedNote ? "Edit Note" : "Add Note"}
                                    </button>
                                ) : null}
                                {selectedNote ? (
                                    <button
                                        type="button"
                                        className="so-product-note-bar"
                                        onClick={() => openNotePopup(product)}
                                    >
                                        <StickyNote size={14} />
                                        <span>Note: {selectedNote}</span>
                                        <Pencil size={13} />
                                    </button>
                                ) : null}
                                <button
                                    type="button"
                                    className={`so-heart${wished ? " is-on" : ""}`}
                                    aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
                                    onClick={() => toggleWishlist(product.id)}
                                >
                                    <Heart size={16} fill={wished ? "currentColor" : "none"} />
                                </button>
                            </article>
                        );
                    })}
                </div>
                {!isPhone && pageCount > 1 && (
                    <nav className="so-pager" aria-label="Product pages">
                        <p>
                            Showing {pageStart + 1}–{pageStart + browseProducts.length} of {visibleProducts.length} products
                        </p>
                        <div className="so-pager-controls">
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
                </>
            )}
        </>
    );

    const wishlistView = (
        <section className="so-panel">
            <div className="so-panel-head so-wish-head">
                <h2>{isPhone ? `Saved Items (${wishCount})` : `Saved Wishlist Items (${wishCount})`}</h2>
                <div className="so-panel-actions">
                    <button type="button" className="so-ghost" onClick={addAllWishlistToCart} disabled={!wishCount}>
                        <ShoppingCart size={15} />
                        {isPhone ? "Add All to Cart" : "Move All to Cart"}
                    </button>
                    <button type="button" className="so-link-danger" onClick={clearWishlist} disabled={!wishCount}>
                        {isPhone ? "Clear All" : "Clear Wishlist"}
                    </button>
                </div>
            </div>
            {wishCount === 0 ? (
                <div className="so-status">No saved items yet.</div>
            ) : (
                <div className={isPhone ? "so-stack" : "so-wish-grid"}>
                    {wishlistItems.map((line, index) => (
                        <article key={line.id} className="so-wish-card">
                            <button
                                type="button"
                                className="so-wish-open"
                                onClick={() => openCartPopup(line.product, cartQtyById.get(line.id) || 1)}
                            >
                                <span className="so-wish-top">
                                    <ProductThumb product={line.product} />
                                    <span className="so-wish-info">
                                        <h3>{index + 1}. {line.product.name}</h3>
                                        <p>Code: {line.product.code || "—"}</p>
                                    </span>
                                </span>
                                <span className="so-price-row">
                                    <span className={line.product.mrp ? "is-priced" : ""}>MRP: {formatMoney(line.product.mrp)}</span>
                                    <span className={line.product.srate ? "is-priced" : ""}>SRate: {formatMoney(line.product.srate)}</span>
                                    <span className={`so-stock ${stockTone(line.product.stock)}`}>Stock: {formatQty(line.product.stock)} units</span>
                                </span>
                            </button>
                            <div className="so-wish-tools">
                                <button
                                    type="button"
                                    className="so-heart is-on"
                                    aria-label="Remove from wishlist"
                                    onClick={() => toggleWishlist(line.id)}
                                >
                                    <Heart size={16} fill="currentColor" />
                                </button>
                                <button
                                    type="button"
                                    className="so-icon-danger"
                                    aria-label="Remove item"
                                    onClick={() => toggleWishlist(line.id)}
                                >
                                    <Trash2 size={15} />
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );

    const orderSummary = (
        <aside className="so-summary">
            <h2>Order Summary</h2>
            <p className="so-summary-note">
                {isPhone
                    ? `Total Items: ${cartCount} • Total Qty: ${formatQty(cartQty)}`
                    : "Review totals and place order"}
            </p>
            {!isPhone && (
                <>
                    <div className="so-summary-row"><span>Total Items</span><strong>{cartCount}</strong></div>
                    <div className="so-summary-row"><span>Total Quantity</span><strong>{formatQty(cartQty)}</strong></div>
                </>
            )}
            <div className="so-summary-row"><span>Subtotal:</span><strong>{formatMoney(cartTotal)}</strong></div>
            <div className="so-summary-row"><span>Discount / Taxes:</span><strong>{formatMoney(0)}</strong></div>
            <div className="so-summary-row is-total"><span>Grand Total:</span><strong>{formatMoney(cartTotal)}</strong></div>
            <div className="so-field">
                <span>Production Unit</span>
                <div className="so-unit-select" ref={cartUnitWrapRef}>
                    <button
                        type="button"
                        className="so-unit-select-btn"
                        aria-label="Production Unit"
                        aria-haspopup="listbox"
                        aria-expanded={cartUnitOpen}
                        onClick={() => {
                            setGroupOpen(false);
                            setUnitOpen(false);
                            setCartUnitOpen((open) => !open);
                        }}
                    >
                        <span>{productionUnit}</span>
                        <ChevronDown size={16} className={cartUnitOpen ? "is-open" : ""} />
                    </button>
                    {productionUnitMenu(cartUnitOpen)}
                </div>
            </div>
            <label className="so-field">
                <span>Order Type</span>
                <select value={orderType} onChange={(event) => setOrderType(event.target.value)}>
                    {ORDER_TYPES.map((type) => <option key={type}>{type}</option>)}
                </select>
            </label>
            <label className="so-field">
                <span>Narration</span>
                <textarea
                    value={narration}
                    onChange={(event) => setNarration(event.target.value)}
                    placeholder="Enter narration..."
                    rows={3}
                />
            </label>
            {!isPhone && (
                <>
                    <button type="button" className="so-primary so-place" onClick={placeOrder} disabled={!cartCount}>
                        <ShoppingCart size={16} />
                        PLACE SHOP ORDER ({formatMoney(cartTotal)})
                    </button>
                    <button type="button" className="so-clear" onClick={clearCart} disabled={!cartCount}>
                        <Trash2 size={15} />
                        Clear Cart
                    </button>
                </>
            )}
        </aside>
    );

    const cartView = (
        <div className={`so-cart-layout${isPhone ? " is-phone" : ""}`}>
            <section className="so-panel">
                <div className="so-panel-head">
                    <div>
                        <h2>Shopping Cart ({cartCount} Items)</h2>
                        <p>{isPhone ? "Review items and place order" : "Review your selected items and quantities"}</p>
                    </div>
                </div>
                {cartCount === 0 ? (
                    <div className="so-status">Your cart is empty.</div>
                ) : (
                    <div className="so-stack">
                        {cartItems.map((line) => (
                            <article key={line.id} className="so-cart-card">
                                <button
                                    type="button"
                                    className="so-cart-open"
                                    onClick={() => openCartPopup(line.product, line.qty)}
                                >
                                    <ProductThumb product={line.product} />
                                    <div className="so-cart-info">
                                        <h3>{line.product.name}</h3>
                                        <p>Code: {line.product.code || "—"}</p>
                                        <p className="so-cart-each">{formatMoney(line.product.srate)} each</p>
                                        <p className="so-cart-qty">Qty: {formatQty(line.qty)}</p>
                                    </div>
                                </button>
                                <strong className="so-cart-total">{formatMoney(line.product.srate * line.qty)}</strong>
                                <div className="so-cart-toolbar">
                                    <p className="so-cart-qty so-cart-qty-phone">
                                        <Package size={13} />
                                        Qty: {formatQty(line.qty)}
                                    </p>
                                    <div className="so-cart-actions">
                                        <button
                                            type="button"
                                            className="so-cart-wish"
                                            aria-label="Move to Wishlist"
                                            onClick={() => moveCartToWishlist(line.id)}
                                        >
                                            <Heart size={14} />
                                            <span>Move to Wishlist</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="so-cart-narration"
                                            onClick={() => openNotePopup(line.product)}
                                        >
                                            <Pencil size={13} />
                                            Add Note
                                        </button>
                                        <button
                                            type="button"
                                            className="so-icon-danger"
                                            aria-label="Remove from cart"
                                            onClick={() => removeCartItem(line)}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                                {line.narration ? (
                                    <button
                                        type="button"
                                        className="so-cart-note-bar"
                                        onClick={() => openNotePopup(line.product)}
                                    >
                                        <StickyNote size={14} />
                                        <span>
                                            <strong>Note:</strong>{" "}
                                            <span className="so-cart-note-text">{line.narration}</span>
                                        </span>
                                        <Pencil size={13} />
                                    </button>
                                ) : null}
                            </article>
                        ))}
                    </div>
                )}
            </section>
            {orderSummary}
        </div>
    );

    const phoneFooter = isPhone && tab !== "browse" ? (
        <div className={`so-phone-footer${tab === "wishlist" ? " is-wishlist" : ""}`}>
            {tab === "wishlist" ? (
                <>
                    <div className="so-phone-wish-summary">
                        <span className="so-phone-wish-icon" aria-hidden="true">
                            <Heart size={16} />
                        </span>
                        <div>
                            <p>Wishlist • {wishCount} {wishCount === 1 ? "Item" : "Items"}</p>
                            <strong>Total: <b>{formatMoney(wishTotal)}</b></strong>
                        </div>
                    </div>
                    <button type="button" className="so-ghost" onClick={addAllWishlistToCart} disabled={!wishCount}>
                        <ArrowLeftRight size={15} />
                        Move All to Cart
                    </button>
                    <button type="button" className="so-primary" onClick={addAllWishlistToCart} disabled={!wishCount}>
                        <ShoppingCart size={15} />
                        Add All to Cart
                    </button>
                </>
            ) : (
                <>
                    <div>
                        <p>Total Qty: {formatQty(cartQty)}</p>
                        <strong>{formatMoney(cartTotal)}</strong>
                    </div>
                    <button type="button" className="so-primary" onClick={placeOrder} disabled={!cartCount}>
                        PLACE SHOP ORDER
                    </button>
                </>
            )}
        </div>
    ) : isPhone && tab === "browse" ? (
        <div className="so-phone-footer">
            <div>
                <p>{cartCount} {cartCount === 1 ? "Item" : "Items"} • {formatMoney(cartTotal)}</p>
            </div>
            <button type="button" className="so-ghost" onClick={() => setMiniCartOpen(true)} disabled={!cartCount}>
                View Mini-Cart
            </button>
            <button type="button" className="so-primary" onClick={() => setTab("cart")}>
                View Cart ({cartCount})
                <ArrowRight size={16} />
            </button>
        </div>
    ) : null;

    const showMiniCart = miniCartOpen && cartCount > 0;
    const cartDock = !isPhone && tab === "browse" && cartCount > 0 ? (
        <div className="so-cart-dock">
            <p>
                {cartCount} {cartCount === 1 ? "Item" : "Items"} in Cart ({formatQty(cartQty)} {cartQty === 1 ? "unit" : "units"} total) • {formatMoney(cartTotal)}
            </p>
            <button type="button" className="so-cart-dock-mini" onClick={() => setMiniCartOpen(true)}>
                View Mini-Cart
            </button>
            <button
                type="button"
                className="so-cart-dock-cart"
                onClick={() => {
                    setMiniCartOpen(false);
                    setTab("cart");
                }}
            >
                View Cart
                <ArrowRight size={15} />
            </button>
        </div>
    ) : null;

    const miniCartPanel = showMiniCart ? (
        <>
            {isPhone ? (
                <button
                    type="button"
                    className="so-mini-cart-shade"
                    aria-label="Close mini cart"
                    onClick={() => setMiniCartOpen(false)}
                />
            ) : null}
            <aside className="so-mini-cart" aria-label="Mini cart">
                <div className="so-mini-cart-head">
                    <div>
                        <h2>Mini Cart ({cartCount} {cartCount === 1 ? "Item" : "Items"})</h2>
                        <p>{formatQty(cartQty)} {cartQty === 1 ? "unit" : "units"} total • Total: {formatMoney(cartTotal)}</p>
                    </div>
                    <button
                        type="button"
                        className="so-mini-cart-close"
                        aria-label="Close mini cart"
                        onClick={() => setMiniCartOpen(false)}
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="so-mini-cart-list">
                    {cartItems.map((line) => (
                        <article key={line.id} className="so-cart-card">
                            <button
                                type="button"
                                className="so-cart-open"
                                onClick={() => openCartPopup(line.product, line.qty)}
                            >
                                <ProductThumb product={line.product} />
                                <div className="so-cart-info">
                                    <h3>{line.product.name}</h3>
                                    <p>Code: {line.product.code || "—"}</p>
                                    <p className="so-cart-each">{formatMoney(line.product.srate)} each</p>
                                    <p className="so-cart-qty">Qty: {formatQty(line.qty)}</p>
                                </div>
                            </button>
                            <strong className="so-cart-total">{formatMoney(line.product.srate * line.qty)}</strong>
                            <div className="so-cart-toolbar">
                                <p className="so-cart-qty so-cart-qty-phone">
                                    <Package size={13} />
                                    Qty: {formatQty(line.qty)}
                                </p>
                                <div className="so-cart-actions">
                                    <button
                                        type="button"
                                        className="so-cart-wish"
                                        aria-label="Move to Wishlist"
                                        onClick={() => moveCartToWishlist(line.id)}
                                    >
                                        <Heart size={14} />
                                        <span>Move to Wishlist</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="so-cart-narration"
                                        onClick={() => openNotePopup(line.product)}
                                    >
                                        <Pencil size={13} />
                                        Add Note
                                    </button>
                                    <button
                                        type="button"
                                        className="so-icon-danger"
                                        aria-label={`Remove ${line.product.name} from cart`}
                                        onClick={() => removeCartItem(line)}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                            {line.narration ? (
                                <button
                                    type="button"
                                    className="so-cart-note-bar"
                                    onClick={() => openNotePopup(line.product)}
                                >
                                    <StickyNote size={14} />
                                    <span>
                                        <strong>Note:</strong>{" "}
                                        <span className="so-cart-note-text">{line.narration}</span>
                                    </span>
                                    <Pencil size={13} />
                                </button>
                            ) : null}
                        </article>
                    ))}
                </div>
                <div className="so-mini-cart-foot">
                    <div>
                        <span>Total:</span>
                        <strong>{formatQty(cartQty)} Units • {formatMoney(cartTotal)}</strong>
                    </div>
                    <button
                        type="button"
                        className="so-primary"
                        onClick={() => {
                            setMiniCartOpen(false);
                            setTab("cart");
                        }}
                    >
                        View Full Cart
                        <ArrowRight size={16} />
                    </button>
                    <button type="button" className="so-mini-cart-clear" onClick={clearCart}>
                        Clear Cart
                    </button>
                </div>
            </aside>
        </>
    ) : null;

    return (
        <div className={`shop-order-page${isPhone ? " is-phone" : ""}${showMiniCart && !isPhone ? " is-mini-cart" : ""}${!isPhone && tab === "browse" && cartCount > 0 ? " has-cart-dock" : ""}`}>
            {branchModal}
            <header className="so-hero">
                <button type="button" className="so-hero-back" onClick={goBack} aria-label="Back to home">
                    <ArrowLeft size={isPhone ? 20 : 18} />
                </button>
                <div className="so-hero-copy">
                    <h1>Shop Order</h1>
                    <p>
                        <MapPin size={isPhone ? 13 : 14} />
                        <span>{shopName || (isPhone ? "Select a branch" : "Select a branch to start a shop order")}</span>
                        {branch && (
                            <button
                                type="button"
                                className="so-hero-edit"
                                onClick={() => setAskBranch(true)}
                                aria-label="Update branch info"
                            >
                                <SquarePen size={isPhone ? 13 : 14} />
                            </button>
                        )}
                    </p>
                </div>
                <ShopArt />
            </header>

            {productionUnitField}

            {tabs}

            {isPhone && tab === "browse" && dbCode && branch ? browseFilters : null}

            <div className="so-body">
                {!dbCode ? (
                    <div className="so-status">Select a database to load products.</div>
                ) : !branch ? (
                    <div className="so-status">Select a branch to load products.</div>
                ) : tab === "browse" ? browseList : tab === "wishlist" ? wishlistView : cartView}
            </div>

            {isPhone && tab === "browse" && dbCode && branch ? (
                <button
                    type="button"
                    className={`so-phone-refresh-fab${productsLoading ? " is-loading" : ""}`}
                    aria-label="Refresh products"
                    onClick={refreshProducts}
                    disabled={productsLoading}
                >
                    <RefreshCw size={22} />
                </button>
            ) : null}

            {phoneFooter}
            {cartDock}
            {miniCartPanel}

            {cartDraft && (
                <div className="so-cart-shade" role="presentation" onClick={closeCartPopup}>
                    <div
                        className="so-cart-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="so-cart-dialog-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="so-cart-dialog-head">
                            <div className="so-cart-dialog-title">
                                <span className="so-cart-dialog-mark" aria-hidden="true">
                                    <ShoppingCart size={24} />
                                    <Plus size={11} strokeWidth={3} />
                                </span>
                                <i aria-hidden="true" />
                                <h2 id="so-cart-dialog-title">{editingCartQty ? "Update Quantity" : "Add to Cart"}</h2>
                            </div>
                            <button type="button" className="so-cart-dialog-close" aria-label="Close" onClick={closeCartPopup}>
                                <X size={18} />
                            </button>
                        </div>
                        <div className="so-cart-dialog-body">
                            <div className="so-cart-dialog-product">
                                <div className="so-cart-dialog-thumb">
                                    <ProductThumb product={cartDraft} />
                                </div>
                                <div className="so-cart-dialog-info">
                                    <strong>{cartDraft.name} • {formatPopupMoney(cartDraft.srate)}</strong>
                                    <span className="so-cart-dialog-code">Product Code: {cartDraft.code}</span>
                                </div>
                            </div>
                            <div className="so-cart-qty-block">
                                <span>Select Quantity</span>
                                <div className="so-cart-stepper">
                                    <button
                                        type="button"
                                        className="is-minus"
                                        aria-label="Decrease quantity"
                                        onClick={() => setCartDraftQty((qty) => stepQty(qty, -1))}
                                    >
                                        <Minus size={18} />
                                    </button>
                                    <input
                                        ref={qtyRef}
                                        className="so-cart-qty-input"
                                        inputMode="decimal"
                                        aria-label="Quantity"
                                        value={cartDraftQty}
                                        onFocus={(event) => event.target.select()}
                                        onChange={(event) => {
                                            const next = event.target.value.replace(",", ".");
                                            if (next === "" || /^\d{0,4}(\.\d{0,2})?$/.test(next)) setCartDraftQty(next);
                                        }}
                                        onBlur={() => setCartDraftQty(quantityValue(cartDraftQty))}
                                    />
                                    <button
                                        type="button"
                                        className="is-plus"
                                        aria-label="Increase quantity"
                                        onClick={() => setCartDraftQty((qty) => stepQty(qty, 1))}
                                    >
                                        <Plus size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="so-cart-dialog-actions">
                            <button type="button" className="is-cancel" onClick={closeCartPopup}>
                                Cancel
                            </button>
                            <button type="button" className="is-confirm" onClick={confirmCartPopup}>
                                {editingCartQty ? "Update Quantity" : "Add to Cart"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {noteDraft && (
                <div className="so-cart-shade" role="presentation" onClick={closeNotePopup}>
                    <div
                        className="so-cart-dialog so-note-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="so-note-dialog-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="so-cart-dialog-head">
                            <div className="so-cart-dialog-title">
                                <span className="so-cart-dialog-mark is-note" aria-hidden="true">
                                    <Pencil size={22} />
                                </span>
                                <i aria-hidden="true" />
                                <h2 id="so-note-dialog-title">{editingNote ? "Edit Narration" : "Add Narration"}</h2>
                            </div>
                            <button type="button" className="so-cart-dialog-close" aria-label="Close" onClick={closeNotePopup}>
                                <X size={18} />
                            </button>
                        </div>
                        <div className="so-cart-dialog-body">
                            <p className="so-note-dialog-product">
                                <strong>{noteDraft.name}</strong>
                                <span>• Code: {noteDraft.code || "—"}</span>
                            </p>
                            <label className="so-cart-dialog-note">
                                <span>Narration / Special Instructions</span>
                                <textarea
                                    ref={noteRef}
                                    value={cartDraftNote}
                                    maxLength={ITEM_NOTE_LIMIT}
                                    rows={4}
                                    placeholder="Please pack carefully in bundles of 50."
                                    onFocus={scrollNoteIntoView}
                                    onChange={(event) => setCartDraftNote(event.target.value.slice(0, ITEM_NOTE_LIMIT))}
                                />
                                <em>{cartDraftNote.length} / {ITEM_NOTE_LIMIT} characters</em>
                            </label>
                        </div>
                        <div className="so-cart-dialog-actions">
                            <button type="button" className="is-cancel" onClick={closeNotePopup}>
                                Cancel
                            </button>
                            <button type="button" className="is-confirm" onClick={confirmNotePopup}>
                                Save Narration
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ShopOrder;
