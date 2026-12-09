import type { DayAvailability, SlotAvailability } from '../lib/engine/types';
import { format, isRtl, type MessageKey, type Messages } from '../lib/i18n/messages';
import type { FulfilmentMethod } from '../lib/schemas';
import type { PublicHold } from '../lib/server/holds';
import type { WidgetPayload } from '../lib/server/widget-config';
import { addDays, weekdayOf } from '../lib/time/zoned';
import {
  escapeHtml as e,
  firstDayOfWeek,
  formatDate,
  formatMonth,
  formatTimeRange,
  timeZoneLabel,
  weekdayNames,
} from './format';
import { themeVariables, type SlotBrand } from './styles';

export type ViewStatus = 'loading' | 'ready' | 'saving' | 'error' | 'offline';

export interface ViewModel {
  payload: WidgetPayload;
  status: ViewStatus;
  method: FulfilmentMethod | null;
  month: string;
  focusedDate: string | null;
  selectedDate: string | null;
  hold: PublicHold | null;
  editing: boolean;
  errorKey: MessageKey | null;
  compact: boolean;
  brand: SlotBrand | null;
}

const svg = (path: string, size = 20, width = 2) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const ICON_CALENDAR = svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>');
const ICON_CHEV_LEFT = svg('<path d="m15 6-6 6 6 6"/>', 18);
const ICON_CHEV_RIGHT = svg('<path d="m9 6 6 6-6 6"/>', 18);
const ICON_CLOSE = svg('<path d="m6 6 12 12M18 6 6 18"/>', 18);
const ICON_CHECK = svg('<path d="m5 12 4.5 4.5L19 7"/>', 10, 3.5);

/** The closed-state button that opens the picker dialog. */
export function renderLauncherButton(title: string): string {
  return `<button type="button" class="ds-btn ds-open" data-action="open" aria-haspopup="dialog"><span class="ds-badge">${ICON_CALENDAR}</span><span class="ds-open-label">${e(title)}</span><span class="ds-open-chev">${ICON_CHEV_RIGHT}</span></button>`;
}

const WEEKDAY_INDEX = { sun: 7, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 } as const;

function slotLabel(vm: ViewModel, slot: { label: string | null; startUtc: string; endUtc: string; slotId: string }) {
  const { payload } = vm;
  if (slot.label) return slot.label;
  if (slot.slotId === 'day') return payload.messages['slot.allDay'];
  return formatTimeRange(slot.startUtc, slot.endUtc, payload.timezone, payload.locale, payload.hourCycle);
}

function holdTimeText(vm: ViewModel, hold: PublicHold): string {
  const m = vm.payload.messages;
  const date = formatDate(hold.localDate, vm.payload.locale, vm.payload.dateStyle);
  if (hold.slotId === 'day' || !hold.slotStartUtc || !hold.slotEndUtc) {
    return format(m['selection.confirmedDateOnly'], { date });
  }
  const label =
    vm.payload.availability?.days
      .find((d) => d.date === hold.localDate)
      ?.slots.find((s) => s.slotId === hold.slotId)?.label ?? null;
  const time = label ?? formatTimeRange(hold.slotStartUtc, hold.slotEndUtc, hold.timezone, vm.payload.locale, vm.payload.hourCycle);
  return format(m['selection.confirmed'], { date, time });
}

function renderMethods(vm: ViewModel): string {
  const m = vm.payload.messages;
  const offered = vm.payload.methods.filter((x) => x.available);
  if (offered.length < 2) return '';
  const buttons = offered
    .map(
      (x) =>
        `<button type="button" class="ds-btn" aria-pressed="${vm.method === x.method}" data-action="method" data-method="${x.method}">${e(m[`method.${x.method}`])}</button>`,
    )
    .join('');
  return `<fieldset><legend>${e(m['method.legend'])}</legend><div class="ds-methods">${buttons}</div></fieldset>`;
}

