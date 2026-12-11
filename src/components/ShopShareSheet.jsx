import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { Copy, Mail, Mails, MessageCircle, X } from "lucide-react";
import "./ShopShareSheet.css";

const copyMessage = async (message) => {
    if (navigator.clipboard?.writeText) {
        try {
            await Promise.race([
                navigator.clipboard.writeText(message),
                new Promise((_, reject) => {
                    window.setTimeout(() => reject(new Error("timeout")), 800);
                })
            ]);
            return;
        } catch {
            // Fall through to the older copy command.
        }
    }

    const area = document.createElement("textarea");
    area.value = message;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);

    if (!copied) {
        throw new Error("Copy failed");
    }
};

function ShopShareSheet({ shop, message, show, onClose, subject, heading }) {
    const [displayedShop, setDisplayedShop] = useState(shop);
    const [displayedMessage, setDisplayedMessage] = useState(message);
    const [displayedSubject, setDisplayedSubject] = useState(subject);
    const [displayedHeading, setDisplayedHeading] = useState(heading);
    const [copyState, setCopyState] = useState("idle");

    useEffect(() => {
        if (shop) {
            setDisplayedShop(shop);
            setDisplayedMessage(message);
            setDisplayedSubject(subject);
            setDisplayedHeading(heading);
        }
    }, [shop, message, subject, heading]);

    const branchName = displayedShop?.COMPNAME || "Branch";
    const shareHeading = displayedHeading || `Share ${branchName}`;
    const mailSubject = displayedSubject || `Shop Status - ${branchName}`;

    const handleCopy = async () => {
        try {
            await copyMessage(displayedMessage);
            setCopyState("copied");
        } catch {
            const preview = document.querySelector(".shop-share-preview");

            if (preview) {
                const range = document.createRange();
                range.selectNodeContents(preview);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
            }

            setCopyState("failed");
        }
    };

    const openWhatsApp = () => {
        const url = `https://wa.me/?text=${encodeURIComponent(displayedMessage)}`;
        window.open(url, "_blank", "noopener,noreferrer");
    };

    const openEmail = () => {
        const mailSubjectText = encodeURIComponent(mailSubject);
        const body = encodeURIComponent(displayedMessage);
        window.location.href = `mailto:?subject=${mailSubjectText}&body=${body}`;
    };

    const openGmail = () => {
        const mailSubjectText = encodeURIComponent(mailSubject);
        const body = encodeURIComponent(displayedMessage);
        const url = `https://mail.google.com/mail/?view=cm&fs=1&su=${mailSubjectText}&body=${body}`;
        window.open(url, "_blank", "noopener,noreferrer");
    };

    return (
        <Modal
            show={show}
            onHide={onClose}
            centered
            dialogClassName="shop-share-dialog"
            onExited={() => setCopyState("idle")}
        >
            <Modal.Body className="shop-share-body">

                <div className="shop-share-top">
                    <div>
                        <h5>{shareHeading}</h5>
                        <span>Send this report from your apps</span>
                    </div>

                    <button
                        type="button"
                        className="shop-share-close"
                        onClick={onClose}
                        aria-label="Close share"
                    >
                        <X size={18} />
                    </button>
                </div>

                <pre className="shop-share-preview">{displayedMessage}</pre>

                <div className="shop-share-actions">
                    <button type="button" className="shop-share-action" onClick={openWhatsApp}>
                        <MessageCircle size={18} />
                        WhatsApp
                    </button>

                    <button type="button" className="shop-share-action" onClick={openEmail}>
                        <Mail size={18} />
                        Email
                    </button>

                    <button type="button" className="shop-share-action" onClick={openGmail}>
                        <Mails size={18} />
                        Gmail
                    </button>

                    <button type="button" className="shop-share-action" onClick={handleCopy}>
                        <Copy size={18} />
                        Copy
                    </button>
                </div>

                <p className="shop-share-hint">
                    {copyState === "copied" && "Copied. Paste it into Notes, Instagram, or another app."}
                    {copyState === "failed" && "Select the message above, then copy it."}
                    {copyState === "idle" && "Copy the message for Notes, Instagram, and other apps."}
                </p>

            </Modal.Body>
        </Modal>
    );
}

export default ShopShareSheet;
