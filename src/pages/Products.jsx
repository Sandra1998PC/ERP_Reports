import BranchSelect from "../components/BranchSelect";

function Products() {
    return (
        <BranchSelect
            fallbackName="Products"
            subtitle="Product report"
            nextPath="/products/branch"
        />
    );
}

export default Products;
