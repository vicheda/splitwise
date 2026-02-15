"use client"

import { Label } from "../atoms/label";

type User = {
    userId: string;
    name: string;
}

type UserChecklistProps = {
    users: User[];
    selectedUsers: string[];
    onToggle: (userId: string) => void; 
}

export default function UserChecklist({
    users,
    selectedUsers, 
    onToggle
}: UserChecklistProps) {
    // sanity check 
    if (users.length === 0) return <p>No users available.</p>

    return (
        <div>
            {/* outputs checklist of users  */}
            {users.map((user) => {
                const inputId = `user-${user.userId}`;
                return (
                    <div key={user.userId}>
                        <input
                            id={inputId}
                            type="checkbox"
                            checked={selectedUsers.includes(user.userId)}
                            onChange={() => onToggle(user.userId)}
                        >
                        </input>

                        {/* label with user's name */}
                        <Label htmlFor={inputId}>
                            {user.name}
                        </Label>
                    </div>
                );
            }
            )}
        </div>
    )
}