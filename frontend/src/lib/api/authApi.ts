import { http } from "./http";

export type LoginResponse = {
    accessToken: string;
    refreshToken: string;
    matricule: string;
    fullName: string;
    role: "ADMIN" | "LOGISTICS" | "ENGINEERING" | "CUTTING" | string;
    mustChangePassword: boolean;
};

export async function loginApi(matricule: string, password: string) {
    const { data } = await http.post<LoginResponse>("/api/v1/auth/login", { matricule, password });
    return data;
}

export async function meApi() {
    const { data } = await http.get<LoginResponse>("/api/v1/auth/me");
    return data;
}

export async function refreshApi(refreshToken: string) {
    const { data } = await http.post<LoginResponse>("/api/v1/auth/refresh", { refreshToken });
    return data;
}

export async function logoutApi() {
    const { data } = await http.post<{ message?: string }>("/api/v1/auth/logout");
    return data;
}

export type ChangePasswordRequest = {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
};

export async function changePasswordApi(payload: ChangePasswordRequest) {
    const { data } = await http.post<{ message?: string }>("/api/v1/auth/change-password", payload);
    return data;
}
