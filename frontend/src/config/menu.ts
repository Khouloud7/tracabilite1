export type Role = "ADMIN" | "LOGISTICS" | "CUTTING" | "ENGINEERING";

export type MenuItem = {
    label: string;
    to: string;
    roles: Role[];
};

export const MENU: MenuItem[] = [
    { label: "Tableau de bord", to: "/", roles: ["ADMIN", "LOGISTICS", "CUTTING", "ENGINEERING"] },

    { label: "Component Types", to: "/component-types", roles: ["ADMIN", "LOGISTICS", "ENGINEERING"] },

    { label: "Réceptions", to: "/receptions", roles: ["ADMIN", "LOGISTICS"] },

    { label: "Stock", to: "/stock", roles: ["ADMIN", "LOGISTICS", "CUTTING", "ENGINEERING"] },

    { label: "Traçabilité", to: "/traceability", roles: ["ADMIN", "LOGISTICS", "CUTTING", "ENGINEERING"] },

    // optionnel
    { label: "Utilisateurs", to: "/admin/users", roles: ["ADMIN"] },
];
