import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Container, Spinner } from "react-bootstrap";
import { ArrowLeft, ArrowUpRight, Search, Store } from "lucide-react";
import { getShopsDataAPI } from "../services/allAPIs";
import "./BranchSelect.css";

const DEFAULT_CRITERIA = "Shops";

const extractRows = (response) => {
    const result = response?.data ?? response;

    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;

    return [];
};

function BranchSelect({
    fallbackName,
    subtitle,
    nextPath,
    criteria = DEFAULT_CRITERIA
}) {
    const location = useLocation();
    const navigate = useNavigate();
    const reportName = location.state?.reportName || fallbackName;
    const dbCode = location.state?.dbCode;

    const [shops, setShops] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const loadShops = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            setShops([]);

            const response = await getShopsDataAPI(dbCode, {
                Criteria: criteria || DEFAULT_CRITERIA
            });

            const rows = extractRows(response)
                .map((shop) => ({
                    SHOPID: shop.SHOPID,
                    SHOPCODE: String(shop.SHOPCODE ?? "").trim(),
                    SHOPNAME: String(shop.SHOPNAME ?? "").trim() || "Unknown Branch",
                    SHOPALIAS: String(shop.SHOPALIAS ?? "").trim()
                }))
                .sort((left, right) => Number(left.SHOPID) - Number(right.SHOPID));

            setShops(rows);

            if (rows.length === 0) {
                setError("No branches found.");
            }
        } catch (err) {
            console.error("Shops API Error:", err);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load branches."
            );
        } finally {
            setLoading(false);
        }
    }, [criteria, dbCode]);

    useEffect(() => {
        if (dbCode) {
            loadShops();
        } else {
            setError("Database code not found. Please return to the home page.");
        }
    }, [dbCode, loadShops]);

    const visibleShops = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return shops;

        return shops.filter((shop) =>
            [shop.SHOPNAME, shop.SHOPALIAS, shop.SHOPCODE, String(shop.SHOPID ?? "")]
                .join(" ")
                .toLowerCase()
                .includes(query)
        );
    }, [search, shops]);

    const openShop = (shop) => {
        navigate(nextPath, {
            state: {
                reportName,
                dbCode,
                criteria: criteria || DEFAULT_CRITERIA,
                backPath: location.pathname,
                SHOPID: shop.SHOPID,
                SHOPCODE: shop.SHOPCODE,
                SHOPNAME: shop.SHOPNAME,
                SHOPALIAS: shop.SHOPALIAS
            }
        });
    };

    return (
        <div className="branch-select-page">
            <div className="branch-select-header">
                <Container fluid className="px-3 px-lg-5">
                    <div className="d-flex align-items-center gap-3">
                        <button
                            type="button"
                            className="branch-select-back"
                            onClick={() => navigate("/")}
                            aria-label="Back to home"
                        >
                            <ArrowLeft size={23} />
                        </button>

                        <div className="branch-select-title">
                            <h4>{reportName}</h4>
                            <span>{subtitle}</span>
                        </div>
                    </div>
                </Container>
            </div>

            <Container fluid className="branch-select-content px-3 px-lg-5">
                <div className="branch-select-toolbar">
                    <div className="branch-select-heading">
                        <h5>Branches</h5>
                        <p>Choose a branch to open this report.</p>
                    </div>

                    <div className="branch-select-tools">
                        <label className="branch-select-search">
                            <Search size={18} />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search by name or code"
                                aria-label="Search branches"
                            />
                        </label>

                        {shops.length > 0 && (
                            <span className="branch-select-count">
                                {search.trim()
                                    ? `${visibleShops.length} of ${shops.length}`
                                    : `${shops.length} ${shops.length === 1 ? "branch" : "branches"}`}
                            </span>
                        )}
                    </div>
                </div>

                {loading && (
                    <div className="branch-select-loading">
                        <Spinner animation="border" variant="primary" />
                        <p>Loading branches...</p>
                    </div>
                )}

                {!loading && error && (
                    <Alert variant="danger" className="branch-select-alert">
                        {error}
                    </Alert>
                )}

                {!loading && !error && visibleShops.length === 0 && (
                    <Alert variant="light" className="branch-select-alert">
                        No branches match your search.
                    </Alert>
                )}

                {!loading && visibleShops.length > 0 && (
                    <div className="branch-select-grid">
                        {visibleShops.map((shop) => (
                            <button
                                type="button"
                                key={shop.SHOPID ?? shop.SHOPCODE ?? shop.SHOPNAME}
                                className="branch-tile"
                                onClick={() => openShop(shop)}
                            >
                                <span className="branch-tile-top">
                                    <span className="branch-tile-icon">
                                        <Store size={20} strokeWidth={1.8} />
                                    </span>
                                    <span className="branch-tile-arrow">
                                        <ArrowUpRight size={18} />
                                    </span>
                                </span>

                                <span className="branch-tile-name">
                                    {shop.SHOPNAME}
                                </span>

                                <span className="branch-tile-meta">
                                    {shop.SHOPALIAS && <span>{shop.SHOPALIAS}</span>}
                                    {shop.SHOPCODE && <span>Code {shop.SHOPCODE}</span>}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </Container>
        </div>
    );
}

export default BranchSelect;
