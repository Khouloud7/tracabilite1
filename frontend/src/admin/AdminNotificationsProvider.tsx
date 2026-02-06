import React, { useEffect, useRef } from "react";
import Swal from "sweetalert2";
import { connectAdminIssueTopic, type ConsumptionIssueAlert } from "../lib/ws/adminIssues.ws";
import { useAuth } from "../auth/AuthContext"; // adapte si ton projet diffère

const toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3200,
    timerProgressBar: true,
});

export default function AdminNotificationsProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth(); // doit contenir role
    const lastIdRef = useRef<number | null>(null);

    // ✅ audio
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        audioRef.current = new Audio("/sounds/alert.mp3"); // ✅ fichier dans /public/sounds/alert.mp3
        audioRef.current.preload = "auto";
    }, []);

    useEffect(() => {
        // ✅ فقط ADMIN
        if (!user || user.role !== "ADMIN") return;

        const disconnect = connectAdminIssueTopic(async (a: ConsumptionIssueAlert) => {
            // anti-dup simple (reconnect)
            if (lastIdRef.current === a.id) return;
            lastIdRef.current = a.id;

            // ✅ toast visible même si admin sur une autre page
            toast.fire({
                icon: "warning",
                title: "Nouveau signalement de consommation",
                text: `${a.reporterFullName} — ${a.partNumber}/${a.batchSage}/${a.serialNumber} (qty: ${a.attemptedQty})`,
            });

            // ✅ son
            try {
                const audio = audioRef.current;
                if (audio) {
                    audio.currentTime = 0;
                    await audio.play();
                }
            } catch {
                // autoplay peut être bloqué tant que l'utilisateur n’a pas cliqué une fois dans la page
                // on ignore silencieusement
            }
        });

        return () => {
            disconnect?.();
        };
    }, [user]);

    return <>{children}</>;
}
