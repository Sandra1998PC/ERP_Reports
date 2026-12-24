import { useNavigate } from "react-router-dom";
import { Container } from "react-bootstrap";
import { ArrowLeft } from "lucide-react";
import "./StockTake.css";

const OrderTransaction = ({ title, description }) => {
    const navigate = useNavigate();

    return (
        <div className="take-page">
            <Container fluid className="take-wrap">
                <header className="take-heading">
                    <button
                        type="button"
                        className="take-back"
                        onClick={() => navigate("/")}
                        aria-label="Back to home"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="take-kicker">Transaction</p>
                        <h1>{title}</h1>
                        <p>{description}</p>
                    </div>
                </header>
            </Container>
        </div>
    );
};

export const ShopOrder = () => (
    <OrderTransaction
        title="Shop Order"
        description="Create and update shop orders."
    />
);

export const PartyOrder = () => (
    <OrderTransaction
        title="Party Order"
        description="Create and update party orders."
    />
);
