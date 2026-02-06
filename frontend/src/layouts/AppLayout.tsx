// src/layouts/AppLayout.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth, type Role } from "../auth/AuthContext";
import { connectAdminIssueTopic, type ConsumptionIssueAlert } from "../lib/ws/adminIssues.ws";
import { connectResolvedForUser, type IssueResolvedAlert } from "../lib/ws/userResolved.ws";

/** ✅ 1) Clés de menu (au lieu de label en dur) */
type MenuKey =
    | "dashboard"
    | "projects"
    | "families"
    | "componentTypes"
    | "receptions"
    | "consumption"
    | "stock"
    | "userActivity"
    | "traceability"
    | "changePassword"
    | "myConsumptions"
    | "adminIssues";

type NavItem = { key: MenuKey; to: string; emoji?: string; badge?: number };

/** ✅ 2) Traductions FR centralisées */
const FR: Record<MenuKey, string> = {
    dashboard: "Tableau de bord",
    projects: "Projets",
    families: "Familles",

    componentTypes: "Types de composants",
    receptions: "Réceptions (Magasin)",
    consumption: "Consommation (Coupe)",
    stock: "Stock (Magasin)",
    userActivity: "Activité par utilisateur",
    traceability: "Traçabilité",
    changePassword: "Changer votre mot de passe",
    myConsumptions: "Mes consommations",
    adminIssues: "Signalements consommation (Admin)",
};

function menuByRole(role: Role, openIssuesBadge?: number): NavItem[] {
    if (role === "ADMIN") {
        return [
            { key: "dashboard", to: "/", emoji: "📊" },
            { key: "projects", to: "/projects", emoji: "📁" },
            { key: "families", to: "/families", emoji: "🏷️" },

            { key: "componentTypes", to: "/component-types", emoji: "🧩" },
            { key: "receptions", to: "/receptions", emoji: "🧾" },
            { key: "consumption", to: "/consumption", emoji: "✂️" },
            { key: "stock", to: "/stock", emoji: "📦" },
            { key: "userActivity", to: "/user-activity", emoji: "👥" },
            { key: "traceability", to: "/traceability", emoji: "🧾" },
            { key: "changePassword", to: "/change-password", emoji: "🔐" },
            { key: "myConsumptions", to: "/consumption/recent", emoji: "🧯" },
            {
                key: "adminIssues",
                to: "/admin/consumption-issues",
                emoji: "🛠️",
                badge: openIssuesBadge && openIssuesBadge > 0 ? openIssuesBadge : undefined,
            },
        ];
    }

    if (role === "LOGISTICS") {
        return [
            { key: "dashboard", to: "/", emoji: "📊" },
            { key: "componentTypes", to: "/component-types", emoji: "🧩" },
            { key: "receptions", to: "/receptions", emoji: "🧾" },
            { key: "stock", to: "/stock", emoji: "📦" },
            { key: "changePassword", to: "/change-password", emoji: "🔐" },
        ];
    }

    if (role === "ENGINEERING") {
        return [
            { key: "dashboard", to: "/", emoji: "📊" },
            { key: "componentTypes", to: "/component-types", emoji: "🧩" },
            { key: "changePassword", to: "/change-password", emoji: "🔐" },
        ];
    }

    // CUTTING (ou défaut)
    return [
        { key: "dashboard", to: "/", emoji: "📊" },
        { key: "consumption", to: "/consumption", emoji: "✂️" },
        { key: "myConsumptions", to: "/consumption/recent", emoji: "🧯" },
        { key: "changePassword", to: "/change-password", emoji: "🔐" },
    ];
}

const bottomToast = Swal.mixin({
    toast: true,
    position: "bottom-end",
    showConfirmButton: true,
    showCancelButton: true,
    confirmButtonText: "Aller voir",
    cancelButtonText: "Fermer",
    timer: undefined,
    timerProgressBar: false,
    showCloseButton: true,
    allowEscapeKey: true,
    allowOutsideClick: true,
});

const bottomToastSimple = Swal.mixin({
    toast: true,
    position: "bottom-end",
    showConfirmButton: false,
    showCancelButton: false,
    timer: undefined,
    timerProgressBar: false,
    showCloseButton: true,
    allowEscapeKey: true,
    allowOutsideClick: true,
});

