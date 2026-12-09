import { Card } from "react-bootstrap";

import {
    BookOpen,
    Store,
    Boxes,
    ChartNoAxesCombined,
    Landmark,
    ClipboardList,
    Package,
    Info,
    ArrowUpRight
} from "lucide-react";

const iconMap = {
    DayBook: BookOpen,
    "Shop Status": Store,
    Stocks: Boxes,
    "Sales Statement": ChartNoAxesCombined,
    "Bank Cash": Landmark,
    "GRN Statement": ClipboardList,
    Products: Package,
    About: Info
};

const ReportCard = ({ report, onClick }) => {

    const Icon = iconMap[report.name];

    return (
        <Card
            className="report-card h-100"
            onClick={onClick}
        >

            <Card.Body>

                <div className="report-card-top">

                    <div className="report-icon">
                        <Icon size={24} strokeWidth={1.8} />
                    </div>

                    <div className="report-arrow">
                        <ArrowUpRight size={19} />
                    </div>

                </div>

                <div className="report-card-details">

                    <h5>{report.name}</h5>

                    <p>{report.description}</p>

                </div>

            </Card.Body>

        </Card>
    );
};

export default ReportCard;