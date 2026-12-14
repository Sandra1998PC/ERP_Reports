import "./Footer.css";

const Footer = () => {
    const year = new Date().getFullYear();

    return (
        <footer className="app-footer">
            <p className="app-footer-product">ERP Reports © {year}</p>
            <p className="app-footer-company">
                Built by <strong>Trans Infotech (P) Ltd.</strong>
            </p>
        </footer>
    );
};

export default Footer;