const styles = {
    shell: {
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: "290px 1fr",
        background: "#f6f7fb",
    } as React.CSSProperties,

    aside: {
        position: "sticky",
        top: 0,
        height: "100vh",
        padding: 18,
        borderRight: "1px solid rgba(15, 23, 42, 0.08)",
        background: "linear-gradient(180deg, #ffffff 0%, #fbfcff 100%)",
        display: "flex",
        flexDirection: "column",
        alignSelf: "start",
    } as React.CSSProperties,

    brand: {
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 10px",
        borderRadius: 16,
        marginBottom: 14,
    } as React.CSSProperties,

    brandDot: {
        width: 38,
        height: 38,
        borderRadius: 14,
        display: "grid",
        placeItems: "center",
        fontWeight: 900,
        letterSpacing: "-0.02em",
        color: "white",
        background: "linear-gradient(135deg, #6b7a12 0%, #3f4a07 100%)",
        boxShadow: "0 10px 25px rgba(107, 122, 18, 0.25)",
        flexShrink: 0,
    } as React.CSSProperties,

    navWrap: {
        flex: 1,
        overflowY: "auto",
        paddingRight: 6,
    } as React.CSSProperties,

    navScroll: {
        display: "flex",
        flexDirection: "column",
        gap: 8,
        paddingTop: 6,
    } as React.CSSProperties,

    brandTitle: { fontSize: 14, fontWeight: 900, margin: 0, lineHeight: 1.1, color: "#0f172a" } as React.CSSProperties,
    brandSub: { fontSize: 12, marginTop: 2, color: "#64748b", fontWeight: 700 } as React.CSSProperties,

    profile: {
        padding: 14,
        borderRadius: 18,
        border: "1px solid rgba(15, 23, 42, 0.08)",
        background: "rgba(255,255,255,0.9)",
        boxShadow: "0 12px 30px rgba(2, 6, 23, 0.05)",
        marginBottom: 14,
    } as React.CSSProperties,

    profileName: {
        fontWeight: 950,
        fontSize: 14,
        color: "#0f172a",
        marginBottom: 8,
        letterSpacing: "-0.01em",
    } as React.CSSProperties,

    profileRow: {
        display: "flex",
        justifyContent: "space-between",
        gap: 10,
        alignItems: "center",
        flexWrap: "wrap",
    } as React.CSSProperties,

    chip: {
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 10px",
        borderRadius: 999,
        background: "rgba(107, 122, 18, 0.12)",
        color: "#3f4a07",
        fontWeight: 900,
        fontSize: 12,
        border: "1px solid rgba(107, 122, 18, 0.25)",
    } as React.CSSProperties,

    matricule: { fontSize: 12, color: "#64748b", fontWeight: 700 } as React.CSSProperties,

    linkBase: {
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "11px 12px",
        borderRadius: 14,
        textDecoration: "none",
        fontWeight: 800,
        fontSize: 13,
        color: "#0f172a",
        border: "1px solid transparent",
        transition: "all .15s ease",
        userSelect: "none",
        position: "relative",
    } as React.CSSProperties,

    linkActive: {
        background: "linear-gradient(135deg, #6b7a12 0%, #3f4a07 100%)",
        color: "white",
        border: "1px solid rgba(255,255,255,0.2)",
        boxShadow: "0 14px 30px rgba(107, 122, 18, 0.30)",
    } as React.CSSProperties,

    linkInactive: { background: "transparent" } as React.CSSProperties,

    linkHover: {
        background: "rgba(15, 23, 42, 0.04)",
        border: "1px solid rgba(15, 23, 42, 0.06)",
    } as React.CSSProperties,

    linkEmoji: {
        width: 28,
        height: 28,
        borderRadius: 12,
        display: "grid",
        placeItems: "center",
        background: "rgba(15, 23, 42, 0.04)",
        border: "1px solid rgba(15, 23, 42, 0.06)",
        fontSize: 14,
        flexShrink: 0,
    } as React.CSSProperties,

    badge: {
        marginLeft: "auto",
        minWidth: 22,
        height: 22,
        borderRadius: 999,
        display: "grid",
        placeItems: "center",
        padding: "0 6px",
        fontSize: 12,
        fontWeight: 950,
        background: "rgba(239,68,68,0.12)",
        border: "1px solid rgba(239,68,68,0.30)",
        color: "#7f1d1d",
    } as React.CSSProperties,

    divider: { height: 1, background: "rgba(15, 23, 42, 0.08)", margin: "12px 0" } as React.CSSProperties,

    logout: {
        marginTop: 14,
        width: "100%",
        padding: "11px 14px",
        borderRadius: 16,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "rgba(15, 23, 42, 0.92)",
        color: "white",
        fontWeight: 950,
        cursor: "pointer",
        boxShadow: "0 12px 28px rgba(2, 6, 23, 0.22)",
        transition: "transform .12s ease, box-shadow .12s ease",
    } as React.CSSProperties,

    main: { padding: 18 } as React.CSSProperties,

    contentCard: {
        background: "white",
        border: "1px solid rgba(15, 23, 42, 0.08)",
        borderRadius: 18,
        padding: 16,
        boxShadow: "0 18px 40px rgba(2, 6, 23, 0.06)",
        minHeight: "calc(100vh - 36px)",
    } as React.CSSProperties,
};

