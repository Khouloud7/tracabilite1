import type {Role} from "./roles";

export type AuthUser = {
    matricule: string;
    role: Role;
    fullName?: string;
};

export function getToken(): string | null {
    // IMPORTANT: on standardise une seule clé
    return localStorage.getItem("accessToken");
}

export function setToken(token: string) {
    localStorage.setItem("accessToken", token);
}

export function clearAuth() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
}

export function getUser(): AuthUser | null {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    try {
        return JSON.parse(raw) as AuthUser;
    } catch {
        return null;
    }
}

export function isAuthenticated(): boolean {
    return !!getToken();
}

export function getRole(): Role | null {
    return getUser()?.role ?? null;
}
