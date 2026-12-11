import BranchSelect from "../components/BranchSelect";

function BankCash() {
    return (
        <BranchSelect
            fallbackName="Bank Cash"
            subtitle="Bank and cash report"
            nextPath="/bank-cash/branch"
        />
    );
}

export default BankCash;