function dayAriaLabel(vm: ViewModel, date: string, day: DayAvailability | undefined): string {
  const m = vm.payload.messages;
  const text = formatDate(date, vm.payload.locale, 'full');
  if (day?.available) return text;
  const reasonKey = day?.reason ? (`reason.${day.reason}` as MessageKey) : 'calendar.unavailable';
  return `${text}, ${m[reasonKey in m ? reasonKey : 'calendar.unavailable']}`;
}

function renderCalendar(vm: ViewModel): string {
  const availability = vm.payload.availability;
  if (!availability) return '';
  const m = vm.payload.messages;
  const byDate = new Map(availability.days.map((d) => [d.date, d]));
  const firstDay = firstDayOfWeek(vm.payload.locale);
  const monthStart = `${vm.month}-01`;
  const offset = (WEEKDAY_INDEX[weekdayOf(monthStart)] - firstDay + 7) % 7;
  const gridStart = addDays(monthStart, -offset);
  const names = weekdayNames(vm.payload.locale, firstDay);
  const focus = vm.focusedDate ?? vm.selectedDate ?? availability.days.find((d) => d.available)?.date ?? monthStart;

  const rows: string[] = [];
  for (let week = 0; week < 6; week += 1) {
    const cells: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const date = addDays(gridStart, week * 7 + i);
      if (!date.startsWith(vm.month)) {
        cells.push('<td></td>');
        continue;
      }
      const day = byDate.get(date);
      const available = day?.available === true;
      const classes = ['ds-day', available ? 'is-available' : '', date === availability.today ? 'is-today' : '']
        .filter(Boolean)
        .join(' ');
      cells.push(
        `<td role="gridcell"><button type="button" class="${classes}" data-action="date" data-date="${date}" tabindex="${date === focus ? 0 : -1}" aria-selected="${date === vm.selectedDate}" aria-disabled="${!available}" aria-label="${e(dayAriaLabel(vm, date, day))}">${Number(date.slice(8))}</button></td>`,
      );
    }
    if (week >= 4 && cells.every((c) => c === '<td></td>')) break;
    rows.push(`<tr>${cells.join('')}</tr>`);
  }

  const canPrev = vm.month > availability.today.slice(0, 7);
  const canNext = vm.month < availability.latestDate.slice(0, 7);
  const header = names.map((n) => `<th scope="col" abbr="${e(n.long)}">${e(n.short)}</th>`).join('');
  return `<section><h4 class="ds-section-label">${e(m['date.label'])}</h4><div class="ds-cal">
    <div class="ds-cal-head">
      <button type="button" class="ds-btn" data-action="prev-month" aria-label="${e(m['calendar.previousMonth'])}" ${canPrev ? '' : 'aria-disabled="true"'}>${ICON_CHEV_LEFT}</button>
      <span class="ds-cal-title" id="ds-month">${e(formatMonth(vm.month, vm.payload.locale))}</span>
      <button type="button" class="ds-btn" data-action="next-month" aria-label="${e(m['calendar.nextMonth'])}" ${canNext ? '' : 'aria-disabled="true"'}>${ICON_CHEV_RIGHT}</button>
    </div>
    <table class="ds-grid" role="grid" aria-labelledby="ds-month"><thead><tr>${header}</tr></thead><tbody>${rows.join('')}</tbody></table>
  </div></section>`;
}

function renderSlot(vm: ViewModel, slot: SlotAvailability): string {
  const m = vm.payload.messages;
  const selected = vm.hold?.localDate === vm.selectedDate && vm.hold?.slotId === slot.slotId;
  let sub = '';
  if (!slot.available) {
    const key = slot.reason === 'fully_booked' ? 'slot.full' : (`reason.${slot.reason ?? 'closed'}` as MessageKey);
    sub = m[key in m ? key : 'calendar.unavailable'];
  } else if (vm.payload.showRemaining && slot.remaining !== null) {
    sub = format(m['slot.remaining'], { count: slot.remaining });
  }
  return `<button type="button" class="ds-btn" aria-pressed="${selected}" aria-disabled="${!slot.available}" data-action="slot" data-slot="${e(slot.slotId)}">${e(slotLabel(vm, slot))}${sub ? `<span class="ds-slot-sub">${e(sub)}</span>` : ''}</button>`;
}

