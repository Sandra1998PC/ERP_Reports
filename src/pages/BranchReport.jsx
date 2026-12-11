import { useLocation, useNavigate } from "react-router-dom";
import { Container } from "react-bootstrap";
import { ArrowLeft, Store } from "lucide-react";
import "../components/BranchSelect.css";

function BranchReport({ fallbackName }) {
    const location = useLocation();
    const navigate = useNavigate();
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
        <div className="branch-report-page">
            <div className="branch-report-header">
                <Container fluid className="px-3 px-lg-5">
                    <div className="d-flex align-items-center gap-3">
                        <button
                            type="button"
                            className="branch-report-back"
                            onClick={goBack}
                            aria-label="Back to branches"
                        >
                            <ArrowLeft size={23} />
                        </button>

                        <div className="branch-report-title">
                            <h4>{reportName}</h4>
                            <span>{shopName || "Select a branch"}</span>
                        </div>
                    </div>
                </Container>
            </div>

            <Container fluid className="branch-report-content px-3 px-lg-5">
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
