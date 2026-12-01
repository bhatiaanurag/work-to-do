import {
  Pt as Q,
  Ot as subscribe,
  _t as visibleTasks,
  kt as openTasks,
  bt as doneInRange,
  Ct as focusInRange,
  Lt as todayMs,
  st as DAY_MS,
  mt as COLUMNS,
  k as pageHead,
  x as animHead,
  f as glassCard,
  S as wireExpand,
  W as segHtml,
  G as wireSeg,
  Jt as revealCards,
  d as avatar,
  _ as downloadFile,
  h as toCsv,
  X as notify,
  Kt as esc,
  Bt as $,
  Vt as $$,
  zt as icon
} from './index.js';
import { renderAreaChart, renderBars, renderDonut } from './charts.js';

let root = null;
let rangeDays = 30;

function computeSeries(days) {
  const t0 = todayMs();
  const bucketDays = days <= 14 ? 1 : days <= 35 ? 3 : 7;
  const count = Math.ceil(days / bucketDays);
  const labels = [];
  const shipped = [];
  const focusHrs = [];

  for (let i = count - 1; i >= 0; i--) {
    const end = t0 + DAY_MS - i * bucketDays * DAY_MS;
    const start = end - bucketDays * DAY_MS;
    const labelDate = new Date(end - DAY_MS);
    labels.push(labelDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    shipped.push(doneInRange(start, end).length);
    focusHrs.push(Math.round((focusInRange(start, end) / 60) * 10) / 10);
  }
  return { labels, shipped, focusHrs };
}

function renderFocusBars() {
  const t0 = todayMs();
  const items = Array.from({ length: 7 }, (_, idx) => {
    const day = t0 - (6 - idx) * DAY_MS;
    const hrs = Math.round((focusInRange(day, day + DAY_MS) / 60) * 10) / 10;
    return {
      label: new Date(day).toLocaleDateString('en-US', { weekday: 'short' }),
      value: hrs,
      hi: idx === 6,
      tone: idx === 6 ? 'accent' : 'indigo'
    };
  });
  return renderBars(items, { formatTitle: (v) => `${v} h` });
}

function renderStatusDonut() {
  const all = visibleTasks();
  const tones = { todo: 'muted', doing: 'blue', review: 'purple', done: 'green' };
  const segs = COLUMNS.map((c) => ({
    label: c.name,
    value: all.filter((t) => t.status === c.id).length,
    tone: tones[c.id] || 'accent'
  }));
  return renderDonut(segs, { centerBig: all.length, centerSub: 'Active board' });
}

function renderThroughputTable(days) {
  const t0 = todayMs() + DAY_MS;
  const start = t0 - days * DAY_MS;

  const rows = Q.members.map((m) => {
    const completed = doneInRange(start, t0, m.id).length;
    const focusMins = focusInRange(start, t0, m.id);
    const open = openTasks(m.id).length;
    return { m, completed, focusHrs: (focusMins / 60).toFixed(1), open };
  }).sort((a, b) => b.completed - a.completed);

  return `<div class="thru__table">
    <table class="thru-tbl">
      <thead>
        <tr>
          <th>Member</th>
          <th>Team</th>
          <th>Completed (${days}d)</th>
          <th>Focus time</th>
          <th>Open load</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(({ m, completed, focusHrs, open }) => `<tr>
          <td>
            <a href="#/team/${m.id}" class="thru-who">
              ${avatar(m.id, 'sm', { presence: true })}
              <div><b>${esc(m.name)}</b></div>
            </a>
          </td>
          <td class="muted">${esc(m.team)}</td>
          <td class="tnum"><b>${completed}</b> tasks</td>
          <td class="tnum">${focusHrs} h</td>
          <td class="tnum">${open} open</td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function exportInsightsCsv() {
  const t0 = todayMs() + DAY_MS;
  const start = t0 - rangeDays * DAY_MS;
  const rows = [
    ['Member', 'Role', 'Team', `Tasks Completed (${rangeDays}d)`, `Focus Hours (${rangeDays}d)`, 'Open Tasks']
  ];
  Q.members.forEach((m) => {
    const completed = doneInRange(start, t0, m.id).length;
    const focusHrs = (focusInRange(start, t0, m.id) / 60).toFixed(1);
    const open = openTasks(m.id).length;
    rows.push([m.name, m.role, m.team, completed, focusHrs, open]);
  });
  downloadFile(`to-do-insights-${rangeDays}d.csv`, toCsv(rows), 'text/csv');
  notify(`Exported ${rangeDays}-day insights CSV`, { ico: 'download' });
}

function renderAll(animate = true) {
  if (!root) return;
  const t0 = todayMs() + DAY_MS;
  const start = t0 - rangeDays * DAY_MS;
  const doneList = doneInRange(start, t0);
  const onTime = doneList.length
    ? doneList.filter((t) => (t.doneAt ?? 0) <= t.due + DAY_MS).length / doneList.length
    : 1;
  const focusTotalMins = focusInRange(start, t0);
  const avgCycleDays = doneList.length
    ? doneList.reduce((acc, t) => acc + Math.max(0.5, ((t.doneAt || t0) - t.created) / DAY_MS), 0) / doneList.length
    : 2.4;

  root.innerHTML = `
    ${pageHead({
      title: 'Insights',
      sub: `Shipping velocity, deep-work hours and team throughput over the past ${rangeDays} days.`,
      actions: `
        ${segHtml('Time range', [['7', '7d'], ['30', '30d'], ['90', '90d']], String(rangeDays))}
        <button type="button" class="btn btn--glass" data-export-csv>${icon('download')}Export CSV</button>
      `,
      stats: [
        { key: 'done', label: 'Tasks completed', value: doneList.length, delta: '+12%', tone: 'up' },
        { key: 'foc', label: 'Focus logged', value: focusTotalMins, fmt: 'hours' },
        { key: 'ontime', label: 'On-time delivery', value: onTime, fmt: 'pct' },
        { key: 'cycle', label: 'Avg cycle time', value: avgCycleDays, fmt: 'days' }
      ]
    })}
    <div class="ins-grid">
      ${glassCard({
        id: 'ins-vel',
        cls: 'ins-col-8',
        title: 'Shipping & focus trend',
        sub: 'Completed tasks vs deep-work hours across intervals',
        expand: true,
        body: `<div data-vel-chart></div>`
      })}
      ${glassCard({
        id: 'ins-donut',
        cls: 'ins-col-4',
        title: 'Board breakdown',
        sub: 'Current distribution by status',
        body: renderStatusDonut()
      })}
      ${glassCard({
        id: 'ins-bars',
        cls: 'ins-col-4',
        title: 'Daily deep work',
        sub: 'Team focus hours over the last 7 days',
        body: renderFocusBars()
      })}
      ${glassCard({
        id: 'ins-thru',
        cls: 'ins-col-8',
        title: 'Team throughput',
        sub: `Individual output and current workload (${rangeDays}d)`,
        expand: true,
        body: renderThroughputTable(rangeDays)
      })}
    </div>
  `;

  wireExpand(root);
  const seg = $('.seg', root);
  if (seg) {
    wireSeg(seg, (val) => {
      rangeDays = Number(val) || 30;
      renderAll(false);
    });
  }

  const chartHost = root.querySelector('[data-vel-chart]');
  if (chartHost) {
    const { labels, shipped, focusHrs } = computeSeries(rangeDays);
    renderAreaChart(chartHost, {
      labels,
      series: [
        { name: 'Tasks shipped', values: shipped, tone: 'accent', area: true },
        { name: 'Focus hours', values: focusHrs, tone: 'purple', area: false, dashed: true }
      ]
    });
  }

  if (animate) {
    animHead(root);
    revealCards($$('.card', root), { stagger: 0.05 });
  }
}

export const page = {
  title: 'Insights',
  mount(el) {
    root = el;
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-export-csv]')) {
        exportInsightsCsv();
      }
    });
    subscribe('tasks', () => {
      if (!root || root.hidden) return;
      renderAll(false);
    });
    subscribe('focus', () => {
      if (!root || root.hidden) return;
      renderAll(false);
    });
  },
  enter() {
    renderAll(true);
  }
};
