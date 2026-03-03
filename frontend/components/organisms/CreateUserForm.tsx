"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { Button } from "@/components/atoms/button";
import { FormField } from "@/components/molecules/form-field";
import { CREATE_USER } from "@/graphql/mutations/user";


interface CreateUserFormProps {
    onSuccess: (user: { id: string; username: string }) => void;
}

export function CreateUserForm({ onSuccess }: CreateUserFormProps) {
    const [name, setName] = useState("");
    const [username, setUsername] = useState("");
    const [error, setError] = useState("");

    const [createUser, { loading }] = useMutation(CREATE_USER, {
        onCompleted: (data) => {
            if (data?.createUser) {
                const normalizedUser = {
                    id: data.createUser.userId,
                    username: data.createUser.username,
                };
                onSuccess(normalizedUser);
            }
        },
        onError: (err) => {
            setError(err.message || "Failed to create user. Please try again.");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!name.trim() || !username.trim()) {
            setError("All fields are required.");
            return;
        }

        createUser({ variables: { name: name.trim(), username: username.trim() } });
    };

    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-bold mb-4">Create User</h1>
            </div>

        <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
                label="Name"
                value={name}
                onChange={(val) => setName(val)}
                placeholder="Enter your name"
                id="name"
                required
            />
            <FormField
                label="Username"
                value={username}
                onChange={(val) => setUsername(val)}
                placeholder="Choose a username"
                id="username"
                required
            />

            {error && (
                <p style={{ color: "red", fontSize: "14px" }}>{error}</p>
            )}

            <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Creating..." : "Create Account"}
            </Button>
        </form>
        </div>
    );
}