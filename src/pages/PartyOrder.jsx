import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Spinner } from "react-bootstrap";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import {
    ArrowLeft,
    ArrowRight,
    Cake,
    Calendar,
    CalendarCheck,
    CalendarDays,
    Check,
    ChevronDown,
    CircleCheck,
    IndianRupee,
    ChevronLeft,
    ChevronRight,
    Clock,
    CupSoda,
    Funnel,
    Hand,
    MapPin,
    Milk,
    Minus,
    Package,
    PartyPopper,
    Pencil,
    Phone,
    Plus,
    RefreshCw,
    Search,
    ShoppingBag,
    ShoppingCart,
    SquarePen,
    StickyNote,
    Star,
    Trash2,
    Truck,
    User,
    Users,
    X
} from "lucide-react";
import { AppShellContext } from "../components/AppShell";
import BranchModal from "../components/BranchModal";
import ReportDatePicker from "../components/ReportDatePicker";
import { getProductListAPI } from "../services/allAPIs";
import partyOrderGifts from "../assets/party-order-gifts.png";
import "./PartyOrder.css";

function ViewEditDetailsIcon({ size = 22 }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
        >
            <path
                d="M6.4 31.6C13.6 19.6 22.4 13.6 32 13.6s18.4 6 25.6 18"
                stroke="currentColor"
                strokeWidth="4.2"
                strokeLinecap="round"
            />
            <path
                d="M6.4 31.6c5.4 8.6 12.8 14.1 22.2 15.4"
                stroke="currentColor"
                strokeWidth="4.2"
                strokeLinecap="round"
            />
            <circle
                cx="30.4"
                cy="31.6"
                r="6.4"
                stroke="currentColor"
                strokeWidth="4.2"
            />
            <g transform="translate(44.8 41.6) rotate(45) scale(1.12)">
                <rect
                    x="-3.35"
                    y="-11.4"
                    width="6.7"
                    height="15.2"
                    rx="3.35"
                    stroke="currentColor"
                    strokeWidth="3.4"
                />
                <path
                    d="M-3.35 3.8 0 9.1 3.35 3.8"
                    stroke="currentColor"
                    strokeWidth="3.4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
                <ellipse
                    cx="0"
                    cy="-7.15"
                    rx="1.15"
                    ry="1.85"
                    stroke="currentColor"
                    strokeWidth="2.2"
                />
            </g>
        </svg>
    );
}

const OCCASIONS = ["Birth Day", "Wedding Anniversary", "Wedding Function", "Party", "Others"];
const DELIVERY_TYPES = ["TAKE AWAY", "Home Delivery"];
const DESKTOP_PAGE_SIZE = 12;
const ITEM_NOTE_LIMIT = 250;
const BRANCH_STORAGE_KEY = "partyOrderBranch";
const CART_STORAGE_KEY = "partyOrderCart";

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

const emptyForm = {
    name: "",
    phone: "",
    address1: "",
    address2: "",
    deliveryDate: null,
    time: "",
    functionDate: null,
    occasion: "",
    deliveryType: ""
};

const PRODUCT_LOOKS = [
    { test: /glove/i, Icon: Hand },
    { test: /bin|garbage|trash/i, Icon: Trash2 },
    { test: /cake|fondant|tier/i, Icon: Cake },
    { test: /bottle|storys|syrup|essence/i, Icon: Milk },
    { test: /glass|cup/i, Icon: CupSoda },
    { test: /box|container|paper|basket/i, Icon: Package }
];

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

const startOfToday = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
};

const toIsoDate = (date) => {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
};

const digitsOnly = (value) => value.replace(/\D/g, "").slice(0, 10);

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

