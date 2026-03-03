"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/atoms/button";

interface SidebarProps {
    onLogout: () => void;
}

export function Sidebar({ onLogout }: SidebarProps) {
    const router = useRouter();

    const handleCreateReceipt = () => {
        router.push("/receipt/create");
    };

    const handleJoinLobby = () => {
        router.push("/receipt/join");
    };
    
    return (
        <aside className="sidebar">
            <nav className="sidebar-nav">
                <h1>Temu Splitwise</h1>
                <div className="sidebar-buttons">
                    <Button variant="primary" onClick={handleCreateReceipt} className="w-full mb-4">
                        Create Receipt
                    </Button>
                    <Button variant="secondary" onClick={handleJoinLobby} className="w-full mb-4">
                        Join Lobby
                    </Button>
                </div>
            </nav>
            <div className="sidebar-footer">
                <Button variant="danger" onClick={onLogout} className="w-full">
                    Logout
                </Button>
            </div>
        </aside>
    );
}