// src/components/InstituteProtectedRoute.jsx
import { Navigate } from 'react-router-dom';

export default function InstituteProtectedRoute({ children }) {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));

  // Check if user is authenticated and is an institute
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'institute') {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}