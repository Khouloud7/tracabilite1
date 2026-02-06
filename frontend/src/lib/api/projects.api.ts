import { http } from "./http";
import type { ProjectResponse } from "../types/projects";

export async function listProjects(): Promise<ProjectResponse[]> {
    const { data } = await http.get("/api/projects");
    return data;
}

export async function adminCreateProject(payload: { name: string }): Promise<ProjectResponse> {
    const { data } = await http.post("/api/admin/projects", payload);
    return data;
}

// ✅ delete
export async function adminDeleteProject(id: number): Promise<void> {
    await http.delete(`/api/admin/projects/${id}`);
}
