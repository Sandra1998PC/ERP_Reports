import { useState } from 'react'
import './App.css'
import { Route, Routes } from 'react-router-dom'
import Home from './home'
import ShopStatus from './pages/ShopStatus'
import CashClosing from './pages/CashClosing'

function App() {

  return (
    <>
      <Routes>
        <Route path="/*" element={<Home />} />
        <Route path="/shop-status" element={<ShopStatus />} />
        <Route path="/cash-closing" element={<CashClosing />} />
      </Routes>
    </>
  )
}

export default App
