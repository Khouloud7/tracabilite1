// src/lib/api/users.api.ts
import { http } from "./http";

export type Role = "ADMIN" | "LOGISTICS" | "ENGINEERING" | "CUTTING";

export type UserRow = {
    id: number;
    matricule: string;
    fullName: string | null;
    role: string;         // ex: "ADMIN"
    enabled: boolean;     // tu l'utilises dans UserActivityPage
};

export type CreateUserRequest = {
    matricule: string;
    fullName: string;
    department: string;
    role: Role;
};

export async function listUsers(): Promise<UserRow[]> {
    const res = await http.get<UserRow[]>("/api/users");
    return Array.isArray(res.data) ? res.data : [];
}

// ✅ NEW: create user (ADMIN)
export async function createUser(payload: CreateUserRequest): Promise<UserRow> {
    const res = await http.post<UserRow>("/api/users", payload);
    return res.data;
}
