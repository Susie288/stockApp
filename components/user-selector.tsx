"use client";

import { User } from "lucide-react";

interface UserSelectorProps {
  currentUserId: string;
  onUserChange: (userId: string) => void;
}

const DEMO_USERS = [
  { id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890", name: "Alex Demo" },
  { id: "b2c3d4e5-f6a7-8901-bcde-f12345678901", name: "Jordan Demo" },
];

export function UserSelector({ currentUserId, onUserChange }: UserSelectorProps) {
  return (
    <div className="flex items-center gap-3">
      <User className="h-4 w-4 text-muted-foreground" />
      <span className="text-xs uppercase tracking-wider text-muted-foreground">
        Buying as:
      </span>
      <div className="flex gap-1.5">
        {DEMO_USERS.map((user) => (
          <button
            key={user.id}
            onClick={() => onUserChange(user.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              currentUserId === user.id
                ? "bg-foreground text-background"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            {user.name}
          </button>
        ))}
      </div>
    </div>
  );
}