function renderSlots(vm: ViewModel): string {
  if (!vm.selectedDate || vm.payload.slotMode === 'dateOnly') return '';
  const day = vm.payload.availability?.days.find((d) => d.date === vm.selectedDate);
  if (!day) return '';
  const m = vm.payload.messages;
  return `<fieldset class="ds-slot-panel"><legend>${e(m['time.label'])}<span class="ds-slot-date">${e(formatDate(day.date, vm.payload.locale, vm.payload.dateStyle))}</span></legend>
    <div class="ds-slots">${day.slots.map((s) => renderSlot(vm, s)).join('')}</div></fieldset>`;
}

function renderContext(vm: ViewModel): string {
  const { payload } = vm;
  const m = payload.messages;
  const lines = [format(m['timezone.note'], { timezone: timeZoneLabel(payload.timezone, payload.locale) })];
  if (vm.method === 'pickup' && payload.pickup) {
    lines.push(format(m['pickup.location'], { location: payload.pickup.locationName }));
    if (payload.pickup.locationAddress) lines.push(payload.pickup.locationAddress);
    if (payload.pickup.instructions) lines.push(payload.pickup.instructions);
  }
  if (vm.method === 'delivery' && payload.deliveryNote) lines.push(payload.deliveryNote);
  return `<div class="ds-context">${lines.map((l) => `<p class="ds-muted">${e(l)}</p>`).join('')}</div>`;
}

function renderStatus(vm: ViewModel): string {
  const m = vm.payload.messages;
  if (vm.status === 'offline') return `<div class="ds-alert" role="status">${e(m['state.offline'])}</div>`;
  if (vm.status === 'loading') return `<div class="ds-loading-overlay"><span class="ds-spinner" aria-hidden="true"></span></div>`;
  if (vm.status === 'error' || vm.errorKey) {
    return `<div class="ds-alert" data-tone="error" role="alert">${e(m[vm.errorKey ?? 'state.error'])} <button type="button" class="ds-link" data-action="retry">${e(m['state.retry'])}</button></div>`;
  }
  return '';
}

function renderHeader(vm: ViewModel): string {
  const m = vm.payload.messages;
  return `<div class="ds-head"><h3 class="ds-title">${e(m['widget.title'])}</h3></div>
    ${m['widget.subtitle'] ? `<p class="ds-muted">${e(m['widget.subtitle'])}</p>` : ''}
    ${m['widget.helper'] ? `<p class="ds-muted">${e(m['widget.helper'])}</p>` : ''}`;
}

const ICON_CLOCK = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 14);
const ICON_PIN = svg('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>', 14);
const ICON_TRUCK = svg('<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>', 14);

