import { useMemo, useState } from "react";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { changePasswordApi } from "../lib/api/authApi";
import { useAuth } from "../auth/AuthContext";

export default function ChangePasswordPage() {
    const nav = useNavigate();
    const { logout } = useAuth();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showCur, setShowCur] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConf, setShowConf] = useState(false);

    const [loading, setLoading] = useState(false);

    const validation = useMemo(() => {
        const cur = currentPassword.trim();
        const np = newPassword.trim();
        const cp = confirmPassword.trim();

        if (!cur) return { ok: false, msg: "Le mot de passe actuel est obligatoire." };
        if (!np) return { ok: false, msg: "Le nouveau mot de passe est obligatoire." };
        if (np.length < 8) return { ok: false, msg: "Le nouveau mot de passe doit contenir au moins 8 caractères." };
        if (!cp) return { ok: false, msg: "La confirmation du mot de passe est obligatoire." };
        if (np !== cp) return { ok: false, msg: "La confirmation ne correspond pas au nouveau mot de passe." };

        return { ok: true, msg: "" };
    }, [currentPassword, newPassword, confirmPassword]);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();

        if (!validation.ok) {
            await Swal.fire({ icon: "error", title: "Saisie invalide", text: validation.msg });
            return;
        }

        setLoading(true);
        try {
            await changePasswordApi({
                currentPassword: currentPassword.trim(),
                newPassword: newPassword.trim(),
                confirmPassword: confirmPassword.trim(),
            });

            await Swal.fire({
                icon: "success",
                title: "Terminé",
                text: "Mot de passe modifié. Veuillez vous reconnecter.",
                confirmButtonColor: "#6b7a12",
            });

            await logout();
            nav("/login", { replace: true });
        } catch (e: any) {
            await Swal.fire({
                icon: "error",
                title: "Échec de la modification",
                text: e?.response?.data?.message || "Erreur inconnue",
            });
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={styles.wrap}>
            <div style={styles.card}>
                <div style={styles.top}>
                    <div>
                        <div style={styles.title}>Changer le mot de passe</div>
                        <div style={styles.sub}>Le nouveau mot de passe doit contenir au moins 8 caractères.</div>
                    </div>
                </div>

                <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
                    <label style={styles.label}>
                        Mot de passe actuel
                        <div style={styles.pwdWrap}>
                            <input
                                style={styles.input}
                                type={showCur ? "text" : "password"}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                disabled={loading}
                                autoComplete="current-password"
                            />
                            <button type="button" style={styles.toggle} onClick={() => setShowCur((s) => !s)} disabled={loading}>
                                {showCur ? "Masquer" : "Afficher"}
                            </button>
                        </div>
                    </label>

                    <label style={styles.label}>
                        Nouveau mot de passe
                        <div style={styles.pwdWrap}>
                            <input
                                style={styles.input}
                                type={showNew ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                disabled={loading}
                                autoComplete="new-password"
                            />
                            <button type="button" style={styles.toggle} onClick={() => setShowNew((s) => !s)} disabled={loading}>
                                {showNew ? "Masquer" : "Afficher"}
                            </button>
                        </div>
                    </label>

                    <label style={styles.label}>
                        Confirmer le mot de passe
                        <div style={styles.pwdWrap}>
                            <input
                                style={styles.input}
                                type={showConf ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={loading}
                                autoComplete="new-password"
                            />
                            <button type="button" style={styles.toggle} onClick={() => setShowConf((s) => !s)} disabled={loading}>
                                {showConf ? "Masquer" : "Afficher"}
                            </button>
                        </div>

                        {!validation.ok && <div style={styles.err}>{validation.msg}</div>}
                    </label>

                    <button type="submit" disabled={!validation.ok || loading} style={{ ...styles.btn, opacity: !validation.ok || loading ? 0.6 : 1 }}>
                        {loading ? "Enregistrement..." : "Enregistrer"}
                    </button>
                </form>
            </div>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    wrap: { maxWidth: 520, margin: "0 auto" },
    card: {
        background: "white",
        border: "1px solid rgba(15, 23, 42, 0.08)",
        borderRadius: 18,
        padding: 16,
        boxShadow: "0 18px 40px rgba(2, 6, 23, 0.06)",
    },
    top: { display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 12 },
    title: { fontSize: 16, fontWeight: 950, color: "#0f172a" },
    sub: { marginTop: 4, fontSize: 12, fontWeight: 800, color: "#64748b" },
    label: { display: "grid", gap: 6, fontSize: 12, fontWeight: 900, color: "#64748b" },
    pwdWrap: {
        display: "flex",
        gap: 10,
        alignItems: "center",
        borderRadius: 16,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "white",
        padding: "10px 12px",
    },
    input: { width: "100%", border: "none", outline: "none", fontSize: 13, fontWeight: 800, color: "#0f172a" },
    toggle: {
        height: 34,
        padding: "0 10px",
        borderRadius: 12,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "rgba(15, 23, 42, 0.04)",
        fontWeight: 900,
        cursor: "pointer",
    },
    err: { marginTop: 4, fontSize: 12, fontWeight: 900, color: "#b91c1c" },
    btn: {
        height: 42,
        borderRadius: 16,
        border: "1px solid rgba(255,255,255,0.2)",
        background: "linear-gradient(135deg, #6b7a12 0%, #3f4a07 100%)",
        color: "white",
        fontWeight: 950,
        cursor: "pointer",
        boxShadow: "0 14px 30px rgba(107, 122, 18, 0.25)",
    },
};
