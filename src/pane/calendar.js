import {
  Pt as Q,
  Ot as subscribe,
  St as eventsOnDay,
  Lt as todayMs,
  st as DAY_MS,
  lt as HOUR_MS,
  ct as KIND_LABELS,
  k as pageHead,
  x as animHead,
  W as segHtml,
  G as wireSeg,
  Jt as revealCards,
  j as iconBtn,
  E as fmtTime,
  T as fmtTimeRange,
  Kt as esc,
  Bt as $,
  Vt as $$,
  n as openNewEvent,
  a as openEventDrawer,
  zt as icon
} from './index.js';

let root = null;
let calMode = 'week';
let anchorDay = todayMs();
let selectedMonthDay = todayMs();

const START_HOUR = 8;
const END_HOUR = 19; // 11 hours * 60px = 660px

function startOfWeek(dayMs) {
  const d = new Date(dayMs);
  const dow = d.getDay();
  const weekStart = Q.settings.weekStart ?? 1; // 1 = Monday, 0 = Sunday
  const diff = (dow - weekStart + 7) % 7;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function rangeLabel() {
  if (calMode === 'month') {
    return new Date(anchorDay).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  const ws = startOfWeek(anchorDay);
  const we = ws + 6 * DAY_MS;
  const d1 = new Date(ws);
  const d2 = new Date(we);
  if (d1.getMonth() === d2.getMonth()) {
    return `${d1.toLocaleDateString('en-US', { month: 'short' })} ${d1.getDate()}–${d2.getDate()}, ${d1.getFullYear()}`;
  }
  return `${d1.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${d2.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

function renderWeekView() {
  const ws = startOfWeek(anchorDay);
  const t0 = todayMs();
  const days = Array.from({ length: 7 }, (_, i) => ws + i * DAY_MS);

  const headers = `<div class="cal-wk__corner"></div>` + days.map((d) => {
    const dt = new Date(d);
    const isToday = d === t0;
    return `<div class="cal-wk__head${isToday ? ' is-today' : ''}">
      <div class="cal-wk__dow">${dt.toLocaleDateString('en-US', { weekday: 'short' })}</div>
      <div class="cal-wk__num">${dt.getDate()}</div>
    </div>`;
  }).join('');

  let timeLabels = '';
  for (let h = START_HOUR; h <= END_HOUR; h++) {
    const top = (h - START_HOUR) * 60;
    const label = h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;
    if (h < END_HOUR) {
      timeLabels += `<span style="top:${top}px">${label}</span>`;
    }
  }

  const now = new Date();
  const nowHr = now.getHours() + now.getMinutes() / 60;
  const showNowLine = nowHr >= START_HOUR && nowHr <= END_HOUR;
  const nowTop = ((nowHr - START_HOUR) * 60).toFixed(1);

  const cols = days.map((d) => {
    const isToday = d === t0;
    const evs = eventsOnDay(d);
    const evHtml = evs.map((ev) => {
      const sd = new Date(ev.start);
      const sh = sd.getHours() + sd.getMinutes() / 60;
      const durMin = Math.max(25, (ev.end - ev.start) / 60000);
      const clampedStart = Math.max(START_HOUR, Math.min(END_HOUR - 0.5, sh));
      const top = (clampedStart - START_HOUR) * 60;
      const height = Math.max(26, Math.min((END_HOUR - clampedStart) * 60, durMin));
      return `<button type="button" class="cal-ev cal-ev--${ev.kind}" data-ev="${ev.id}" style="top:${top.toFixed(1)}px;height:${height.toFixed(1)}px" title="${esc(`${ev.title} (${fmtTimeRange(ev.start, ev.end)})`)}">
        <b>${esc(ev.title)}</b>
        ${height >= 42 ? `<small>${esc(fmtTime(ev.start))}${ev.place ? ` · ${esc(ev.place)}` : ''}</small>` : ''}
      </button>`;
    }).join('');

    return `<div class="cal-wk__day${isToday ? ' is-today' : ''}" data-day-col="${d}">
      ${isToday && showNowLine ? `<span class="cal-now" style="top:${nowTop}px"></span>` : ''}
      ${evHtml}
    </div>`;
  }).join('');

  return `<section class="card glass cal-card">
    <div class="cal-wk__scroll">
      <div class="cal-wk">
        ${headers}
        <div class="cal-wk__times">${timeLabels}</div>
        ${cols}
      </div>
    </div>
  </section>`;
}

function renderMonthView() {
  const d = new Date(anchorDay);
  const year = d.getFullYear();
  const month = d.getMonth();
  const firstOfMonth = new Date(year, month, 1).getTime();
  const gridStart = startOfWeek(firstOfMonth);
  const t0 = todayMs();

  const weekStart = Q.settings.weekStart ?? 1;
  const dowNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const orderedDow = Array.from({ length: 7 }, (_, i) => dowNames[(weekStart + i) % 7]);

  const cells = Array.from({ length: 35 }, (_, i) => {
    const dayMs = gridStart + i * DAY_MS;
    const dt = new Date(dayMs);
    const isOut = dt.getMonth() !== month;
    const isToday = dayMs === t0;
    const isSelected = dayMs === selectedMonthDay;
    const evs = eventsOnDay(dayMs);

    return `<div class="cal-mo__cell${isOut ? ' is-out' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}" data-month-day="${dayMs}">
      <span class="cal-mo__date">${dt.getDate()}</span>
      ${evs.slice(0, 3).map((e) => `<button type="button" class="cal-mo__pill" data-ev="${e.id}">${esc(fmtTime(e.start))} ${esc(e.title)}</button>`).join('')}
      ${evs.length > 3 ? `<small class="cal-mo__more muted">+${evs.length - 3} more</small>` : ''}
      ${evs.length ? `<div class="cal-mo__dots" aria-hidden="true">${evs.slice(0, 4).map((e) => `<i class="cal-mo__dot cal-mo__dot--${e.kind}"></i>`).join('')}</div>` : ''}
    </div>`;
  }).join('');

  const selDate = new Date(selectedMonthDay);
  const selTitle = selDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const selEvs = eventsOnDay(selectedMonthDay);

  return `<section class="card glass cal-card cal-card--mo">
    <div class="cal-mo">
      ${orderedDow.map((n) => `<div class="cal-mo__dow">${n}</div>`).join('')}
      ${cells}
    </div>
    <div class="cal-mo__agenda">
      <div class="cal-mo__agenda-head">
        <div>
          <h3>${esc(selTitle)}</h3>
          <small class="muted">${selEvs.length ? `${selEvs.length} scheduled` : 'Open day'}</small>
        </div>
        <button type="button" class="btn btn--sm btn--glass" data-new-ev-day="${selectedMonthDay}">${icon('plus')}Add</button>
      </div>
      ${selEvs.length ? `<ul class="next__rest">${selEvs.map((e) => `<li>
        <button type="button" data-ev="${e.id}">
          <span class="next__bar next__bar--${e.kind}"></span>
          <span class="next__time">${esc(fmtTime(e.start))}</span>
          <span class="next__name">${esc(e.title)}</span>
        </button>
      </li>`).join('')}</ul>` : `<p class="muted cal-mo__empty">No events on this day. Tap Add to schedule one.</p>`}
    </div>
  </section>`;
}

function updateCalendarBody() {
  if (!root) return;
  const body = root.querySelector('[data-cal-body]');
  const label = root.querySelector('[data-cal-range]');
  if (label) label.textContent = rangeLabel();
  if (body) {
    body.innerHTML = calMode === 'week' ? renderWeekView() : renderMonthView();
    if (calMode === 'week' && window.innerWidth <= 760) {
      const scroller = body.querySelector('.cal-wk__scroll');
      const todayCol = body.querySelector('.cal-wk__day.is-today');
      if (scroller && todayCol) {
        scroller.scrollLeft = Math.max(0, todayCol.offsetLeft - 56);
      }
    }
  }
}

function buildView() {
  const t0 = todayMs();
  const ws = startOfWeek(t0);
  const weekEvs = Q.events.filter((e) => e.start >= ws && e.start < ws + 7 * DAY_MS);
  const focusBlocks = weekEvs.filter((e) => e.kind === 'focus').length;
  const reviews = weekEvs.filter((e) => e.kind === 'review' || e.kind === 'deadline').length;

  return `
    ${pageHead({
      title: 'Calendar',
      sub: 'Click any event for details, or click an open slot on the grid to schedule.',
      actions: `
        <div class="cal-nav">
          ${iconBtn('chevL', 'Previous', 'data-cal-nav="-1"', 'ibtn--glass')}
          <button type="button" class="btn btn--glass btn--sm" data-cal-today>Today</button>
          ${iconBtn('chevR', 'Next', 'data-cal-nav="1"', 'ibtn--glass')}
          <span class="cal-range" data-cal-range>${esc(rangeLabel())}</span>
        </div>
        ${segHtml('Calendar view', [['week', 'Week'], ['month', 'Month']], calMode)}
        <button type="button" class="btn btn--accent" data-new-ev>${icon('calPlus')}New event</button>
      `,
      stats: [
        { key: 'wk', label: 'This week', value: weekEvs.length },
        { key: 'focus', label: 'Focus blocks', value: focusBlocks },
        { key: 'rev', label: 'Reviews & milestones', value: reviews }
      ]
    })}
    <div class="tk-bar__chips" style="margin-bottom:var(--gap)">
      ${Object.entries(KIND_LABELS).map(([k, name]) => `<span class="ep__kind ep__kind--${k}">${esc(name)}</span>`).join('')}
    </div>
    <div data-cal-body></div>
  `;
}

export const page = {
  title: 'Calendar',
  mount(el) {
    root = el;
    anchorDay = todayMs();
    el.innerHTML = buildView();
    updateCalendarBody();

    const seg = $('.seg', el);
    if (seg) {
      wireSeg(seg, (val) => {
        calMode = val;
        updateCalendarBody();
      });
    }

    el.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-new-ev]')) {
        openNewEvent();
        return;
      }
      const addDayBtn = t.closest('[data-new-ev-day]');
      if (addDayBtn) {
        openNewEvent({ start: Number(addDayBtn.dataset.newEvDay) + 10 * HOUR_MS });
        return;
      }
      if (t.closest('[data-cal-today]')) {
        anchorDay = todayMs();
        selectedMonthDay = anchorDay;
        updateCalendarBody();
        return;
      }
      const nav = t.closest('[data-cal-nav]');
      if (nav) {
        const dir = Number(nav.dataset.calNav);
        if (calMode === 'week') {
          anchorDay += dir * 7 * DAY_MS;
        } else {
          const dt = new Date(anchorDay);
          dt.setMonth(dt.getMonth() + dir);
          anchorDay = dt.getTime();
          selectedMonthDay = new Date(dt.getFullYear(), dt.getMonth(), 1).getTime();
        }
        updateCalendarBody();
        return;
      }
      const evBtn = t.closest('[data-ev]');
      if (evBtn) {
        openEventDrawer(evBtn.dataset.ev);
        return;
      }
      const monthCell = t.closest('[data-month-day]');
      if (monthCell && window.innerWidth <= 760) {
        selectedMonthDay = Number(monthCell.dataset.monthDay);
        updateCalendarBody();
        return;
      }
      const dayCol = t.closest('[data-day-col]');
      if (dayCol) {
        const rect = dayCol.getBoundingClientRect();
        const relY = Math.max(0, e.clientY - rect.top);
        const snappedHr = START_HOUR + Math.floor((relY / 60) * 2) / 2;
        const start = Number(dayCol.dataset.dayCol) + snappedHr * HOUR_MS;
        openNewEvent({ start });
      }
    });

    subscribe('events', () => {
      if (!root || root.hidden) return;
      updateCalendarBody();
    });
  },
  enter() {
    updateCalendarBody();
    animHead(root);
    revealCards($$('.glass', root), { stagger: 0.05 });
  }
};
