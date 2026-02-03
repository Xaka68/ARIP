import React from "react";
import AppShell from "./app/AppShell";
import { AuthProvider } from "./contexts/AuthContext";

const App: React.FC = () => {
    return (
        <AuthProvider>
            <AppShell />
        </AuthProvider>
    );
};

export default App;
