import { createBrowserRouter } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";

import DashboardPage from "../pages/dashboard/DashboardPage";
import ComponentTypesPage from "../pages/component-types/ComponentTypesPage";
import ReceptionsPage from "../pages/receptions/ReceptionsPage";
import StockPage from "../pages/stock/StockPage";
import TraceabilityPage from "../pages/traceability/TraceabilityPage";

export const router = createBrowserRouter([
    {

        element: <AppLayout />,
        children: [
            { path: "/", element: <DashboardPage /> },
            { path: "/component-types", element: <ComponentTypesPage /> },
            { path: "/receptions", element: <ReceptionsPage /> },
            { path: "/stock", element: <StockPage /> },
            { path: "/traceability", element: <TraceabilityPage /> },
        ],
    },
]);
