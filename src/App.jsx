import { useContext } from 'react'
import './App.css'
import { Navigate, Route, Routes } from 'react-router-dom'
import ShopStatus from './pages/ShopStatus'
import CashClosing from './pages/CashClosing'
import DayBook from './pages/DayBook'
import Stocks from './pages/Stocks'
import StocksReport from './pages/StocksReport'
import StockTake from './pages/StockTake'
import ShopOrder from './pages/ShopOrder'
import { PartyOrder } from './pages/OrderTransaction'
import SalesStatement from './pages/SalesStatement'
import SalesStatementReport from './pages/SalesStatementReport'
import BankCash from './pages/BankCash'
import BankCashReport from './pages/BankCashReport'
import GrnStatement from './pages/GrnStatement'
import GrnStatementReport from './pages/GrnStatementReport'
import Products from './pages/Products'
import BranchReport from './pages/BranchReport'
import HomePage from './Homepage'
import About from './pages/About'
import NotFound from './pages/NotFound'
import DailyStatementReport from './pages/DailyStatementReport'
import ShopSalesReport from './pages/ShopSalesReport'
import SalesStatementModewiseReport from './pages/SalesStatementModewiseReport'
import ShopOrdersReport from './pages/ShopOrdersReport'
import OrdersStatementModewiseReport from './pages/OrdersStatementModewiseReport'
import AppShell, { AppShellContext } from './components/AppShell'

function OpticalOnly({ children }) {
  const { isOpticals, shopTypeReady } = useContext(AppShellContext);
  if (!shopTypeReady) return null;
  if (!isOpticals) return <Navigate to="/" replace />;
  return children;
}

function App() {

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/daybook" element={<DayBook />} />
        <Route path="/shop-status" element={<ShopStatus />} />
        <Route path="/cash-closing" element={<CashClosing />} />
        <Route path="/stocks" element={<Stocks />} />
        <Route path="/stocks/branch" element={<StocksReport />} />
        <Route path="/stock-take" element={<StockTake />} />
        <Route path="/stock-take/branch" element={<Navigate to="/stock-take" replace />} />
        <Route path="/shop-order" element={<ShopOrder />} />
        <Route path="/party-order" element={<PartyOrder />} />
        <Route path="/sales-statement" element={<SalesStatement />} />
        <Route path="/sales-statement/branch" element={<SalesStatementReport />} />
        <Route path="/bank-cash" element={<BankCash />} />
        <Route path="/bank-cash/branch" element={<BankCashReport />} />
        <Route path="/grn-statement" element={<GrnStatement />} />
        <Route path="/grn-statement/branch" element={<GrnStatementReport />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/branch" element={<BranchReport fallbackName="Products" />} />
        <Route path="/sales-orders" element={<OpticalOnly><ShopOrdersReport /></OpticalOnly>} />
        <Route path="/sales-orders/modewise" element={<OpticalOnly><OrdersStatementModewiseReport /></OpticalOnly>} />
        <Route path="/sales-orders/branch" element={<Navigate to="/sales-orders" replace />} />
        <Route path="/sales-reports" element={<OpticalOnly><ShopSalesReport /></OpticalOnly>} />
        <Route path="/sales-reports/modewise" element={<OpticalOnly><SalesStatementModewiseReport /></OpticalOnly>} />
        <Route path="/sales-reports/branch" element={<Navigate to="/sales-reports" replace />} />
        <Route path="/daily-statement" element={<OpticalOnly><DailyStatementReport /></OpticalOnly>} />
        <Route path="/daily-statement/branch" element={<Navigate to="/daily-statement" replace />} />
        <Route path="/about" element={<About />} />
        <Route path="/*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
