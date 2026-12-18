import { useEffect, useMemo, useState } from "react";
import { Modal, Form, Spinner } from "react-bootstrap";
import { Store } from "lucide-react";
import { getShopsDataAPI } from "../services/allAPIs";
import "./DatabaseModal.css";

const extractRows = (response) => {
    const result = response?.data ?? response;
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.value)) return result.value;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.Data)) return result.Data;
    return [];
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
            dialogClassName="database-modal-dialog"
        >
            <Modal.Body className="database-modal-body">
                <div className="database-icon">
                    <Store size={30} />
                </div>

                <Form.Label>Select Branch</Form.Label>
                <Form.Control
                    type="search"
                    placeholder="Search by name or code"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label="Search branches"
                    autoFocus
                />

                {loading && (
                    <div className="branch-modal-status" role="status">
                        <Spinner animation="border" />
                        <p>Loading branches...</p>
                    </div>
                )}

                {!loading && error && <div className="database-error">{error}</div>}

                {!loading && !error && visibleShops.length === 0 && (
                    <div className="database-error">No branches match your search.</div>
                )}

                {!loading && visibleShops.length > 0 && (
                    <div className="branch-modal-list">
                        {visibleShops.map((shop) => (
                            <button
                                type="button"
                                key={shop.SHOPID ?? shop.SHOPCODE ?? shop.SHOPNAME}
                                className="branch-modal-item"
                                onClick={() => onSelect(shop)}
                            >
                                <strong>{shop.SHOPNAME}</strong>
                                {(shop.SHOPCODE || shop.SHOPALIAS) && (
                                    <span>{shop.SHOPCODE || shop.SHOPALIAS}</span>
                                )}
                            </button>
                        ))}
                    </div>
                )}

                <div className="database-footer">
                    <Store size={14} />
                    ERP Reports
                </div>
            </Modal.Body>
        </Modal>
    );
}

export default BranchModal;
