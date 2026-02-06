import { useEffect, useState } from "react";
import ConsumeDialog from "../stock/components/ConsumeDialog";
import "./consumption.css";

export default function ConsumptionPage() {
    const [open, setOpen] = useState(true);

    useEffect(() => {
        setOpen(true);
    }, []);

    return (
        <div className="csp-page">
            <div className="csp-header">
                <div>
                    <h1 className="csp-title">Consommation</h1>
                    <p className="csp-subtitle">
                        Scannez ou saisissez : Référence + Numéro de lot + Numéro de série pour consommer un article.
                    </p>
                </div>

                <span className="csp-badge">● COUPE</span>
            </div>

            <div className="csp-card">
                <div className="csp-card-body">
                    <div className="csp-row">
                        <div>
                            <p className="csp-hint">Ouvrir la fenêtre de consommation</p>
                            <p className="csp-muted">
                                Astuce : laissez la fenêtre ouverte pour scanner plusieurs articles rapidement.
                            </p>
                        </div>

                        <div className="csp-actions">
                            <button className="csp-btn csp-btn-ghost" onClick={() => setOpen(true)}>
                                Ouvrir
                            </button>

                            <button className="csp-btn csp-btn-primary" onClick={() => setOpen(true)}>
                                Nouvelle consommation
                            </button>
                        </div>
                    </div>

                    <div className="csp-divider" />

                    <p className="csp-muted" style={{ margin: 0 }}>
                        La consommation crée un mouvement et diminue la quantité restante. En cas de reste, l’étiquette PDF est gérée
                        via l’écran Stock (Magasin).
                    </p>
                </div>
            </div>

            <ConsumeDialog
                open={open}
                onClose={() => setOpen(false)}
                onSaved={() => {
                    // coupe ne voit pas le stock => on garde la fenêtre prête pour le prochain scan
                    setOpen(true);
                }}
            />
        </div>
    );
}
