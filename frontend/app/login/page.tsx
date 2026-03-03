"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { useRouter } from "next/dist/client/components/navigation";
import { LoginForm } from "@/components/organisms/LoginForm";
import { CreateUserForm } from "@/components/organisms/CreateUserForm";

export default function LoginPage() {
    const router = useRouter();
    const [isCreatingUser, setIsCreatingUser] = useState(false);

    const handleSuccess = (user: { id: string; username: string }) => {
        if (user?.id) {
            sessionStorage.setItem("user", JSON.stringify(user));
            router.push(`/`);
        } else {
            console.error("Login failed: No user ID returned");
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6" style={{ backgroundColor: "var(--background)" }}>
            <div className="w-full max-w-md">
                <div className="bg-white shadow-md rounded-lg p-6 mb-6" style={{border: "1px solid var(--border)"}}>
                    <div className="flex gap-2 mb-6">
                        <Button
                            onClick={() => setIsCreatingUser(false)}
                            variant={!isCreatingUser ? "primary" : "secondary"}
                            className ="flex-1"
                        >
                            Login
                        </Button>
                        <Button
                            onClick={() => setIsCreatingUser(true)}
                            variant={isCreatingUser ? "primary" : "secondary"}
                            className="flex-1"
                        >
                            Create New User
                        </Button>
                    </div>

                    {isCreatingUser ? (
                        <CreateUserForm onSuccess={handleSuccess} />
                    ) : (
                        <LoginForm onSuccess={handleSuccess} />
                    )}
                </div>
            </div>
        </div>
    );
}