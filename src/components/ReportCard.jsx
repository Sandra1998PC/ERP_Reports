import { Card } from "react-bootstrap";

import {
    BookOpen,
    Store,
    Boxes,
    ChartNoAxesCombined,
    Landmark,
    ClipboardCheck,
    ClipboardList,
    Package,
    Info,
    ArrowUpRight,
    ShoppingCart,
    ChartColumn,
    CalendarDays
} from "lucide-react";

const iconMap = {
    DayBook: BookOpen,
    "Shop Status": Store,
    Stocks: Boxes,
    "Stock Take": ClipboardCheck,
    "Sales Statement": ChartNoAxesCombined,
    "Bank Cash": Landmark,
    "GRN Statement": ClipboardList,
    Products: Package,
    About: Info,
    "Sales orders": ShoppingCart,
    "Sales reports": ChartColumn,
    "Daily statement": CalendarDays
};

const sparks = {
    violet: "1,16 14,13 26,15 38,8 50,11 62,5 78,7",
    green: "1,14 16,16 28,9 40,12 52,6 64,8 78,4",
    blue: "1,12 14,15 28,10 40,13 54,7 66,9 78,5",
    sky: "1,15 18,11 30,14 44,8 58,10 78,6"
};

const Sparkline = ({ tone }) => (
    <svg className="report-spark" viewBox="0 0 80 22" aria-hidden="true">
        <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={sparks[tone] || sparks.blue}
        />
    </svg>
);

const ReportCard = ({ report, onClick }) => {
    const Icon = iconMap[report.name];

    return (
        <Card className={`report-card tone-${report.tone} h-100`} onClick={onClick}>
            <Card.Body>
                <div className="report-card-top">
                    <div className="report-icon">
                        <Icon size={22} strokeWidth={1.9} />
                    </div>
                    <div className="report-arrow">
                        <ArrowUpRight size={18} />
                    </div>
                </div>

                <div className="report-card-details">
                    <h5>{report.name}</h5>
                    <p>{report.description}</p>
                    {report.kind && <span className="report-kind">{report.kind}</span>}
                    {report.status && (
                        <span className="report-status">
                            <span className="report-status-dot" />
                            {report.status}
                        </span>
                    )}
                    {report.spark && (
                        <span className={`report-sparkline tone-${report.spark}`}>
                            <Sparkline tone={report.spark} />
                            {report.sparkLabel && <span>{report.sparkLabel}</span>}
                        </span>
                    )}
                </div>
            </Card.Body>
        </Card>
    );
};

export default ReportCard;
