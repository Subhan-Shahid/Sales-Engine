import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { KPICard } from '@/components/ui/kpi-card';
import TimeFrameFilter, { TimeFrameFilterValue } from '@/components/ui/timeframe-filter';
import { createDatePredicate } from '@/utils/date';
import { TrendingUp, DollarSign, Eye } from 'lucide-react';
import { useSales } from '@/contexts/SalesContext';
import { useAuth } from '@/contexts/AuthContext';
import { calculateCommission } from '@/utils/commission';

/**
 * PerformancePage
 *
 * Generic performance analytics page for non-admin users (executives / representatives).
 * Will be expanded with target-vs-achieved charts and timeframe filters.
 */
export default function PerformancePage() {
  const { user } = useAuth();
  const { sales, getSalesByEmployee } = useSales();
  const [tfFilter, setTfFilter] = useState<TimeFrameFilterValue>({ timeframe: 'daily' });

  // Determine relevant sales (admin sees all)
  const relevantSales = user?.role === 'admin' ? sales : getSalesByEmployee(user.id);

  // timeframe filtering
  const datePred = createDatePredicate(
    tfFilter.timeframe,
    tfFilter.customStart ? new Date(tfFilter.customStart) : undefined,
    tfFilter.customEnd ? new Date(tfFilter.customEnd) : undefined
  );
  const filteredSales = relevantSales.filter((s) => datePred(new Date(s.createdAt)));

  // For commission, align with payroll rules: only verified/delivered sales
  const commissionEligible = filteredSales.filter((s) => s.status === 'verified' || s.status === 'delivered');
  const commissionTotal = commissionEligible.reduce((sum, s) => {
    const { commission, isValid } = calculateCommission({
      projectAmount: Number(s.totalCost || 0),
      advanceAmount: Number((s as any).advanceAmount ?? 0),
    });
    return isValid ? sum + commission : sum;
  }, 0);

  const currentYear = new Date().getFullYear();
  const ytdSales = filteredSales.filter((s) => new Date(s.createdAt).getFullYear() === currentYear);
  const totalSales = ytdSales.length;
  const revenue = ytdSales.reduce((acc, s) => acc + Number(s.totalCost || 0), 0);
  const avgDeal = totalSales ? revenue / totalSales : 0;

  const kpis = [
    {
      title: 'Total Sales (YTD)',
      value: totalSales,
      changeType: 'neutral' as const,
      icon: <TrendingUp className="h-4 w-4" />,
    },
    {
      title: 'Revenue (YTD)',
      value: `PKR ${revenue.toLocaleString()}`,
      changeType: 'neutral' as const,
      icon: <DollarSign className="h-4 w-4" />,
    },
    {
      title: 'Commission (Payroll Rules)',
      value: `PKR ${commissionTotal.toLocaleString()}`,
      changeType: 'neutral' as const,
      icon: <DollarSign className="h-4 w-4" />,
    },
    {
      title: 'Avg. Deal Size',
      value: `PKR ${avgDeal.toLocaleString()}`,
      changeType: 'neutral' as const,
      icon: <Eye className="h-4 w-4" />,
    },
  ];
  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-foreground">Performance Analytics</h1>
        <TimeFrameFilter value={tfFilter} onChange={setTfFilter} />
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <KPICard key={kpi.title} {...kpi} />
        ))}
      </div>

      {/* Placeholder for further visualisations */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Charts and tables coming soon.</p>
        </CardContent>
      </Card>
    </div>
  );
}
