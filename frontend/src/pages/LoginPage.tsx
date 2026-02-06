import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "../auth/login-page.css";
import logo from "/logo.webp";

import { useAuth } from "../auth/AuthContext";
import { getDefaultRoute, type Role } from "../config/access";

export default function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [matricule, setMatricule] = useState("");
    const [password, setPassword] = useState("");
    const [showPwd, setShowPwd] = useState(false);
    const [loading, setLoading] = useState(false);

    const canSubmit = useMemo(() => {
        return matricule.trim().length > 0 && password.trim().length > 0 && !loading;
    }, [matricule, password, loading]);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!canSubmit) return;

        setLoading(true);
        try {
            const role = (await login(matricule.trim(), password.trim())) as Role;

            await Swal.fire({
                icon: "success",
                title: "Connexion réussie",
                text: "Bienvenue 👋",
                confirmButtonText: "Continuer",
                confirmButtonColor: "#6b7a12",
            });

            navigate(getDefaultRoute(role), { replace: true });
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-root">
            <header className="login-header">
                <div className="login-brand">
                    <img className="login-logo" src={logo} alt="SAGE Automotive Interiors" />
                </div>
            </header>

            <main className="login-main">
                <section className="login-card" aria-label="Formulaire de connexion">
                    <h1 className="login-title">Se connecter</h1>
                    <p className="login-subtitle">Entrez votre matricule et mot de passe pour continuer</p>

                    <form className="login-form" onSubmit={onSubmit}>
                        <label className="field">
                            <span className="label">Matricule</span>
                            <input
                                value={matricule}
                                onChange={(e) => setMatricule(e.target.value)}
                                placeholder="Ex : 1560"
                                autoComplete="username"
                                inputMode="numeric"
                                disabled={loading}
                            />
                        </label>

                        <label className="field">
                            <span className="label">Mot de passe</span>
                            <div className="password-wrap">
                                <input
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Votre mot de passe"
                                    type={showPwd ? "text" : "password"}
                                    autoComplete="current-password"
                                    disabled={loading}
                                />
                                <button
                                    type="button"
                                    className="pwd-toggle"
                                    onClick={() => setShowPwd((s) => !s)}
                                    aria-label={showPwd ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                                    disabled={loading}
                                >
                                    {showPwd ? "Masquer" : "Afficher"}
                                </button>
                            </div>
                        </label>

                        <button className="login-btn" type="submit" disabled={!canSubmit}>
                            {loading ? "Connexion..." : "Connexion"}
                        </button>

                        <div className="login-hint">
                            <span>Astuce :</span> Le mot de passe initial est votre matricule (vous pourrez le changer après).
                        </div>
                    </form>
                </section>
            </main>
        </div>
    );
}
