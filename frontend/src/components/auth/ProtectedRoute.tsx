
import { Navigate, Outlet } from "react-router";
import { getToken } from "@/utils/auth";

export default function ProtectedRoute() {
  if (!getToken()) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
