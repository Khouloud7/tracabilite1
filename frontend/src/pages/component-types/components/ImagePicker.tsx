import { useEffect, useMemo, useRef, useState } from "react";

type Props = {
    value?: string | null;              // imageUrl existante
    onFileSelected: (f: File | null) => void;
    uploading?: boolean;
    progress?: number;                 // 0..100
    onRemove?: () => void;             // enlever l'image (optionnel)
};

export default function ImagePicker({ value, onFileSelected, uploading, progress, onRemove }: Props) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [localFile, setLocalFile] = useState<File | null>(null);

    const preview = useMemo(() => {
        if (localFile) return URL.createObjectURL(localFile);
        return value || null;
    }, [localFile, value]);

    useEffect(() => {
        return () => {
            if (localFile) URL.revokeObjectURL(preview || "");
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [localFile]);

    function pick() {
        inputRef.current?.click();
    }

    function onChange(e: React.ChangeEvent<HTMLInputElement>) {
        const f = e.target.files?.[0] || null;
        setLocalFile(f);
        onFileSelected(f);
    }

    function clear() {
        setLocalFile(null);
        onFileSelected(null);
        if (inputRef.current) inputRef.current.value = "";
        onRemove?.();
    }

    return (
        <div className="imgpicker">
            <div className="imgpicker-preview" onClick={pick} role="button" tabIndex={0}>
                {preview ? <img src={preview} alt="preview" /> : <div className="imgpicker-empty">No image</div>}
                <div className="imgpicker-overlay">
                    <span>{preview ? "Change" : "Upload"}</span>
                </div>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={onChange}
            />

            <div className="imgpicker-actions">
                <button type="button" className="ct-btn ct-btn-primary" onClick={pick} disabled={uploading}>
                    {preview ? "Changer" : "Choisir"}
                </button>

                {preview && (
                    <button type="button" className="ct-btn ct-btn-dark" onClick={clear} disabled={uploading}>
                        Supprimer
                    </button>
                )}
            </div>

            {uploading && (
                <div className="imgpicker-progress">
                    <div className="imgpicker-bar" style={{ width: `${Math.min(100, Math.max(0, progress || 0))}%` }} />
                    <div className="imgpicker-pct">{progress ?? 0}%</div>
                </div>
            )}
        </div>
    );
}

