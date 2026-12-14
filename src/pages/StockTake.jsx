import BranchSelect from "../components/BranchSelect";

function StockTake() {
    return (
        <BranchSelect
            fallbackName="Stock Take"
            subtitle="Stock take report"
            nextPath="/stock-take/branch"
        />
    );
}

export default StockTake;
