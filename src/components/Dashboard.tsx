import React, { useMemo } from 'react';
import { useData } from '../hooks/useData';
import { cn, formatCurrency, getDashboardStats } from '../lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IndianRupee, ShieldCheck, Clock, Wallet, TrendingUp, Sparkles, Plus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { motion } from 'motion/react';
import { getGeminiInsights } from '../lib/gemini';

const COLORS = ['#1a1a1a', '#4a4a4a', '#8a8a8a', '#c1c1c1', '#e5e5e5', '#3b82f6', '#ef4444'];

export const Dashboard: React.FC = () => {
  const { receipts } = useData();
  const stats = useMemo(() => getDashboardStats(receipts), [receipts]);
  const [insights, setInsights] = React.useState<string[]>([]);
  const [loadingInsights, setLoadingInsights] = React.useState(false);

  const pieData = Object.entries(stats.categoryDistribution)
    .filter(([_, value]) => (value as number) > 0)
    .map(([name, value]) => ({ name, value: value as number }));

  const generateInsights = async () => {
    if (receipts.length === 0) return;
    setLoadingInsights(true);
    try {
      const result = await getGeminiInsights(receipts);
      setInsights(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingInsights(false);
    }
  };

  React.useEffect(() => {
    if (receipts.length > 0 && insights.length === 0) {
      generateInsights();
    }
  }, [receipts.length]);

  const triggerUpload = (mode: 'receipt' | 'warranty' = 'receipt') => {
    window.dispatchEvent(new CustomEvent('openUpload', { detail: { mode } }));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <button 
            onClick={() => triggerUpload('receipt')}
            className="w-full group relative overflow-hidden rounded-2xl bg-primary px-8 py-6 text-primary-foreground shadow-lg hover:shadow-xl transition-all"
          >
            <div className="relative z-10 flex items-center justify-between">
              <div className="text-left">
                <h4 className="text-lg font-bold">New Receipt</h4>
                <p className="text-sm text-primary-foreground/70">Scan or upload a purchase receipt</p>
              </div>
              <div className="rounded-full bg-white/20 p-3 group-hover:scale-110 transition-transform">
                <Plus className="w-6 h-6" />
              </div>
            </div>
          </button>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
          <button 
            onClick={() => triggerUpload('warranty')}
            className="w-full group relative overflow-hidden rounded-2xl bg-blue-600 px-8 py-6 text-white shadow-lg hover:shadow-xl transition-all"
          >
            <div className="relative z-10 flex items-center justify-between">
              <div className="text-left">
                <h4 className="text-lg font-bold">Scan Warranty</h4>
                <p className="text-sm text-blue-100/70">Extract info from a warranty card</p>
              </div>
              <div className="rounded-full bg-white/20 p-3 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </div>
          </button>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Total Spent', value: formatCurrency(stats.totalSpent), icon: Wallet, color: 'text-blue-500' },
          { title: 'Receipts', value: stats.receiptCount, icon: IndianRupee, color: 'text-purple-500' },
          { title: 'Active Warranties', value: stats.activeWarranties, icon: ShieldCheck, color: 'text-green-500' },
          { title: 'Expiring Soon', value: stats.expiringSoon, icon: Clock, color: 'text-orange-500' },
        ].map((stat, i) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="border-[#e5e5e5] dark:border-[#1a1a1a] shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                    <h3 className="text-2xl font-bold mt-1 tracking-tight">{stat.value}</h3>
                  </div>
                  <div className={cn("p-3 rounded-full bg-muted/50", stat.color)}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-[#e5e5e5] dark:border-[#1a1a1a]">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Spending Trends
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlySpending}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="amount" fill="currentColor" radius={[4, 4, 0, 0]} className="text-primary">
                  {stats.monthlySpending.map((entry, index) => (
                    <Cell key={`cell-${index}`} className="hover:opacity-80 transition-opacity" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-[#e5e5e5] dark:border-[#1a1a1a]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Category Mix</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] flex flex-col items-center justify-center">
            {pieData.length > 0 ? (
               <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-muted-foreground text-sm">No data yet</div>
            )}
            <div className="grid grid-cols-2 gap-2 mt-4 w-full px-4">
               {pieData.map((entry, index) => (
                 <div key={entry.name} className="flex items-center gap-2 text-xs">
                   <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                   <span className="truncate">{entry.name}</span>
                 </div>
               ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e5e5e5] dark:border-[#1a1a1a] overflow-hidden group">
        <CardHeader className="bg-gradient-to-r from-blue-50/50 to-purple-50/50 dark:from-blue-900/10 dark:to-purple-900/10 p-6">
           <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-500 animate-pulse" />
              AI Insights & Recommendations
           </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {loadingInsights ? (
             <div className="space-y-4">
                <div className="h-4 w-full bg-muted animate-pulse rounded" />
                <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
                <div className="h-4 w-1/2 bg-muted animate-pulse rounded" />
             </div>
          ) : insights.length > 0 ? (
            <ul className="space-y-3">
              {insights.map((insight, i) => (
                <motion.li 
                  key={i} 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-3 text-sm leading-relaxed"
                >
                  <span className="text-blue-500 font-bold">•</span>
                  {insight}
                </motion.li>
              ))}
            </ul>
          ) : (
            <div className="text-sm text-muted-foreground italic">
              Add some receipts to generate personalized smart insights.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