const productImageSrc = (value) => {
    const image = String(value || "").trim();
    if (!image) return "";
    if (/^(https?:|data:|\/)/i.test(image)) return image;
    if (/^[A-Za-z0-9+/=\s]+$/.test(image) && image.replace(/\s/g, "").length > 80) {
        return `data:image/jpeg;base64,${image.replace(/\s/g, "")}`;
    }
    return image;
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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const formatCardDate = (value) => {
    if (!value) return "—";
    const date = value instanceof Date ? value : new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "—";
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

const formatDisplayTime = (value) => {
    if (!value) return "—";
    const [hourText, minuteText] = String(value).split(":");
    const hour = Number(hourText);
    if (!Number.isFinite(hour)) return value;
    const suffix = hour >= 12 ? "PM" : "AM";
    return `${hour % 12 || 12}:${minuteText || "00"} ${suffix}`;
};

const readStoredDetails = () => {
    try {
        const stored = JSON.parse(sessionStorage.getItem("partyOrderDetails") || "null");
        return stored && typeof stored === "object" ? stored : null;
    } catch {
        return null;
    }
};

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

const readStoredBranch = (dbCode) => {
    try {
        const stored = JSON.parse(localStorage.getItem(BRANCH_STORAGE_KEY) || "null");
        if (!stored || stored.SHOPID == null || stored.SHOPID === "" || stored.dbCode !== dbCode) return null;
        return stored;
    } catch {
        return null;
    }
};

const prunePartyOrderStorage = () => {
    const keys = [];
    for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key?.startsWith("partyOrder") && key !== BRANCH_STORAGE_KEY) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
};

const readStoredCart = () => {
    try {
        const stored = JSON.parse(sessionStorage.getItem(CART_STORAGE_KEY) || "[]");
        return Array.isArray(stored) ? stored : [];
    } catch {
        return [];
    }
};

const ProductThumb = ({ product }) => {
    const image = product.image || demoProductImage(product.code);
    const [failedSrc, setFailedSrc] = useState("");
    const Icon = productIcon(product);

    if (image && failedSrc !== image) {
        return (
            <span className="po-thumb has-image">
                <img
                    src={image}
                    alt=""
                    onError={() => setFailedSrc(image)}
                />
            </span>
        );
    }

    return (
        <span className="po-thumb" aria-hidden="true">
            {Icon === Cake ? <Cake size={32} />
                : Icon === Milk ? <Milk size={32} />
                    : Icon === CupSoda ? <CupSoda size={32} />
                        : Icon === Hand ? <Hand size={32} />
                            : Icon === Trash2 ? <Trash2 size={32} />
                                : <Package size={32} />}
        </span>
    );
};

const PARTY_SPARKLES = ["a", "b", "c", "d", "e", "f", "g", "h"];

const PartyArt = () => (
    <div className="po-hero-art" aria-hidden="true">
        <img className="po-hero-gifts" src={partyOrderGifts} alt="" />
        {PARTY_SPARKLES.map((id) => (
            <span key={id} className={`po-sparkle po-sparkle-${id}`} />
        ))}
    </div>
);

const validateForm = (form) => {
    const errors = {};
    if (!form.name.trim()) errors.name = "Enter the name.";
    if (!/^\d{10}$/.test(form.phone)) errors.phone = "Enter a 10-digit phone number.";
    if (!form.deliveryDate) errors.deliveryDate = "Select the delivery date.";
    if (!form.time) errors.time = "Select the time.";
    if (!form.functionDate) errors.functionDate = "Select the function date.";
    if (!form.occasion) errors.occasion = "Select the occasion.";
    if (!form.deliveryType) errors.deliveryType = "Select the delivery type.";
    return errors;
};

const PartyOrder = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { databaseCode } = useContext(AppShellContext);
    const isPhone = usePhoneLayout();
    const dbCode = location.state?.dbCode || databaseCode;
    const storedBranch = readStoredBranch(dbCode);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const [step, setStep] = useState("details");
    const [branch, setBranch] = useState(storedBranch);
    const [askBranch, setAskBranch] = useState(() => Boolean(dbCode) && !storedBranch);
    const [products, setProducts] = useState([]);
    const [productsLoading, setProductsLoading] = useState(false);
    const [productsError, setProductsError] = useState("");
    const [productRequest, setProductRequest] = useState(0);
    const [productQuery, setProductQuery] = useState("");
    const [groupQuery, setGroupQuery] = useState("");
    const [selectedGroup, setSelectedGroup] = useState("");
    const [groupOpen, setGroupOpen] = useState(false);
    const [cart, setCart] = useState(readStoredCart);
    const [cartDraft, setCartDraft] = useState(null);
    const [cartDraftQty, setCartDraftQty] = useState(1);
    const [noteDraft, setNoteDraft] = useState(null);
    const [cartDraftNote, setCartDraftNote] = useState("");
    const [narration, setNarration] = useState("");
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [page, setPage] = useState(1);
    const groupWrapRef = useRef(null);
    const qtyRef = useRef(null);
    const noteRef = useRef(null);
    const productSearchRef = useRef(null);
    const productsLoadKeyRef = useRef("");
    const today = startOfToday();
    const shopId = branch?.SHOPID;
    const shopName = branch?.SHOPNAME || "";
    const catalogOpen = step !== "details";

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
    const storedDetails = readStoredDetails();
    const orderDetails = {
        name: form.name.trim() || storedDetails?.name || "—",
        phone: form.phone || storedDetails?.phone || "—",
        address1: form.address1.trim() || storedDetails?.address1 || "—",
        address2: form.address2.trim() || storedDetails?.address2 || "—",
        deliveryDate: form.deliveryDate || storedDetails?.deliveryDate || "",
        time: form.time || storedDetails?.time || "",
        functionDate: form.functionDate || storedDetails?.functionDate || "",
        occasion: form.occasion || storedDetails?.occasion || "—",
        deliveryType: form.deliveryType || storedDetails?.deliveryType || "—"
    };

    useEffect(() => {
        sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    }, [cart]);

    useEffect(() => {
        prunePartyOrderStorage();
    }, []);

    useEffect(() => {
        if (!dbCode) {
            setAskBranch(false);
            return;
        }
        const stored = readStoredBranch(dbCode);
        if (stored) {
            setBranch(stored);
            setAskBranch(false);
            return;
        }
        setBranch(null);
        setProducts([]);
        setAskBranch(true);
    }, [dbCode]);

    useEffect(() => {
        if (!groupOpen) return undefined;
        const onPointer = (event) => {
            if (!groupWrapRef.current?.contains(event.target)) setGroupOpen(false);
        };
        document.addEventListener("mousedown", onPointer);
        return () => document.removeEventListener("mousedown", onPointer);
    }, [groupOpen]);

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
        if (!catalogOpen || shopId == null || shopId === "" || !dbCode) return undefined;
        const loadKey = `${dbCode}:${shopId}:${productRequest}`;
        if (productsLoadKeyRef.current === loadKey) return undefined;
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
                productsLoadKeyRef.current = loadKey;
            } catch {
                if (ignore) return;
                productsLoadKeyRef.current = "";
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
    }, [catalogOpen, dbCode, productRequest, shopId]);

    const updateField = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
        setErrors((current) => {
            if (!current[field]) return current;
            const next = { ...current };
            delete next[field];
            return next;
        });
    };

    const updateDeliveryDate = (date) => {
        const nextDate = date ? new Date(date.getTime()) : date;
        setForm((current) => ({
            ...current,
            deliveryDate: nextDate,
            functionDate: nextDate ? new Date(nextDate.getTime()) : current.functionDate
        }));
        setErrors((current) => {
            if (!current.deliveryDate && !current.functionDate) return current;
            const next = { ...current };
            delete next.deliveryDate;
            delete next.functionDate;
            return next;
        });
    };

    const handleNext = (event) => {
        event.preventDefault();
        if (!branch) {
            setAskBranch(true);
            return;
        }
        const nextErrors = validateForm(form);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;

        sessionStorage.setItem("partyOrderDetails", JSON.stringify({
            name: form.name.trim(),
            phone: form.phone,
            address1: form.address1.trim(),
            address2: form.address2.trim(),
            deliveryDate: toIsoDate(form.deliveryDate),
            time: form.time,
            functionDate: toIsoDate(form.functionDate),
            occasion: form.occasion,
            deliveryType: form.deliveryType
        }));
        setGroupOpen(false);
        setStep("products");
    };

    const chooseBranch = (shop) => {
        const saved = {
            dbCode,
            SHOPID: shop.SHOPID,
            SHOPCODE: shop.SHOPCODE,
            SHOPNAME: shop.SHOPNAME,
            SHOPALIAS: shop.SHOPALIAS
        };
        const changed = String(saved.SHOPID) !== String(shopId ?? "");
        localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(saved));
        setAskBranch(false);
        setBranch(saved);
        setProducts([]);
        setProductsError("");
        setProductsLoading(Boolean(changed));
        setProductQuery("");
        setGroupQuery("");
        setSelectedGroup("");
        setGroupOpen(false);
        setPage(1);
        if (!changed) return;
        setCart([]);
        setCartDraft(null);
        setCartDraftQty(1);
        setNoteDraft(null);
        setCartDraftNote("");
        setNarration("");
        setProductRequest((current) => current + 1);
    };

    const chooseGroup = (group) => {
        setSelectedGroup(group);
        setGroupQuery("");
        setGroupOpen(false);
        setPage(1);
    };

    const refreshForm = () => {
        sessionStorage.removeItem("partyOrderDetails");
        setForm(emptyForm);
        setErrors({});
    };

    const refreshProducts = () => {
        if (!dbCode || shopId == null || shopId === "" || productsLoading) return;
        setProductQuery("");
        setGroupQuery("");
        setSelectedGroup("");
        setGroupOpen(false);
        setPage(1);
        setProductRequest((current) => current + 1);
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
        if (step === "products") focusProductSearch();
    };

    const confirmNotePopup = () => {
        if (!noteDraft) return;
        const note = cartDraftNote.trim().slice(0, ITEM_NOTE_LIMIT);
        setCart((current) => current.map((line) => (
            line.id === noteDraft.id ? { ...line, narration: note } : line
        )));
        closeNotePopup();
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

    const resetPartyOrder = () => {
        sessionStorage.removeItem("partyOrderDetails");
        sessionStorage.removeItem(CART_STORAGE_KEY);
        setForm(emptyForm);
        setErrors({});
        setCart([]);
        setCartDraft(null);
        setCartDraftQty(1);
        setNoteDraft(null);
        setCartDraftNote("");
        setNarration("");
        setDetailsOpen(false);
        setProductQuery("");
        setGroupQuery("");
        setSelectedGroup("");
        setGroupOpen(false);
        setPage(1);
        setStep("details");
    };

    const placePartyOrder = async () => {
        if (!cartItems.length) {
            await Swal.fire({
                title: "Cart is empty",
                text: "Add products before placing this party order.",
                icon: "warning",
                confirmButtonColor: "#7c3aed"
            });
            return;
        }

        const result = await Swal.fire({
            title: "Confirm & Place Order?",
            text: `${orderDetails.name} · ${cartCount} ${cartCount === 1 ? "item" : "items"} · ${formatQty(cartQty)} units · ${formatMoney(cartTotal)}`,
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#7c3aed",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Place Order",
            cancelButtonText: "Cancel"
        });
        if (!result.isConfirmed) return;

        await Swal.fire({
            title: "Order confirmed",
            text: `${orderDetails.name} · ${formatMoney(cartTotal)}`,
            icon: "success",
            confirmButtonColor: "#7c3aed"
        });
        resetPartyOrder();
    };

    const goBack = () => {
        if (step === "cart") {
            setStep("products");
            return;
        }
        if (step === "products") {
            setStep("details");
            setGroupOpen(false);
            return;
        }
        navigate("/");
    };

    const heroCopy = step === "cart"
        ? {
            kicker: "Transactions / Party Order / Cart",
            title: "View Cart",
            subtitle: "Review party details and the products selected for this order."
        }
        : step === "products"
            ? {
                kicker: "Transactions / Party Order / Products",
                title: "Select Products",
                subtitle: shopName
                    ? `Search and add products for ${shopName}.`
                    : "Search and add products for this party order."
            }
            : {
                kicker: "Transactions / Create Party Order",
                title: "Create Party Order",
                subtitle: "Enter customer and event details to schedule a new party order."
            };

    const groupMenu = groupOpen && (
        <div className="po-group-menu">
            <label className="po-search">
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

    const catalogFilters = isPhone ? (
        <div className="po-phone-filters">
            <div className="po-phone-search-row">
                <label className="po-search">
                    <Search size={16} />
                    <input
                        ref={productSearchRef}
                        value={productQuery}
                        onChange={(event) => {
                            setProductQuery(event.target.value);
                            setPage(1);
                        }}
                        placeholder="Search product code or name..."
                        aria-label="Search product code or name"
                    />
                </label>
                <div className="po-group-wrap" ref={groupWrapRef}>
                    <button
                        type="button"
                        className="po-group-btn"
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
        <div className="po-desktop-filters">
            <div className="po-group-wrap" ref={groupWrapRef}>
                <button
                    type="button"
                    className="po-group-btn"
                    onClick={() => setGroupOpen((open) => !open)}
                >
                    <Funnel size={16} />
                    <span>{selectedGroup || "Search or select group..."}</span>
                    <ChevronDown size={16} />
                </button>
                {groupMenu}
            </div>
            <label className="po-search">
                <Search size={16} />
                <input
                    ref={productSearchRef}
                    value={productQuery}
                    onChange={(event) => {
                        setProductQuery(event.target.value);
                        setPage(1);
                    }}
                    placeholder="Search product code or name..."
                    aria-label="Search product code or name"
                />
            </label>
            <button
                type="button"
                className={`po-refresh${productsLoading ? " is-loading" : ""}`}
                aria-label="Refresh products"
                onClick={refreshProducts}
                disabled={productsLoading || !dbCode || shopId == null || shopId === ""}
            >
                <RefreshCw size={18} />
            </button>
            <button type="button" className="po-view-cart" onClick={() => setStep("cart")}>
                <ShoppingCart size={16} />
                View Cart ({cartCount})
            </button>
        </div>
    );

    const productList = (
        <div className="po-catalog">
            {!isPhone && catalogFilters}
            {!dbCode ? (
                <div className="po-status">Select a database to load products.</div>
            ) : !branch ? (
                <div className="po-status">Select a branch to load products.</div>
            ) : productsLoading ? (
                <div className="po-status"><Spinner animation="border" size="sm" /> Loading products...</div>
            ) : productsError ? (
                <div className="po-status is-error">{productsError}</div>
            ) : visibleProducts.length === 0 ? (
                <div className="po-status">No products found.</div>
            ) : (
                <>
                    <div className="po-product-grid">
                        {browseProducts.map((product) => {
                            const selectedQty = cartQtyById.get(product.id) || 0;
                            const selectedNote = cartNoteById.get(product.id) || "";
                            return (
                                <article
                                    key={product.id}
                                    className={`po-product-card${selectedQty ? " is-selected" : ""}`}
                                >
                                    <button
                                        type="button"
                                        className="po-product-open"
                                        onClick={() => openCartPopup(product, selectedQty || 1)}
                                    >
                                        <div className="po-product-media">
                                            <ProductThumb product={product} />
                                        </div>
                                        <div className="po-product-body">
                                            <h3>{product.name}</h3>
                                            <div className="po-product-details">
                                                <div className="po-product-details-main">
                                                    <p>Code: {product.code || "—"}</p>
                                                    {isPhone ? (
                                                        <>
                                                            <div className={`po-phone-price${selectedQty ? " is-cart" : ""}`}>
                                                                <strong className="po-product-price">{formatMoney(product.srate)}</strong>
                                                                {selectedQty ? (
                                                                    <span className="po-qty-pill">Qty: {formatQty(selectedQty)}</span>
                                                                ) : (
                                                                    <span className="po-product-mrp">MRP: {formatMoney(product.mrp)}</span>
                                                                )}
                                                            </div>
                                                            {selectedQty ? (
                                                                <span className="po-product-mrp">MRP: {formatMoney(product.mrp)}</span>
                                                            ) : null}
                                                            <span className={`po-stock po-stock-pill ${stockTone(product.stock)}`}>
                                                                Stock: {formatQty(product.stock)} units
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <div className="po-price-qty">
                                                                <strong className="po-product-price">{formatMoney(product.srate)}</strong>
                                                                {selectedQty ? (
                                                                    <span className="po-qty-pill">Qty: {formatQty(selectedQty)}</span>
                                                                ) : null}
                                                            </div>
                                                            <span className="po-product-mrp">MRP: {formatMoney(product.mrp)}</span>
                                                            <span className={`po-stock ${stockTone(product.stock)}`}>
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
                                        <span className="po-in-cart">
                                            <Check size={12} />
                                            In Cart: {formatQty(selectedQty)}
                                        </span>
                                    )}
                                    {selectedQty > 0 ? (
                                        <button
                                            type="button"
                                            className="po-note-btn"
                                            onClick={() => openNotePopup(product)}
                                        >
                                            <StickyNote size={14} />
                                            {selectedNote ? "Edit Narration" : "Add Narration"}
                                        </button>
                                    ) : null}
                                    {selectedNote ? (
                                        <button
                                            type="button"
                                            className="po-product-note-bar"
                                            onClick={() => openNotePopup(product)}
                                        >
                                            <StickyNote size={14} />
                                            <span>Note: {selectedNote}</span>
                                            <Pencil size={13} />
                                        </button>
                                    ) : null}
                                </article>
                            );
                        })}
                    </div>
                    {!isPhone && pageCount > 1 && (
                        <nav className="po-pager" aria-label="Product pages">
                            <p>
                                Showing {pageStart + 1}–{pageStart + browseProducts.length} of {visibleProducts.length} products
                            </p>
                            <div className="po-pager-controls">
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
        </div>
    );

    const cartView = (
        <section className="po-checkout-card">
            <div className="po-checkout-head">
                <div className="po-checkout-title">
                    <ShoppingBag size={22} />
                    <i aria-hidden="true" />
                    <div>
                        <h2>Selected Products ({cartCount})</h2>
                        <p>Review quantities before placing this party order.</p>
                    </div>
                </div>
            </div>

            <div className="po-checkout-body">
                <div className="po-checkout-products">
                    {cartCount === 0 ? (
                        <div className="po-status">No products in the cart yet.</div>
                    ) : (
                        <div className="po-cart-list">
                            {cartItems.map((line) => (
                                <article key={line.id} className="po-cart-card">
                                    <button
                                        type="button"
                                        className="po-cart-open"
                                        onClick={() => openCartPopup(line.product, line.qty)}
                                    >
                                        <ProductThumb product={line.product} />
                                        <div className="po-cart-info">
                                            <h3>{line.product.name}</h3>
                                            <p>Code: {line.product.code || "—"}</p>
                                            <p className="po-cart-each">{formatMoney(line.product.srate)} each</p>
                                            <p className="po-cart-qty">Qty: {formatQty(line.qty)}</p>
                                        </div>
                                    </button>
                                    <strong className="po-cart-total">{formatMoney(line.product.srate * line.qty)}</strong>
                                    <div className="po-cart-toolbar">
                                        <p className="po-cart-qty po-cart-qty-phone">
                                            <Package size={13} />
                                            Qty: {formatQty(line.qty)}
                                        </p>
                                        <div className="po-cart-actions">
                                            <button
                                                type="button"
                                                className="po-cart-narration"
                                                onClick={() => openNotePopup(line.product)}
                                            >
                                                <Pencil size={13} />
                                                Add Note
                                            </button>
                                            <button
                                                type="button"
                                                className="po-icon-danger"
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
                                            className="po-cart-note-bar"
                                            onClick={() => openNotePopup(line.product)}
                                        >
                                            <StickyNote size={14} />
                                            <span>
                                                <strong>Note:</strong>{" "}
                                                <span className="po-cart-note-text">{line.narration}</span>
                                            </span>
                                            <Pencil size={13} />
                                        </button>
                                    ) : null}
                                </article>
                            ))}
                        </div>
                    )}
                    <button type="button" className="po-add-more" onClick={() => setStep("products")}>
                        <Plus size={16} />
                        Add More Items
                    </button>
                </div>

                <aside className="po-checkout-side">
                    <div className="po-checkout-side-title">
                        <Users size={18} />
                        <h2>Party Details</h2>
                    </div>
                    <div className="po-party-hero">
                        <div className="po-party-customer">
                            <span className="po-party-avatar" aria-hidden="true">
                                <User size={16} />
                            </span>
                            <strong>{orderDetails.name}</strong>
                        </div>
                        <button
                            type="button"
                            className="po-view-details"
                            aria-label="View & Edit Details"
                            onClick={() => setDetailsOpen(true)}
                        >
                            <ViewEditDetailsIcon size={22} />
                        </button>
                    </div>

                    <div className="po-summary-card">
                        <div className="po-summary-card-head">
                            <span>
                                <ShoppingCart size={16} />
                                Order Summary
                            </span>
                        </div>
                        <p>
                            {cartCount} {cartCount === 1 ? "Item" : "Items"} ({formatQty(cartQty)} {cartQty === 1 ? "Unit" : "Units"})
                        </p>
                    </div>

                    <label className="po-narration">
                        <span>
                            <Pencil size={15} />
                            Narration
                        </span>
                        <textarea
                            value={narration}
                            onChange={(event) => setNarration(event.target.value.slice(0, ITEM_NOTE_LIMIT))}
                            placeholder="Enter narration..."
                            maxLength={ITEM_NOTE_LIMIT}
                            rows={3}
                        />
                        <em>{narration.length} / {ITEM_NOTE_LIMIT}</em>
                    </label>
                </aside>
            </div>

            {!isPhone ? (
                <div className="po-checkout-footer">
                    <div className="po-total-amount">
                        <span>
                            <IndianRupee size={18} />
                            Total Amount
                        </span>
                        <strong>{formatMoney(cartTotal)}</strong>
                    </div>
                    <button type="button" className="po-confirm-order" onClick={placePartyOrder}>
                        <CircleCheck size={18} />
                        Confirm & Place Order
                        <ArrowRight size={16} />
                    </button>
                </div>
            ) : null}
        </section>
    );

    return (
        <div className={`party-order-page${isPhone ? " is-phone" : ""}${step !== "details" ? " is-catalog" : ""}`}>
            <BranchModal
                show={askBranch}
                dbCode={dbCode}
                dismissible={Boolean(branch)}
                onClose={() => setAskBranch(false)}
                onSelect={chooseBranch}
            />
            <header className="po-hero">
                <button
                    type="button"
                    className="po-back"
                    onClick={goBack}
                    aria-label={step === "details" ? "Back to home" : "Back"}
                >
                    <ArrowLeft size={18} />
                </button>
                <div className="po-hero-copy">
                    <p className="po-kicker">{heroCopy.kicker}</p>
                    <h1>{heroCopy.title}</h1>
                    <p className="po-hero-subtitle">{heroCopy.subtitle}</p>
                    <p className="po-hero-shop">
                        <MapPin size={isPhone ? 13 : 14} />
                        <span>{shopName || (isPhone ? "Select a branch" : "Select a branch to start a party order")}</span>
                        {branch && (
                            <button
                                type="button"
                                className="po-hero-edit"
                                onClick={() => setAskBranch(true)}
                                aria-label="Update branch info"
                            >
                                <SquarePen size={isPhone ? 13 : 14} />
                            </button>
                        )}
                    </p>
                </div>
                <PartyArt />
            </header>

            {step === "details" ? (
                <form className="po-form" onSubmit={handleNext} noValidate>
                    <section className="po-section">
                        <div className="po-section-head">
                            <span className="po-section-icon" aria-hidden="true">
                                <User size={16} />
                            </span>
                            <h2>01. Customer Information</h2>
                        </div>
                        <div className="po-grid">
                            <label className="po-field">
                                <span>Customer Name</span>
                                <span className="po-control">
                                    <User className="po-icon-left" size={16} />
                                    <input
                                        type="text"
                                        name="name"
                                        value={form.name}
                                        onChange={(event) => updateField("name", event.target.value)}
                                        placeholder="Enter customer name"
                                        autoComplete="name"
                                    />
                                </span>
                                {errors.name ? <em>{errors.name}</em> : null}
                            </label>

                            <label className="po-field">
                                <span>Phone Number</span>
                                <span className="po-control">
                                    <Phone className="po-icon-left" size={16} />
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={form.phone}
                                        onChange={(event) => updateField("phone", digitsOnly(event.target.value))}
                                        placeholder="Enter phone number"
                                        inputMode="numeric"
                                        autoComplete="tel"
                                    />
                                </span>
                                {errors.phone ? <em>{errors.phone}</em> : null}
                            </label>

                            <label className="po-field">
                                <span>Address line 1 (Optional)</span>
                                <span className="po-control">
                                    <MapPin className="po-icon-left" size={16} />
                                    <input
                                        type="text"
                                        name="address1"
                                        value={form.address1}
                                        onChange={(event) => updateField("address1", event.target.value)}
                                        placeholder="Enter address line 1"
                                        autoComplete="address-line1"
                                    />
                                </span>
                            </label>

                            <label className="po-field">
                                <span>Address line 2 (Optional)</span>
                                <span className="po-control">
                                    <MapPin className="po-icon-left" size={16} />
                                    <input
                                        type="text"
                                        name="address2"
                                        value={form.address2}
                                        onChange={(event) => updateField("address2", event.target.value)}
                                        placeholder="Enter address line 2"
                                        autoComplete="address-line2"
                                    />
                                </span>
                            </label>
                        </div>
                    </section>

                    <section className="po-section">
                        <div className="po-section-head">
                            <span className="po-section-icon" aria-hidden="true">
                                <CalendarDays size={16} />
                            </span>
                            <h2>02. Event Schedule</h2>
                        </div>
                        <div className="po-grid">
                            <label className="po-field">
                                <span>Delivery Date</span>
                                <span className="po-control">
                                    <CalendarCheck className="po-icon-left" size={16} />
                                    <ReportDatePicker
                                        dialogTitle="Select Delivery Date"
                                        selected={form.deliveryDate}
                                        onConfirm={updateDeliveryDate}
                                        minDate={today}
                                        placeholderText="Select delivery date"
                                    />
                                    <CalendarDays className="po-icon-right" size={16} />
                                </span>
                                {errors.deliveryDate ? <em>{errors.deliveryDate}</em> : null}
                            </label>

                            <label className="po-field">
                                <span>Delivery Time</span>
                                <span className="po-control">
                                    <Clock className="po-icon-left" size={16} />
                                    <input
                                        type="time"
                                        name="time"
                                        className={form.time ? "" : "is-empty"}
                                        value={form.time}
                                        onChange={(event) => updateField("time", event.target.value)}
                                    />
                                    {!form.time ? <span className="po-time-placeholder">Select time</span> : null}
                                    <Clock className="po-icon-right" size={16} />
                                </span>
                                {errors.time ? <em>{errors.time}</em> : null}
                            </label>

                            <label className="po-field">
                                <span>Function Date</span>
                                <span className="po-control">
                                    <CalendarCheck className="po-icon-left" size={16} />
                                    <ReportDatePicker
                                        dialogTitle="Select Function Date"
                                        selected={form.functionDate}
                                        onConfirm={(date) => updateField("functionDate", date)}
                                        minDate={today}
                                        placeholderText="Select function date"
                                    />
                                    <CalendarDays className="po-icon-right" size={16} />
                                </span>
                                {errors.functionDate ? <em>{errors.functionDate}</em> : null}
                            </label>
                        </div>
                    </section>

                    <section className="po-section">
                        <div className="po-section-head">
                            <span className="po-section-icon" aria-hidden="true">
                                <PartyPopper size={16} />
                            </span>
                            <h2>03. Event Details</h2>
                        </div>
                        <div className="po-grid">
                            <label className="po-field">
                                <span>Occasion</span>
                                <span className="po-control">
                                    <Star className="po-icon-left" size={16} />
                                    <select
                                        name="occasion"
                                        className={form.occasion ? "" : "is-placeholder"}
                                        value={form.occasion}
                                        onChange={(event) => updateField("occasion", event.target.value)}
                                    >
                                        <option value="">Select occasion</option>
                                        {OCCASIONS.map((occasion) => (
                                            <option key={occasion} value={occasion}>{occasion}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="po-icon-right" size={16} />
                                </span>
                                {errors.occasion ? <em>{errors.occasion}</em> : null}
                            </label>

                            <label className="po-field">
                                <span>Delivery Type</span>
                                <span className="po-control">
                                    <Truck className="po-icon-left" size={16} />
                                    <select
                                        name="deliveryType"
                                        className={form.deliveryType ? "" : "is-placeholder"}
                                        value={form.deliveryType}
                                        onChange={(event) => updateField("deliveryType", event.target.value)}
                                    >
                                        <option value="">Select delivery type</option>
                                        {DELIVERY_TYPES.map((type) => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="po-icon-right" size={16} />
                                </span>
                                {errors.deliveryType ? <em>{errors.deliveryType}</em> : null}
                            </label>
                        </div>
                    </section>

                    <div className="po-actions">
                        {!isPhone ? (
                            <button
                                type="button"
                                className="po-refresh"
                                aria-label="Refresh"
                                onClick={refreshForm}
                            >
                                <RefreshCw size={18} />
                            </button>
                        ) : null}
                        <button type="submit" className="po-next">
                            Next
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </form>
            ) : null}
            {isPhone && step === "details" ? (
                <button
                    type="button"
                    className="po-phone-refresh-fab"
                    aria-label="Refresh"
                    onClick={refreshForm}
                >
                    <RefreshCw size={22} />
                </button>
            ) : null}
            {step !== "details" ? (
                <>
                    {isPhone && step === "products" ? catalogFilters : null}
                    <div className="po-catalog-shell">
                        {step === "products" ? productList : cartView}
                    </div>
                    {isPhone && step === "products" ? (
                        <>
                            <button
                                type="button"
                                className={`po-phone-refresh-fab${productsLoading ? " is-loading" : ""}`}
                                aria-label="Refresh products"
                                onClick={refreshProducts}
                                disabled={productsLoading || !dbCode || shopId == null || shopId === ""}
                            >
                                <RefreshCw size={22} />
                            </button>
                            <div className="po-phone-footer">
                                <div>
                                    <p>{cartCount} {cartCount === 1 ? "Item" : "Items"} • {formatMoney(cartTotal)}</p>
                                </div>
                                <button type="button" className="po-next" onClick={() => setStep("cart")}>
                                    View Cart ({cartCount})
                                    <ArrowRight size={16} />
                                </button>
                            </div>
                        </>
                    ) : null}
                    {isPhone && step === "cart" ? (
                        <div className="po-phone-footer is-cart">
                            <div>
                                <p>Total Qty: {formatQty(cartQty)}</p>
                                <strong>{formatMoney(cartTotal)}</strong>
                            </div>
                            <button type="button" className="po-confirm-order" onClick={placePartyOrder} disabled={!cartCount}>
                                Confirm & Place Order
                            </button>
                        </div>
                    ) : null}
                </>
            ) : null}

            {cartDraft && (
                <div className="po-cart-shade" role="presentation" onClick={closeCartPopup}>
                    <div
                        className="po-cart-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="po-cart-dialog-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="po-cart-dialog-head">
                            <div className="po-cart-dialog-title">
                                <span className="po-cart-dialog-mark" aria-hidden="true">
                                    <ShoppingCart size={24} />
                                    <Plus size={11} strokeWidth={3} />
                                </span>
                                <i aria-hidden="true" />
                                <h2 id="po-cart-dialog-title">{editingCartQty ? "Update Quantity" : "Add to Cart"}</h2>
                            </div>
                            <button type="button" className="po-cart-dialog-close" aria-label="Close" onClick={closeCartPopup}>
                                <X size={18} />
                            </button>
                        </div>
                        <div className="po-cart-dialog-body">
                            <div className="po-cart-dialog-product">
                                <div className="po-cart-dialog-thumb">
                                    <ProductThumb product={cartDraft} />
                                </div>
                                <div className="po-cart-dialog-info">
                                    <strong>{cartDraft.name} • {formatPopupMoney(cartDraft.srate)}</strong>
                                    <span className="po-cart-dialog-code">Product Code: {cartDraft.code}</span>
                                </div>
                            </div>
                            <div className="po-cart-qty-block">
                                <span>Select Quantity</span>
                                <div className="po-cart-stepper">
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
                                        className="po-cart-qty-input"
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
                        <div className="po-cart-dialog-actions">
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

            {detailsOpen && (
                <div className="po-cart-shade" role="presentation" onClick={() => setDetailsOpen(false)}>
                    <div
                        className="po-cart-dialog po-details-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="po-details-dialog-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="po-cart-dialog-head">
                            <div className="po-cart-dialog-title">
                                <span className="po-cart-dialog-mark" aria-hidden="true">
                                    <Users size={22} />
                                </span>
                                <i aria-hidden="true" />
                                <h2 id="po-details-dialog-title">Party Details</h2>
                            </div>
                            <button
                                type="button"
                                className="po-cart-dialog-close"
                                aria-label="Close"
                                onClick={() => setDetailsOpen(false)}
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="po-cart-dialog-body">
                            <section className="po-details-block">
                                <p className="po-details-kicker">
                                    <Users size={14} />
                                    Customer Info
                                </p>
                                <p className="po-details-identity">
                                    <User size={15} />
                                    <strong>{orderDetails.name}</strong>
                                    <span aria-hidden="true">•</span>
                                    <Phone size={15} />
                                    <strong>{orderDetails.phone}</strong>
                                </p>
                                <p className="po-details-address">
                                    <MapPin size={15} />
                                    {[orderDetails.address1, orderDetails.address2]
                                        .filter((part) => part && part !== "—")
                                        .join(" ") || "—"}
                                </p>
                            </section>
                            <section className="po-details-block">
                                <p className="po-details-kicker">
                                    <Calendar size={14} />
                                    Schedule &amp; Timing
                                </p>
                                <div className="po-details-pills">
                                    <span>
                                        <Clock size={14} />
                                        Delivery: {formatCardDate(orderDetails.deliveryDate)} • {formatDisplayTime(orderDetails.time)}
                                    </span>
                                    <span>
                                        <Calendar size={14} />
                                        Function: {formatCardDate(orderDetails.functionDate)}
                                    </span>
                                </div>
                            </section>
                            <section className="po-details-block">
                                <p className="po-details-kicker">
                                    <Cake size={14} />
                                    Event &amp; Delivery
                                </p>
                                <div className="po-details-pills">
                                    <span className="is-occasion">
                                        <Cake size={14} />
                                        Occasion: {orderDetails.occasion}
                                    </span>
                                    <span className="is-type">
                                        <Truck size={14} />
                                        Type: {orderDetails.deliveryType}
                                    </span>
                                </div>
                            </section>
                        </div>
                        <div className="po-cart-dialog-actions">
                            <button type="button" className="is-cancel" onClick={() => setDetailsOpen(false)}>
                                Close
                            </button>
                            <button
                                type="button"
                                className="is-confirm"
                                onClick={() => {
                                    setDetailsOpen(false);
                                    setStep("details");
                                }}
                            >
                                <Pencil size={16} />
                                Edit Details
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {noteDraft && (
                <div className="po-cart-shade" role="presentation" onClick={closeNotePopup}>
                    <div
                        className="po-cart-dialog po-note-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="po-note-dialog-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="po-cart-dialog-head">
                            <div className="po-cart-dialog-title">
                                <span className="po-cart-dialog-mark is-note" aria-hidden="true">
                                    <Pencil size={22} />
                                </span>
                                <i aria-hidden="true" />
                                <h2 id="po-note-dialog-title">{editingNote ? "Edit Narration" : "Add Narration"}</h2>
                            </div>
                            <button type="button" className="po-cart-dialog-close" aria-label="Close" onClick={closeNotePopup}>
                                <X size={18} />
                            </button>
                        </div>
                        <div className="po-cart-dialog-body">
                            <p className="po-note-dialog-product">
                                <strong>{noteDraft.name}</strong>
                                <span>• Code: {noteDraft.code || "—"}</span>
                            </p>
                            <label className="po-cart-dialog-note">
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
                        <div className="po-cart-dialog-actions">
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
};

export default PartyOrder;
