// src/pages/user-activity/UserActivityPage.tsx
import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";

import Loader from "../../components/shared/Loader";
import ErrorState from "../../components/shared/ErrorState";
import PageHeader from "../../components/shared/PageHeader";

import {
    listUsers,
    createUser, // ✅ NEW: API create user (ADMIN)
    type UserRow,
    type CreateUserRequest,
    type Role,
} from "../../lib/api/users.api";

import { logsByActor, type ActorLogsQuery,  type PageResp } from "../../lib/api/traceability.admin.api";
import type { TraceabilityLogResponse } from "../../lib/types/traceability";
import { getErrorMessage } from "../../lib/api/http";

import "./user-activity.css";

type EventType = "" | "RECEPTION" | "CONSUME_CUTTING";

const roleOptions: Role[] = ["CUTTING", "LOGISTICS", "ENGINEERING", "ADMIN"];

export default function UserActivityPage() {
    // left panel
    const [users, setUsers] = useState<UserRow[]>([]);
    const [usersLoading, setUsersLoading] = useState(true);
    const [usersError, setUsersError] = useState<string | null>(null);
    const [userSearch, setUserSearch] = useState("");
    const [selected, setSelected] = useState<UserRow | null>(null);

    // right panel: filters + page
    const [eventType, setEventType] = useState<EventType>("");
    const [partNumber, setPartNumber] = useState("");
    const [batchSage, setBatchSage] = useState("");
    const [serialNumber, setSerialNumber] = useState("");

    const [page, setPage] = useState(0);
    const size = 25;

    const [logsPage, setLogsPage] = useState<PageResp<TraceabilityLogResponse> | null>(null);
    const [logsLoading, setLogsLoading] = useState(false);
    const [logsError, setLogsError] = useState<string | null>(null);

    async function loadUsers(selectMatricule?: string) {
        try {
            setUsersError(null);
            setUsersLoading(true);
            const data = await listUsers();
            const safe = Array.isArray(data) ? data : [];
            setUsers(safe);

            // auto select
            if (selectMatricule) {
                const created = safe.find((u) => u.matricule === selectMatricule) || null;
                setSelected(created);
            } else {
                const first = safe.find((u) => (u as any).enabled) || safe[0] || null;
                setSelected(first);
            }
        } catch (e: any) {
            setUsers([]);
            setUsersError(getErrorMessage(e));
        } finally {
            setUsersLoading(false);
        }
    }

    useEffect(() => {
        loadUsers();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredUsers = useMemo(() => {
        const q = userSearch.trim().toLowerCase();
        if (!q) return users;

        return users.filter((u) => {
            const m = (u.matricule || "").toLowerCase();
            const f = (u.fullName || "").toLowerCase();
            const r = (u.role || "").toLowerCase();
            return m.includes(q) || f.includes(q) || r.includes(q);
        });
    }, [users, userSearch]);

    async function loadLogs(actor: UserRow, p: number) {
        try {
            setLogsError(null);
            setLogsLoading(true);

            const query: ActorLogsQuery = {
                page: p,
                size,
                eventType: eventType || undefined,
                partNumber: partNumber.trim() || undefined,
                batchSage: batchSage.trim() || undefined,
                serialNumber: serialNumber.trim() || undefined,
            };

            const data = await logsByActor(actor.id, query);
            setLogsPage(data);
        } catch (e: any) {
            setLogsPage(null);
            setLogsError(getErrorMessage(e));
        } finally {
            setLogsLoading(false);
        }
    }

    // reload logs when selected or filters change
    useEffect(() => {
        if (!selected) return;
        setPage(0);
        loadLogs(selected, 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selected?.id, eventType, partNumber, batchSage, serialNumber]);

    function selectUser(u: UserRow) {
        setSelected(u);
    }

    function resetFilters() {
        setEventType("");
        setPartNumber("");
        setBatchSage("");
        setSerialNumber("");
    }
    async function openCreateUserModal() {
        const res = await Swal.fire({
            icon: "info",
            title: "Ajouter un utilisateur",
            width: 720,
            backdrop: true,
            confirmButtonText: "Créer",
            cancelButtonText: "Annuler",
            showCancelButton: true,
            focusConfirm: false,
            buttonsStyling: false,
            customClass: {
                popup: "ua-swal",
                title: "ua-swal-title",
                htmlContainer: "ua-swal-html",
                confirmButton: "ua-btn ua-btn-primary",
                cancelButton: "ua-btn ua-btn-ghost",
                actions: "ua-swal-actions",
                validationMessage: "ua-swal-validation",
            },
            html: `
      <div class="ua-form">
        <div class="ua-form-row">
          <div class="ua-form-field">
            <label class="ua-form-label">Matricule <span class="ua-req">*</span></label>
            <input id="cu_matricule" class="ua-form-input" placeholder="Ex: 1601" autocomplete="off" />
            <div class="ua-form-hint">Identifiant unique.</div>
          </div>

          <div class="ua-form-field">
            <label class="ua-form-label">Rôle <span class="ua-req">*</span></label>
            <select id="cu_role" class="ua-form-input">
              ${roleOptions.map((r) => `<option value="${r}">${r}</option>`).join("")}
            </select>
            <div class="ua-form-hint">Droits et accès de l’utilisateur.</div>
          </div>
        </div>

        <div class="ua-form-row">
          <div class="ua-form-field">
            <label class="ua-form-label">Nom complet <span class="ua-req">*</span></label>
            <input id="cu_fullname" class="ua-form-input" placeholder="Ex: CHEDLI FATHI" autocomplete="off" />
            <div class="ua-form-hint">Nom affiché dans l’application.</div>
          </div>

          <div class="ua-form-field">
            <label class="ua-form-label">Département <span class="ua-req">*</span></label>
            <input id="cu_dept" class="ua-form-input" placeholder="Ex: CUTTING" autocomplete="off" />
            <div class="ua-form-hint">Ex: CUTTING / LOGISTICS / ENGINEERING…</div>
          </div>
        </div>

        <div class="ua-info-box">
          <div class="ua-info-title">Mot de passe initial</div>
          <div class="ua-info-text">
            Par défaut : <b>matricule</b>. L’utilisateur devra le changer au premier login.
          </div>
        </div>

        <div class="ua-preview">
          <div class="ua-preview-label">Aperçu</div>
          <div class="ua-preview-chip" id="cu_preview">—</div>
        </div>
      </div>
    `,
            didOpen: () => {
                const $m = document.getElementById("cu_matricule") as HTMLInputElement | null;
                const $f = document.getElementById("cu_fullname") as HTMLInputElement | null;
                const $d = document.getElementById("cu_dept") as HTMLInputElement | null;
                const $r = document.getElementById("cu_role") as HTMLSelectElement | null;
                const $preview = document.getElementById("cu_preview") as HTMLDivElement | null;

                const normalize = () => {
                    if (!$m || !$f || !$d || !$r) return { matricule: "", fullName: "", department: "", role: "CUTTING" as Role };

                    const matricule = ($m.value || "").trim().toUpperCase();
                    const fullName = ($f.value || "").trim(); // (option) .toUpperCase()
                    const department = ($d.value || "").trim().toUpperCase();
                    const role = ($r.value || "CUTTING") as Role;

                    // auto write back (nice UX)
                    $m.value = matricule;
                    $d.value = department;

                    if ($preview) {
                        const name = fullName || "—";
                        const dep = department || "—";
                        $preview.textContent = `${name} • ${matricule || "—"} • ${role} • ${dep}`;
                    }

                    return { matricule, fullName, department, role };
                };

                const validate = () => {
                    const v = normalize();

                    const okMat = /^[A-Z0-9_-]{2,20}$/.test(v.matricule); // ajuste si tu veux que ça soit uniquement chiffres
                    const okName = v.fullName.length >= 3;
                    const okDept = v.department.length >= 2;

                    const isValid = okMat && okName && okDept;

                    // active/désactive le bouton confirmer
                    // @ts-ignore
                    Swal.getConfirmButton().toggleAttribute("disabled", !isValid);

                    return isValid;
                };

                // init
                // @ts-ignore
                Swal.getConfirmButton().setAttribute("disabled", "true");
                normalize();
                validate();

                // listeners
                [$m, $f, $d, $r].forEach((el) => {
                    el?.addEventListener("input", validate);
                    el?.addEventListener("change", validate);
                });

                // focus
                $m?.focus();
            },
            preConfirm: () => {
                const matricule = (document.getElementById("cu_matricule") as HTMLInputElement | null)?.value?.trim().toUpperCase() || "";
                const fullName = (document.getElementById("cu_fullname") as HTMLInputElement | null)?.value?.trim() || "";
                const department = (document.getElementById("cu_dept") as HTMLInputElement | null)?.value?.trim().toUpperCase() || "";
                const role = ((document.getElementById("cu_role") as HTMLSelectElement | null)?.value || "CUTTING") as Role;

                // validations finales
                if (!matricule || !fullName || !department) {
                    Swal.showValidationMessage("Matricule, nom complet et département sont obligatoires.");
                    return;
                }
                if (!/^[A-Z0-9_-]{2,20}$/.test(matricule)) {
                    Swal.showValidationMessage("Matricule invalide (2-20 caractères : A-Z, 0-9, _ ou -).");
                    return;
                }
                if (fullName.length < 3) {
                    Swal.showValidationMessage("Nom complet invalide (minimum 3 caractères).");
                    return;
                }

                const payload: CreateUserRequest = { matricule, fullName, department, role };
                return payload;
            },
        });

        if (!res.isConfirmed || !res.value) return;

        try {
            Swal.fire({
                title: "Création en cours…",
                allowOutsideClick: false,
                didOpen: () => Swal.showLoading(),
            });

            await createUser(res.value as CreateUserRequest);

            await Swal.fire({
                icon: "success",
                title: "Utilisateur créé",
                html: `
        <div style="text-align:left">
          <div><b>Matricule:</b> ${(res.value as CreateUserRequest).matricule}</div>
          <div><b>Nom:</b> ${(res.value as CreateUserRequest).fullName}</div>
          <div><b>Rôle:</b> ${(res.value as CreateUserRequest).role}</div>
          <div style="margin-top:10px;color:#64748b">
            Mot de passe initial = <b>matricule</b> (changement obligatoire au 1er login).
          </div>
        </div>
      `,
            });

            await loadUsers((res.value as CreateUserRequest).matricule.trim());
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Création impossible",
                text: e?.response?.data?.error || getErrorMessage(e),
            });
        }
    }


    if (usersLoading) return <Loader />;
    if (usersError) return <ErrorState message={usersError} />;

    return (
        <div className="ua-page">
            <PageHeader
                title="Activité des utilisateurs"
                subtitle="Admin : sélectionnez un utilisateur et consultez toutes ses actions de traçabilité (réceptions, consommations...)."
            />

            <div className="ua-grid">
                {/* LEFT: users list */}
                <div className="ua-card">
                    <div className="ua-card-head">
                        <div>
                            <div className="ua-title">Utilisateurs</div>
                            <div className="ua-sub">{users.length} au total</div>
                        </div>

                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            {/* ✅ NEW */}
                            <button className="ua-btn ua-btn-primary" onClick={openCreateUserModal} type="button">
                                + Ajouter
                            </button>

                            <button className="ua-btn ua-btn-ghost" onClick={() => loadUsers()} type="button">
                                Actualiser
                            </button>
                        </div>
                    </div>

                    <div className="ua-divider" />

                    <div className="ua-field">
                        <label>Rechercher</label>
                        <input
                            className="ua-input"
                            value={userSearch}
                            onChange={(e) => setUserSearch(e.target.value)}
                            placeholder="matricule / nom / rôle…"
                        />
                    </div>

                    <div className="ua-users">
                        {filteredUsers.length === 0 ? (
                            <div className="ua-empty">Aucun utilisateur trouvé.</div>
                        ) : (
                            filteredUsers.map((u) => {
                                const active = selected?.id === u.id;
                                const enabled = (u as any).enabled ?? true;

                                return (
                                    <button
                                        key={u.id}
                                        type="button"
                                        className={`ua-user ${active ? "ua-user-active" : ""}`}
                                        onClick={() => selectUser(u)}
                                    >
                                        <div className="ua-user-top">
                                            <div className="ua-user-name">{u.fullName || "—"}</div>
                                            <span className={`ua-pill ${enabled ? "ua-pill-ok" : ""}`}>
                        {enabled ? "ACTIVÉ" : "DÉSACTIVÉ"}
                      </span>
                                        </div>
                                        <div className="ua-user-sub">
                                            {u.matricule} • <b>{u.role}</b>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* RIGHT: logs */}
                <div className="ua-card">
                    <div className="ua-card-head">
                        <div>
                            <div className="ua-title">Activité</div>
                            <div className="ua-sub">
                                Sélectionné : <b>{selected?.fullName || selected?.matricule || "—"}</b>
                            </div>
                        </div>

                        <div className="ua-actions">
                            <button className="ua-btn ua-btn-ghost" onClick={resetFilters} type="button" disabled={logsLoading}>
                                Réinitialiser les filtres
                            </button>
                            <button
                                className="ua-btn ua-btn-primary"
                                onClick={() => selected && loadLogs(selected, page)}
                                type="button"
                                disabled={!selected || logsLoading}
                            >
                                Recharger
                            </button>
                        </div>
                    </div>

                    <div className="ua-divider" />

                    {/* Filters */}
                    <div className="ua-filters">
                        <div className="ua-field">
                            <label>Type d’événement</label>
                            <select className="ua-input" value={eventType} onChange={(e) => setEventType(e.target.value as any)}>
                                <option value="">Tous</option>
                                <option value="RECEPTION">RÉCEPTION</option>
                                <option value="CONSUME_CUTTING">CONSOMMATION (DÉCOUPE)</option>
                            </select>
                        </div>

                        <div className="ua-field">
                            <label>Pièce</label>
                            <input className="ua-input" value={partNumber} onChange={(e) => setPartNumber(e.target.value)} placeholder="PN…" />
                        </div>

                        <div className="ua-field">
                            <label>Lot</label>
                            <input className="ua-input" value={batchSage} onChange={(e) => setBatchSage(e.target.value)} placeholder="BN…" />
                        </div>

                        <div className="ua-field">
                            <label>Série</label>
                            <input className="ua-input" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="SN…" />
                        </div>
                    </div>

                    <div className="ua-divider" />

                    {/* Results */}
                    {logsLoading ? (
                        <Loader />
                    ) : logsError ? (
                        <ErrorState message={logsError} />
                    ) : !logsPage || logsPage.content.length === 0 ? (
                        <div className="ua-empty">Aucune action trouvée pour cet utilisateur.</div>
                    ) : (
                        <>
                            <div className="ua-meta">
                                <span className="ua-badge">● {logsPage.totalElements} action(s)</span>
                                <span className="ua-muted">
                  page {logsPage.number + 1} / {logsPage.totalPages}
                </span>
                            </div>

                            <div className="ua-tableWrap">
                                <table className="ua-table">
                                    <thead>
                                    <tr>
                                        <th className="ua-th">Date</th>
                                        <th className="ua-th">Événement</th>
                                        <th className="ua-th">Projet</th>
                                        <th className="ua-th">Pièce</th>
                                        <th className="ua-th">Lot</th>
                                        <th className="ua-th">Série</th>
                                        <th className="ua-th">Δ Qté</th>
                                        <th className="ua-th">Restant</th>
                                        <th className="ua-th">Note</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {logsPage.content.map((x) => (
                                        <tr key={x.id} className="ua-row">
                                            <td className="ua-td">{new Date(x.createdAt).toLocaleString()}</td>
                                            <td className="ua-td">
                                                <span className="ua-pill ua-pill-soft">{x.eventType}</span>
                                            </td>
                                            <td className="ua-td">{x.project ?? "—"}</td>
                                            <td className="ua-td">{x.partNumber}</td>
                                            <td className="ua-td">{x.batchSage}</td>
                                            <td className="ua-td">{x.serialNumber ?? "—"}</td>
                                            <td className="ua-td">{x.deltaQty}</td>
                                            <td className="ua-td">{x.remainingQty}</td>
                                            <td className="ua-td">{x.note ?? "—"}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            <div className="ua-pager">
                                <button
                                    className="ua-btn"
                                    type="button"
                                    disabled={page <= 0 || logsLoading}
                                    onClick={() => {
                                        const p = Math.max(0, page - 1);
                                        setPage(p);
                                        selected && loadLogs(selected, p);
                                    }}
                                >
                                    ← Précédent
                                </button>

                                <div className="ua-muted">
                                    Page <b>{page + 1}</b> / <b>{logsPage.totalPages}</b>
                                </div>

                                <button
                                    className="ua-btn"
                                    type="button"
                                    disabled={!logsPage || page >= logsPage.totalPages - 1 || logsLoading}
                                    onClick={() => {
                                        const p = page + 1;
                                        setPage(p);
                                        selected && loadLogs(selected, p);
                                    }}
                                >
                                    Suivant →
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
