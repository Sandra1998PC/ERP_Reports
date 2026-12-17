import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Container, Form, Modal } from "react-bootstrap";
import { ArrowLeft, ArrowRight, Building2, CalendarDays, Database, Pencil } from "lucide-react";
import { AppShellContext } from "../components/AppShell";
import "../components/DatabaseModal.css";
import "./SalesStatementReport.css";
import "./About.css";

const APP_VERSION = "1.0.0";

function SettingModal({
    show,
    icon: Icon,
    label,
    placeholder,
    initialValue,
    emptyMessage,
    validate,
    onClose,
    onSave
}) {
    const [value, setValue] = useState(initialValue || "");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!show) return;
        setValue(initialValue || "");
        setError("");
    }, [initialValue, show]);

    const handleSubmit = (event) => {
        event.preventDefault();
        const next = value.trim();
        if (!next) {
            setError(emptyMessage);
            return;
        }
        const message = validate?.(next);
        if (message) {
            setError(message);
            return;
        }
        onSave(next);
    };

    return (
        <Modal
            show={show}
            centered
            onHide={onClose}
            dialogClassName="database-modal-dialog"
        >
            <Modal.Body className="database-modal-body">
                <div className="database-icon">
                    <Icon size={30} />
                </div>
                <Form onSubmit={handleSubmit}>
                    <Form.Group>
                        <Form.Label>{label}</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder={placeholder}
                            value={value}
                            onChange={(event) => {
                                setValue(event.target.value);
                                setError("");
                            }}
                            autoFocus
                        />
                    </Form.Group>
                    {error && <div className="database-error">{error}</div>}
                    <Button type="submit" className="database-submit">
                        Continue
                        <ArrowRight size={18} />
                    </Button>
                </Form>
                <div className="database-footer">
                    <Icon size={14} />
                    ERP Reports
                </div>
            </Modal.Body>
        </Modal>
    );
}

function About() {
    const navigate = useNavigate();
    const { databaseCode, year, updateDatabase, updateYear } = useContext(AppShellContext);
    const [modal, setModal] = useState("");

    return (
        <div className="sales-page about-page">
            <Container fluid className="sales-content px-3 px-lg-5">
                <header className="sales-heading">
                    <button
                        type="button"
                        className="sales-back"
                        onClick={() => navigate("/")}
                        aria-label="Back to home"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="sales-kicker">Portal</p>
                        <h1>About</h1>
                        <p>Trans Infotech Pvt Ltd</p>
                    </div>
                </header>

                <section className="about-details" aria-label="Portal details">
                    <article>
                        <div className="about-detail-head">
                            <span>DB Code</span>
                            <button
                                type="button"
                                className="about-pen"
                                onClick={() => setModal("db")}
                                aria-label="Update DB Code"
                            >
                                <Pencil size={16} />
                            </button>
                        </div>
                        <strong>{databaseCode || "—"}</strong>
                    </article>
                    <article>
                        <div className="about-detail-head">
                            <span>Year</span>
                            <button
                                type="button"
                                className="about-pen"
                                onClick={() => setModal("year")}
                                aria-label="Update year"
                            >
                                <Pencil size={16} />
                            </button>
                        </div>
                        <strong>{year || "—"}</strong>
                    </article>
                    <article>
                        <span>Version</span>
                        <strong>{APP_VERSION}</strong>
                        <em>ERP Reports</em>
                    </article>
                </section>

                <section className="about-company">
                    <div className="about-company-mark" aria-hidden="true">
                        <Building2 size={20} />
                    </div>
                    <div>
                        <h2>Trans Infotech Pvt Ltd</h2>
                        <p>ERP Reports is built and maintained by Trans Infotech Pvt Ltd.</p>
                    </div>
                </section>
            </Container>

            <SettingModal
                show={modal === "db"}
                icon={Database}
                label="Enter Code"
                placeholder="Enter code"
                initialValue={databaseCode}
                emptyMessage="Please enter the database code."
                onClose={() => setModal("")}
                onSave={(code) => {
                    updateDatabase(code);
                    setModal("");
                }}
            />
            <SettingModal
                show={modal === "year"}
                icon={CalendarDays}
                label="Enter Year"
                placeholder="Enter year"
                initialValue={year}
                emptyMessage="Please enter the year."
                validate={(next) => (
                    /^\d{4}$/.test(next) ? "" : "Enter the year as four digits, for example 2026."
                )}
                onClose={() => setModal("")}
                onSave={(nextYear) => {
                    updateYear(nextYear);
                    setModal("");
                }}
            />
        </div>
    );
}

export default About;
