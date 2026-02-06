export type ProjectResponse = {
    id: number;
    code: string;
    name: string;
};

// ✅ l’admin saisit seulement le nom
export type CreateProjectRequest = {
    name: string;
};
