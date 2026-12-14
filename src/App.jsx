import { useState } from 'react'
import './App.css'
import { Route, Routes } from 'react-router-dom'
import ShopStatus from './pages/ShopStatus'
import CashClosing from './pages/CashClosing'
import DayBook from './pages/DayBook'
import Stocks from './pages/Stocks'
import StockTake from './pages/StockTake'
import SalesStatement from './pages/SalesStatement'
import SalesStatementReport from './pages/SalesStatementReport'
import BankCash from './pages/BankCash'
import GrnStatement from './pages/GrnStatement'
import Products from './pages/Products'
import BranchReport from './pages/BranchReport'
import HomePage from './Homepage'
import NotFound from './pages/NotFound'

function App() {

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/daybook" element={<DayBook />} />
        <Route path="/shop-status" element={<ShopStatus />} />
        <Route path="/cash-closing" element={<CashClosing />} />
        <Route path="/stocks" element={<Stocks />} />
        <Route path="/stocks/branch" element={<BranchReport fallbackName="Stocks" />} />
        <Route path="/stock-take" element={<StockTake />} />
        <Route path="/stock-take/branch" element={<BranchReport fallbackName="Stock Take" />} />
        <Route path="/sales-statement" element={<SalesStatement />} />
        <Route path="/sales-statement/branch" element={<SalesStatementReport />} />
        <Route path="/bank-cash" element={<BankCash />} />
        <Route path="/bank-cash/branch" element={<BranchReport fallbackName="Bank Cash" />} />
        <Route path="/grn-statement" element={<GrnStatement />} />
        <Route path="/grn-statement/branch" element={<BranchReport fallbackName="GRN Statement" />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/branch" element={<BranchReport fallbackName="Products" />} />
        <Route path="/*" element={<NotFound />} />
      </Routes>
    </>
  )
}

export default App
