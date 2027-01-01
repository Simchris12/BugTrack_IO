import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { authApi } from '../api/auth';
import {
    getStoredSession,
    SESSION_STORAGE_KEY,
    UNAUTHORIZED_EVENT,
} from '../api/http';
import type { StoredSession } from '../api/http';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/api';

interface AuthContextValue {
    user: StoredSession | null;
    isAuthenticated: boolean;
    login: (payload: LoginRequest) => Promise<void>;
    register: (payload: RegisterRequest) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function saveSession(response: AuthResponse): StoredSession {
    const session: StoredSession = {
        token: response.token,
        expiresAt: Date.now() + response.expiresInMs,
        userId: response.userId,
        name: response.name,
        email: response.email,
        role: response.role,
    };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<StoredSession | null>(() => getStoredSession());

    useEffect(() => {
        const handleUnauthorized = () => {
            setUser(null);
        };

        window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
        return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    }, []);

    const login = async (payload: LoginRequest) => {
        const response = await authApi.login(payload);
        setUser(saveSession(response));
    };

    const register = async (payload: RegisterRequest) => {
        const response = await authApi.register(payload);
        setUser(saveSession(response));
    };

    const logout = () => {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: user !== null,
                login,
                register,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}