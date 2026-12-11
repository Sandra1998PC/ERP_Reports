import BranchSelect from "../components/BranchSelect";

function GrnStatement() {
    return (
        <BranchSelect
            fallbackName="GRN Statement"
            subtitle="Goods receipt statement"
            nextPath="/grn-statement/branch"
        />
    );
}

export default GrnStatement;
