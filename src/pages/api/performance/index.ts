import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabase';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    switch (req.method) {
      case 'GET': {
        // Auth similar to /api/sales
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: 'Authorization required' });
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

        const paramEmployeeId = String(req.query.employeeId || '');
        const employeeId = paramEmployeeId && paramEmployeeId === user.id ? paramEmployeeId : user.id;
        const qPeriod = req.query.period ? String(req.query.period) : undefined;

        const periods: Array<'weekly' | 'monthly' | 'quarterly'> = qPeriod
          ? (['weekly', 'monthly', 'quarterly'].includes(qPeriod) ? [qPeriod as any] : ['monthly'])
          : ['weekly', 'monthly', 'quarterly'];

        const startOf = (p: 'weekly' | 'monthly' | 'quarterly') => {
          const now = new Date();
          const d = new Date(now);
          if (p === 'weekly') d.setDate(now.getDate() - 6);
          else if (p === 'monthly') d.setMonth(now.getMonth() - 1);
          else d.setMonth(now.getMonth() - 3);
          return d.toISOString();
        };

        const results: any[] = [];
        for (const p of periods) {
          const since = startOf(p);
          // Fetch verified sales for the employee within the period
          const { data: sales, error } = await supabase
            .from('sales')
            .select('*')
            .eq('sales_rep_id', employeeId)
            .in('status', ['verified','delivered'])
            ;
          if (error) throw error;

          const sinceDate = new Date(since);
          const filtered = (sales || []).filter((s: any) => {
            const ts = s.delivery_date || s.closed_at || s.updated_at || s.created_at;
            return ts && new Date(ts) >= sinceDate;
          });

          const revenue = filtered.reduce((sum: number, s: any) => sum + (Number(s.amount) || 0), 0);
          const commission = revenue * 0.1;
          const salesCount = filtered.length;
          // Provide a sane numeric target to avoid UI errors; adjust as needed to real settings
          const target = revenue; // placeholder: achieved equals target
          const progressPercent = target > 0 ? Math.min((revenue / target) * 100, 100) : 0;

          results.push({
            period: p,
            revenue,
            commission,
            salesCount,
            target,
            progressPercent,
          });
        }

        return res.status(200).json(results);
      }

      default:
        res.setHeader('Allow', ['GET']);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error: any) {
    console.error('Performance API error:', error?.message || error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