/** Locale-aware parts of a calendar date (YYYY-MM-DD), independent of the viewer's zone. */
function dateParts(localDate: string, locale: string) {
  const at = new Date(`${localDate}T12:00:00Z`);
  const fmt = (options: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(at);
    } catch {
      return new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options }).format(at);
    }
  };
  return {
    month: fmt({ month: 'short' }).replace('.', ''),
    day: fmt({ day: 'numeric' }),
    long: fmt({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
  };
}

function renderSummary(vm: ViewModel, hold: PublicHold, showChange: boolean): string {
  const m = vm.payload.messages;
  const removing = vm.status === 'saving';
  const parts = dateParts(hold.localDate, vm.payload.locale);
  const methodLabel = m[`method.${hold.method}` as MessageKey] ?? '';
  const timed = hold.slotId !== 'day' && hold.slotStartUtc && hold.slotEndUtc;
  const time = timed
    ? vm.payload.availability?.days.find((d) => d.date === hold.localDate)?.slots.find((s) => s.slotId === hold.slotId)?.label ??
      formatTimeRange(hold.slotStartUtc!, hold.slotEndUtc!, hold.timezone, vm.payload.locale, vm.payload.hourCycle)
    : m['slot.allDay'];
  return `<div class="ds-summary" role="group" aria-label="${e(holdTimeText(vm, hold))}">
    <span class="ds-date-tile" aria-hidden="true"><span class="ds-date-tile-month">${e(parts.month)}</span><span class="ds-date-tile-day">${e(parts.day)}</span></span>
    <span class="ds-summary-text">
      ${methodLabel ? `<span class="ds-chip">${hold.method === 'pickup' ? ICON_PIN : ICON_TRUCK}${e(methodLabel)}</span>` : ''}
      <span class="ds-summary-main">${e(parts.long)}</span>
      <span class="ds-summary-time">${ICON_CLOCK}<span>${e(time)}</span></span>
    </span>
    <span class="ds-summary-actions">${
      showChange ? `<button type="button" class="ds-btn ds-btn-sm" data-action="change" aria-haspopup="dialog">${e(m['selection.change'])}</button>` : ''
    }<button type="button" class="ds-btn ds-icon ds-ghost ds-remove" data-action="remove" aria-label="${e(m['selection.remove'])}" title="${e(m['selection.remove'])}" aria-disabled="${removing}" aria-busy="${removing}">${
      removing ? '<span class="ds-spinner" aria-hidden="true"></span>' : ICON_CLOSE
    }</button></span>
  </div>`;
}

export function renderWidget(vm: ViewModel, launcher = false): string {
  const { payload } = vm;
  const dir = isRtl(payload.locale) ? 'rtl' : 'ltr';
  const shell = (body: string) =>
    `<div class="ds ${payload.appearance.slotStyle === 'filled' ? 'ds-filled' : ''} ${vm.status === 'loading' ? 'is-loading' : ''}" dir="${dir}" lang="${e(payload.locale)}" style="${themeVariables(payload.appearance, vm.brand)}"><div class="ds-inner">${body}</div></div>`;

  if (launcher) {
    return shell(`${vm.hold ? renderSummary(vm, vm.hold, true) : renderLauncherButton(payload.messages['widget.title'])}${renderStatus(vm)}`);
  }
  if (vm.compact) return vm.hold ? shell(renderSummary(vm, vm.hold, false)) : '';
  if (vm.hold && !vm.editing) {
    return shell(`${renderHeader(vm)}${renderSummary(vm, vm.hold, true)}${renderContext(vm)}${renderStatus(vm)}`);
  }

  const availability = payload.availability;
  const noDates = availability !== null && !availability.days.some((d) => d.available);
  const requiredButUnavailable = payload.required && !payload.enabled && !vm.hold;
  return shell(`${renderHeader(vm)}${renderMethods(vm)}
    ${requiredButUnavailable ? `<div class="ds-alert" data-tone="error" role="alert">${e(payload.messages['state.empty'])}</div>` : ''}
    ${noDates && vm.status === 'ready' ? `<div class="ds-alert" role="status">${e(payload.messages['state.empty'])}</div>` : ''}
    ${vm.method && availability && !noDates ? `<div class="ds-picker">${renderCalendar(vm)}${renderSlots(vm)}</div>` : ''}
    ${vm.method && availability ? renderContext(vm) : ''}
    ${renderStatus(vm)}`);
}

export function renderPlaceholder(): string {
  const bone = (cls: string) => `<span class="ds-bone ${cls}"></span>`;
  // A month grid that starts mid-week, with the leading weekend-ish days dimmed.
  const days = Array.from({ length: 35 }, (_, i) => bone(i < 2 || i % 7 >= 5 ? 'is-dim' : '')).join('');
  return `<div class="ds ds-placeholder" aria-hidden="true">
    <div class="ds-skeleton">
      <div class="ds-sk-head">${bone('ds-sk-title')}${bone('ds-sk-sub')}</div>
      ${bone('ds-sk-label')}
      <div class="ds-sk-cal">
        <div class="ds-sk-cal-head">${bone('ds-sk-nav')}${bone('ds-sk-month')}${bone('ds-sk-nav')}</div>
        <div class="ds-sk-week">${Array.from({ length: 7 }, () => '<span><span class="ds-bone"></span></span>').join('')}</div>
        <div class="ds-sk-days">${days}</div>
      </div>
      ${bone('ds-sk-foot')}
    </div>
  </div>`;
}
