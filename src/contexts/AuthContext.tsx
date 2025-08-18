import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabaseClient';


interface User {
  id: string;
  name: string;
  email: string;
  password: string; // plain-text for demo purpose only – in production use hashing & backend validation
  role: string;
  status: string;
  joinDate: string;
  photoURL?: string;
  paymentMethod?: string;
  accountNumber?: string;
}

export interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  handleLogout: () => void;
  isAuthenticated: boolean;
  users: User[];
  addUser: (user: User) => void;
  deleteUser: (id: string) => void;
  updateUser: (user: User) => void;
  switchUser: (id: string, password: string) => boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users for demo
const mockUsers: User[] = [
  {
    id: '1',
    name: 'Subhan Admin',
    email: 'subhan@gmail.com',
    role: 'admin',
    status: 'active',
    joinDate: '2024-01-01',
    password: 'subhan',
    photoURL: 'https://example.com/john-admin.jpg'
  },
  {
    id: '2',
    name: 'Sarah Executive',
    email: 'sarah@mindspire.com',
    role: 'sales_executive',
    status: 'active',
    joinDate: '2024-02-01',
    password: 'exec123'
  },
  {
    id: '3',
    name: 'Mike Rep',
    email: 'mike@mindspire.com',
    role: 'sales_representative',
    status: 'active',
    joinDate: '2024-03-01',
    password: 'rep123'
  }
];

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null); // Start unauthenticated

  const [users, setUsers] = useState<User[]>([]);

  // Load users from Supabase employees table
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('employees').select('*');
      if (error) {
        console.error('Failed to fetch employees from Supabase', error);
        return;
      }
      const mapped: User[] = (data || []).map((row: any) => ({
        id: String(row.id),
        name: row.name,
        email: row.email,
        role: row.role,
        status: row.status,
        joinDate: row.join_date,
        photoURL: row.photo_url ?? undefined,
        paymentMethod: row.payment_method ?? undefined,
        accountNumber: row.account_number ?? undefined,
        password: row.password ?? '',
      }));
      setUsers(mapped);
    })();
  }, []);

  // ------------------------------
  useEffect(() => {
    const storedUsersRaw = localStorage.getItem('users');
    let merged: User[] = mockUsers;
    if (storedUsersRaw) {
      try {
        const parsed: User[] = JSON.parse(storedUsersRaw);
        // merge, preferring the canonical mock users (they overwrite duplicates)
        const mockEmails = new Set(mockUsers.map(m => m.email));
        const filteredParsed = parsed.filter(p => !mockEmails.has(p.email));
        merged = [...mockUsers, ...filteredParsed];
      } catch {
        // ignore malformed storage
      }
    }
    setUsers(merged);
  }, []);

  // Removed localStorage sync (Supabase is now source of truth)
  useEffect(() => {
    
  }, [users]);

  const login = async (email: string, password: string) => {
    const localMatch = users.find((u) => u.email === email && u.password === password);
    if (localMatch) {
      setUser(localMatch);
      return;
    }
    throw new Error('Invalid credentials');
  };

  const logout = async () => {
    setUser(null);
  };

  const updateUser = (updated: User) => {
    setUsers(prev => prev.map(u => (u.id === updated.id ? updated : u)));
    setUser(updated);
    // Optional: sync updates to Supabase as well
    (async () => {
      try {
        await supabase
          .from('employees')
          .update({
            name: updated.name,
            email: updated.email,
            role: updated.role,
            status: updated.status,
            join_date: updated.joinDate,
            photo_url: updated.photoURL ?? null,
            payment_method: updated.paymentMethod ?? null,
            account_number: updated.accountNumber ?? null,
          })
          .eq('id', updated.id);
      } catch (e) {
        console.error('Supabase update employee failed', e);
      }
    })();
  };

  const addUser = async (newUser: User) => {
    try {
      // Build insert payload; omit id if not a valid UUID so DB default generates one
      const payload: Record<string, any> = {
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
        join_date: newUser.joinDate,
        photo_url: newUser.photoURL ?? null,
        payment_method: newUser.paymentMethod ?? null,
        account_number: newUser.accountNumber ?? null,
        password: newUser.password ?? null,
      };
      if (newUser.id && /^[0-9a-fA-F-]{36}$/.test(newUser.id)) {
        payload.id = newUser.id;
      }
      const { data, error } = await supabase.from('employees').insert(payload).select().single();
      if (error) throw error;
      // Merge Supabase-generated id back into state
      const userWithId: User = { ...newUser, id: data.id };
      setUsers(prev => [...prev, userWithId]);
    } catch (e) {
      console.error('Supabase insert employee failed', e);
    }
  };

  const deleteUser = (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));
    // Sync delete to Supabase (fire-and-forget)
    (async () => {
      try {
        await supabase.from('employees').delete().eq('id', id);
      } catch (e) {
        console.error('Supabase delete employee failed', e);
      }
    })();
  };

  const isAuthenticated = !!user;

  const handleLogout = () => {
    logout().catch(error => {
      console.error('Logout failed:', error);
    });
  };

  const switchUser = (id: string, password: string) => {
    const found = users.find(u=>u.id===id);
    if(found && (found.password === undefined || found.password === "" || found.password === password)){
      setUser(found);
      return true;
    }
    return false;
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout,
      handleLogout,
      users,
      addUser,
      deleteUser,
      updateUser,
      switchUser,
      isAuthenticated
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};