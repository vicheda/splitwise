"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/atoms/button";

interface SidebarProps {
    onLogout: () => void;
    username: string;
}

export function Sidebar({ onLogout, username }: SidebarProps) {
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
                <div className="flex items-center gap-2 text-sm text-gray-600 my-4">
                    <div className="w-7 h-7 rounded-full bg-[#5c4033] text-white flex items-center justify-center font-semibold text-xs">
                        {username.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-base font-semibold">{username}</span>
                </div>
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