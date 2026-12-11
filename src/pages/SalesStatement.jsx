import BranchSelect from "../components/BranchSelect";

function SalesStatement() {
    return (
        <BranchSelect
            fallbackName="Sales Statement"
            subtitle="Sales statement"
            nextPath="/sales-statement/branch"
        />
    );
}

export default SalesStatement;
