import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { AuthUser, LoginResponse, StudentRegistration } from "../types";
import { api, setAuthToken, getAuthToken } from "../services/api";

interface AuthContextType {
    user: AuthUser | null;
    isAuthenticated: boolean;
    login: (identifier: string, password: string) => Promise<void>;
    registerStudent: (data: Omit<StudentRegistration, "role">) => Promise<void>;
    logout: () => void;
    hasRole: (role: AuthUser["role"]) => boolean;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }
    return context;
};

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Restore session on mount
    useEffect(() => {
        const restoreSession = () => {
            const token = getAuthToken();
            const storedUser = localStorage.getItem("auth_user");

            if (token && storedUser) {
                try {
                    const parsedUser = JSON.parse(storedUser);
                    setUser(parsedUser);
                } catch (error) {
                    // Invalid stored data, clear it
                    localStorage.removeItem("auth_user");
                    setAuthToken(null);
                }
            }
            setIsLoading(false);
        };

        restoreSession();
    }, []);

    const login = async (identifier: string, password: string) => {
        try {
            const response: LoginResponse = await api.login(identifier, password);

            // Store token and user
            setAuthToken(response.access_token);
            setUser(response.user);
            localStorage.setItem("auth_user", JSON.stringify(response.user));
        } catch (error) {
            throw error; // Re-throw to let caller handle the error
        }
    };

    const registerStudent = async (data: Omit<StudentRegistration, "role">) => {
        try {
            const response: LoginResponse = await api.registerStudent({
                ...data,
                role: "student",
            });

            // Store token and user (registration auto-logs in)
            setAuthToken(response.access_token);
            setUser(response.user);
            localStorage.setItem("auth_user", JSON.stringify(response.user));
        } catch (error) {
            throw error;
        }
    };

    const logout = () => {
        setAuthToken(null);
        setUser(null);
        localStorage.removeItem("auth_user");
    };

    const hasRole = (role: AuthUser["role"]): boolean => {
        return user?.role === role;
    };

    const value: AuthContextType = {
        user,
        isAuthenticated: !!user,
        login,
        registerStudent,
        logout,
        hasRole,
        isLoading,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
