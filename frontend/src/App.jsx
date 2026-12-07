import { Link, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import CatalogPage from './pages/CatalogPage'
import ProductDetailPage from './pages/ProductDetailPage'

function App() {
  return (
    <>
      <header className="site-header">
        <Link className="wordmark" to="/" aria-label="Bloomify trang chủ">
          Bloomify
        </Link>
      </header>
      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
