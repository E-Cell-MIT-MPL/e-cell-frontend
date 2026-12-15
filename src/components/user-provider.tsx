"use client";

import type React from "react";
import { useEffect, useMemo, useState } from "react";

import {
  UserProviderContext,
  type UserProviderState,
} from "./user-provider-context";
import { type User } from "@/constants/user";
import { getCurrentUser } from "@/services/user";
import { refreshUser } from "@/services/auth";

type UserProviderProps = {
  children: React.ReactNode;
};

export function UserProvider({ children }: UserProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      } catch {
        // The session uses HttpOnly cookies even when local storage is blocked.
      }
      try {
        const response = await getCurrentUser();
        const payload = response?.payload as { user: User };
        setUser(payload.user || null);
      } catch {
        try {
          const tokenResponse = await refreshUser();
          if (!tokenResponse) {
            setUser(null);
            return;
          }
          const response = await getCurrentUser();
          setUser((response?.payload as { user?: User })?.user ?? null);
        } catch {
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    void fetchCurrentUser();
  }, []);

  const value = useMemo<UserProviderState>(
    () => ({ user, setUser, isLoading }),
    [user, isLoading],
  );

  return <UserProviderContext value={value}>{children}</UserProviderContext>;
}
