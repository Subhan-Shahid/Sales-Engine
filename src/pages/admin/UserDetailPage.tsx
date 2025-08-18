import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSales } from '@/contexts/SalesContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { KPICard } from '@/components/ui/kpi-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState, useMemo } from 'react';

const UserDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { users, updateUser } = useAuth();
  const { sales } = useSales();

  const user = users.find(u => u.id === id);
  if (!user) {
    // If user not found, redirect back
    navigate('/admin/users');
    return null;
  }

  const userSales = useMemo(() => sales.filter(s => s.employeeId === user.id && s.status === 'verified'), [sales, user.id]);
  const totalSales = userSales.length;
  const revenue = userSales.reduce((sum, s) => sum + s.totalCost, 0);
  const commissionRate = user.commissionRate ?? 0.1; // default 10%
  const commissionEarned = revenue * commissionRate;

  const [salary, setSalary] = useState(user.salary ?? 50000);
  const [rate, setRate] = useState(commissionRate * 100);

  const saveChanges = () => {
    updateUser({ ...user, salary: Number(salary), commissionRate: Number(rate) / 100 });
  };

  const kpis = [
    { title: 'Total Sales', value: totalSales },
    { title: 'Revenue', value: `PKR ${revenue.toLocaleString()}` },
    { title: 'Commission Earned', value: `PKR ${commissionEarned.toFixed(0)}` },
  ];

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold">{user.name}'s Profile & Performance</h1>

      {/* KPI */}
      <div className="grid gap-4 md:grid-cols-3">
        {kpis.map(k => (
          <KPICard key={k.title} {...k} />
        ))}
      </div>

      {/* Compensation Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Compensation Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1">Base Salary (PKR)</label>
              <Input type="number" value={salary} onChange={e => setSalary(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-sm mb-1">Commission Rate (%)</label>
              <Input type="number" value={rate} onChange={e => setRate(Number(e.target.value))} />
            </div>
          </div>
          <Button onClick={saveChanges}>Save Changes</Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserDetailPage;
