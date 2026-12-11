import BranchSelect from "../components/BranchSelect";

function Stocks() {
    return (
        <BranchSelect
            fallbackName="Stocks"
            subtitle="Stock report"
            nextPath="/stocks/branch"
        />
    );
}

export default Stocks;
