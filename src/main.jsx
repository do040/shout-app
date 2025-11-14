import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, Routes, Route } from 'react-router-dom'
import App from './App.jsx'
import Claim from './Claim.jsx'
import Merchant from './Merchant.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/claim" element={<Claim />} />
        <Route path="/merchant" element={<Merchant />} />
      </Routes>
    </HashRouter>
  </React.StrictMode>
)
