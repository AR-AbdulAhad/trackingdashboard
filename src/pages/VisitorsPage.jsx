import { orderLabel, orderNumber, uniquePurchasedOrders } from '../lib/orderDisplay';
import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getVisitors, getVisitorDetails, getRecordingPlayback } from '../lib/api';
import PageHeader from '../components/PageHeader';
import SiteActivityCard from '../components/SiteActivityCard';
import {
  Search, Filter, ChevronLeft, ChevronRight, ShoppingBag, Eye, Database,
  PlayCircle, CheckCircle, AlertCircle, AlertTriangle, Clock, Percent, Layers, Tag,
  ChevronDown, ChevronUp, User, Mail, Phone, School, GraduationCap, Calendar, Sparkles, CreditCard
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../context/I18nContext';
import { DISPLAY_TIME_ZONE } from '../lib/timeZone.js';

const pkgBadgeMap = {
  'premium': 'bg-sky-100 text-sky-700 border-sky-200',
  'luksus': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'standard': 'bg-purple-100 text-purple-700 border-purple-200',
  'basic': 'bg-amber-100 text-amber-700 border-amber-200',
};

export const EDUCATION_LIST = [
  { value: 'STX', label: 'STX' },
  { value: 'HHX', label: 'HHX' },
  { value: 'HTX', label: 'HTX' },
  { value: 'HF', label: 'HF' },
  { value: 'EUD', label: 'EUD' },
  { value: 'EUX', label: 'EUX' },
  { value: 'SOSUASSISTENT', label: 'SOSU Assistent' },
  { value: 'SOSUHJAELPER', label: 'SOSU Hjælper' },
  { value: 'PAEDAGOG', label: 'Pædagog' },
  { value: 'PAU', label: 'PAU' },
  { value: 'FRISOER', label: 'Frisør' },
  { value: 'KOSMETOLOG', label: 'Kosmetolog' },
  { value: 'ERNAERINGSASSISTENT', label: 'Ernæringsassistent' },
  { value: 'LANDMAND', label: 'Landmand' },
  { value: 'STU', label: 'STU' },
];

export const formatEducation = (type) => {
  if (!type) return '—';
  const found = EDUCATION_LIST.find(
    e => e.value.toLowerCase() === String(type).toLowerCase() || e.label.toLowerCase() === String(type).toLowerCase()
  );
  return found ? found.label : type;
};

export const CONFIGURATOR_STEPS = [
  { id: 1, name: 'KOKARDE', label: 'Kokarde', aliases: ['KOKARDE'] },
  { id: 2, name: 'UDDANNELSESBÅND', label: 'Bånd', aliases: ['UDDANNELSESBÅND', 'BÅND', 'UDDANNELSESBAND', 'BAND', 'EMBLEM'] },
  { id: 3, name: 'BRODERI', label: 'Broderi', aliases: ['BRODERI'] },
  { id: 4, name: 'BETRÆK', label: 'Betræk', aliases: ['BETRÆK', 'BETRAEK', 'COVER'] },
  { id: 5, name: 'SKYGGE', label: 'Skygge', aliases: ['SKYGGE', 'SHADE'] },
  { id: 6, name: 'FOER', label: 'Foer', aliases: ['FOER', 'FODER', 'LINING'] },
  { id: 7, name: 'EKSTRABETRÆK', label: 'Ekstrabetræk', aliases: ['EKSTRABETRÆK', 'EKSTRABETRAEK', 'EXTRA_COVER', 'HUESNOR', 'SNOR'] },
  { id: 8, name: 'TILBEHØR', label: 'Tilbehør', aliases: ['TILBEHØR', 'TILBEHOER', 'TILBEH', 'ACCESSORIES'] },
  { id: 9, name: 'STØRRELSE', label: 'Størrelse', aliases: ['STØRRELSE', 'STOERRELSE', 'SIZE'] },
];

export const normalizeStepName = (name) => {
  if (!name) return '';
  const upper = String(name).trim().toUpperCase();
  // Exact name match first, then exact alias match only (no substring to avoid false matches)
  const step = CONFIGURATOR_STEPS.find(s =>
    s.name === upper || s.aliases.some(a => upper === a)
  );
  return step ? step.name : upper;
};

const eduBadgeMap = {
  'STX': 'badge-blue',
  'HHX': 'badge-purple',
  'HTX': 'badge-amber',
  'HF': 'badge-emerald',
  'EUD': 'badge-red',
  'EUX': 'badge-pink',
  'SOSUASSISTENT': 'badge-teal',
  'SOSU Assistent': 'badge-teal',
  'SOSUHJAELPER': 'badge-cyan',
  'SOSU Hjælper': 'badge-cyan',
  'PAEDAGOG': 'badge-orange',
  'Pædagog': 'badge-orange',
  'PAU': 'badge-indigo',
  'FRISOER': 'badge-fuchsia',
  'Frisør': 'badge-fuchsia',
  'KOSMETOLOG': 'badge-rose',
  'Kosmetolog': 'badge-rose',
  'ERNAERINGSASSISTENT': 'badge-lime',
  'Ernæringsassistent': 'badge-lime',
  'LANDMAND': 'badge-emerald',
  'Landmand': 'badge-emerald',
  'STU': 'badge-amber',
};

const EventTimelineCard = ({ event, formatDateTime }) => {
  const [showRaw, setShowRaw] = useState(false);
  const p = event.eventParams || {};
  const isAbandoned = event.eventName === 'configurator_abandoned';
  const isStepView = event.eventName === 'configurator_step_view';
  const isCompleted = event.eventName === 'configurator_completed' || event.eventName === 'purchase_completed' || event.eventName === 'purchase';
  const isStarted = event.eventName === 'configurator_started';
  const isCommerce = ['add_to_cart', 'begin_checkout', 'checkout_started', 'purchase_completed', 'purchase', 'checkout_step_completed'].includes(event.eventName);
  const isCrash = ['iframe_crash', 'iframe_stuck', 'playcanvas_crash'].includes(event.eventName);

  let badgeColor = 'bg-slate-100 text-slate-700 border-slate-200';
  if (isCrash) badgeColor = 'bg-rose-100 text-rose-800 border-rose-300 font-extrabold';
  else if (isAbandoned) badgeColor = 'bg-rose-100 text-rose-700 border-rose-200';
  else if (isCompleted) badgeColor = 'bg-emerald-100 text-emerald-700 border-emerald-200';
  else if (isStepView) badgeColor = 'bg-sky-100 text-sky-700 border-sky-200';
  else if (isStarted) badgeColor = 'bg-indigo-100 text-indigo-700 border-indigo-200';

  return (
    <div className={`p-4 rounded-xl border transition-colors ${isCrash ? 'bg-rose-50/40 border-rose-200 shadow-sm' : 'bg-slate-50 border-slate-100 hover:border-slate-200'}`}>
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${badgeColor} capitalize flex items-center gap-1.5`}>
            {isCrash && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
            {event.eventName?.replace(/_/g, ' ')}
          </span>
          {/* {p.package && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-sky-50 text-sky-600 border border-sky-100 uppercase">
              {p.package}
            </span>
          )} */}
          {/* {p.program && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-600 border border-purple-100 uppercase">
              {p.program}
            </span>
          )} */}
        </div>
        <span className="text-xs text-slate-400 font-medium">{formatDateTime(event.createdAt)}</span>
      </div>

      {/* Step View Details */}
      {isStepView && (
        <div className="mt-2 space-y-2">
          <div className="flex items-center justify-between text-xs bg-white p-2.5 rounded-lg border border-slate-100">
            <span className="font-bold text-slate-700">
              Step {p.step_index || 1} / {p.total_steps || 9}: <span className="text-sky-600">{p.step_name}</span>
            </span>
            <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
              {p.percentage ?? 0}% Done
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
            {p.time_spent_on_previous_step !== undefined && (
              <div className="bg-white p-2 rounded border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Time on Prev Step</span>
                <span className="font-bold text-slate-700">{p.time_spent_on_previous_step}s</span>
                {p.previous_step && <span className="text-slate-400 text-[10px] ml-1">({p.previous_step})</span>}
              </div>
            )}
            {p.total_time_spent !== undefined && (
              <div className="bg-white p-2 rounded border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Time Spent</span>
                <span className="font-bold text-slate-700">{p.total_time_spent}s</span>
              </div>
            )}
          </div>

          {p.skipped_steps && p.skipped_steps.length > 0 && (
            <div className="bg-amber-50 border border-amber-100 p-2 rounded-lg text-xs text-amber-700">
              <span className="font-bold">Skipped Steps:</span> {p.skipped_steps.join(', ')}
            </div>
          )}
        </div>
      )}

      {/* Iframe Crash Details */}
      {isCrash && (
        <div className="mt-2.5 bg-white border border-rose-200 p-3.5 rounded-xl text-xs space-y-2 shadow-xs">
          <div className="flex items-center justify-between font-bold text-rose-800">
            <span className="flex items-center gap-1.5 text-rose-700">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              3D Failure Type: <strong className="uppercase">{p.error_type || 'crash'}</strong>
            </span>
            <span className="text-[10px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded uppercase font-extrabold border border-rose-200">
              {event.sourceApp || p.source_app || 'gradcap_configurator'}
            </span>
          </div>
          {p.message && (
            <div className="p-2 bg-rose-50/70 rounded-lg border border-rose-100 text-rose-900 font-medium font-mono text-[11px] break-words">
              {p.message}
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-600">
            {p.device && (
              <div className="bg-slate-50 p-2 rounded border border-slate-100">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Device / View</span>
                <span className="font-bold text-slate-700 capitalize">{p.device}</span>
              </div>
            )}
            {p.program && (
              <div className="bg-slate-50 p-2 rounded border border-slate-100">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Program</span>
                <span className="font-bold text-slate-700">{p.program}</span>
              </div>
            )}
            {p.package && (
              <div className="bg-slate-50 p-2 rounded border border-slate-100">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Package</span>
                <span className="font-bold text-slate-700 capitalize">{p.package}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Abandoned Details */}
      {isAbandoned && (
        <div className="mt-2 bg-rose-50 border border-rose-100 p-3 rounded-xl text-xs space-y-1.5">
          <div className="flex justify-between font-bold text-rose-800">
            <span>Left at: {p.last_step || 'Unknown Step'}</span>
            <span>{p.percentage ?? p.percentage_completed ?? 0}% Completed</span>
          </div>
          {p.total_time_spent !== undefined && (
            <p className="text-rose-600 font-medium">
              Time spent before leaving: <span className="font-bold">{p.total_time_spent} seconds</span>
            </p>
          )}
          {p.visited_steps && (
            <p className="text-slate-600">
              <span className="font-bold">Visited:</span> {p.visited_steps.join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Commerce Details */}
      {isCommerce && (Number(p.value) > 0 || p.order_ref || p.transaction_id || p.package) && (
        <div className="mt-2 bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl text-xs flex justify-between items-center">
          <div className="flex items-center gap-2 text-slate-600">
            {(p.order_number || p.transaction_id || p.order_ref) && <span className="font-medium">Order: <strong className="text-slate-800 font-mono">#{p.order_number || p.transaction_id || p.order_ref}</strong></span>}
            {p.package && <span className="text-emerald-800 font-semibold capitalize">({p.package})</span>}
          </div>
          {Number(p.value) > 0 && (
            <span className="text-sm font-extrabold text-emerald-700">{Number(p.value).toLocaleString()} DKK</span>
          )}
        </div>
      )}

      {/* Raw Toggle */}
      {/* <button
        onClick={() => setShowRaw(!showRaw)}
        className="text-[11px] font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1 mt-2.5 transition-colors"
      >
        {showRaw ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {showRaw ? 'Hide JSON Params' : 'View Raw Params'}
      </button>

      {showRaw && (
        <pre className="text-xs text-slate-500 mt-2 bg-white p-2.5 rounded-lg border border-slate-100 overflow-x-auto">
          {JSON.stringify(event.eventParams, null, 2)}
        </pre>
      )} */}
    </div>
  );
};

const isHidden3DCrashEvent = (event) =>
  ['iframe_crash', 'iframe_stuck', 'playcanvas_crash'].includes(event.eventName);

const parseOrderValue = (val) => {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'object') {
    if (val.d && Array.isArray(val.d)) {
      const sign = val.s || 1;
      const digits = val.d.join('');
      const exp = val.e !== undefined ? val.e - digits.length + 1 : 0;
      return sign * Number(digits) * Math.pow(10, exp);
    }
    return Number(val.value) || 0;
  }
  return Number(val) || 0;
};

const JOURNEY_STATUS = {
  purchased: { label: 'Paid order', chip: 'bg-emerald-100 text-emerald-800 border-emerald-200', ring: 'border-emerald-400 ring-emerald-100' },
  checkout_started: { label: 'Checkout, not paid', chip: 'bg-sky-100 text-sky-800 border-sky-200', ring: 'border-sky-400 ring-sky-100' },
  completed: { label: 'Designed, no checkout', chip: 'bg-teal-100 text-teal-800 border-teal-200', ring: 'border-teal-400 ring-teal-100' },
  abandoned: { label: 'Left configurator', chip: 'bg-amber-100 text-amber-800 border-amber-200', ring: 'border-amber-400 ring-amber-100' },
  browsing: { label: 'Browsing', chip: 'bg-slate-100 text-slate-700 border-slate-200', ring: 'border-slate-400 ring-slate-100' },
};

// Older visitors were tracked before per-design history existed: build one journey from the snapshot.
// Page views and site clicks (studentlife.dk tracker) are shown under Site activity, not as a design.
const SITE_EVENT_NAMES = new Set(['page_view', 'page_engagement', 'scroll_depth', 'outbound_click', 'contact_click',
  'configurator_entry_click', 'form_submit', 'program_selected', 'package_popup_opened', 'file_download']);
const isConfiguratorEvent = e => e && e.sourceApp !== 'wordpress' && !SITE_EVENT_NAMES.has(e.eventName);

const legacyJourney = (data) => {
  const stepTracking = data.stepTracking;
  const events = (data.events && !Array.isArray(data.events) ? Object.values(data.events) : (data.events || [])).filter(isConfiguratorEvent);
  const stepViews = events.filter(e => e.eventName === 'configurator_step_view');
  const abandonEvent = events.find(e => e.eventName === 'configurator_abandoned');
  const checkoutEvent = events.find(e => e.eventName === 'checkout_started' || e.eventName === 'add_to_cart');
  const purchaseEvent = events.find(e => e.eventName === 'purchase_completed' || e.eventName === 'purchase');
  const isConfigCompleted = events.some(e => e.eventName === 'configurator_completed');
  const hasPurchased = Boolean((Array.isArray(data.orders) && data.orders.some(o => o.status === 'purchased')) || purchaseEvent);
  if (!events.length && !hasPurchased) return null;

  const vSet = new Set();
  if (Array.isArray(stepTracking?.visitedSteps) && stepTracking.visitedSteps.length > 0) {
    stepTracking.visitedSteps.forEach(s => vSet.add(normalizeStepName(s)));
  } else {
    events.forEach(e => {
      if (Array.isArray(e.eventParams?.visited_steps)) e.eventParams.visited_steps.forEach(s => vSet.add(normalizeStepName(s)));
      else if (e.eventParams?.step_name) vSet.add(normalizeStepName(e.eventParams.step_name));
    });
  }
  const totalConfigTime = abandonEvent?.eventParams?.total_time_spent || stepViews[0]?.eventParams?.total_time_spent || 0;
  const firstOrder = uniquePurchasedOrders(data.orders || [])[0];
  return {
    designId: 'legacy',
    status: hasPurchased ? 'purchased' : (checkoutEvent || stepTracking?.checkedOut) ? 'checkout_started' : isConfigCompleted ? 'completed' : abandonEvent ? 'abandoned' : 'browsing',
    educationType: data.educationType,
    packageType: data.packagePreference,
    startedAt: data.firstVisitAt,
    lastActivityAt: data.lastVisitAt,
    purchasedAt: firstOrder?.createdAt || null,
    visitedSteps: [...vSet],
    percentage: hasPurchased ? 100 : stepTracking?.percentage,
    lastStep: stepTracking?.lastStepVisited || abandonEvent?.eventParams?.last_step || stepViews[0]?.eventParams?.step_name || null,
    totalTimeSpent: totalConfigTime,
    order: firstOrder ? { orderNumber: orderNumber(firstOrder), value: parseOrderValue(firstOrder.value), currency: firstOrder.currency } : null,
    events,
    legacy: true,
  };
};

const visitorJourneys = (data) => {
  if (Array.isArray(data?.journeys) && data.journeys.length > 0) return data.journeys;
  const legacy = data ? legacyJourney(data) : null;
  return legacy ? [legacy] : [];
};

const JOURNEY_DOT = { purchased: 'bg-emerald-500', checkout_started: 'bg-sky-500', completed: 'bg-teal-500', abandoned: 'bg-amber-500', browsing: 'bg-slate-400' };
const JOURNEY_ACTIVE = { purchased: 'ring-emerald-400', checkout_started: 'ring-sky-400', completed: 'ring-teal-400', abandoned: 'ring-amber-400', browsing: 'ring-slate-400' };
const JOURNEY_BAR = { purchased: 'from-emerald-400 to-emerald-500', checkout_started: 'from-sky-400 to-blue-500', completed: 'from-teal-400 to-teal-500', abandoned: 'from-amber-300 to-amber-500', browsing: 'from-slate-300 to-slate-400' };

// Designs in a wrapping grid (no sideways overflow), latest visit first; a visit filter narrows the list.
// Visits without a design stay visible in the filter but muted, so the full visit history is still readable.
const JourneySelector = ({ journeys, visits = [], selected, onSelect, formatDateTime }) => {
  const [visitFilter, setVisitFilter] = useState('all');
  if (journeys.length === 0) return null;
  const paidCount = journeys.filter(j => j.status === 'purchased').length;
  const ordered = journeys
    .map((j, index) => ({ j, index }))
    .sort((a, b) => (b.j.visitNumber ?? -1) - (a.j.visitNumber ?? -1) || new Date(a.j.startedAt) - new Date(b.j.startedAt));
  const designNo = new Map();
  const perVisit = {};
  [...ordered].reverse().forEach(({ j, index }) => {
    const key = j.visitNumber ?? 'unknown';
    perVisit[key] = (perVisit[key] || 0) + 1;
    designNo.set(index, perVisit[key]);
  });
  const sortedVisits = [...visits].sort((a, b) => b.visitNumber - a.visitNumber);
  const firstTracked = sortedVisits.length ? sortedVisits[sortedVisits.length - 1].visitNumber : null;
  const shown = visitFilter === 'all' ? ordered : ordered.filter(({ j }) => j.visitNumber === visitFilter);

  const pill = (active, enabled) => `shrink-0 inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full transition-all ${
    active ? 'bg-slate-900 text-white shadow-sm' : enabled ? 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300 hover:text-slate-900' : 'bg-transparent text-slate-300 ring-1 ring-slate-200 cursor-default'}`;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-slate-50/80 to-white p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm tracking-tight">Designs explored</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {journeys.length} design{journeys.length === 1 ? '' : 's'}{visits.length ? ` across ${visits.length} visit${visits.length === 1 ? '' : 's'}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {paidCount > 0 && <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">{paidCount} paid</span>}
          <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-white text-slate-500 ring-1 ring-slate-200">{journeys.length - paidCount} without order</span>
        </div>
      </div>

      {sortedVisits.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setVisitFilter('all')} className={pill(visitFilter === 'all', true)}>
            All <span className="opacity-60">{journeys.length}</span>
          </button>
          {sortedVisits.map(v => (
            <button type="button" key={v.visitNumber} title={formatDateTime(v.startedAt)} disabled={!v.designCount}
              onClick={() => setVisitFilter(v.visitNumber)} className={pill(visitFilter === v.visitNumber, Boolean(v.designCount))}>
              Visit {v.visitNumber} <span className="opacity-60">{v.designCount}</span>
            </button>
          ))}
          {firstTracked > 1 && (
            <span className={pill(false, false)} title="These visits happened before per-design history was tracked">
              Visit 1{firstTracked > 2 ? `–${firstTracked - 1}` : ''} · no history
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto p-1 -m-1 pr-2 -mr-2">
        {shown.map(({ j, index }) => {
          const st = JOURNEY_STATUS[j.status] || JOURNEY_STATUS.browsing;
          const active = index === selected;
          const pct = j.status === 'purchased' ? 100 : Math.max(0, Math.min(100, Number(j.percentage) || 0));
          return (
            <button
              type="button"
              key={j.designId + index}
              onClick={() => onSelect(index)}
              className={`group relative text-left p-3.5 rounded-xl bg-white transition-all ${active ? `ring-2 ${JOURNEY_ACTIVE[j.status] || JOURNEY_ACTIVE.browsing} shadow-md shadow-slate-200/70` : 'ring-1 ring-slate-200 hover:ring-slate-300 hover:shadow-sm hover:-translate-y-px'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 min-w-0 text-[11px] font-semibold text-slate-600">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${JOURNEY_DOT[j.status] || JOURNEY_DOT.browsing}`} />
                  <span className="truncate">{st.label}</span>
                </span>
                <span className="shrink-0 text-[10px] font-bold text-slate-400 tabular-nums">
                  {j.visitNumber != null ? `V${j.visitNumber}` : 'V?'} · #{designNo.get(index)}
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900 truncate">
                {formatEducation(j.educationType)} <span className="text-slate-300 font-normal">/</span> <span className="capitalize">{j.packageType || 'no package'}</span>
              </p>
              {j.order ? (
                <p className="mt-1 text-xs font-bold text-emerald-700 truncate">
                  {j.order.orderNumber ? `#${String(j.order.orderNumber).replace(/^#/, '')}` : 'Order'} · {Number(j.order.value || 0).toLocaleString()} {j.order.currency || 'DKK'}
                </p>
              ) : (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full bg-gradient-to-r ${JOURNEY_BAR[j.status] || JOURNEY_BAR.browsing}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 tabular-nums">{(j.visitedSteps || []).length}/9</span>
                </div>
              )}
              <p className="mt-2 text-[10px] text-slate-400">{formatDateTime(j.startedAt)}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const JourneyCard = ({ journey }) => {
  const visitedNormalized = new Set((journey.visitedSteps || []).map(normalizeStepName));
  const stepStatusList = CONFIGURATOR_STEPS.map(step => ({
    ...step,
    isVisited: visitedNormalized.has(step.name) || step.aliases.some(a => visitedNormalized.has(a)),
  }));
  const skipped = stepStatusList.filter(s => !s.isVisited);
  const visitedCount = stepStatusList.length - skipped.length;
  const hasPurchased = journey.status === 'purchased';
  const pct = hasPurchased ? 100 : (typeof journey.percentage === 'number' ? journey.percentage : Math.min(100, Math.round(visitedCount / 9 * 100)));
  const st = JOURNEY_STATUS[journey.status] || JOURNEY_STATUS.browsing;

  const banner = {
    purchased: { cls: 'from-emerald-500 to-teal-600', icon: ShoppingBag, text: journey.order?.orderNumber ? `Paid · Order #${String(journey.order.orderNumber).replace(/^#/, '')}` : 'Order purchased & paid' },
    checkout_started: { cls: 'from-sky-500 to-indigo-600', icon: CreditCard, text: 'Reached checkout, payment not completed' },
    completed: { cls: 'from-teal-500 to-emerald-600', icon: CheckCircle, text: 'Finished the design, did not check out' },
    abandoned: { cls: 'from-amber-500 to-orange-500', icon: AlertCircle, text: `Left at ${journey.lastStep || 'unknown step'}` },
  }[journey.status];

  return (
    <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-sky-50/40 border border-sky-100 shadow-sm space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-sky-600" />
          <h3 className="font-bold text-slate-800 text-sm">Configurator journey</h3>
        </div>
        <span className={`font-bold px-3 py-1 rounded-full text-xs border ${st.chip}`}>{st.label}</span>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-bold text-slate-600">
          <span>Funnel progress</span>
          <span className="text-sky-600 font-extrabold">{pct}%</span>
        </div>
        <div className="h-2.5 bg-slate-200/70 rounded-full overflow-hidden p-0.5">
          <div className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-sky-500 to-emerald-500" style={{ width: `${Math.max(pct, 5)}%` }} />
        </div>
      </div>

      {banner && (
        <div className={`p-3 rounded-xl bg-gradient-to-r ${banner.cls} text-white flex items-center justify-between shadow-sm`}>
          <div className="flex items-center gap-2">
            <banner.icon className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold">{banner.text}</span>
          </div>
          <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded">
            {hasPurchased && journey.order ? `${Number(journey.order.value || 0).toLocaleString()} ${journey.order.currency || 'DKK'}` : `${visitedCount} of 9 pages`}
          </span>
        </div>
      )}

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-xs font-bold text-slate-600">
          <span>Configurator pages</span>
          <span className="text-slate-400 font-medium">{visitedCount} visited · {skipped.length} skipped</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {stepStatusList.map(step => step.isVisited ? (
            <div key={step.id} className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 flex items-center gap-2 min-w-0">
              <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold shrink-0">✓</div>
              <span className="text-xs font-bold text-emerald-950 truncate">{step.id}. {step.label}</span>
            </div>
          ) : (
            <div key={step.id} className="p-2.5 rounded-xl border border-amber-200 bg-amber-50/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-5 h-5 rounded-full bg-amber-400 text-white flex items-center justify-center text-[10px] font-bold shrink-0">↷</div>
                <span className="text-xs font-bold text-amber-950 truncate">{step.id}. {step.label}</span>
              </div>
              <span className="text-[10px] font-extrabold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded shrink-0">Skipped</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        <div className="p-2.5 bg-white rounded-xl border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">Time spent</span>
          <span className="text-xs font-extrabold text-slate-700">{journey.totalTimeSpent || 0}s</span>
        </div>
        <div className="p-2.5 bg-white rounded-xl border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">Last step</span>
          <span className="text-xs font-extrabold text-slate-700 truncate block">{journey.lastStep || 'None'}</span>
        </div>
        <div className="p-2.5 bg-white rounded-xl border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">Education</span>
          <span className="text-xs font-extrabold text-slate-700 truncate block">{formatEducation(journey.educationType)}</span>
        </div>
        <div className="p-2.5 bg-white rounded-xl border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">Package</span>
          <span className="text-xs font-extrabold text-slate-700 capitalize truncate block">{journey.packageType || '—'}</span>
        </div>
      </div>

      {skipped.length > 0 && (
        <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-100 text-xs text-amber-800">
          <span className="font-bold">Skipped pages:</span> {skipped.map(s => s.label).join(', ')}
        </div>
      )}
    </div>
  );
};

// Has this visitor used a configurator (or ordered)? Otherwise they are a studentlife.dk-only visitor.
const usedConfigurator = (data, journeys) => Boolean(journeys?.length || data?.orders?.length || data?.siteActivity?.firstConfiguratorAt);
const ConfiguratorHeading = () => (
  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 pt-1">
    <span className="w-2 h-2 rounded-full bg-indigo-500" /> Then in the configurator
  </h3>
);

const VisitorOverviewTab = ({ data, journeys, selectedJourney, onSelectJourney, formatDate, formatDateTime }) => {
  const journey = journeys[selectedJourney] || journeys[0];
  const purchasedOrders = uniquePurchasedOrders(Array.isArray(data.orders) ? data.orders : []);
  const totalSpentAmount = purchasedOrders.reduce((sum, o) => sum + parseOrderValue(o.value), 0);
  const currency = purchasedOrders[0]?.currency || data.orders?.[0]?.currency || 'DKK';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Visitor Data & Profile Card */}
      <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
        {(data.name || data.email || data.phone || data.school) && (
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-slate-50 via-sky-50/40 to-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-sky-600 text-white font-extrabold flex items-center justify-center text-xs shadow-sm shrink-0">
                {(data.name || 'V').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <span className="font-bold text-slate-900 text-sm block truncate">{data.name || 'Anonymous Visitor'}</span>
                <span className="text-[10px] text-slate-400 font-medium">{purchasedOrders.length > 0 ? 'Customer' : 'Lead'}</span>
              </div>
            </div>

            <div className="flex items-center gap-4 flex-wrap text-slate-600">
              {data.email && (
                <div className="flex items-center gap-1.5 font-medium">
                  <Mail className="w-3.5 h-3.5 text-sky-500" />
                  <a href={`mailto:${data.email}`} className="text-slate-700 hover:text-sky-600 hover:underline">{data.email}</a>
                </div>
              )}
              {data.phone && (
                <div className="flex items-center gap-1.5 font-medium">
                  <Phone className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-slate-700">{data.phone}</span>
                </div>
              )}
              {data.school && (
                <div className="flex items-center gap-1.5 font-medium">
                  <School className="w-3.5 h-3.5 text-purple-500" />
                  <span className="text-slate-700 font-semibold">{data.school}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Education</span>
            <span className="text-xs font-bold text-slate-700 block truncate">{data.educationType ? formatEducation(data.educationType) : '—'}</span>
          </div>
          <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Package</span>
            <span className="text-xs font-bold text-slate-700 block truncate capitalize">{data.packagePreference || '—'}</span>
          </div>
          <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">School</span>
            <span className="text-xs font-bold text-slate-700 block truncate" title={data.school || '—'}>{data.school || '—'}</span>
          </div>
        </div>
      </div>

      {/* 2. First what they did on studentlife.dk, then what they did in the configurator. */}
      <SiteActivityCard activity={data.siteActivity} formatDateTime={formatDateTime} wentToConfigurator={usedConfigurator(data, journeys)} />

      {usedConfigurator(data, journeys) && (
        <>
          {data.siteActivity?.visits?.length > 0 && <ConfiguratorHeading />}
          <JourneySelector journeys={journeys} visits={data.visits} selected={selectedJourney} onSelect={onSelectJourney} formatDateTime={formatDateTime} />
          {journey ? <JourneyCard journey={journey} /> : (
            <div className="p-5 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">No configurator steps recorded.</div>
          )}
        </>
      )}
      {!usedConfigurator(data, journeys) && !data.siteActivity?.visits?.length && (
        <div className="p-5 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">No activity recorded yet.</div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
          <p className="text-xs font-bold text-slate-500 uppercase">First Visit</p>
          <p className="text-sm font-bold text-slate-800 mt-1">{formatDate(data.firstVisitAt)}</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
          <p className="text-xs font-bold text-slate-500 uppercase">Last Visit</p>
          <p className="text-sm font-bold text-slate-800 mt-1">{formatDate(data.lastVisitAt)}</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
          <p className="text-xs font-bold text-slate-500 uppercase">Total Visits</p>
          <p className="text-sm font-bold text-slate-800 mt-1">{data.visitCount}</p>
        </div>
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
          <p className="text-xs font-bold text-emerald-600 uppercase">Total Spent</p>
          <p className="text-sm font-extrabold text-emerald-700 mt-1">{totalSpentAmount.toLocaleString()} {currency}</p>
        </div>
      </div>

      {purchasedOrders.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm">Order History ({purchasedOrders.length})</h3>
            <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg">
              Total Revenue: {totalSpentAmount.toLocaleString()} {currency}
            </span>
          </div>
          <div className="space-y-3">
            {purchasedOrders.map((order, i) => (
              <div key={order.id} className="p-4 rounded-xl border border-slate-200 flex justify-between items-center bg-white">
                <div>
                  <p className="font-bold text-slate-800 font-mono">{orderLabel(order)}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(order.createdAt)}{i === 0 && purchasedOrders.length > 1 ? ' · first order' : ''}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-600">{parseOrderValue(order.value).toLocaleString()} {order.currency || currency}</p>
                  <span className="text-[10px] uppercase font-bold px-2 py-1 rounded bg-emerald-100 text-emerald-700">{order.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const VisitorDetailPanel = ({ visitorId, onClose }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['visitor-details', visitorId],
    placeholderData: undefined, // never show another visitor/recording/configurator's data while loading
    queryFn: () => getVisitorDetails(visitorId),
    enabled: !!visitorId,
  });

  const { formatDate, formatDateTime } = useI18n();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedJourney, setSelectedJourney] = useState(0);
  const journeys = visitorJourneys(data);
  const journeyIndex = Math.min(selectedJourney, Math.max(journeys.length - 1, 0));

  const handlePlayRecording = (id) => {
    window.open(`/replay/${id}`, '_blank');
  };

  if (!visitorId) return null;

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed top-0 right-0 h-full w-full md:w-[600px] bg-white shadow-2xl z-50 border-l border-slate-200 flex flex-col">

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-sky-200 border-t-sky-500 rounded-full animate-spin" />
          </div>
        ) : data ? (
          <>
            <div className="p-6 border-b border-slate-100 shrink-0">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-white text-xl font-bold shadow-lg">
                    {data.visitorId.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800 brand-text">{data.name || data.visitorId}</h2>
                    <p className="text-sm font-medium text-slate-500">
                      {(data.educationType ? formatEducation(data.educationType) : 'Unknown')} • {data.school || 'Unknown School'}
                    </p>
                    {data.name && data.email && (
                      <p className="text-xs text-slate-400 mt-0.5">{data.email}</p>
                    )}
                  </div>
                </div>
                <button onClick={onClose} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors">
                  <ChevronRight className="w-5 h-5 text-slate-600" />
                </button>
              </div>

              <div className="flex gap-2 bg-slate-100 p-1.5 rounded-xl">
                {['overview', 'timeline', 'recordings'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-2 text-sm font-bold rounded-lg capitalize transition-all relative ${activeTab === tab
                      ? 'bg-white text-sky-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                      }`}
                  >
                    {tab === 'recordings' && (
                      <span className="absolute top-0 right-2 w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                    )}
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'overview' && (
                <VisitorOverviewTab data={data} journeys={journeys} selectedJourney={journeyIndex} onSelectJourney={setSelectedJourney} formatDate={formatDate} formatDateTime={formatDateTime} />
              )}

              {activeTab === 'timeline' && (
                <div className="animate-fade-in space-y-4">
                  <SiteActivityCard activity={data.siteActivity} formatDateTime={formatDateTime} wentToConfigurator={usedConfigurator(data, journeys)} />
                  {usedConfigurator(data, journeys) && <>
                  {data.siteActivity?.visits?.length > 0 && <ConfiguratorHeading />}
                  <JourneySelector journeys={journeys} visits={data.visits} selected={journeyIndex} onSelect={setSelectedJourney} formatDateTime={formatDateTime} />
                  <div className="relative pl-4 border-l-2 border-slate-200 space-y-4">
                    {(journeys[journeyIndex]?.events || (Array.isArray(data.events) ? data.events : Object.values(data.events || {})).filter(isConfiguratorEvent))
                      .filter(event => !isHidden3DCrashEvent(event))
                      .map((event, i) => (
                      <div key={event.id || i} className="relative">
                        <div className="absolute -left-[21px] top-4 w-3 h-3 rounded-full bg-sky-500 ring-4 ring-white" />
                        <EventTimelineCard event={event} formatDateTime={formatDateTime} />
                      </div>
                    ))}
                  </div>
                  </>}
                </div>
              )}

              {activeTab === 'recordings' && (
                <div className="animate-fade-in space-y-4">
                  {data.recordings?.length > 0 ? (
                    data.recordings.map(rec => (
                      <div key={rec.id} className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-4 group hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-10 h-10 shrink-0 rounded-full bg-sky-50 flex items-center justify-center text-sky-600">
                            <Eye className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-800 truncate" title={rec.pageUrl}>
                              {rec.pageUrl || 'Configurator Session'}
                            </p>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">
                              {new Date(rec.createdAt).toLocaleString('da-DK', { timeZone: DISPLAY_TIME_ZONE })} • {Math.round(rec.duration / 1000)}s
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handlePlayRecording(rec.id)}
                          className="shrink-0 px-4 py-2 bg-sky-500 text-white font-bold text-sm rounded-lg hover:bg-sky-600 transition-colors flex items-center gap-2 shadow-sm"
                        >
                          <PlayCircle className="w-4 h-4" /> Play
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                      <PlayCircle className="w-12 h-12 mb-3 opacity-20" />
                      <p className="text-sm font-medium">No session recordings available.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="p-6 text-red-500 font-bold">Failed to load visitor details.</div>
        )}
      </div>
    </>
  );
};

const PAGE_SIZES = [10, 20, 50, 100];
const PACKAGE_FILTERS = [
  { value: '', label: 'All packages' },
  { value: 'premium', label: 'Premium' },
  { value: 'luksus', label: 'Luksus' },
  { value: 'standard', label: 'Standard' },
  { value: 'basic', label: 'Basic' },
  { value: 'none', label: 'No package chosen' },
];
const ORDER_FILTERS = [
  { value: '', label: 'All visitors' },
  { value: 'yes', label: 'Purchased' },
  { value: 'no', label: 'Not purchased' },
];
const selectCls = 'w-full min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium text-sm outline-none cursor-pointer focus:border-sky-500';

export default function VisitorsPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [eduFilter, setEduFilter] = useState('');
  const [pkgFilter, setPkgFilter] = useState('');
  const [orderFilter, setOrderFilter] = useState('');
  // Each person is in one section: configurator (incl. their studentlife.dk history) or website only.
  const [section, setSection] = useState('configurator');
  const isWebsite = section === 'website';

  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const selectedVisitorId = queryParams.get('id');

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['visitors', section, page, limit, search, eduFilter, pkgFilter, orderFilter],
    queryFn: () => getVisitors({ section, page, limit, search, ...(isWebsite ? {} : { educationType: eduFilter, packageType: pkgFilter, purchased: orderFilter }) }),
    placeholderData: keepPreviousData,
  });

  const { formatDate } = useI18n();
  const closePanel = () => navigate('/visitors', { replace: true });

  // Any filter change starts again at page 1.
  const setFilter = setter => value => { setter(value); setPage(1); };
  const hasFilters = Boolean(search || (!isWebsite && (eduFilter || pkgFilter || orderFilter)));
  const counts = data?.sectionCounts;
  const sectionTab = (key, label, hint, count) => (
    <button
      key={key}
      onClick={() => { setSection(key); setPage(1); }}
      className={`flex-1 sm:flex-none text-left px-4 py-2.5 rounded-xl border transition-all ${section === key ? 'bg-white border-sky-300 shadow-sm ring-2 ring-sky-100' : 'bg-transparent border-transparent hover:bg-white/60'}`}
    >
      <span className={`flex items-center gap-2 text-sm font-bold ${section === key ? 'text-slate-900' : 'text-slate-500'}`}>
        {label}
        {count !== undefined && <span className={`text-[11px] px-2 py-0.5 rounded-full ${section === key ? 'bg-sky-100 text-sky-700' : 'bg-slate-200 text-slate-600'}`}>{count.toLocaleString()}</span>}
      </span>
      <span className="block text-[11px] text-slate-400 font-medium">{hint}</span>
    </button>
  );
  const clearFilters = () => { setSearch(''); setEduFilter(''); setPkgFilter(''); setOrderFilter(''); setPage(1); };

  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;
  const firstRow = total === 0 ? 0 : (page - 1) * limit + 1;
  const lastRow = Math.min(page * limit, total);

  return (
    <div className="animate-fade-in pb-10">
      <PageHeader
        title="Visitor Intelligence"
        description="Comprehensive directory of all tracked users, sessions, and purchases"
        hideDateFilter={true}
      />

      <div className="card h-full flex flex-col p-0 overflow-hidden">

        {/* Sections: every person appears in exactly one. */}
        <div className="p-2 md:px-4 border-b border-slate-200 bg-slate-100/70 flex flex-col sm:flex-row gap-1">
          {sectionTab('configurator', 'Configurator', 'Used a configurator; includes what they did on studentlife.dk first', counts?.configurator)}
          {sectionTab('website', 'studentlife.dk', 'Only browsed the website, never opened a configurator', counts?.website)}
        </div>

        {/* Toolbar */}
        {/* Mobile: stacked. sm–lg: search row + 3 equal filters. xl: everything on one row. */}
        <div className="p-4 md:p-6 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-[minmax(260px,1.6fr)_repeat(3,minmax(0,1fr))] gap-3 items-center bg-slate-50/50">
          <div className="relative w-full sm:col-span-3 xl:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, email, ID or school..."
              value={search}
              onChange={e => setFilter(setSearch)(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 outline-none focus:border-sky-500 font-medium text-sm transition-all"
            />
          </div>

          {!isWebsite && <>
          <select value={eduFilter} onChange={e => setFilter(setEduFilter)(e.target.value)} className={selectCls} aria-label="Education filter">
            <option value="">All educations</option>
            {EDUCATION_LIST.map(edu => <option key={edu.value} value={edu.value}>{edu.label}</option>)}
          </select>
          <select value={pkgFilter} onChange={e => setFilter(setPkgFilter)(e.target.value)} className={selectCls} aria-label="Package filter">
            {PACKAGE_FILTERS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select value={orderFilter} onChange={e => setFilter(setOrderFilter)(e.target.value)} className={selectCls} aria-label="Order filter">
            {ORDER_FILTERS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          </>}
        </div>

        {/* Result summary */}
        <div className="px-4 md:px-6 py-2.5 border-b border-slate-100 flex items-center justify-between gap-3 text-xs font-semibold text-slate-500">
          <span className="flex items-center gap-2 min-w-0">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {isLoading ? 'Loading…' : `${total.toLocaleString()} visitor${total === 1 ? '' : 's'}${hasFilters ? ' match these filters' : ''}`}
            </span>
            {hasFilters && (
              <button onClick={clearFilters} className="shrink-0 font-bold text-sky-600 hover:text-sky-800">Clear filters</button>
            )}
          </span>
          {isFetching && !isLoading && <span className="text-sky-500 shrink-0">Updating…</span>}
        </div>

        {/* Table */}
        <div className="overflow-x-auto min-h-[500px]">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-100 text-slate-500 text-xs uppercase tracking-wider font-bold">
                <th className="p-4 font-bold">Visitor</th>
                {isWebsite ? <>
                  <th className="p-4 font-bold">Came from</th>
                  <th className="p-4 font-bold">Pages</th>
                  <th className="p-4 font-bold">Last page</th>
                </> : <>
                  <th className="p-4 font-bold">Education</th>
                  <th className="p-4 font-bold">Package</th>
                  <th className="p-4 font-bold">studentlife.dk</th>
                </>}
                <th className="p-4 font-bold">Visits</th>
                {!isWebsite && <th className="p-4 font-bold">Orders</th>}
                <th className="p-4 font-bold">Last Active</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={isWebsite ? 6 : 7} className="p-8 text-center">
                    <div className="flex justify-center"><div className="w-6 h-6 border-2 border-sky-200 border-t-sky-500 rounded-full animate-spin" /></div>
                  </td>
                </tr>
              ) : !data?.visitors?.length ? (
                <tr>
                  <td colSpan={isWebsite ? 6 : 7} className="p-12 text-center text-slate-400">
                    <Database className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p className="font-bold">{hasFilters ? 'No visitors match these filters.' : 'No visitors found.'}</p>
                    {hasFilters && <button onClick={clearFilters} className="mt-2 text-sm font-bold text-sky-600">Clear filters</button>}
                  </td>
                </tr>
              ) : (
                data.visitors.map(v => {
                  const orderCount = v.orders?.length || 0;
                  const contact = [v.email, v.phone].filter(Boolean).join(' • ');
                  return (
                    <tr
                      key={v.visitorId}
                      onClick={() => navigate(`/visitors?id=${v.visitorId}`)}
                      className="border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer group"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center font-bold transition-colors ${orderCount > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600 group-hover:bg-sky-100 group-hover:text-sky-600'}`}>
                            {(v.name || v.visitorId).substring(0, 2).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            {/* Known customers lead with their name; anonymous visitors with their ID. */}
                            {v.name ? (
                              <>
                                <span className="font-bold text-slate-800 text-sm truncate max-w-[320px]">{v.name}</span>
                                {contact && <span className="text-slate-500 text-xs truncate max-w-[320px]">{contact}</span>}
                                <span className="text-slate-400 text-[11px] font-mono truncate max-w-[320px]">{v.visitorId}</span>
                              </>
                            ) : (
                              <>
                                <span className="font-semibold text-slate-500 text-sm">Anonymous visitor</span>
                                <span className="text-slate-400 text-[11px] font-mono truncate max-w-[320px]">{v.visitorId}</span>
                              </>
                            )}
                            {v.school && <span className="text-slate-400 text-[11px] truncate max-w-[320px]">{v.school}</span>}
                          </div>
                        </div>
                      </td>
                      {isWebsite ? <>
                      <td className="p-4 text-xs">
                        {v.website?.landingSource ? (
                          <span className="font-semibold text-slate-700">{v.website.landingSource.source}<span className="text-slate-400 font-medium"> / {v.website.landingSource.medium}</span></span>
                        ) : <span className="text-slate-400">—</span>}
                        {v.website?.firstPage && <span className="block text-[11px] text-slate-400 truncate max-w-[200px]">landed on {v.website.firstPage}</span>}
                      </td>
                      <td className="p-4">
                        <span className="text-sm font-bold text-slate-700">{v.website?.pageViews ?? 0}</span>
                        <span className="text-[11px] text-slate-400 ml-1">({v.website?.pagesSeen ?? 0} different)</span>
                        {v.website?.clickedConfigurator && <span className="block mt-1 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded w-max">clicked to configurator</span>}
                      </td>
                      <td className="p-4 text-xs">
                        <span className="font-semibold text-slate-700 block truncate max-w-[220px]" title={v.website?.lastPage}>{v.website?.lastPageTitle || v.website?.lastPage || '—'}</span>
                        {v.website?.lastPageTitle && <span className="text-[11px] text-slate-400 block truncate max-w-[220px]">{v.website.lastPage}</span>}
                      </td>
                      </> : <>
                      <td className="p-4">
                        {v.educationType ? (
                          <span className={`badge ${eduBadgeMap[v.educationType] || eduBadgeMap[formatEducation(v.educationType)] || 'bg-slate-100 text-slate-700'}`}>
                            {formatEducation(v.educationType)}
                          </span>
                        ) : <span className="text-slate-400 text-sm">—</span>}
                      </td>
                      <td className="p-4">
                        {v.packagePreference ? (
                          <span className={`badge border ${pkgBadgeMap[v.packagePreference] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                            {v.packagePreference.charAt(0).toUpperCase() + v.packagePreference.slice(1)}
                          </span>
                        ) : <span className="text-slate-400 text-sm">—</span>}
                      </td>
                      <td className="p-4">
                        {v.website ? (
                          <span className="text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-1 rounded-lg inline-block" title={`Came via studentlife.dk${v.website.landingSource ? ` (${v.website.landingSource.source} / ${v.website.landingSource.medium})` : ''}`}>
                            {v.website.pageViews} page{v.website.pageViews === 1 ? '' : 's'} first
                          </span>
                        ) : <span className="text-slate-400 text-xs">direct</span>}
                      </td>
                      </>}
                      <td className="p-4">
                        <span className="text-sm font-bold text-slate-700">{v.visitCount}</span>
                        {v.isReturning && v.visitCount > 1 && <span className="ml-1.5 text-[10px] font-bold text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded">returning</span>}
                      </td>
                      {!isWebsite && <td className="p-4">
                        {orderCount > 0 ? (
                          <span className="badge badge-green font-bold flex items-center gap-1 w-max shadow-sm">
                            <ShoppingBag className="w-3.5 h-3.5" />
                            {orderCount > 1 ? `${orderCount} orders · ` : ''}{v.totalSpent.toLocaleString()} {v.currency || 'DKK'}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs font-medium">No order</span>
                        )}
                      </td>}
                      <td className="p-4 text-xs font-medium text-slate-500 whitespace-nowrap">{formatDate(isWebsite ? (v.website?.lastSeenAt || v.lastVisitAt) : v.lastVisitAt)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-x-4 gap-y-2 flex-wrap text-sm font-medium text-slate-500">
            <span>Showing <span className="font-bold text-slate-700">{firstRow.toLocaleString()}–{lastRow.toLocaleString()}</span> of {total.toLocaleString()}</span>
            <label className="flex items-center gap-2">
              <span>Rows per page</span>
              <select
                value={limit}
                onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}
                className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm outline-none cursor-pointer"
              >
                {PAGE_SIZES.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-2 justify-between sm:justify-end">
            <span className="text-sm font-medium text-slate-500 mr-1">Page <span className="font-bold text-slate-700">{page}</span> of {pages}</span>
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="p-2 bg-white border border-slate-200 rounded-lg disabled:opacity-50 hover:bg-slate-50 transition-colors"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600" />
            </button>
            <button
              disabled={page >= pages}
              onClick={() => setPage(p => Math.min(pages, p + 1))}
              className="p-2 bg-white border border-slate-200 rounded-lg disabled:opacity-50 hover:bg-slate-50 transition-colors"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

      </div>

      <VisitorDetailPanel key={selectedVisitorId || 'none'} visitorId={selectedVisitorId} onClose={closePanel} />
    </div>
  );
}
