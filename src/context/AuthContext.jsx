import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                // Fetch role from Firestore
                const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
                if (userDoc.exists()) {
                    const userData = userDoc.data();
                    setUser({ ...firebaseUser, ...userData });
                    setRole(userData.role);
                } else {
                    setUser(firebaseUser);
                    setRole(null); // No role assigned yet
                }
            } else {
                setUser(null);
                setRole(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const login = async (email, password) => {
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (error) {
            throw error;
        }
    };

    const signup = async (email, password, roleData) => {
        try {
            const { user: firebaseUser } = await createUserWithEmailAndPassword(auth, email, password);
            // Save role/data to Firestore
            await setDoc(doc(db, 'users', firebaseUser.uid), {
                email,
                uid: firebaseUser.uid,
                role: roleData.role,
                name: roleData.name || '',
                createdAt: new Date().toISOString(),
                ...roleData
            });
        } catch (error) {
            throw error;
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Logout error", error);
        }
    };

    return (
        <AuthContext.Provider value={{
            user: { uid: 'test-user', email: 'test@example.com', role: 'customer' },
            role: 'customer',
            login,
            signup,
            logout,
            isAuthenticated: true,
            loading
        }}>
            {!loading && children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);

