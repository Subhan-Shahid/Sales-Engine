import { useLeads } from '@/contexts/LeadsContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useMemo } from 'react';
import { isSameDay, isSameMonth } from 'date-fns';

/**
 * Computes lead KPIs and progress toward daily & monthly targets.
 */
export const useLeadMetrics = () => {
  const { leads } = useLeads();
  const { settings } = useSettings();

  return useMemo(() => {
    const today = new Date();

    const todayLeads = leads.filter(l => isSameDay(new Date(l.createdDate), today));
    const monthLeads = leads.filter(l => isSameMonth(new Date(l.createdDate), today));

    const statusCount = {
      new: monthLeads.filter(l => l.status === 'new').length,
      contacted: monthLeads.filter(l => l.status === 'contacted').length,
      negotiation: monthLeads.filter(l => l.status === 'negotiation').length,
      closed: monthLeads.filter(l => l.status === 'closed').length,
    };

    const dailyProgress = Math.min((todayLeads.length / settings.dailyLeadTarget) * 100, 100);
    const monthlyProgress = Math.min((monthLeads.length / settings.monthlyLeadTarget) * 100, 100);

    return {
      todayLeads: todayLeads.length,
      monthLeads: monthLeads.length,
      dailyTarget: settings.dailyLeadTarget,
      monthlyTarget: settings.monthlyLeadTarget,
      dailyProgress,
      monthlyProgress,
      statusCount,
    };
  }, [leads, settings]);
};
