import { Link, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import HomePage from "./pages/HomePage.jsx";
import BookDetail from "./pages/BookDetail.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ReadingListPage from "./pages/ReadingListPage.jsx";
import SpaceBookingPage from "./pages/SpaceBookingPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ReadingListProvider } from "./context/ReadingListContext.jsx";

function NotFound() {
  return (
    <main className="container page-wrap text-center">
      <p className="eyebrow">404 — PAGE NOT FOUND</p>
      <h1 className="display-5 fw-bold">This page is off the shelf.</h1>
      <p className="text-muted mb-4">The page you're looking for doesn't exist.</p>
      <Link className="btn btn-dark-green" to="/">Back to the catalog</Link>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <Navbar />
        <Routes>
          {/* Week 3 routes (unchanged) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />

          {/* Week 4 routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reading-list" element={<ReadingListPage />} />
          <Route
            path="/space-booking"
            element={
              <ProtectedRoute>
                <SpaceBookingPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
        <footer className="site-footer">
          <div className="container d-flex flex-column flex-sm-row justify-content-between gap-2">
            <span>OpenShelf · Library Catalog</span>
            <span>Discover your next good read.</span>
          </div>
        </footer>
      </ReadingListProvider>
    </AuthProvider>
  );
}
