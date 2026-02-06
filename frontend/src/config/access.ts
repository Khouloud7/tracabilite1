// src/config/access.ts
export type Role = "ADMIN" | "LOGISTICS" | "ENGINEERING" | "CUTTING";

export type NavItem = { label: string; to: string };

export function menuByRole(role: Role): NavItem[] {
    if (role === "ADMIN") {
        return [
            { label: "Tableau de bord", to: "/" },
            { label: "Types de composants", to: "/component-types" },
            { label: "Réceptions (Magasin)", to: "/receptions" },
            { label: "Stock (Magasin)", to: "/stock" },
            { label: "Consommation", to: "/consumption" },
            { label: "Activité des utilisateurs", to: "/user-activity" },
            { label: "Traçabilité", to: "/traceability" },
            { label: "Change Password", to: "/change-password" }
        ];
    }

    if (role === "LOGISTICS") {
        return [
            { label: "Tableau de bord", to: "/" },
            { label: "Types de composants", to: "/component-types" },
            { label: "Réceptions (Magasin)", to: "/receptions" },
            { label: "Stock (Magasin)", to: "/stock" },
            { label: "Change Password", to: "/change-password" }
        ];
    }

    if (role === "ENGINEERING") {
        return [
            { label: "Tableau de bord", to: "/" },
            { label: "Types de composants", to: "/component-types" },
            { label: "Change Password", to: "/change-password" }
        ];
    }

    return [
        { label: "Tableau de bord", to: "/" },
        { label: "Consommation", to: "/consumption" },
        { label: "Change Password", to: "/change-password" }
    ];
}
export function normalizeRole(input: unknown): Role | null {
    if (!input) return null;
    const raw = String(input).trim().toUpperCase();
    const r = raw.startsWith("ROLE_") ? raw.slice(5) : raw;

    switch (r) {
        case "ADMIN":
            return "ADMIN";

        // EN
        case "LOGISTICS":
            return "LOGISTICS";
        case "ENGINEERING":
            return "ENGINEERING";
        case "CUTTING":
            return "CUTTING";

        // FR
        case "LOGISTIQUE":
            return "LOGISTICS";
        case "INGENIERIE":
            return "ENGINEERING";
        case "COUPE":
            return "CUTTING";

        default:
            return null;
    }
}

export function getDefaultRoute(role: Role): string {
    switch (role) {
        case "ENGINEERING":
            return "/component-types";
        case "LOGISTICS":
            return "/receptions";
        case "CUTTING":
            return "/consumption";
        case "ADMIN":
        default:
            return "/";
    }
}

export function canAccess(role: Role, path: string): boolean {
    if (path === "/" || path === "") return true;
    const menu = menuByRole(role);
    return menu.some((m) => m.to === path);
}
