import { createContext, useState, useContext, useEffect, useCallback, ReactNode } from 'react';
import { Sale } from '@/types/sale';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

// Supabase table name
const TABLE = 'sales';

interface SalesContextType {
  sales: Sale[];
  addSale: (sale: Omit<Sale, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  updateSaleStatus: (saleId: string, status: 'verified' | 'rejected' | 'delivered') => Promise<void>;
  updateSale: (saleId: string, updates: Partial<Sale>) => Promise<void>;
  deleteSale: (saleId: string) => Promise<void>;
  refreshSales: () => Promise<void>;
  getSalesByEmployee: (employeeId: string) => Sale[];
  getPendingSales: () => Sale[];
  fetchSalesByEmployee: (employeeId: string) => Sale[];
}

const SalesContext = createContext<SalesContextType | undefined>(undefined);

export const SalesProvider = ({ children }: { children: React.ReactNode }) => {
  const [sales, setSales] = useState<Sale[]>([]);
  const { user, users } = useAuth();

  // Map Supabase row -> app Sale
  const mapRowToSale = (row: any): Sale => ({
    id: String(row.id),
    leadId: String(row.lead_id ?? ''),
    clientName: row.client_name ?? '',
    projectName: row.project_name ?? '',
    totalCost: Number(row.amount ?? row.total_cost ?? 0),
    advanceAmount: Number(row.advance_amount ?? 0),
    // Prefer a delivery-specific timestamp if present; otherwise fall back to created_at
    deliveryDate: row.delivery_date
      ? new Date(row.delivery_date).toISOString()
      : row.created_at
      ? new Date(row.created_at).toISOString()
      : new Date().toISOString(),
    projectScope: row.project_scope ?? '',
    // Normalize status: prefer explicit status; else infer from is_verified
    status: (row.status
      ? row.status
      : (row.is_verified ? 'verified' : 'pending_review')),
    employeeId: String(row.sales_rep_id ?? ''),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    expectedCompletionDate: row.expected_completion_date ?? undefined,
    projectTeamIds: row.project_team_ids ?? undefined,
    tasks: row.tasks ?? undefined,
    cost: row.cost ?? undefined,
    expenses: row.expenses ?? undefined,
    expectedProfit: row.expected_profit ?? undefined,
    commission: row.commission ?? undefined,
  });

  // Map app Sale (or partial) -> Supabase row
  const isUUID = (v: any): v is string => typeof v === 'string' && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(v);

  const mapSaleToRow = (sale: Partial<Sale>) => {
    const row: Record<string, any> = {
      id: sale.id,
      amount: sale.totalCost,
      advance_amount: sale.advanceAmount,
      is_verified: sale.status === 'verified',
    } as Record<string, any>;

    // Persist foreign keys regardless of UUID format; DB will validate if needed
    if (sale.leadId) row.lead_id = sale.leadId;
    if (sale.employeeId) row.sales_rep_id = sale.employeeId;

    Object.keys(row).forEach((k) => {
      if (row[k] === undefined || row[k] === null) delete row[k];
    });
    return row;
  };


  const refreshSales = useCallback(async () => {
    try {
      // If user is not ready yet, avoid fetching to prevent RLS empty results
      if (!user) {
        setSales([]);
        return;
      }
      let query = supabase.from(TABLE).select('*').order('created_at', { ascending: false });
      // Executives (sales_executive) and admins see company-wide sales; others see their own
      if (user.role !== 'admin' && user.role !== 'sales_executive') {
        query = query.eq('sales_rep_id', user.id);
      }
      const { data, error } = await query;
      if (error) {
        console.error('Failed to fetch sales from Supabase:', error.message);
        setSales([]);
        return;
      }
      const mapped = (data || []).map(mapRowToSale).map((s) => {
        const match = users?.find(u => String(u.id) === String(s.employeeId));
        return match ? { ...s, employeeName: match.name } as Sale : s;
      });
      setSales(mapped);
    } catch (e: any) {
      console.error('Sales fetch error:', e?.message || e);
      setSales([]);
    }
  }, [user, users]);

  // Load/refetch when auth user changes (handles login/logout and RLS)
  useEffect(() => {
    refreshSales();
  }, [user, refreshSales]);

  const addSale = useCallback(async (sale: Omit<Sale, 'id' | 'createdAt' | 'status'>) => {
    // Ensure we have an authenticated user to satisfy FK constraint on sales.sales_rep_id
    if (!user?.id) {
      console.error('Supabase addSale error: no authenticated user; cannot set sales_rep_id');
      return;
    }
    const newSale: Sale = {
      ...sale,
      // Always use the current auth user's id to satisfy FK sales.sales_rep_id -> auth.users(id)
      employeeId: user.id,
      id: crypto.randomUUID(),
      status: 'pending_review',
      createdAt: new Date().toISOString(),
    };
    const row = mapSaleToRow(newSale);
    const { error } = await supabase.from(TABLE).insert(row);
    if (error) {
      console.error('Supabase addSale error:', error.message);
      return;
    }
    setSales(prev => [newSale, ...prev]);
  }, [user]);

  // Create commission for a sale using authenticated API call
  const createCommission = useCallback(async (saleId: string): Promise<{ success: boolean }> => {
    try {
      // Load the sale to compute commission and get sales_rep_id
      const { data: saleRow, error: fetchErr } = await supabase
        .from(TABLE)
        .select('id, amount, sales_rep_id, created_at')
        .eq('id', saleId)
        .single();
      if (fetchErr || !saleRow) {
        console.error(`Commission creation failed: sale not found ${saleId}:`, fetchErr?.message);
        return { success: false };
      }
      const commissionAmount = Number(saleRow.amount || 0) * 0.1;
      const insertPayload = {
        sale_id: saleRow.id,
        amount: commissionAmount,
        sales_rep_id: saleRow.sales_rep_id,
        calculated_at: new Date().toISOString(),
      } as Record<string, any>;
      const { error: insertErr } = await supabase.from('commissions').insert(insertPayload);
      if (insertErr) {
        console.error(`Commission insert failed for sale ${saleId}:`, insertErr.message);
        return { success: false };
      }
      return { success: true };
    } catch (e: any) {
      console.error(`Commission creation unexpected error for sale ${saleId}:`, e?.message || e);
      return { success: false };
    }
  }, []);

  const updateSaleStatus = useCallback(async (saleId: string, status: 'verified' | 'rejected' | 'delivered') => {
    // Only admins can mark a sale as delivered
    if (status === 'delivered' && user?.role !== 'admin') {
      console.error('Supabase updateSaleStatus blocked: only admin can set delivered');
      return;
    }
    const { error } = await supabase.from(TABLE).update({ status }).eq('id', saleId);
    if (error) {
      console.error('Supabase updateSaleStatus error:', error.message);
    }
    // Attempt commission creation after successful status update. Do not block the main flow.
    if (!error && (status === 'verified' || status === 'delivered')) {
      const result = await createCommission(saleId);
      if (result?.success) {
        console.log(`Commission created for sale ${saleId}`);
      } // Detailed failures are logged inside createCommission
    }
    setSales(prev => prev.map(sale => {
      if (sale.id !== saleId) return sale;
      const patch: any = { status };
      if (status === 'delivered') {
        // set local deliveryDate for period-based metrics (no DB write required)
        patch.deliveryDate = sale.deliveryDate || new Date().toISOString();
        // ensure employeeId present so Employee Breakdown reflects correctly
        if (user) {
          patch.employeeId = sale.employeeId || user.id;
          patch.employeeName = sale.employeeName || user.name;
        }
      }
      return { ...sale, ...patch };
    }));
  }, [user, createCommission]);

  const getSalesByEmployee = useCallback((employeeId: string) => {
    return sales.filter(sale => sale.employeeId === employeeId);
  }, [sales]);

  const updateSale = useCallback(async (saleId: string, updates: Partial<Sale>) => {
    const row = mapSaleToRow(updates);
    const { error } = await supabase.from(TABLE).update(row).eq('id', saleId);
    if (error) {
      console.error('Supabase updateSale error:', error.message);
    }
    setSales(prev=>prev.map(s=>s.id===saleId?{...s,...updates}:s));
  },[]);

  const deleteSale = useCallback(async (saleId: string) => {
    const { error } = await supabase.from(TABLE).delete().eq('id', saleId);
    if (error) {
      console.error('Supabase deleteSale error:', error.message);
    }
    setSales(prev => prev.filter(sale => sale.id !== saleId));
  }, []);

  const getPendingSales = useCallback(() => {
    return sales.filter(sale => sale.status === 'pending_review');
  }, [sales]);

  const fetchSalesByEmployee = useCallback((employeeId: string) => {
    const employeeSales = sales.filter(sale => sale.employeeId === employeeId);
    return employeeSales;
  }, [sales]);

  return (
    <SalesContext.Provider value={{ 
      sales, 
      addSale, 
      updateSaleStatus,
      updateSale,
      deleteSale,
      refreshSales,
      getSalesByEmployee,
      getPendingSales,
      fetchSalesByEmployee,
    }}>
      {children}
    </SalesContext.Provider>
  );
};

export const useSales = () => {
  const context = useContext(SalesContext);
  if (context === undefined) {
    throw new Error('useSales must be used within a SalesProvider');
  }
  return context;
};
