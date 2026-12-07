import { Link } from "react-router-dom";
import "./ForbiddenPage.css";

export default function ForbiddenPage() {
  return (
    <main className="forbidden-page">
      <div className="forbidden-container">
        <header className="forbidden-header">
          <Link to="/" className="forbidden-brand">
            Bloomify
          </Link>
          <p className="forbidden-code">403</p>
          <h1 className="forbidden-title">Không có quyền truy cập</h1>
          <p className="forbidden-message" role="alert">
            Bạn không có quyền thực hiện thao tác này.
          </p>
        </header>

        <div className="forbidden-actions">
          <Link to="/" className="forbidden-home-btn">
            Quay về trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
