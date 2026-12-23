import { useQuery } from '@tanstack/react-query';
import { Globe, FileText, Share2, MousePointerClick, ArrowRight, Clock, Eye, Users, Layers } from 'lucide-react';
import { getWebsiteOverview } from '../lib/api';
import { secs } from './SiteActivityCard';

// studentlife.dk (WordPress website) reports, shared by the Marketing and Journey pages.
// Everything here is labelled "studentlife.dk"; configurator numbers keep their own label.

const ACTION_LABEL = {
  configurator_entry_click: 'Clicked to the configurator',
  package_popup_opened: 'Opened package popup',
  program_selected: 'Chose education',
  contact_click: 'Contact click',
  outbound_click: 'Left the site (outbound link)',
  form_submit: 'Submitted a form',
  file_download: 'Downloaded a file',
};
const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

export const SourceTag = ({ site }) => (
  site === 'website'
    ? <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">studentlife.dk</span>
    : <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">Configurator</span>
);

export function useWebsiteOverview(from, to) {
  return useQuery({ queryKey: ['website-overview', from, to], queryFn: () => getWebsiteOverview(from, to), retry: 1 });
}

const CardTitle = ({ icon: Icon, children, site = 'website' }) => (
  <div className="flex items-center justify-between gap-2 mb-4">
    <h2 className="font-bold text-slate-800 brand-text flex items-center gap-2"><Icon className="w-5 h-5 text-sky-500" /> {children}</h2>
    <SourceTag site={site} />
  </div>
);
const Loading = () => <div className="h-40 bg-slate-50 animate-pulse rounded-xl border border-slate-100" />;
const Empty = ({ text = 'No studentlife.dk data in this period yet.' }) => (
  <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">{text}</div>
);

