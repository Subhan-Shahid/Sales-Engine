import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // ISO date string yyyy-mm-dd
  status: AttendanceStatus;
}

interface AttendanceContextType {
  records: AttendanceRecord[];
  addRecord: (rec: Omit<AttendanceRecord, 'id'>) => Promise<void>;
  deleteRecord: (id: string) => Promise<void>;
  getRecordsByEmployee: (employeeId: string) => AttendanceRecord[];
}

const AttendanceContext = createContext<AttendanceContextType>({} as AttendanceContextType);

const STORAGE_KEY = 'attendance_records';

export const AttendanceProvider = ({ children }: { children: ReactNode }) => {
  const [records, setRecords] = useState<AttendanceRecord[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as AttendanceRecord[]) : [];
  });
  const { user } = useAuth();

  // Persist a local cache as a fallback (useful if offline or Supabase errors)
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  // Map DB row to AttendanceRecord
  const mapRow = (row: any): AttendanceRecord => ({
    id: String(row.id),
    employeeId: String(row.employee_id),
    date: row.date, // expect YYYY-MM-DD
    status: row.status as AttendanceStatus,
  });

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setRecords([]);
      return;
    }
    try {
      let query = supabase.from('attendance').select('*').order('date', { ascending: false });
      if (user.role !== 'admin') query = query.eq('employee_id', user.id);
      const { data, error } = await query;
      if (error) {
        console.error('Attendance fetch error:', error.message);
        return;
      }
      setRecords((data || []).map(mapRow));
    } catch (e: any) {
      console.error('Attendance refresh unexpected error:', e?.message || e);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Realtime: listen to inserts/updates/deletes on attendance and refresh
  useEffect(() => {
    const channel = supabase
      .channel('attendance-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => {
        refresh();
      })
      .subscribe();
    return () => {
      try { supabase.removeChannel(channel); } catch {}
    };
  }, [refresh]);

  const addRecord = useCallback(async (rec: Omit<AttendanceRecord, 'id'>) => {
    // Try to update existing by (employee_id, date), else insert
    try {
      // Check existing
      const { data: existing, error: selErr } = await supabase
        .from('attendance')
        .select('id')
        .eq('employee_id', rec.employeeId)
        .eq('date', rec.date)
        .maybeSingle();
      if (selErr && selErr.code !== 'PGRST116') {
        // PGRST116: No rows found for maybeSingle
        console.error('Attendance select error:', selErr.message);
      }
      if (existing?.id) {
        const { error: updErr } = await supabase
          .from('attendance')
          .update({ status: rec.status })
          .eq('id', existing.id);
        if (updErr) {
          console.error('Attendance update error:', updErr.message);
          return;
        }
      } else {
        const payload = {
          employee_id: rec.employeeId,
          date: rec.date,
          status: rec.status,
        };
        const { error: insErr } = await supabase.from('attendance').insert(payload);
        if (insErr) {
          console.error('Attendance insert error:', insErr.message);
          return;
        }
      }
      await refresh();
    } catch (e: any) {
      console.error('Attendance add unexpected error:', e?.message || e);
    }
  }, [refresh]);

  const deleteRecord = useCallback(async (id: string) => {
    try {
      const { error } = await supabase.from('attendance').delete().eq('id', id);
      if (error) {
        console.error('Attendance delete error:', error.message);
        return;
      }
      setRecords(prev => prev.filter(r => r.id !== id));
    } catch (e: any) {
      console.error('Attendance delete unexpected error:', e?.message || e);
    }
  }, []);

  const getRecordsByEmployee = (employeeId: string) => records.filter(r => r.employeeId === employeeId);

  return (
    <AttendanceContext.Provider value={{ records, addRecord, deleteRecord, getRecordsByEmployee }}>
      {children}
    </AttendanceContext.Provider>
  );
};

export const useAttendance = () => {
  const ctx = useContext(AttendanceContext);
  if (!ctx) throw new Error('useAttendance must be used within AttendanceProvider');
  return ctx;
};