const linkStyle = ({ isActive }: any): React.CSSProperties => {
    return { ...styles.linkBase, ...(isActive ? styles.linkActive : styles.linkInactive) };
};

/** ✅ FIX: routes à matcher en EXACT (pas de prefix match) */
const END_ROUTES = new Set<string>([
    "/",
    "/consumption", // ✅ important: empêche /consumption/recent d'activer /consumption
]);

export default function AppLayout() {
    const nav = useNavigate();
    const { user, role, logout } = useAuth();

    const [openIssuesBadge, setOpenIssuesBadge] = useState<number>(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const soundUnlockedRef = useRef(false);

    useEffect(() => {
        audioRef.current = new Audio("/sounds/alert.mp3");
        audioRef.current.preload = "auto";

        const unlock = async () => {
            soundUnlockedRef.current = true;
            try {
                if (audioRef.current) {
                    audioRef.current.volume = 0.8;
                    audioRef.current.currentTime = 0;
                    await audioRef.current.play();
                    audioRef.current.pause();
                    audioRef.current.currentTime = 0;
                }
            } catch {
                // ignore
            } finally {
                window.removeEventListener("pointerdown", unlock);
                window.removeEventListener("keydown", unlock);
            }
        };

        window.addEventListener("pointerdown", unlock, { once: true });
        window.addEventListener("keydown", unlock, { once: true });

        return () => {
            window.removeEventListener("pointerdown", unlock);
            window.removeEventListener("keydown", unlock);
        };
    }, []);

    async function playSound() {
        try {
            const audio = audioRef.current;
            if (audio && soundUnlockedRef.current) {
                audio.currentTime = 0;
                await audio.play();
            }
        } catch {
            // ignore
        }
    }

    useEffect(() => {
        if (role !== "ADMIN") return;

        let disconnect: void | (() => void) | (() => Promise<void>);

        disconnect = connectAdminIssueTopic(async (a: ConsumptionIssueAlert) => {
            setOpenIssuesBadge((n) => Math.min(99, n + 1));
            await playSound();

            const res = await bottomToast.fire({
                icon: "warning",
                title: "Nouveau signalement",
                html: `
          <div style="text-align:left;font-size:12px;line-height:1.35">
            <div><b>Opérateur :</b> ${a.reporterFullName} (${a.reporterMatricule})</div>
            <div><b>Article :</b> ${a.partNumber} / ${a.batchSage} / ${a.serialNumber}</div>
            <div><b>Qté saisie :</b> ${a.attemptedQty}</div>
            ${a.message ? `<div style="margin-top:4px"><b>Message :</b> ${a.message}</div>` : ""}
          </div>
        `,
            });

            if (res.isConfirmed) {
                nav("/admin/consumption-issues");
                setOpenIssuesBadge(0);
            }
        });

        return () => {
            // ✅ cleanup must be sync (disconnect may be async)
            if (typeof disconnect === "function") void disconnect();
        };
    }, [role, nav]);

    useEffect(() => {
        if (role !== "CUTTING") return;
        if (!user?.matricule) return;

        let disconnect: void | (() => void) | (() => Promise<void>);

        disconnect = connectResolvedForUser(user.matricule, async (a: IssueResolvedAlert) => {
            await playSound();

            await bottomToastSimple.fire({
                icon: a.accepted ? "success" : "error",
                title: a.accepted ? "Réclamation acceptée" : "Réclamation refusée",
                html: `
          <div style="text-align:left;font-size:12px;line-height:1.35">
            <div><b>Article :</b> ${a.partNumber} / ${a.batchSage} / ${a.serialNumber}</div>
            <div><b>Qté saisie :</b> ${a.attemptedQty}</div>

            ${
                    a.accepted
                        ? `<div><b>Nouveau restant :</b> ${a.correctedRemainingQty ?? "—"}</div>`
                        : `<div style="color:#b91c1c"><b>Décision :</b> Refusée</div>`
                }

            ${a.adminNote ? `<div style="margin-top:4px"><b>Note admin :</b> ${a.adminNote}</div>` : ""}
          </div>
        `,
            });

            if (a.accepted) {
                window.dispatchEvent(new CustomEvent("consumption:refresh"));
            }
        });

        return () => {
            // ✅ cleanup must be sync (disconnect may be async)
            if (typeof disconnect === "function") void disconnect();
        };
    }, [role, user?.matricule]);

    /** ✅ Labels toujours en FR peu importe le rôle */
    const items = useMemo(() => menuByRole(role ?? "CUTTING", openIssuesBadge), [role, openIssuesBadge]);

    async function onLogout() {
        await logout();
        nav("/login", { replace: true });
    }


    return (
        <>
            <style>
                {`
          html, body {
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          html::-webkit-scrollbar,
          body::-webkit-scrollbar {
            width: 0;
            height: 0;
            display: none;
          }

          .swal2-container.swal2-bottom-end { padding: 14px !important; }
          .swal2-popup.swal2-toast {
            border-radius: 16px !important;
            box-shadow: 0 18px 40px rgba(2, 6, 23, 0.18) !important;
            border: 1px solid rgba(15, 23, 42, 0.10) !important;
          }
        `}
            </style>

            <div style={styles.shell}>
                <aside style={styles.aside}>
                    <div style={styles.brand}>
                        <div style={styles.brandDot}>S</div>
                        <div>
                            <h2 style={styles.brandTitle}>Sage Traçabilité</h2>
                            <div style={styles.brandSub}>Automotive Interiors</div>
                        </div>
                    </div>

                    <div style={styles.profile}>
                        <div style={styles.profileName}>{user?.fullName ?? "—"}</div>
                        <div style={styles.profileRow}>
                            <span style={styles.chip}>● {role ?? "—"}</span>
                            <span style={styles.matricule}>Matricule : {user?.matricule ?? "—"}</span>
                        </div>
                    </div>

                    <div style={styles.divider} />

                    <div style={styles.navWrap}>
                        <nav style={styles.navScroll}>
                            {items.map((it) => (
                                <NavLink
                                    key={it.to}
                                    to={it.to}
                                    end={END_ROUTES.has(it.to)} // ✅ FIX ICI
                                    style={linkStyle}
                                    onClick={() => {
                                        if (it.to === "/admin/consumption-issues") setOpenIssuesBadge(0);
                                    }}
                                    onMouseEnter={(e) => {
                                        const a = e.currentTarget.getAttribute("aria-current") === "page";
                                        if (!a) Object.assign(e.currentTarget.style, styles.linkHover);
                                    }}
                                    onMouseLeave={(e) => {
                                        const a = e.currentTarget.getAttribute("aria-current") === "page";
                                        Object.assign(e.currentTarget.style, styles.linkInactive);
                                        Object.assign(e.currentTarget.style, styles.linkBase);
                                        if (a) Object.assign(e.currentTarget.style, styles.linkActive);
                                    }}
                                >
                                    <span style={styles.linkEmoji}>{it.emoji ?? "•"}</span>

                                    {/* ✅ label FR */}
                                    <span>{FR[it.key]}</span>

                                    {typeof it.badge === "number" && it.badge > 0 && <span style={styles.badge}>{it.badge}</span>}
                                </NavLink>
                            ))}
                        </nav>
                    </div>

                    <div style={{ marginTop: "auto" }} />

                    <button
                        onClick={onLogout}
                        style={styles.logout}
                        onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.98)")}
                        onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
                        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                    >
                        Déconnexion
                    </button>
                </aside>

                <main style={styles.main}>
                    <div style={styles.contentCard}>
                        <Outlet />
                    </div>
                </main>
            </div>
        </>
    );
}
