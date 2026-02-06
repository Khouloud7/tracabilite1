import axios, { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { clearAuth, getAccessToken, getRefreshToken, setTokens, setUser, getUser } from "../../auth/storage";

function resolveBaseURL(): string {
    const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
    if (envUrl) return envUrl.replace(/\/+$/, "");

    const host = window.location.hostname;
    const proto = window.location.protocol;

    // If frontend runs on ngrok, you must set VITE_API_URL to backend public URL
    if (host.endsWith("ngrok-free.dev") || host.endsWith("ngrok-free.app")) {
        console.warn("[HTTP] Front on ngrok: please set VITE_API_URL to backend public URL");
        return "";
    }

    return `${proto}//${host}:8088`;
}

export const API_BASE_URL = resolveBaseURL();

export const http = axios.create({

    baseURL: "http://192.168.1.117:8088",

    headers: { "Content-Type": "application/json" },
});

if (import.meta.env.DEV) console.log("[HTTP] baseURL =", API_BASE_URL);

// -------------------- Request interceptor: add Authorization --------------------
http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (!token) return config;

    const headers =
        config.headers instanceof AxiosHeaders
            ? config.headers
            : new AxiosHeaders(config.headers);

    headers.set("Authorization", `Bearer ${token}`);
    config.headers = headers;

    return config;
});

// -------------------- Refresh-on-401 logic --------------------
let isRefreshing = false;
let queue: Array<(t: string | null) => void> = [];

function enqueue(cb: (t: string | null) => void) {
    queue.push(cb);
}

function flushQueue(token: string | null) {
    queue.forEach((cb) => cb(token));
    queue = [];
}

// use bare axios to avoid interceptor loop
async function refreshAccessToken(): Promise<string> {
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw new Error("Missing refreshToken");

    const res = await axios.post(
        `${API_BASE_URL}/api/v1/auth/refresh`,
        { refreshToken },
        { headers: { "Content-Type": "application/json" } }
    );

    const data = res.data as {
        accessToken: string;
        refreshToken: string;
        matricule: string;
        fullName: string;
        role: any;
        mustChangePassword: boolean;
    };

    if (!data?.accessToken || !data?.refreshToken) {
        throw new Error("Refresh response missing tokens");
    }

    // update tokens
    setTokens(data.accessToken, data.refreshToken);

    // keep user if exists, else rebuild
    const existing = getUser();
    const u = existing ?? {
        matricule: data.matricule,
        fullName: data.fullName,
        role: data.role,
        mustChangePassword: data.mustChangePassword,
    };
    setUser(u);

    return data.accessToken;
}

http.interceptors.response.use(
    (res) => res,
    async (err: AxiosError) => {
        const status = err.response?.status;
        const original = err.config as (InternalAxiosRequestConfig & { _retry?: boolean });

        if (status !== 401) return Promise.reject(err);

        // already retried => logout
        if (original?._retry) {
            clearAuth();
            window.location.href = "/login";
            return Promise.reject(err);
        }

        original._retry = true;

        // wait if refresh in progress
        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                enqueue((token) => {
                    if (!token) {
                        reject(err);
                        return;
                    }
                    original.headers = original.headers ?? new AxiosHeaders();
                    (original.headers as any).set?.("Authorization", `Bearer ${token}`);
                    resolve(http(original));
                });
            });
        }

        isRefreshing = true;

        try {
            const newToken = await refreshAccessToken();
            flushQueue(newToken);

            original.headers = original.headers ?? new AxiosHeaders();
            (original.headers as any).set?.("Authorization", `Bearer ${newToken}`);

            return http(original);
        } catch (e) {
            flushQueue(null);
            clearAuth();
            window.location.href = "/login";
            return Promise.reject(err);
        } finally {
            isRefreshing = false;
        }
    }
);

export function getErrorMessage(err: unknown): string {
    const e = err as AxiosError<any>;
    const status = e?.response?.status;

    if (status === 401) return "Unauthorized: session expired or invalid token.";
    if (status === 403) return "Forbidden: role not allowed.";

    return e?.response?.data?.message || e?.message || "Unknown error";
}
