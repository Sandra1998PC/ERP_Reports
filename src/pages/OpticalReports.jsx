import BranchSelect from "../components/BranchSelect";
import { opticalReports } from "../opticalReports";

const OpticalReport = ({ path }) => {
    const report = opticalReports.find((item) => item.path === path);

    return (
        <BranchSelect
            fallbackName={report.name}
            subtitle={report.subtitle}
            nextPath={`${report.path}/branch`}
            hideSideOnPhone
        />
    );
};

export const SalesOrders = () => <OpticalReport path="/sales-orders" />;
export const SalesReports = () => <OpticalReport path="/sales-reports" />;
export const DailyStatement = () => <OpticalReport path="/daily-statement" />;
