import { useEffect, useMemo, useState } from "react";
import { Modal, Form, Spinner } from "react-bootstrap";
import { ChevronRight, Search, Store, X } from "lucide-react";
import { getShopsDataAPI } from "../services/allAPIs";
import "./DatabaseModal.css";
import "./BranchModal.css";

const extractRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
};

const branchNumber = (shop, index) => {
    const raw = shop.SHOPID ?? shop.SHOPCODE ?? index + 1;
    const numeric = Number(raw);
    if (Number.isFinite(numeric) && String(raw).trim() !== "") {
        return String(numeric).padStart(2, "0");
    }
    return String(raw || index + 1).padStart(2, "0");
};

function BranchModal({ show, dbCode, onSelect, onClose, dismissible = false }) {
    const [shops, setShops] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!show || !dbCode) return undefined;
        let ignore = false;

        const loadShops = async () => {
            setLoading(true);
            setError("");
            try {
                const response = await getShopsDataAPI(dbCode, { Criteria: "Shops" });
                if (ignore) return;
                const rows = extractRows(response)
                    .map((shop) => ({
                        SHOPID: shop.SHOPID,
                        SHOPCODE: String(shop.SHOPCODE ?? "").trim(),
                        SHOPNAME: String(shop.SHOPNAME ?? "").trim() || "Unknown Branch",
                        SHOPALIAS: String(shop.SHOPALIAS ?? "").trim()
                    }))
                    .sort((left, right) => Number(left.SHOPID) - Number(right.SHOPID));
                setShops(rows);
                if (rows.length === 0) setError("No branches found.");
            } catch (err) {
                if (ignore) return;
                setShops([]);
                setError(err.response?.data?.message || err.message || "Unable to load branches.");
            } finally {
                if (!ignore) setLoading(false);
            }
        };

        loadShops();
        return () => {
            ignore = true;
        };
    }, [dbCode, show]);

    useEffect(() => {
        if (show) setSearch("");
    }, [show]);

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

    return (
        <Modal
            show={show}
            centered
            backdrop={dismissible ? true : "static"}
            keyboard={dismissible}
            onHide={dismissible ? onClose : undefined}
            dialogClassName="branch-modal-dialog"
        >
            <Modal.Body className="branch-modal-body">
                {dismissible && (
                    <button
                        type="button"
                        className="branch-modal-close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <X size={16} />
                    </button>
                )}

                <div className="branch-modal-icon">
                    <Store size={30} />
                </div>

                <h2 className="branch-modal-title">Select Branch</h2>

                <div className="branch-modal-search">
                    <Search size={18} />
                    <Form.Control
                        type="search"
                        placeholder="Search by name or code"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        aria-label="Search branches"
                        autoFocus
                    />
                </div>

                {loading && (
                    <div className="branch-modal-status" role="status">
                        <Spinner animation="border" />
                        <p>Loading branches...</p>
                    </div>
                )}

                {!loading && error && <div className="branch-modal-error">{error}</div>}

                {!loading && !error && visibleShops.length === 0 && (
                    <div className="branch-modal-error">No branches match your search.</div>
                )}

                {!loading && visibleShops.length > 0 && (
                    <div className="branch-modal-list">
                        {visibleShops.map((shop, index) => (
                            <button
                                type="button"
                                key={shop.SHOPID ?? shop.SHOPCODE ?? shop.SHOPNAME}
                                className={`branch-modal-item${index === 0 ? " is-active" : ""}`}
                                onClick={() => onSelect(shop)}
                            >
                                <span className="branch-modal-index">{branchNumber(shop, index)}</span>
                                <span className="branch-modal-name">{shop.SHOPNAME}</span>
                                <ChevronRight size={18} />
                            </button>
                        ))}
                    </div>
                )}

                <div className="branch-modal-footer">
                    <Store size={14} />
                    ERP Reports
                </div>
            </Modal.Body>
        </Modal>
    );
}

export default BranchModal;
