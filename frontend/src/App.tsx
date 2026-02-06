import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";

import LoginPage from "./pages/LoginPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";

import ComponentTypesPage from "./pages/component-types/ComponentTypesPage";
import ReceptionsPage from "./pages/receptions/ReceptionsPage";
import StockPage from "./pages/stock/StockPage";
import TraceabilityPage from "./pages/traceability/TraceabilityPage";
import ConsumptionPage from "./pages/consumption/ConsumptionPage";
import UserActivityPage from "./pages/user-activity/UserActivityPage";
import ProjectsPage from "./pages/projects/ProjectsPage";

import { RequireAuth } from "./auth/RequireAuth";
import { RequireRole } from "./auth/RequireRole";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import RecentConsumptionsPage from "./pages/consumption/RecentConsumptionsPage";
import ReportConsumptionIssuePage from "./pages/consumption/ReportConsumptionIssuePage";
import AdminConsumptionIssuesPage from "./pages/consumption/AdminConsumptionIssuesPage";
import FamiliesPage from "./pages/families/FamiliesPage";
import ScanStbPage from "./pages/consumption/ScanStbPage";

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/unauthorized" element={<UnauthorizedPage />} />

                <Route
                    element={
                        <RequireAuth>
                            <AppLayout />
                        </RequireAuth>
                    }
                >
                    <Route index element={<div>Dashboard</div>} />

                    {/* Component Types: ADMIN + LOGISTIQUE + INGENIERIE */}
                    <Route
                        path="component-types"
                        element={
                            <RequireRole allow={["ADMIN", "LOGISTICS", "ENGINEERING"]}>
                                <ComponentTypesPage />
                            </RequireRole>
                        }
                    />
                    <Route path="/consumption/recent" element={<RecentConsumptionsPage />} />
                    <Route path="/consumption/report-issue" element={<ReportConsumptionIssuePage />} />

                    <Route path="/admin/consumption-issues" element={<AdminConsumptionIssuesPage />} />

                    {/* Réceptions (Magasin): ADMIN + LOGISTIQUE */}
                    <Route
                        path="receptions"
                        element={
                            <RequireRole allow={["ADMIN", "LOGISTICS"]}>
                                <ReceptionsPage />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="projects"
                        element={
                            <RequireRole allow={["ADMIN"]}>
                                <ProjectsPage />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="families"
                        element={
                            <RequireRole allow={["ADMIN"]}>
                                <FamiliesPage />
                            </RequireRole>
                        }
                    />
                    {/* Stock (Magasin): ADMIN + LOGISTIQUE */}
                    <Route
                        path="stock"
                        element={
                            <RequireRole allow={["ADMIN", "LOGISTICS"]}>
                                <StockPage />
                            </RequireRole>
                        }
                    />
                    <Route path="/consumption/scan-stb" element={<ScanStbPage />} />

                    {/* Consumption: ADMIN + COUPE */}
                    <Route
                        path="consumption"
                        element={
                            <RequireRole allow={["ADMIN", "CUTTING"]}>
                                <ConsumptionPage />
                            </RequireRole>
                        }
                    />

                    {/* User Activity: ADMIN */}
                    <Route
                        path="user-activity"
                        element={
                            <RequireRole allow={["ADMIN"]}>
                                <UserActivityPage />
                            </RequireRole>
                        }
                    />
                    <Route path="change-password" element={<ChangePasswordPage />} />

                    <Route
                        path="traceability"
                        element={
                            <RequireRole allow={["ADMIN"]}>
                                <TraceabilityPage />
                            </RequireRole>
                        }
                    />
                </Route>

                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
