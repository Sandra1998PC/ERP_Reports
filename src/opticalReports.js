import { CalendarDays, ChartColumn, ShoppingCart } from "lucide-react";

export const isOpticalClient = (shopTypes) =>
    (Array.isArray(shopTypes) ? shopTypes : []).some(
        (row) => String(row?.CLIENTTYPE ?? "").trim().toUpperCase() === "OPTICALS"
    );

export const opticalReports = [
    {
        name: "Sales orders",
        description: "Track open and completed sales orders.",
        path: "/sales-orders",
        tone: "violet",
        icon: ShoppingCart,
        subtitle: "Sales orders",
        phoneBadge: "Live tracking"
    },
    {
        name: "Sales reports",
        description: "Review sales activity across the shop.",
        path: "/sales-reports",
        tone: "blue",
        spark: "blue",
        sparkLabel: "Sales activity",
        icon: ChartColumn,
        subtitle: "Sales reports",
        phoneBars: true
    },
    {
        name: "Daily statement",
        description: "See the day's sales and collections.",
        path: "/daily-statement",
        tone: "green",
        spark: "green",
        sparkLabel: "Daily totals",
        icon: CalendarDays,
        subtitle: "Daily statement",
        phoneSpan: 12,
        wide: true,
        phoneBadge: "Updated daily"
    }
];
