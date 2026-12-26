import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ReportDatePicker from "../components/ReportDatePicker";
import "./PartyOrder.css";

const OCCASIONS = ["Birth Day", "Wedding Anniversary", "Wedding Function", "Party", "Others"];
const DELIVERY_TYPES = ["TAKE AWAY", "Home Delivery"];

const emptyForm = {
    name: "",
    phone: "",
    deliveryDate: null,
    time: "",
    functionDate: null,
    occasion: "",
    deliveryType: ""
};

const usePhoneLayout = () => {
    const query = "(max-width: 768px)";
    const [isPhone, setIsPhone] = useState(() => window.matchMedia(query).matches);

    useEffect(() => {
        const media = window.matchMedia(query);
        const onChange = () => setIsPhone(media.matches);
        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, []);

    return isPhone;
};

const startOfToday = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
};

const toIsoDate = (date) => {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
};

const digitsOnly = (value) => value.replace(/\D/g, "").slice(0, 10);

const validateForm = (form) => {
    const errors = {};
    if (!form.name.trim()) errors.name = "Enter the name.";
    if (!/^\d{10}$/.test(form.phone)) errors.phone = "Enter a 10-digit phone number.";
    if (!form.deliveryDate) errors.deliveryDate = "Select the delivery date.";
    if (!form.time) errors.time = "Select the time.";
    if (!form.functionDate) errors.functionDate = "Select the function date.";
    if (!form.occasion) errors.occasion = "Select the occasion.";
    if (!form.deliveryType) errors.deliveryType = "Select the delivery type.";
    return errors;
};

const PartyOrder = () => {
    const navigate = useNavigate();
    const isPhone = usePhoneLayout();
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const today = startOfToday();

    const updateField = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
        setErrors((current) => {
            if (!current[field]) return current;
            const next = { ...current };
            delete next[field];
            return next;
        });
    };

    const handleNext = (event) => {
        event.preventDefault();
        const nextErrors = validateForm(form);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;

        sessionStorage.setItem("partyOrderDetails", JSON.stringify({
            name: form.name.trim(),
            phone: form.phone,
            deliveryDate: toIsoDate(form.deliveryDate),
            time: form.time,
            functionDate: toIsoDate(form.functionDate),
            occasion: form.occasion,
            deliveryType: form.deliveryType
        }));
    };

    return (
        <div className={`party-order-page${isPhone ? " is-phone" : ""}`}>
            {isPhone ? (
                <header className="po-phone-bar">
                    <button type="button" className="po-phone-back" onClick={() => navigate("/")} aria-label="Back to home">
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <h1>Party Order</h1>
                        <p>Enter party order details</p>
                    </div>
                </header>
            ) : (
                <header className="po-heading">
                    <button type="button" className="po-back" onClick={() => navigate("/")} aria-label="Back to home">
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <p className="po-kicker">Transaction</p>
                        <h1>Party Order</h1>
                        <p>Enter party order details</p>
                    </div>
                </header>
            )}

            <form className="po-form" onSubmit={handleNext} noValidate>
                <div className="po-grid">
                    <label className="po-field">
                        <span>Name</span>
                        <input
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={(event) => updateField("name", event.target.value)}
                            placeholder="Enter name"
                            autoComplete="name"
                        />
                        {errors.name ? <em>{errors.name}</em> : null}
                    </label>

                    <label className="po-field">
                        <span>Phone number</span>
                        <input
                            type="tel"
                            name="phone"
                            value={form.phone}
                            onChange={(event) => updateField("phone", digitsOnly(event.target.value))}
                            placeholder="Enter phone number"
                            inputMode="numeric"
                            autoComplete="tel"
                        />
                        {errors.phone ? <em>{errors.phone}</em> : null}
                    </label>

                    <label className="po-field">
                        <span>Delivery Date</span>
                        <ReportDatePicker
                            dialogTitle="Select Delivery Date"
                            selected={form.deliveryDate}
                            onConfirm={(date) => updateField("deliveryDate", date)}
                            minDate={today}
                            placeholderText="Select delivery date"
                        />
                        {errors.deliveryDate ? <em>{errors.deliveryDate}</em> : null}
                    </label>

                    <label className="po-field">
                        <span>Time</span>
                        <input
                            type="time"
                            name="time"
                            value={form.time}
                            onChange={(event) => updateField("time", event.target.value)}
                        />
                        {errors.time ? <em>{errors.time}</em> : null}
                    </label>

                    <label className="po-field">
                        <span>Function date</span>
                        <ReportDatePicker
                            dialogTitle="Select Function Date"
                            selected={form.functionDate}
                            onConfirm={(date) => updateField("functionDate", date)}
                            minDate={today}
                            placeholderText="Select function date"
                        />
                        {errors.functionDate ? <em>{errors.functionDate}</em> : null}
                    </label>

                    <label className="po-field">
                        <span>Occasion</span>
                        <select
                            name="occasion"
                            value={form.occasion}
                            onChange={(event) => updateField("occasion", event.target.value)}
                        >
                            <option value="">Select occasion</option>
                            {OCCASIONS.map((occasion) => (
                                <option key={occasion} value={occasion}>{occasion}</option>
                            ))}
                        </select>
                        {errors.occasion ? <em>{errors.occasion}</em> : null}
                    </label>

                    <label className="po-field">
                        <span>Delivery type</span>
                        <select
                            name="deliveryType"
                            value={form.deliveryType}
                            onChange={(event) => updateField("deliveryType", event.target.value)}
                        >
                            <option value="">Select delivery type</option>
                            {DELIVERY_TYPES.map((type) => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                        {errors.deliveryType ? <em>{errors.deliveryType}</em> : null}
                    </label>
                </div>

                <div className="po-actions">
                    <button type="submit" className="po-next">Next</button>
                </div>
            </form>
        </div>
    );
};

export default PartyOrder;
