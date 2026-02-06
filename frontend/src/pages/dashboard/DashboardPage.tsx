import PageHeader from "../../components/shared/PageHeader";

export default function DashboardPage() {
    return (
        <div>
            <PageHeader
                title="Tableau de bord"
                subtitle="Périmètre actuel : Types de composants, Réceptions, Stock, Traçabilité"
            />

            <div style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
                <ul style={{ margin: 0 }}>
                    <li>✅ Gérer les types de composants</li>
                    <li>✅ Créer des réceptions (LOT / SÉRIE)</li>
                    <li>✅ Consulter le stock</li>
                    <li>✅ Consommer le stock</li>
                    <li>✅ Traçabilité par référence (Part Number)</li>
                </ul>
            </div>
        </div>
    );
}
