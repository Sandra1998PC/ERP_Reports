import { createContext, forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import DatePicker, { CalendarContainer } from "react-datepicker";
import { CalendarDays, ChevronLeft, ChevronRight, Pencil } from "lucide-react";

import "react-datepicker/dist/react-datepicker.css";
import "./ReportDatePicker.css";

const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
];

const DateDialogContext = createContext({
    title: "",
    draft: null,
    manualMode: false,
    manualValue: "",
    manualError: "",
    canConfirm: false,
    onCancel: () => {},
    onOk: () => {},
    onToggleManual: () => {},
    onManualChange: () => {}
});

const formatManualDate = (date) => {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");

    return `${day}/${month}/${date.getFullYear()}`;
};

const parseManualDate = (value, minDate, maxDate) => {
    const text = value.trim();

    if (!text) {
        return { date: null, error: "Enter a date." };
    }

    let day;
    let month;
    let year;
    const numeric = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/);
    const named = text.match(/^(\d{1,2})[/-]([A-Za-z]{3})[/-](\d{4})$/);

    if (numeric) {
        day = Number(numeric[1]);
        month = Number(numeric[2]);
        year = Number(numeric[3]);

        if (year < 100) {
            year += 2000;
        }
    } else if (named) {
        day = Number(named[1]);
        month = MONTHS.findIndex(
            (name) => name.toLowerCase().startsWith(named[2].toLowerCase())
        ) + 1;
        year = Number(named[3]);
    } else {
        return { date: null, error: "Use dd/mm/yyyy, for example 10/12/2026." };
    }

    const date = new Date(year, month - 1, day);
    const isRealDate = date.getFullYear() === year
        && date.getMonth() === month - 1
        && date.getDate() === day;

    if (!isRealDate) {
        return { date: null, error: "Enter a valid date." };
    }

    const dayOnly = new Date(year, month - 1, day);

    if (minDate && dayOnly < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())) {
        return { date: null, error: "This date is before the allowed range." };
    }

    if (maxDate && dayOnly > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate())) {
        return { date: null, error: "This date is after the allowed range." };
    }

    return { date: dayOnly, error: "" };
};

const formatDialogDate = (date) => {
    return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
};

const buildYears = (minDate, maxDate, currentYear) => {
    const now = new Date().getFullYear();
    let start = minDate ? minDate.getFullYear() : now - 15;
    let end = maxDate ? maxDate.getFullYear() : now + 5;

    start = Math.min(start, currentYear);
    end = Math.max(end, currentYear);

    const years = [];

    for (let year = start; year <= end; year += 1) {
        years.push(year);
    }

    return years;
};

function DateDialogHeader({
    monthDate,
    changeMonth,
    changeYear,
    decreaseMonth,
    increaseMonth,
    prevMonthButtonDisabled,
    nextMonthButtonDisabled,
    minDate,
    maxDate
}) {
    const month = monthDate.getMonth();
    const year = monthDate.getFullYear();
    const years = buildYears(minDate, maxDate, year);

    return (
        <div className="erp-date-nav">
            <div className="erp-date-nav-selects">
                <select
                    aria-label="Month"
                    value={month}
                    onChange={(event) => changeMonth(Number(event.target.value))}
                >
                    {MONTHS.map((name, index) => (
                        <option key={name} value={index}>
                            {name.toUpperCase()}
                        </option>
                    ))}
                </select>

                <select
                    aria-label="Year"
                    value={year}
                    onChange={(event) => changeYear(Number(event.target.value))}
                >
                    {years.map((value) => (
                        <option key={value} value={value}>
                            {value}
                        </option>
                    ))}
                </select>
            </div>

            <div className="erp-date-nav-arrows">
                <button
                    type="button"
                    onClick={decreaseMonth}
                    disabled={prevMonthButtonDisabled}
                    aria-label="Previous month"
                >
                    <ChevronLeft size={18} />
                </button>

                <button
                    type="button"
                    onClick={increaseMonth}
                    disabled={nextMonthButtonDisabled}
                    aria-label="Next month"
                >
                    <ChevronRight size={18} />
                </button>
            </div>
        </div>
    );
}

function DateDialog({ className, children }) {
    const {
        title,
        draft,
        manualMode,
        manualValue,
        manualError,
        canConfirm,
        onCancel,
        onOk,
        onToggleManual,
        onManualChange
    } = useContext(DateDialogContext);
    const manualInputRef = useRef(null);

    useEffect(() => {
        if (!manualMode) return undefined;

        const frame = requestAnimationFrame(() => {
            manualInputRef.current?.focus();
            manualInputRef.current?.select();
        });

        return () => cancelAnimationFrame(frame);
    }, [manualMode]);

    return (
        <CalendarContainer className={`${className} erp-date-calendar${manualMode ? " is-manual" : ""}`}>
            <div className="erp-date-dialog-banner">
                <span className="erp-date-dialog-label">{title}</span>
                <div className="erp-date-dialog-heading">
                    <strong className="erp-date-dialog-value">
                        {draft ? formatDialogDate(draft) : "Select a date"}
                    </strong>
                    <button
                        type="button"
                        className="erp-date-mode-button"
                        onClick={onToggleManual}
                        aria-label={manualMode ? "Choose from calendar" : "Type a date"}
                    >
                        {manualMode ? <CalendarDays size={20} /> : <Pencil size={18} />}
                    </button>
                </div>
            </div>

            <div className={manualMode ? "erp-date-calendar-hidden" : undefined}>
                {children}
            </div>

            {manualMode && (
                <div className="erp-date-manual">
                    <label htmlFor="erp-date-manual-input">Date</label>
                    <input
                        id="erp-date-manual-input"
                        ref={manualInputRef}
                        value={manualValue}
                        onChange={(event) => onManualChange(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                                onOk();
                            }
                        }}
                        placeholder="dd/mm/yyyy"
                        autoComplete="off"
                        inputMode="text"
                    />
                    <p className={manualError ? "is-error" : undefined}>
                        {manualError || "Example: 10/12/2026"}
                    </p>
                </div>
            )}

            <div className="erp-date-dialog-actions">
                <button type="button" onClick={onCancel}>
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={onOk}
                    disabled={!canConfirm}
                >
                    OK
                </button>
            </div>
        </CalendarContainer>
    );
}

