import { useQuery } from '@tanstack/react-query';
import { getExecutiveSummary, getAudienceGrowth } from '../lib/api';
import PageHeader from '../components/PageHeader';
import { useDateRange } from '../context/DateRangeContext';
import { useI18n } from '../context/I18nContext';
import {
  Users, ShoppingBag, TrendingUp, DollarSign,
  ArrowUpRight, Activity
} from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, BarChart, Bar, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Link } from 'react-router-dom';

const KpiCard = ({ label, value, sub, color, icon: Icon, sparklineData, suffix = '', loading = false }) => {
  if (loading) {
    return (
      <div className={`kpi-card ${color} bg-white animate-pulse relative overflow-hidden flex flex-col justify-between min-h-[148px]`}>
        <div className="flex items-start justify-between relative z-10">
          <div className="space-y-3 w-full pr-4">
            <div className="h-3 w-28 bg-slate-200/80 rounded-md"></div>
            <div className="h-8 w-32 bg-slate-200 rounded-lg"></div>
            <div className="h-3 w-40 bg-slate-100 rounded-md"></div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-100/80 flex items-center justify-center shrink-0">
            <div className="w-6 h-6 rounded-lg bg-slate-200/60"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`kpi-card ${color} animate-fade-in group bg-white`}>
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1">{label}</p>
          <p className="text-3xl font-extrabold text-slate-800 brand-text">
            {value ?? <span className="text-slate-300">—</span>}
            {suffix && <span className="text-xl ml-1 text-slate-500 font-medium">{suffix}</span>}
          </p>
          {sub && <p className="text-xs text-slate-400 mt-2 font-medium">{sub}</p>}
        </div>
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3"
          style={{ background: color === 'blue' ? 'rgba(14,165,233,0.1)' : color === 'purple' ? 'rgba(124,58,237,0.1)' : color === 'green' ? 'rgba(16,185,129,0.1)' : color === 'emerald' ? 'rgba(52,211,153,0.1)' : 'rgba(245,158,11,0.1)' }}>
          <Icon className="w-6 h-6" style={{ color: color === 'blue' ? '#0EA5E9' : color === 'purple' ? '#7C3AED' : color === 'green' ? '#10B981' : color === 'emerald' ? '#34D399' : '#F59E0B' }} />
        </div>
      </div>
      
      {sparklineData && (
        <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 pointer-events-none transition-opacity group-hover:opacity-50">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparklineData}>
              <Area type="monotone" dataKey="value" stroke="none" 
                fill={color === 'blue' ? '#0EA5E9' : color === 'purple' ? '#7C3AED' : color === 'green' ? '#10B981' : color === 'emerald' ? '#34D399' : '#F59E0B'} 
                fillOpacity={0.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

// Package colors: validated categorical order (blue, orange, aqua, yellow), fixed per package.
const PACKAGES = [
  { key: 'Premium', color: '#257de0' },
  { key: 'Luksus', color: '#f47230' },
  { key: 'Standard', color: '#00b894' },
  { key: 'Basic', color: '#f2a600' },
];

const shortDate = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

const PackageTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((sum, p) => sum + (Number(p.value) || 0), 0);
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg text-xs">
      <p className="font-bold text-slate-800 mb-1">{shortDate(label)}</p>
      {[...payload].reverse().map(p => (
        <div key={p.dataKey} className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-slate-600"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: p.color }} />{p.dataKey}</span>
          <span className="font-bold text-slate-800">{p.value}</span>
        </div>
      ))}
      <div className="flex justify-between gap-6 mt-1 pt-1 border-t border-slate-100 font-bold text-slate-800">
        <span>Total</span><span>{total}</span>
      </div>
    </div>
  );
};

export default function ExecutiveDashboard() {
  const { from, to } = useDateRange();
  const { t } = useI18n();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['executive-summary', from, to],
    queryFn: () => getExecutiveSummary(from, to),
    retry: 1,
  });

  const { data: trendData } = useQuery({
    queryKey: ['audience-growth', from, to],
    queryFn: () => getAudienceGrowth(from, to),
    retry: 1,
  });

  const convRate = data?.overallConversionRate
    ? `${Number(data.overallConversionRate).toFixed(1)}%`
    : '—';

  const visitorsTrend = trendData?.trend?.map(d => {
    const total = Object.keys(d)
      .filter(k => k !== 'date' && k !== 'Premium' && k !== 'Luksus' && k !== 'Standard' && k !== 'Basic')
      .reduce((sum, k) => sum + (Number(d[k]) || 0), 0);
    return { value: total };
  }) || [];


  const packageDays = (trendData?.trend || []).slice(-14);
  const packageTotals = PACKAGES.map(p => ({ ...p, total: packageDays.reduce((sum, d) => sum + (Number(d[p.key]) || 0), 0) }));
  const packageGrandTotal = packageTotals.reduce((sum, p) => sum + p.total, 0);

  return (
    <div className="space-y-8 pb-10">
      <PageHeader 
        title={t('Executive Summary')} 
        description={t('High-level overview of platform performance and growth')}
      />

      {isError && (
        <div className="p-4 mb-6 rounded-2xl bg-rose-50 border border-rose-100 flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-rose-500" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-rose-800">{t('Connection Error')}</h3>
            <p className="text-xs text-rose-600 mt-0.5">{t('Could not fetch data. Check your backend connection.')}</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <KpiCard
          label={t('Total Revenue')}
          value={(data?.totalRevenue || 0).toLocaleString()}
          suffix="DKK"
          sub={t('All-time generated revenue')}
          color="emerald"
          icon={DollarSign}
          loading={isLoading}
        />
        <KpiCard
          label={t('Total Visitors')}
          value={data?.totalVisitors?.toLocaleString() ?? '0'}
          sub={t('Unique tracked visitors')}
          color="blue"
          icon={Users}
          sparklineData={visitorsTrend}
          loading={isLoading}
        />
        <KpiCard
          label={t('Total Conversions')}
          value={data?.totalConversions?.toLocaleString() ?? '0'}
          sub={t('Completed purchases')}
          color="green"
          icon={ShoppingBag}
          loading={isLoading}
        />
        <KpiCard
          label={t('Conversion Rate')}
          value={convRate}
          sub={t('Visitors → purchasers')}
          color="purple"
          icon={TrendingUp}
          loading={isLoading}
        />
      </div>

      {/* Quick Actions / Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Package interest per day */}
        <div className="card lg:col-span-2">
          <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center">
                <Activity className="w-5 h-5 text-sky-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800 brand-text">{t('New visitors per day, by package')}</h2>
                <p className="text-xs text-slate-500 font-medium">{t('Which cap package new visitors chose: last 14 days with activity. Hover a bar for exact numbers.')}</p>
              </div>
            </div>
          </div>

          {/* Legend with totals: identity never relies on color alone */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
            {packageTotals.map(p => (
              <div key={p.key} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: p.color }} />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500">{p.key}</p>
                  <p className="text-sm font-extrabold text-slate-800">
                    {p.total.toLocaleString()}
                    <span className="text-[11px] font-semibold text-slate-400 ml-1">
                      {packageGrandTotal ? `${Math.round(p.total / packageGrandTotal * 100)}%` : ''}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="h-64">
            {packageDays.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">{t('No visitor data for this period yet.')}</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={packageDays} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barCategoryGap="25%">
                  <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<PackageTooltip />} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
                  {PACKAGES.map((p, i) => (
                    <Bar key={p.key} dataKey={p.key} stackId="pkg" fill={p.color} stroke="#ffffff" strokeWidth={1}
                      radius={i === PACKAGES.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Quick Actions / Navigation */}
        <div className="card bg-white border border-slate-200 shadow-sm flex flex-col">
          <h2 className="text-lg font-bold text-slate-800 mb-6 brand-text flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-sky-500" />
            {t('Platform Navigation')}
          </h2>
          <div className="space-y-2 flex-1">
            {[
              { label: 'Google Analytics (GA4)', href: '/google-analytics', desc: 'Live studentlife.dk traffic & events' },
              { label: 'Visitor Directory', href: '/visitors', desc: 'Search and replay sessions' },
              { label: 'Funnel Analysis', href: '/funnel', desc: 'Configurator drop-offs' },
              { label: 'Audience Demographics', href: '/audience', desc: 'Breakdown by school & edu' },
              { label: 'Conversion Intelligence', href: '/conversion', desc: 'Segment performance' },
            ].map(({ label, href, desc }) => (
              <Link key={label} to={href}
                className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 hover:bg-sky-50 transition-all group border border-slate-100 hover:border-sky-100">
                <div>
                  <span className="block text-sm font-bold text-slate-700 group-hover:text-sky-700">{t(label)}</span>
                  <span className="block text-xs text-slate-500 mt-0.5 font-medium group-hover:text-sky-600">{t(desc)}</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 transition-colors" />
              </Link>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
