"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { FormField } from "@/components/molecules/form-field";
import { Input } from "@/components/atoms/input";
import { Label } from "@/components/atoms/label";
import { useRouter } from "next/dist/client/components/navigation";
import { LoginForm } from "@/components/organisms/LoginForm";
import { GET_RECEIPTS_BY_USER } from "@/graphql/queries/receipt";

export default function LoginPage() {
    const router = useRouter();
    const [username, setUsername] = useState("");

    return (
        <div>
            <LoginForm onSuccess={(user) => {
                if (user?.id) {
                        sessionStorage.setItem("user", JSON.stringify(user));
                        router.push(`/`);
                    } else {
                        console.error("Login failed: No user ID returned");
                    }
                }}/>
        </div>
    );    
}