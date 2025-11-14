import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, Routes, Route } from 'react-router-dom'
import Auth from './Auth.jsx'
import App from './App.jsx'
import Claim from './Claim.jsx'
import Merchant from './Merchant.jsx'
import './index.css'
import Settings from './Settings.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        {/* Landing / Auth */}
        <Route path="/" element={<Auth />} />

        {/* Main app (auth-required) */}
        <Route path="/home" element={<App />} />

        {/* Other screens */}
        <Route path="/claim" element={<Claim />} />
        <Route path="/merchant" element={<Merchant />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </HashRouter>
  </React.StrictMode>
)
