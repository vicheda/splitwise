"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { useRouter } from "next/dist/client/components/navigation";
import { LoginForm } from "@/components/organisms/LoginForm";
import { CreateUserForm } from "@/components/organisms/CreateUserForm";

export default function LoginPage() {
    const router = useRouter();
    const [isCreatingUser, setIsCreatingUser] = useState(false);

    const handleSuccess = (user) => {
        if (user?.id) {
            sessionStorage.setItem("user", JSON.stringify(user));
            router.push(`/`);
        } else {
            console.error("Login failed: No user ID returned");
        }
    };

    return (
        <div>
            <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
                <Button
                    onClick={() => setIsCreatingUser(false)}
                    variant={!isCreatingUser ? "default" : "outline"}
                >
                    Login
                </Button>
                <Button
                    onClick={() => setIsCreatingUser(true)}
                    variant={isCreatingUser ? "default" : "outline"}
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
    );
}