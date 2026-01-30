import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_KEYS = {
  USER: "@ttc/user",
  CREDENTIALS: "ttc_credentials",
};

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function secureSet(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function secureDelete(key: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userData = await secureGet(STORAGE_KEYS.USER);
      if (userData) {
        setUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error("Error loading user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const storedCredentials = await secureGet(STORAGE_KEYS.CREDENTIALS);
      
      if (storedCredentials) {
        const credentials = JSON.parse(storedCredentials);
        const userCred = credentials[email.toLowerCase()];
        
        if (userCred && userCred.password === password) {
          const userData: User = {
            id: userCred.id,
            email: email.toLowerCase(),
            name: userCred.name,
          };
          
          await secureSet(STORAGE_KEYS.USER, JSON.stringify(userData));
          setUser(userData);
          return { success: true };
        }
      }
      
      return { success: false, error: "Invalid email or password" };
    } catch (error) {
      console.error("Sign in error:", error);
      return { success: false, error: "An error occurred during sign in" };
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string, name: string): Promise<{ success: boolean; error?: string }> => {
    try {
      if (password.length < 6) {
        return { success: false, error: "Password must be at least 6 characters" };
      }

      const storedCredentials = await secureGet(STORAGE_KEYS.CREDENTIALS);
      const credentials = storedCredentials ? JSON.parse(storedCredentials) : {};

      if (credentials[email.toLowerCase()]) {
        return { success: false, error: "An account with this email already exists" };
      }

      const newUser = {
        id: Date.now().toString(),
        email: email.toLowerCase(),
        name,
        password,
      };

      credentials[email.toLowerCase()] = newUser;
      await secureSet(STORAGE_KEYS.CREDENTIALS, JSON.stringify(credentials));

      const userData: User = {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
      };

      await secureSet(STORAGE_KEYS.USER, JSON.stringify(userData));
      setUser(userData);
      
      return { success: true };
    } catch (error) {
      console.error("Sign up error:", error);
      return { success: false, error: "An error occurred during sign up" };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await secureDelete(STORAGE_KEYS.USER);
      setUser(null);
    } catch (error) {
      console.error("Sign out error:", error);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