const DateField = forwardRef(function DateField(props, ref) {
    return (
        <input
            {...props}
            ref={ref}
            readOnly
            inputMode="none"
        />
    );
});

const ReportDatePicker = forwardRef(function ReportDatePicker({
    dialogTitle,
    selected,
    onConfirm,
    minDate,
    maxDate,
    placeholderText,
    disabled = false
}, ref) {
    const pickerRef = useRef(null);
    const draftRef = useRef(selected ?? null);
    const onConfirmRef = useRef(onConfirm);
    const confirmingRef = useRef(false);
    const openRef = useRef(false);
    const [draft, setDraft] = useState(selected ?? null);
    const [manualMode, setManualMode] = useState(false);
    const [manualValue, setManualValue] = useState("");
    const [manualError, setManualError] = useState("");
    const manualValueRef = useRef("");
    const selectedTime = selected ? selected.getTime() : null;

    useImperativeHandle(ref, () => ({
        open() {
            pickerRef.current?.setOpen(true);
        }
    }));

    useEffect(() => {
        onConfirmRef.current = onConfirm;
    }, [onConfirm]);

    useEffect(() => {
        if (openRef.current) return;

        const date = selectedTime == null ? null : new Date(selectedTime);
        draftRef.current = date;
        setDraft(date);
    }, [selectedTime]);

    const rememberDraft = (date) => {
        draftRef.current = date;
        setDraft(date);
    };

    const closePicker = () => {
        setManualMode(false);
        pickerRef.current?.setOpen(false);
    };

    const updateManualValue = (value) => {
        manualValueRef.current = value;
        setManualValue(value);

        const parsed = parseManualDate(value, minDate, maxDate);
        const looksComplete = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/.test(value.trim())
            || /^(\d{1,2})[/-]([A-Za-z]{3})[/-](\d{4})$/.test(value.trim());

        setManualError(looksComplete ? parsed.error : "");

        if (parsed.date) {
            rememberDraft(parsed.date);
        }
    };

    const toggleManual = () => {
        if (manualMode) {
            const parsed = parseManualDate(manualValueRef.current, minDate, maxDate);

            if (parsed.date) {
                rememberDraft(parsed.date);
            }

            setManualMode(false);
            return;
        }

        const nextValue = draftRef.current ? formatManualDate(draftRef.current) : "";
        manualValueRef.current = nextValue;
        setManualValue(nextValue);
        setManualError("");
        setManualMode(true);
    };

    const cancel = () => {
        const date = selectedTime == null ? null : new Date(selectedTime);
        rememberDraft(date);
        closePicker();
    };

    const confirm = () => {
        let nextDate = draftRef.current;

        if (manualMode) {
            const parsed = parseManualDate(manualValueRef.current, minDate, maxDate);

            if (!parsed.date) {
                setManualError(parsed.error);
                return;
            }

            nextDate = parsed.date;
            rememberDraft(parsed.date);
        }

        confirmingRef.current = true;
        closePicker();

        if (nextDate) {
            onConfirmRef.current?.(nextDate);
        }
    };

    return (
        <DateDialogContext.Provider
            value={{
                title: dialogTitle,
                draft,
                manualMode,
                manualValue,
                manualError,
                canConfirm: manualMode
                    ? Boolean(parseManualDate(manualValue, minDate, maxDate).date)
                    : Boolean(draft),
                onCancel: cancel,
                onOk: confirm,
                onToggleManual: toggleManual,
                onManualChange: updateManualValue
            }}
        >
            <DatePicker
                ref={pickerRef}
                selected={draft}
                customInput={<DateField />}
                onChange={rememberDraft}
                onCalendarOpen={() => {
                    openRef.current = true;
                    setManualMode(false);
                    const date = selectedTime == null ? null : new Date(selectedTime);
                    rememberDraft(date);
                }}
                onCalendarClose={() => {
                    openRef.current = false;

                    if (confirmingRef.current) {
                        confirmingRef.current = false;
                        return;
                    }

                    const date = selectedTime == null ? null : new Date(selectedTime);
                    rememberDraft(date);
                }}
                onClickOutside={cancel}
                shouldCloseOnSelect={false}
                withPortal
                portalId="erp-date-portal"
                showPopperArrow={false}
                fixedHeight
                minDate={minDate}
                maxDate={maxDate}
                dateFormat="dd/MMM/yyyy"
                placeholderText={placeholderText}
                disabled={disabled}
                className="form-control"
                calendarContainer={DateDialog}
                formatWeekDay={(name) => name.charAt(0)}
                renderCustomHeader={(headerProps) => (
                    <DateDialogHeader
                        {...headerProps}
                        minDate={minDate}
                        maxDate={maxDate}
                    />
                )}
            />
        </DateDialogContext.Provider>
    );
});

export default ReportDatePicker;
