import React from "react";

export default function PageHeader(props: { title: string; subtitle?: string; right?: React.ReactNode }) {
    return (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", marginBottom: 16 }}>
            <div>
                <h1 style={{ margin: 0 }}>{props.title}</h1>
                {props.subtitle ? <p style={{ margin: "6px 0 0", color: "#6b7280" }}>{props.subtitle}</p> : null}
            </div>
            {props.right ? <div>{props.right}</div> : null}
        </div>
    );
}
