import type { Role } from "./roles";

export type AuthUser = {
    matricule: string;
    role: Role;
    fullName?: string;
    mustChangePassword?: boolean;
};

const LS_ACCESS = "accessToken";
const LS_REFRESH = "refreshToken";
const LS_USER = "user";

export function getAccessToken(): string | null {
    return localStorage.getItem(LS_ACCESS);
}

export function getRefreshToken(): string | null {
    return localStorage.getItem(LS_REFRESH);
}

export function setTokens(accessToken: string, refreshToken?: string | null) {
    localStorage.setItem(LS_ACCESS, accessToken);
    if (refreshToken) localStorage.setItem(LS_REFRESH, refreshToken);
}

export function setUser(user: AuthUser | null) {
    if (!user) {
        localStorage.removeItem(LS_USER);
        return;
    }
    localStorage.setItem(LS_USER, JSON.stringify(user));
}

export function clearAuth() {
    localStorage.removeItem(LS_ACCESS);
    localStorage.removeItem(LS_REFRESH);
    localStorage.removeItem(LS_USER);
}

export function getUser(): AuthUser | null {
    const raw = localStorage.getItem(LS_USER);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as AuthUser;
    } catch {
        return null;
    }
}

export function isAuthenticated(): boolean {
    return !!getAccessToken();
}

export function getRole(): Role | null {
    return getUser()?.role ?? null;
}