// studentlife.dk → configurator → order, per visitor.
export function WebsiteFunnel({ data, isLoading }) {
  const f = data?.funnel;
  const steps = f ? [
    { label: 'Visited studentlife.dk', value: f.websiteVisitors, site: 'website' },
    { label: 'Clicked to the configurator', value: f.clickedConfigurator, site: 'website' },
    { label: 'Started a configurator', value: f.startedConfigurator, site: 'configurator', note: `Cap ${f.startedGradcap} · Studywear ${f.startedStudywear}` },
    { label: 'Reached checkout', value: f.checkout, site: 'configurator' },
    { label: 'Purchased', value: f.purchased, site: 'configurator' },
  ] : [];
  return (
    <div className="card bg-white border-t-4 border-t-sky-500">
      <div className="flex items-center justify-between gap-2 mb-1">
        <h2 className="font-bold text-slate-800 brand-text flex items-center gap-2"><Globe className="w-5 h-5 text-sky-500" /> studentlife.dk → Configurator → Order</h2>
        <span className="flex gap-1"><SourceTag site="website" /><SourceTag site="configurator" /></span>
      </div>
      <p className="text-xs text-slate-500 mb-4">Visitors who browsed studentlife.dk in this period, and how far they got afterwards.</p>
      {isLoading ? <Loading /> : !f?.websiteVisitors ? <Empty /> : (
        <div className="space-y-3">
          {steps.map((step) => (
            <div key={step.label}>
              <div className="flex justify-between items-baseline text-xs font-bold mb-1 gap-2">
                <span className="text-slate-600 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${step.site === 'website' ? 'bg-sky-500' : 'bg-indigo-500'}`} />
                  {step.label}{step.note && <span className="font-medium text-slate-400"> · {step.note}</span>}
                </span>
                <span className="text-slate-800 shrink-0">{step.value.toLocaleString()} <span className="text-slate-400 font-semibold">({pct(step.value, f.websiteVisitors)}%)</span></span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${step.site === 'website' ? 'bg-sky-500' : 'bg-indigo-500'}`} style={{ width: `${pct(step.value, f.websiteVisitors)}%` }} />
              </div>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-100">
              <span className="block text-[10px] font-bold text-sky-600 uppercase">Only browsed the website</span>
              <span className="font-extrabold text-slate-800 text-base">{f.websiteOnly.toLocaleString()}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100">
              <span className="block text-[10px] font-bold text-indigo-600 uppercase">Pages seen before the configurator</span>
              <span className="font-extrabold text-slate-800 text-base">{data.avgPagesBeforeConfigurator || 0}</span> <span className="text-slate-500">on average</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function WebsiteStats({ data, isLoading }) {
  const tiles = [
    { label: 'Website visitors', value: data?.visitors, icon: Users, hint: 'With cookie consent (identified)' },
    { label: 'Page views', value: data?.pageViews, icon: Eye, hint: 'All page views, incl. anonymous' },
    { label: 'Anonymous page views', value: data?.anonymousPageViews, icon: Layers, hint: 'Cookies denied: counted, not linked to a person' },
    { label: 'Avg. time on a page', value: data ? secs(data.avgEngagedSeconds) : undefined, icon: Clock, hint: 'Time the page was open and visible' },
  ];
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      {tiles.map(({ label, value, icon: Icon, hint }) => (
        <div key={label} className="card bg-white p-4">
          <div className="flex items-center justify-between mb-2">
            <Icon className="w-5 h-5 text-sky-500" />
            <SourceTag site="website" />
          </div>
          {isLoading ? <div className="h-8 bg-slate-50 rounded animate-pulse" /> : (
            <p className="text-2xl font-extrabold text-slate-800 brand-text">{typeof value === 'number' ? value.toLocaleString() : (value ?? 0)}</p>
          )}
          <p className="text-sm font-bold text-slate-600">{label}</p>
          <p className="text-[11px] text-slate-400">{hint}</p>
        </div>
      ))}
    </div>
  );
}

const BarList = ({ rows, total, color = 'bg-sky-500' }) => (
  <div className="space-y-2.5">
    {rows.map((row) => (
      <div key={row.key}>
        <div className="flex justify-between gap-2 text-xs mb-1">
          <span className="font-semibold text-slate-700 truncate" title={row.title}>{row.label}</span>
          <span className="font-bold text-slate-800 shrink-0">{row.value.toLocaleString()}{row.extra && <span className="text-slate-400 font-semibold"> · {row.extra}</span>}</span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full ${color} rounded-full`} style={{ width: `${pct(row.value, total)}%` }} /></div>
      </div>
    ))}
  </div>
);

export function WebsiteTopPages({ data, isLoading, limit = 10 }) {
  const rows = (data?.topPages || []).slice(0, limit);
  return (
    <div className="card bg-white">
      <CardTitle icon={FileText}>Top pages</CardTitle>
      {isLoading ? <Loading /> : !rows.length ? <Empty /> : (
        <BarList total={rows[0].views} rows={rows.map(p => ({
          key: p.path, label: p.title || p.path, title: p.path, value: p.views,
          extra: `${p.visitors} visitor${p.visitors === 1 ? '' : 's'} · ${secs(p.avgEngagedSeconds)} avg`,
        }))} />
      )}
    </div>
  );
}

export function WebsiteSources({ data, isLoading, limit = 8 }) {
  const rows = (data?.sources || []).slice(0, limit);
  const total = rows.reduce((sum, s) => sum + s.visits, 0);
  return (
    <div className="card bg-white">
      <CardTitle icon={Share2}>Where visitors come from</CardTitle>
      {isLoading ? <Loading /> : !rows.length ? <Empty /> : (
        <BarList total={rows[0].visits} color="bg-emerald-500" rows={rows.map(s => ({
          key: s.source, label: s.source, value: s.visits, extra: `${pct(s.visits, total)}% of visits`,
        }))} />
      )}
    </div>
  );
}

export function WebsiteActions({ data, isLoading }) {
  const rows = data?.actions || [];
  return (
    <div className="card bg-white">
      <CardTitle icon={MousePointerClick}>What visitors do on the site</CardTitle>
      {isLoading ? <Loading /> : !rows.length ? <Empty text="No clicks recorded in this period yet." /> : (
        <BarList total={rows[0].count} color="bg-indigo-500" rows={rows.map(a => ({
          key: a.eventName, label: ACTION_LABEL[a.eventName] || a.eventName.replace(/_/g, ' '), value: a.count,
        }))} />
      )}
    </div>
  );
}

// Configurator / studentlife.dk tabs: one source on screen at a time.
export const SiteTabs = ({ value, onChange, hints = {} }) => (
  <div className="p-1.5 rounded-2xl bg-slate-100/80 border border-slate-200 flex flex-col sm:flex-row gap-1">
    {[['configurator', 'Configurator', 'border-indigo-300 ring-indigo-100'], ['website', 'studentlife.dk', 'border-sky-300 ring-sky-100']].map(([key, label, active]) => (
      <button
        key={key}
        onClick={() => onChange(key)}
        className={`flex-1 sm:flex-none sm:min-w-[260px] text-left px-4 py-2.5 rounded-xl border transition-all ${value === key ? `bg-white shadow-sm ring-2 ${active}` : 'border-transparent hover:bg-white/60'}`}
      >
        <span className={`flex items-center gap-2 text-sm font-bold ${value === key ? 'text-slate-900' : 'text-slate-500'}`}>
          <span className={`w-2 h-2 rounded-full ${key === 'website' ? 'bg-sky-500' : 'bg-indigo-500'}`} />{label}
        </span>
        {hints[key] && <span className="block text-[11px] text-slate-400 font-medium">{hints[key]}</span>}
      </button>
    ))}
  </div>
);

export const SectionHeading = ({ site, title, children }) => (
  <div className="flex items-center gap-3 pt-2">
    <SourceTag site={site} />
    <h2 className="font-extrabold text-slate-800 text-lg brand-text">{title}</h2>
    {children && <span className="text-xs text-slate-400 flex items-center gap-1"><ArrowRight className="w-3 h-3" />{children}</span>}
  </div>
);
