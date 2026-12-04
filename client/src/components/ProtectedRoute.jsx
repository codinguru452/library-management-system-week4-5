import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Wrap a page in <ProtectedRoute> to require a login.
// This only improves the experience: the real security is the JWT guard on the NestJS API.
export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Remember where the user wanted to go so LoginPage can send them back after login.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
