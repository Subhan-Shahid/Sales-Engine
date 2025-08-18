import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})

// Database Types
export interface Database {
  public: {
    Tables: {
      leads: {
        Row: {
          id: string
          name: string
          email: string
          phone: string
          address: string | null
          status: 'new' | 'contacted' | 'qualified' | 'lost'
          created_at: string
          assigned_to: string | null
        }
      }
      sales: {
        Row: {
          id: string
          lead_id: string
          amount: number
          is_verified: boolean
          created_at: string
          sales_rep_id: string
        }
      }
      commissions: {
        Row: {
          id: string
          sale_id: string
          amount: number
          calculated_at: string
          sales_rep_id: string
        }
      }
    }
  }
}

// Auth Helpers
export const getUser = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export const signIn = async (email: string, password: string) => {
  return await supabase.auth.signInWithPassword({
    email,
    password
  })
}

export const signOut = async () => {
  return await supabase.auth.signOut()
}

// Leads Operations
export const getLeads = async (userId: string) => {
  return await supabase
    .from('leads')
    .select('*')
    .eq('assigned_to', userId)
    .order('created_at', { ascending: false })
}

export const addLead = async (lead: Omit<Database['public']['Tables']['leads']['Row'], 'id' | 'created_at'>) => {
  return await supabase
    .from('leads')
    .insert({
      ...lead,
      created_at: new Date().toISOString()
    })
    .select()
}

export const updateLeadStatus = async (id: string, status: Database['public']['Tables']['leads']['Row']['status']) => {
  return await supabase
    .from('leads')
    .update({ status })
    .eq('id', id)
}

// Sales Operations
export const closeLeadAsSale = async (leadId: string, amount: number, salesRepId: string) => {
  return await supabase
    .from('sales')
    .insert({
      lead_id: leadId,
      amount,
      is_verified: false,
      sales_rep_id: salesRepId
    })
    .select()
}

export const verifySale = async (saleId: string) => {
  const { data: sale } = await supabase
    .from('sales')
    .select('*')
    .eq('id', saleId)
    .single()

  if (!sale) throw new Error('Sale not found')

  // Calculate 10% commission
  const commissionAmount = sale.amount * 0.1

  // Update sale as verified and create commission
  const { error } = await supabase.rpc('verify_sale_and_create_commission', {
    sale_id: saleId,
    commission_amount: commissionAmount
  })

  return { error }
}

// Stored Procedure for commission calculation
export const setupDatabaseFunctions = async () => {
  await supabase.rpc('create_verify_sale_function', {}).then(console.log)
}

// Call this once during app initialization
// await setupDatabaseFunctions()

// Commission Operations
export const getSalesRepCommissions = async (salesRepId: string) => {
  return await supabase
    .from('commissions')
    .select('*, sales(*)')
    .eq('sales_rep_id', salesRepId)
    .order('calculated_at', { ascending: false })
}

// Realtime subscriptions
export const subscribeToLeads = (
  userId: string,
  callback: (payload: any) => void
) => {
  return supabase
    .channel('leads_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'leads',
        filter: `assigned_to=eq.${userId}`
      },
      callback
    )
    .subscribe()
}

// Realtime subscriptions for dashboard
export const subscribeToSalesDashboard = (
  salesRepId: string,
  callback: (payload: any) => void
) => {
  return supabase
    .channel('dashboard_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'commissions',
        filter: `sales_rep_id=eq.${salesRepId}`
      },
      callback
    )
    .subscribe()
}
