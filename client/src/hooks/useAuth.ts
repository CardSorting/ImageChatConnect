import { useUser } from "@stackframe/stack";

export function useAuth() {
  const user = useUser();

  return {
    user,
    isLoading: false, // Stack handles loading internally
    isAuthenticated: !!user,
  };
}