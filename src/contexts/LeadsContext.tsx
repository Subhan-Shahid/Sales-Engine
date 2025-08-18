import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Lead } from '@/types';

interface LeadsContextType {
  leads: Lead[];
  addLead: (lead: Omit<Lead, 'id' | 'createdDate'>) => void;
  updateLead: (id: string, updates: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  getLeadsByStatus: (status: Lead['status']) => Lead[];
  getLeadsByEmployee: (employeeId: string) => Lead[];
}

const LeadsContext = createContext<LeadsContextType | undefined>(undefined);
// Supabase table name
const TABLE = 'leads';

export const LeadsProvider = ({ children }: { children: ReactNode }) => {
  const [leads, setLeads] = useState<Lead[]>([]);

  // Fetch leads from Supabase on mount
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from(TABLE).select('*');
      if (error) {
        console.error('Fetch leads failed', error);
        return;
      }
      const mapped = data.map((d: any) => ({
        id: d.id,
        clientName: d.client_name,
        projectName: d.project_name,
        estimatedValue: Number(d.estimated_value),
        status: d.status,
        followUpDate: d.follow_up_date,
        employeeId: d.employee_id,
        createdDate: d.created_date,
      })) as Lead[];
      setLeads(mapped);
    })();
  }, []);

  const addLead = (leadData: Omit<Lead, 'id' | 'createdDate'>) => {
    const empId = (
      leadData.employeeId && /^[0-9a-fA-F-]{36}$/.test(leadData.employeeId)
    ) ? leadData.employeeId : (crypto.randomUUID ? crypto.randomUUID() : '00000000-0000-0000-0000-000000000001');

    const dbObj: any = {
      client_name: leadData.clientName,
      project_name: leadData.projectName,
      estimated_value: leadData.estimatedValue,
      status: leadData.status,
      follow_up_date: leadData.followUpDate,
      latest_info: leadData.latestInfo,
      phone: leadData.phone,
      address: leadData.address,
      employee_id: empId,
      created_date: new Date().toISOString()
    };
    (async () => {
      const { data, error } = await supabase
        .from(TABLE)
        .insert([dbObj])
        .select()
        .single();
      if (error) {
        console.error('Add lead failed', error);
        return;
      }
      // map columns to camelCase expected by UI
      const inserted: Lead = {
        ...data,
        id: data.id,
        clientName: data.client_name,
        projectName: data.project_name,
        estimatedValue: Number(data.estimated_value),
        status: data.status,
        followUpDate: data.follow_up_date,
        employeeId: data.employee_id,
        createdDate: data.created_date,
      } as unknown as Lead;
      setLeads(prev => [...prev, inserted]);
    })();
  };

  const updateLead = (id: string, updates: Partial<Lead>) => {
    (async () => {
      const dbUpdates: any = {};
      if (updates.clientName) dbUpdates.client_name = updates.clientName;
      if (updates.projectName) dbUpdates.project_name = updates.projectName;
      if (updates.estimatedValue !== undefined) dbUpdates.estimated_value = updates.estimatedValue;
      if (updates.status) dbUpdates.status = updates.status;
      if (updates.followUpDate) dbUpdates.follow_up_date = updates.followUpDate;
      if (updates.latestInfo) dbUpdates.latest_info = updates.latestInfo;
      if (updates.phone) dbUpdates.phone = updates.phone;
      if (updates.address) dbUpdates.address = updates.address;
      if (updates.estimatedValue !== undefined) dbUpdates.estimated_value = updates.estimatedValue;
      if (updates.clientName) dbUpdates.client_name = updates.clientName;
      if (updates.projectName) dbUpdates.project_name = updates.projectName;
      if (updates.followUpDate) dbUpdates.follow_up_date = updates.followUpDate;
      const { error } = await supabase.from(TABLE).update(dbUpdates).eq('id', id);
      if (error) {
        console.error('Update lead failed', error);
        return;
      }
      setLeads(prev => prev.map(lead => lead.id === id ? { ...lead, ...updates } : lead));
    })();
  };

  const deleteLead = (id: string) => {
    (async () => {
      const { error } = await supabase.from(TABLE).delete().eq('id', id);
      if (error) {
        console.error('Delete lead failed', error);
        return;
      }
      setLeads(prev => prev.filter(lead => lead.id !== id));
    })();
  };

  const getLeadsByStatus = (status: Lead['status']) => {
    return leads.filter(lead => lead.status === status);
  };

  const getLeadsByEmployee = (employeeId: string) => {
    return leads.filter(lead => lead.employeeId === employeeId);
  };

  return (
    <LeadsContext.Provider value={{
      leads,
      addLead,
      updateLead,
      deleteLead,
      getLeadsByStatus,
      getLeadsByEmployee
    }}>
      {children}
    </LeadsContext.Provider>
  );
};

export const useLeads = () => {
  const context = useContext(LeadsContext);
  if (context === undefined) {
    throw new Error('useLeads must be used within a LeadsProvider');
  }
  return context;
};