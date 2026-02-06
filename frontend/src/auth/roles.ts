export type Role = "ADMIN" | "LOGISTICS" | "ENGINEERING" | "CUTTING";

export type NavItem = { label: string; to: string };

// ✅ Menu selon rôle (exactement selon ton besoin)
export function menuByRole(role: Role): NavItem[] {
    if (role === "ADMIN") {
        return [
            { label: "Dashboard", to: "/" },
            { label: "Component Types", to: "/component-types" },
            { label: "Réceptions (Magasin)", to: "/receptions" },
            { label: "Stock (Magasin)", to: "/stock" },
            { label: "Consumption", to: "/consumption" },
            { label: "Users", to: "/users" },
            { label: "Traceability", to: "/traceability" },
        ];
    }

    if (role === "LOGISTICS") {
        return [
            { label: "Dashboard", to: "/" },
            { label: "Component Types", to: "/component-types" }, // lecture + création
            { label: "Réceptions (Magasin)", to: "/receptions" }, // ajout stock magasin
            { label: "Stock (Magasin)", to: "/stock" }, // voir stock magasin
        ];
    }

    if (role === "ENGINEERING") {
        return [
            { label: "Dashboard", to: "/" },
            { label: "Component Types", to: "/component-types" }, // lecture + création
        ];
    }

    // CUTTING
    return [
        { label: "Dashboard", to: "/" },
        { label: "Consumption", to: "/consumption" }, // consommation seulement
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

        // FR (backend/DB)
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

// ✅ Route par défaut après login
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
