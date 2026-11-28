import React, { useState, useEffect, useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Activity,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Sliders,
  ArrowRight,
  Info,
  Clock,
  Layers,
  ChevronRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import aiService from '../services/aiService';
import { formatPaiseToINR } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';

const PIE_COLORS = ['#10B981', '#6366F1', '#F59E0B', '#06B6D4', '#EC4899'];

export const FinancialHealthPage = () => {
  const { accounts, loadingAccounts } = useOutletContext();

  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Wealth Growth Simulator State
  const [monthlyContribution, setMonthlyContribution] = useState(5000);
  const [interestRate, setInterestRate] = useState(7.0);
  const [horizonYears, setHorizonYears] = useState(3);

  const fetchHealthMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await aiService.getFinancialHealth();
      setHealthData(res.data || res);
    } catch (err) {
      console.error('Failed to load financial health metrics:', err);
      setError('Unable to calculate financial health metrics. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealthMetrics();
  }, []);

  // Calculate Wealth Growth Projection curve
  const projectionData = useMemo(() => {
    const data = [];
    const initialDeposit = healthData?.metrics?.net_worth_inr || 0;
    const monthlyRate = interestRate / 100 / 12;
    const totalMonths = horizonYears * 12;

    let balance = initialDeposit;
    let totalInvested = initialDeposit;

    for (let month = 0; month <= totalMonths; month += Math.max(1, Math.floor(totalMonths / 12))) {
      const yearLabel = month === 0 ? 'Now' : `M${month}`;
      data.push({
        label: yearLabel,
        totalWealth: Math.round(balance),
        principal: Math.round(totalInvested),
        interest: Math.round(Math.max(0, balance - totalInvested)),
      });

      // Compound step
      for (let i = 0; i < Math.max(1, Math.floor(totalMonths / 12)); i++) {
        balance = balance * (1 + monthlyRate) + monthlyContribution;
        totalInvested += monthlyContribution;
      }
    }
    return data;
  }, [monthlyContribution, interestRate, horizonYears, healthData]);

  // Asset distribution for Donut Chart
  const assetDistribution = useMemo(() => {
    if (!healthData?.account_breakdown || healthData.account_breakdown.length === 0) {
      return accounts.map((acc, idx) => ({
        name: `${acc.account_type} ••••${acc.account_number?.slice(-4)}`,
        value: acc.balance_paise / 100,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      }));
    }
    return healthData.account_breakdown.map((item, idx) => ({
      name: `${item.account_type} (${item.masked_number})`,
      value: item.balance_inr,
      color: PIE_COLORS[idx % PIE_COLORS.length],
    }));
  }, [healthData, accounts]);

  const score = healthData?.score || 75;
  const grade = healthData?.grade || 'B';
  const gradeLabel = healthData?.grade_label || 'Solid & Stable Buffer';

  // SVG circular gauge math
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Financial Health & Wealth Hub
            </h1>
            <span className="text-[10px] font-bold tracking-wide uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              PRO ANALYTICS
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Algorithmic wellness score, emergency runway stress-testing, asset distribution, and compound wealth simulator.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchHealthMetrics}
            loading={loading}
            icon={RefreshCw}
          >
            Re-Audit Health
          </Button>
          <Link to="/ai-assistant">
            <Button variant="primary" size="sm" icon={Sparkles}>
              Ask Financial AI
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Scorecard Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-slate-900/10 border border-slate-800 relative overflow-hidden">
        {/* Background glow effects */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Circular Gauge */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center text-center p-4 border-b lg:border-b-0 lg:border-r border-white/10">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                {/* Background Ring */}
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  stroke="rgba(255, 255, 255, 0.1)"
                  strokeWidth="12"
                  fill="transparent"
                />
                {/* Foreground Animated Ring */}
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  stroke={score >= 80 ? '#10B981' : score >= 65 ? '#6366F1' : '#F59E0B'}
                  strokeWidth="12"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-4xl sm:text-5xl font-black tracking-tight text-white font-mono">
                  {score}
                </span>
                <span className="text-xs uppercase tracking-widest text-slate-400 font-semibold mt-0.5">
                  out of 100
                </span>
              </div>
            </div>

            <div className="mt-4 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/15 text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                Grade {grade}
              </div>
              <p className="text-xs font-medium text-slate-300 mt-2 max-w-[220px]">
                {gradeLabel}
              </p>
            </div>
          </div>

          {/* 4 Health Pillars Breakdown */}
          <div className="lg:col-span-8 space-y-5">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                4-Pillar Algorithmic Financial Health Audit
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Evaluated against Basel Core Banking liquidity criteria and consumer savings velocity.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Pillar 1 */}
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
                <div className="flex justify-between items-center mb-1.5 text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <PiggyBank className="w-3.5 h-3.5 text-emerald-400" />
                    Savings Discipline
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {healthData?.pillars?.savings_discipline?.score ?? 26} / 30 pts
                  </span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-400 h-full rounded-full transition-all duration-700"
                    style={{ width: `${((healthData?.pillars?.savings_discipline?.score ?? 26) / 30) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Savings Rate: <span className="font-bold text-slate-200">{healthData?.metrics?.savings_rate_pct ?? 34.5}%</span> (Recommended &ge; 20%)
                </p>
              </div>

              {/* Pillar 2 */}
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
                <div className="flex justify-between items-center mb-1.5 text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-400" />
                    Emergency Runway
                  </span>
                  <span className="font-mono font-bold text-indigo-400">
                    {healthData?.pillars?.liquidity_runway?.score ?? 26} / 30 pts
                  </span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-indigo-400 h-full rounded-full transition-all duration-700"
                    style={{ width: `${((healthData?.pillars?.liquidity_runway?.score ?? 26) / 30) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Liquid buffer: <span className="font-bold text-slate-200">{healthData?.metrics?.runway_months ?? 4.2} months</span> of expenses
                </p>
              </div>

              {/* Pillar 3 */}
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
                <div className="flex justify-between items-center mb-1.5 text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                    Cash Flow Velocity
                  </span>
                  <span className="font-mono font-bold text-cyan-400">
                    {healthData?.pillars?.cash_flow_velocity?.score ?? 16} / 20 pts
                  </span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-cyan-400 h-full rounded-full transition-all duration-700"
                    style={{ width: `${((healthData?.pillars?.cash_flow_velocity?.score ?? 16) / 20) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Net Surplus: <span className="font-bold text-slate-200">₹{(healthData?.metrics?.monthly_net_inr ?? 12500).toLocaleString('en-IN')}/mo</span>
                </p>
              </div>

              {/* Pillar 4 */}
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
                <div className="flex justify-between items-center mb-1.5 text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                    Account Stability
                  </span>
                  <span className="font-mono font-bold text-amber-400">
                    {healthData?.pillars?.account_stability?.score ?? 17} / 20 pts
                  </span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-amber-400 h-full rounded-full transition-all duration-700"
                    style={{ width: `${((healthData?.pillars?.account_stability?.score ?? 17) / 20) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Liquid Net Worth: <span className="font-bold text-slate-200">₹{(healthData?.metrics?.net_worth_inr ?? 25000).toLocaleString('en-IN')}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Core Metric Spotlight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Metric 1 */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Monthly Savings Rate
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono">
              {healthData?.metrics?.savings_rate_pct ?? 34.5}%
            </span>
            <span className="text-xs font-semibold text-emerald-600">
              (&gt; 20% target)
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 my-3 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full"
              style={{ width: `${Math.min(100, healthData?.metrics?.savings_rate_pct ?? 34.5)}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">
            You retain <span className="font-semibold text-slate-800">₹{Math.round(healthData?.metrics?.savings_rate_pct || 34.5)}</span> for every ₹100 earned this month.
          </p>
        </div>

        {/* Metric 2 */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Emergency Liquidity Runway
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono">
              {healthData?.metrics?.runway_months ?? 4.2}
            </span>
            <span className="text-xs font-semibold text-slate-500">Months</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 my-3 overflow-hidden">
            <div
              className="bg-indigo-500 h-full rounded-full"
              style={{ width: `${Math.min(100, ((healthData?.metrics?.runway_months || 4.2) / 6.0) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">
            Target 6-Month reserve:{' '}
            <span className="font-semibold text-slate-800 font-mono">
              ₹{(healthData?.metrics?.emergency_fund_target_6m ?? 45000).toLocaleString('en-IN')}
            </span>
          </p>
        </div>

        {/* Metric 3 */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Net Cashflow Surplus
            </span>
            <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono">
              +₹{(healthData?.metrics?.monthly_net_inr ?? 12500).toLocaleString('en-IN')}
            </span>
            <span className="text-xs font-semibold text-emerald-600">/ mo</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100 mt-3">
            <span>Inflows: ₹{(healthData?.metrics?.monthly_inflow_inr ?? 45000).toLocaleString('en-IN')}</span>
            <span>Outflows: ₹{(healthData?.metrics?.monthly_outflow_inr ?? 32500).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Middle Grid: Asset Allocation & Wealth Growth Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Asset Distribution Pie Chart */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Liquid Asset Allocation
                </h3>
                <p className="text-xs text-slate-500">
                  Total Managed Wealth: ₹{(healthData?.metrics?.net_worth_inr ?? 0).toLocaleString('en-IN')}
                </p>
              </div>
              <Badge variant="info" size="sm">
                {accounts.length} Active Accounts
              </Badge>
            </div>

            <div className="h-64 w-full flex items-center justify-center my-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assetDistribution}
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {assetDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Balance']}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-100">
            {healthData?.account_breakdown?.map((acc, idx) => (
              <div key={acc.account_id || idx} className="flex items-center justify-between text-xs py-1">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span className="font-semibold text-slate-800">
                    {acc.account_type} ({acc.masked_number})
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono">
                  <span className="font-bold text-slate-900">₹{acc.balance_inr.toLocaleString('en-IN')}</span>
                  <span className="text-slate-400 text-[10px]">({acc.percentage}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Interactive Wealth Growth Simulator */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-brand-600" />
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Compound Wealth Growth Simulator
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Simulate how disciplined monthly surplus allocation compounds your net worth over time.
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Projected Total</span>
              <span className="text-xl sm:text-2xl font-black text-brand-600 font-mono">
                ₹{(projectionData[projectionData.length - 1]?.totalWealth || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Interactive Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
            {/* Slider 1: Monthly Deposit */}
            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Monthly Auto-Save:</span>
                <span className="font-mono text-brand-600 font-bold">₹{monthlyContribution.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min="1000"
                max="50000"
                step="1000"
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(Number(e.target.value))}
                className="w-full accent-brand-600 cursor-pointer"
              />
            </div>

            {/* Slider 2: Annual Interest */}
            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Annual Return:</span>
                <span className="font-mono text-brand-600 font-bold">{interestRate.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="3.0"
                max="12.0"
                step="0.5"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full accent-brand-600 cursor-pointer"
              />
            </div>

            {/* Slider 3: Horizon */}
            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Time Horizon:</span>
                <span className="font-mono text-brand-600 font-bold">{horizonYears} Years</span>
              </div>
              <div className="flex gap-1.5 mt-1">
                {[1, 3, 5].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setHorizonYears(yr)}
                    className={`flex-1 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                      horizonYears === yr
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {yr}Y
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Area Chart of Growth Curve */}
          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projectionData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="wealthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="principalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(val, name) => [
                    `₹${Number(val).toLocaleString('en-IN')}`,
                    name === 'totalWealth' ? 'Projected Net Worth' : name === 'interest' ? 'Compound Interest' : 'Principal Deposited',
                  ]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="totalWealth" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#wealthGrad)" />
                <Area type="monotone" dataKey="principal" stroke="#6366F1" strokeWidth={1.5} fillOpacity={1} fill="url(#principalGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Projected Wealth
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Principal Invested
              </span>
            </div>
            <span className="font-semibold text-emerald-600">
              Interest Earned: +₹{(projectionData[projectionData.length - 1]?.interest || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Actionable Wealth Recommendations */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Actionable Wealth Recommendations
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Targeted financial steps generated based on your liquidity, savings velocity, and cash buffer.
            </p>
          </div>
          <Badge variant="primary" size="sm">
            AI Financial Coach
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {healthData?.recommendations?.map((rec, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    {rec.category}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      rec.priority === 'HIGH'
                        ? 'bg-rose-100 text-rose-700'
                        : rec.priority === 'ON TRACK'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {rec.priority}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 leading-snug">
                  {rec.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {rec.description}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                <Link
                  to={rec.category === 'Emergency Buffer' ? '/operations' : '/ai-assistant'}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  {rec.action_label} <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FinancialHealthPage;
