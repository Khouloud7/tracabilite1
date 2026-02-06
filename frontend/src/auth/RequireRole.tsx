import { Navigate, useLocation } from "react-router-dom";
import { useAuth, type Role } from "./AuthContext";

export function RequireRole({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
    const { role } = useAuth();
    const loc = useLocation();

    if (!role) return <Navigate to="/login" replace />;

    if (!allow.includes(role)) {
        return <Navigate to="/unauthorized" state={{ from: loc.pathname }} replace />;
    }

    return <>{children}</>;
}
