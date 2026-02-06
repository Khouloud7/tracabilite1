import React, { createContext, useContext, useMemo, useState } from "react";
import Swal from "sweetalert2";

import { http } from "../lib/api/http";
import { logoutApi } from "../lib/api/authApi";
import {
    clearAuth,
    getAccessToken,
    getUser,
    setTokens,
    setUser,
    type AuthUser,
} from "./storage";

export type Role = "ADMIN" | "LOGISTICS" | "ENGINEERING" | "CUTTING";

type AuthContextValue = {
    token: string | null;
    user: AuthUser | null;
    role: Role | null;
    isAuthenticated: boolean;

    login: (matricule: string, password: string) => Promise<Role>;
    setAuth: (accessToken: string, refreshToken: string, user: AuthUser) => void;
    logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** ✅ Extrait le token depuis le body si le backend renvoie accessToken/token */
function pickTokenFromBody(data: any): string | null {
    if (!data) return null;
    const t =
        data.accessToken ??
        data.access_token ??
        data.token ??
        data.jwt ??
        data.idToken ??
        null;

    return typeof t === "string" && t.trim() ? t.trim() : null;
}

/** ✅ Extrait le token depuis "Authorization: Bearer xxx" */
function parseBearer(headerValue?: string): string | null {
    if (!headerValue) return null;
    const v = String(headerValue).trim();
    const m = v.match(/^Bearer\s+(.+)$/i);
    return m?.[1]?.trim() || null;
}

/** ✅ Normalise le role (backend peut renvoyer ROLE_ADMIN, Logistique, etc.) */
function normalizeRole(raw: any): Role | null {
    const r = String(raw ?? "").trim().toUpperCase();

    if (r === "ADMIN" || r === "LOGISTICS" || r === "ENGINEERING" || r === "CUTTING") return r as Role;

    if (r === "LOGISTIQUE") return "LOGISTICS";
    if (r === "INGENIERIE") return "ENGINEERING";
    if (r === "COUPE") return "CUTTING";

    if (r.startsWith("ROLE_")) return normalizeRole(r.replace("ROLE_", ""));

    return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [token, setToken] = useState<string | null>(() => getAccessToken());
    const [user, setUserState] = useState<AuthUser | null>(() => getUser());

    const value = useMemo<AuthContextValue>(() => {
        const role = (user?.role as Role) ?? null;

        const setAuth = (accessToken: string, refreshToken: string, u: AuthUser) => {
            setTokens(accessToken, refreshToken);
            setUser(u);
            setToken(accessToken);
            setUserState(u);
        };

        const login = async (matricule: string, password: string): Promise<Role> => {
            try {
                const res = await http.post("/api/v1/auth/login", { matricule, password });
                const data = res.data ?? {};

                const jwt =
                    pickTokenFromBody(data) ||
                    parseBearer(res.headers?.authorization || res.headers?.Authorization);

                if (!jwt) throw new Error("Token missing in response.");

                const resolvedRole = normalizeRole(data.role) ?? normalizeRole(data.user?.role);
                if (!resolvedRole) throw new Error("Role missing in response.");

                const u: AuthUser = {
                    matricule: data.matricule ?? data.user?.matricule ?? matricule,
                    role: resolvedRole,
                    fullName: data.fullName ?? data.user?.fullName ?? data.user?.fullname,
                    mustChangePassword: !!(data.mustChangePassword ?? data.user?.mustChangePassword),
                };

                // ✅ Sauvegarde les tokens (si ton backend renvoie refreshToken aussi)
                const accessToken = data.accessToken ?? jwt;
                const refreshToken = data.refreshToken ?? data.refresh_token ?? "";

                setAuth(accessToken, refreshToken, u);
                return resolvedRole;
            } catch (err: any) {
                await Swal.fire({
                    icon: "error",
                    title: "Échec de connexion",
                    text: err?.response?.data?.message || err?.message || "Une erreur est survenue.",
                    confirmButtonText: "OK",
                    confirmButtonColor: "#6b7a12",
                });
                throw err;
            }
        };

        const logout = async () => {
            try {
                await logoutApi();
            } catch {
                // ignore
            } finally {
                clearAuth();
                setToken(null);
                setUserState(null);
            }
        };

        return { token, user, role, isAuthenticated: !!token, login, setAuth, logout };
    }, [token, user]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}

