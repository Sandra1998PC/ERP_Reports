import { useState } from 'react'
import './App.css'
import { Route, Routes } from 'react-router-dom'
import ShopStatus from './pages/ShopStatus'
import CashClosing from './pages/CashClosing'
import DayBook from './pages/DayBook'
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
        <Route path="/*" element={<NotFound />} />
      </Routes>
    </>
  )
}

export default App
