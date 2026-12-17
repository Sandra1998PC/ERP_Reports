import { useLocation, useNavigate } from "react-router-dom";
import { Container } from "react-bootstrap";
import { ArrowLeft, Store } from "lucide-react";
import "../components/BranchSelect.css";

const toneForPath = (pathname) => {
    if (pathname.startsWith("/stocks")) return "tone-green";
    if (pathname.startsWith("/sales-statement")) return "tone-blue";
    if (pathname.startsWith("/bank-cash")) return "tone-sky";
    if (pathname.startsWith("/grn-statement")) return "tone-pink";
    if (pathname.startsWith("/products")) return "tone-cyan";
    if (pathname.startsWith("/sales-orders")) return "tone-violet";
    if (pathname.startsWith("/sales-reports")) return "tone-blue";
    if (pathname.startsWith("/daily-statement")) return "tone-green";
    return "tone-violet";
};

function BranchReport({ fallbackName }) {
    const location = useLocation();
    const navigate = useNavigate();
    const tone = toneForPath(location.pathname);
    const reportName = location.state?.reportName || fallbackName;
    const dbCode = location.state?.dbCode;
    const shopName = location.state?.SHOPNAME || "";
    const shopAlias = location.state?.SHOPALIAS || "";
    const shopId = location.state?.SHOPID;
    const backPath = location.state?.backPath || location.pathname.replace(/\/branch$/, "");

    const goBack = () => {
        navigate(backPath, {
            state: {
                reportName,
                dbCode
            }
        });
    };

    return (
        <div className={`branch-report-page report-tone ${tone}`}>
            <Container fluid className="branch-report-content px-3 px-lg-5">
                <header className="branch-heading">
                    <button
                        type="button"
                        className="branch-report-back"
                        onClick={goBack}
                        aria-label="Back to branches"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="branch-kicker">Report</p>
                        <h1>{reportName}</h1>
                        <p>{shopName || "Select a branch"}</p>
                    </div>
                </header>
                {shopName ? (
                    <div className="branch-report-card">
                        <span className="branch-report-icon">
                            <Store size={22} strokeWidth={1.8} />
                        </span>
                        <div>
                            <span className="branch-report-label">Selected branch</span>
                            <strong>{shopName}</strong>
                            <p>
                                {shopAlias && <em>{shopAlias}</em>}
                                {location.state?.SHOPCODE && (
                                    <em>Code {location.state.SHOPCODE}</em>
                                )}
                                {shopId != null && shopId !== "" && (
                                    <em>Branch {shopId}</em>
                                )}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="branch-report-card">
                        <span className="branch-report-icon">
                            <Store size={22} strokeWidth={1.8} />
                        </span>
                        <div>
                            <strong>Select a branch to continue</strong>
                            <p>Go back and choose a branch from the list.</p>
                        </div>
                    </div>
                )}
            </Container>
        </div>
    );
}

export default BranchReport;
