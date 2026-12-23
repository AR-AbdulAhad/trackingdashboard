import { Globe, MousePointerClick, Clock, ArrowDownToLine, ArrowRight, Layers } from 'lucide-react';

// What one visitor did on the studentlife.dk website (backend siteActivity), visit by visit:
// pages in order with time and scroll, the clicks between them, and the step into the configurator.
const ACTION_LABEL = {
  configurator_entry_click: 'Clicked to the configurator',
  package_popup_opened: 'Opened package popup',
  program_selected: 'Chose education',
  contact_click: 'Contact click',
  outbound_click: 'Left the site',
  form_submit: 'Submitted a form',
  file_download: 'Downloaded a file',
};
export const secs = (s) => (s === null || s === undefined ? '—' : s >= 60 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : `${Math.round(s)}s`);
const ts = (v) => new Date(v).getTime();

export default function SiteActivityCard({ activity, formatDateTime, wentToConfigurator = false }) {
  if (!activity || !activity.visits?.length) return null;
  const { visits, pageViews, firstConfiguratorAt, pagesBeforeConfigurator } = activity;

  return (
    <div className="p-4 rounded-2xl bg-white border border-sky-200 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
          <Globe className="w-4 h-4 text-sky-500" />
          {wentToConfigurator ? 'studentlife.dk: before the configurator' : 'studentlife.dk website activity'}
        </h3>
        <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-bold">
          <span className="px-2 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">{pageViews} page view{pageViews === 1 ? '' : 's'}</span>
          <span className="px-2 py-1 rounded-full bg-slate-50 text-slate-600 border border-slate-200">{visits.length} visit{visits.length === 1 ? '' : 's'}</span>
          {firstConfiguratorAt && (
            <span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              {pagesBeforeConfigurator} page{pagesBeforeConfigurator === 1 ? '' : 's'} before the configurator
            </span>
          )}
        </div>
      </div>

      {[...visits].reverse().map((visit) => {
        // Pages and clicks in the order they happened.
        const steps = [
          ...visit.pages.map(page => ({ kind: 'page', at: page.at, page })),
          ...visit.actions.map(action => ({ kind: 'action', at: action.at, action })),
        ].sort((a, b) => ts(a.at) - ts(b.at));
        let pageNo = 0;
        return (
          <div key={`${visit.visitNumber}-${visit.startedAt}`} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
              <span className="font-bold text-slate-700">{visit.visitNumber ? `Visit ${visit.visitNumber}` : 'Visit'} · {formatDateTime(visit.startedAt)}</span>
              <span className="text-slate-500">
                Came from <span className="font-semibold text-slate-700">{visit.source?.source}</span> / {visit.source?.medium}
                {visit.source?.campaign ? ` · ${visit.source.campaign}` : ''} · {secs(visit.engagedSeconds)} on the site
              </span>
            </div>
            <ol className="space-y-1.5">
              {steps.map((step) => step.kind === 'page' ? (
                <li key={step.page.id} className="p-2.5 rounded-lg bg-white border border-slate-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate" title={step.page.path}>
                        <span className="text-slate-400 mr-1">{++pageNo}.</span>{step.page.title || step.page.path}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">{step.page.path}{step.page.program ? ` · program ${step.page.program}` : ''}</p>
                    </div>
                    <div className="text-[10px] text-slate-500 text-right shrink-0 space-y-0.5">
                      <div>{formatDateTime(step.page.at)}</div>
                      <div className="flex items-center gap-2 justify-end">
                        <span className="flex items-center gap-0.5" title="Time the page was open and visible"><Clock className="w-3 h-3" />{secs(step.page.engagedSeconds)}</span>
                        <span className="flex items-center gap-0.5" title="How far down the page"><ArrowDownToLine className="w-3 h-3" />{step.page.scrollPercent ?? '—'}{step.page.scrollPercent !== null && step.page.scrollPercent !== undefined ? '%' : ''}</span>
                      </div>
                    </div>
                  </div>
                </li>
              ) : (
                <li key={step.action.id} className={`flex items-start justify-between gap-2 text-[11px] rounded-lg p-2 ml-4 border ${step.action.eventName === 'configurator_entry_click' ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-slate-100'}`}>
                  <span className="flex items-center gap-1.5 min-w-0 text-slate-700">
                    <MousePointerClick className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span className="font-semibold">{ACTION_LABEL[step.action.eventName] || step.action.eventName.replace(/_/g, ' ')}</span>
                    {step.action.label && <span className="text-slate-400 truncate">· {step.action.label}</span>}
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">{formatDateTime(step.action.at)}</span>
                </li>
              ))}
            </ol>
            {visit.wentToConfigurator && (
              <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg p-2">
                <ArrowRight className="w-3.5 h-3.5" /> Then went into the configurator
                {firstConfiguratorAt && ts(firstConfiguratorAt) >= ts(visit.startedAt) ? <span className="font-normal text-indigo-500">· {formatDateTime(firstConfiguratorAt)}</span> : null}
              </div>
            )}
          </div>
        );
      })}
      {!wentToConfigurator && (
        <p className="text-[11px] text-slate-400 flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> This visitor has not opened a configurator yet.</p>
      )}
    </div>
  );
}
