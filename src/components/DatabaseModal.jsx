import { useState } from "react";
import { Modal, Form, Button } from "react-bootstrap";
import { Database, ArrowRight } from "lucide-react";
import "./DatabaseModal.css";

const DatabaseModal = ({ show, onContinue }) => {

    const [code, setCode] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!code.trim()) {
            setError("Please enter the database code.");
            return;
        }

        onContinue(code.trim());
    };

    return (
        <Modal
            show={show}
            centered
            backdrop="static"
            keyboard={false}
            dialogClassName="database-modal-dialog"
        >
            <Modal.Body className="database-modal-body">

                <div className="database-icon">
                    <Database size={30} />
                </div>

                <Form onSubmit={handleSubmit}>

                    <Form.Group>
                        <Form.Label>Enter Code</Form.Label>

                        <Form.Control
                            type="text"
                            placeholder="Enter code"
                            value={code}
                            onChange={(e) => {
                                setCode(e.target.value);
                                setError("");
                            }}
                            autoFocus
                        />
                    </Form.Group>

                    {error && (
                        <div className="database-error">
                            {error}
                        </div>
                    )}

                    <Button
                        type="submit"
                        className="database-submit"
                    >
                        Continue
                        <ArrowRight size={18} />
                    </Button>

                </Form>

                <div className="database-footer">
                    <Database size={14} />
                    ERP Reports
                </div>

            </Modal.Body>
        </Modal>
    );
};

export default DatabaseModal;