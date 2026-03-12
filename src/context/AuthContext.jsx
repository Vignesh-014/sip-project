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
            try {
                if (firebaseUser) {
                    // Fetch role from Firestore
                    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
                    if (userDoc.exists()) {
                        const userData = userDoc.data();
                        setUser({ ...firebaseUser, ...userData });
                        setRole(userData.role);
                    } else {
                        // User exists in Auth but not in Firestore 'users' collection
                        setUser(firebaseUser);
                        setRole(null);
                    }
                } else {
                    setUser(null);
                    setRole(null);
                }
            } catch (error) {
                console.error("Auth state change error:", error);
                // Even on error, we must stop loading so the app can render
                setUser(firebaseUser || null);
                setRole(null);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    const login = async (email, password, targetRole) => {
        try {
            const { user: firebaseUser } = await signInWithEmailAndPassword(auth, email, password);
            // If the user explicitly chose a role (e.g. Customer or Vendor), update it in Firestore.
            if (targetRole) {
                await setDoc(doc(db, 'users', firebaseUser.uid), {
                    role: targetRole,
                    email: firebaseUser.email,
                    uid: firebaseUser.uid,
                }, { merge: true });
                setRole(targetRole);
            }
        } catch (error) {
            throw error;
        }
    };

    const signup = async (email, password, roleData) => {
        try {
            const { user: firebaseUser } = await createUserWithEmailAndPassword(auth, email, password);
            const fullProfile = {
                email,
                uid: firebaseUser.uid,
                role: roleData.role,
                name: roleData.name || '',
                createdAt: new Date().toISOString(),
                ...roleData
            };
            // Save role/data to Firestore
            await setDoc(doc(db, 'users', firebaseUser.uid), fullProfile);
            setRole(roleData.role);
            setUser({ ...firebaseUser, ...fullProfile });
        } catch (error) {
            throw error;
        }
    };

    const switchRole = async (newRole) => {
        if (!user) return;
        try {
            await setDoc(doc(db, 'users', user.uid), { role: newRole }, { merge: true });
            setRole(newRole);
        } catch (error) {
            console.error("Switch role error:", error);
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
            setUser(null);
            setRole(null);
        } catch (error) {
            console.error("Logout error", error);
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            role,
            login,
            signup,
            logout,
            switchRole,
            isAuthenticated: !!user,
            loading
        }}>
            {!loading && children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);

