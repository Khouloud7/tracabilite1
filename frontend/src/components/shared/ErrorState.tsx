export default function ErrorState({ message }: { message: string }) {
    return (
        <div style={{ padding: 16, border: "1px solid #fecaca", background: "#fef2f2", borderRadius: 10 }}>
            <div style={{ fontWeight: 700, color: "#991b1b" }}>Error</div>
            <div style={{ color: "#7f1d1d" }}>{message}</div>
        </div>
    );
}
