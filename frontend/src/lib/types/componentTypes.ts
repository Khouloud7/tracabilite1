export type ComponentClass = "CC" | "SC" | "FF" ;

export type ProjectResponse = {
    id: number;
    code: string;
    name: string;
    active?: boolean;
};

export type FamilyResponse = {
    id: number;
    name: string;
};

export type CreateComponentTypeRequest = {
    partNumber: string;
    supplier: string;
    description: string; // backend: @NotBlank

    batchPrefix?: string | null;
    batchDigits?: number | null;
    serialPrefix?: string | null;
    serialDigits?: number | null;

    rotation?: number | null;
    plisMax?: number | null;
    largeur?: number | null;

    projectId: number;

    familyId: number; // ✅ NEW (obligatoire)
    type: ComponentClass;
    imageUrl?: string | null;
};

export type UpdateComponentTypeRequest = {
    supplier?: string;
    description?: string;

    batchPrefix?: string | null;
    batchDigits?: number | null;
    serialPrefix?: string | null;
    serialDigits?: number | null;

    rotation?: number | null;
    plisMax?: number | null;
    largeur?: number | null;

    projectId?: number | null;

    familyId?: number | null; // ✅ NEW
    type?: ComponentClass | null;
    imageUrl?: string | null;
};

export type ComponentTypeResponse = {
    partNumber: string;
    supplier: string;
    description: string | null;

    batchPrefix: string | null;
    batchDigits: number | null;
    serialPrefix: string | null;
    serialDigits: number | null;

    rotation: number | null;
    plisMax: number | null;
    largeur: number | null;

    projectId: number | null;
    projectCode: string | null;
    projectName: string | null;

    familyId: number | null;      // ✅ NEW
    familyName: string | null;    // ✅ NEW

    type: ComponentClass | null;
    imageUrl: string | null;
};

export type ComponentTypeAssetResponse = {
    id: number;
    originalName: string;
    contentType: string | null;
    sizeBytes: number | null;
    ext: string | null;
    url: string;
    createdAt: string;
};
