import {
  Pt as Q,
  Ot as subscribe,
  Tt as getMe,
  Et as getMember,
  xt as dueToday,
  At as overdueTasks,
  kt as openTasks,
  St as eventsOnDay,
  bt as doneInRange,
  Ct as focusInRange,
  jt as projCompletion,
  Lt as todayMs,
  st as DAY_MS,
  Q as activeSession,
  Z as timerText,
  et as isPaused,
  at as startFocus,
  nt as pauseFocus,
  it as resumeFocus,
  ot as stopFocus,
  tt as subscribeFocus,
  k as pageHead,
  x as animHead,
  f as glassCard,
  S as wireExpand,
  Jt as revealCards,
  Xt as wireLift,
  d as avatar,
  V as projIcon,
  B as projChip,
  z as prioBadge,
  b as emptyState,
  E as fmtTime,
  T as fmtTimeRange,
  U as fmtRel,
  y as fmtDue,
  Kt as esc,
  Bt as $,
  Vt as $$,
  i as openNewTask,
  n as openNewEvent,
  o as openTaskDrawer,
  a as openEventDrawer,
  c as toggleTaskDone,
  ft as prioRank,
  zt as icon
} from './index.js';

let root = null;
const unsubs = [];

function greetingText() {
  const hr = new Date().getHours();
  const first = (getMe()?.name || 'Anurag').split(' ')[0];
  if (hr < 12) return `Good morning, ${first}`;
  if (hr < 18) return `Good afternoon, ${first}`;
  return `Good evening, ${first}`;
}

function renderRingsCard() {
  const t0 = todayMs();
  const doneToday = doneInRange(t0, t0 + DAY_MS, Q.me).length;
  const dueCount = Math.max(4, dueToday(Q.me).length + doneToday);
  const focusMins = focusInRange(t0, t0 + DAY_MS, Q.me);
  const focusGoal = 90;
  const evs = eventsOnDay(t0).filter((e) => e.kind !== 'holiday' && e.attendees.includes(Q.me));
  const now = Date.now();
  const doneEvs = evs.filter((e) => e.end <= now).length;
  const totalEvs = Math.max(1, evs.length);

  const ringArc = (r, ratio, colorVar) => {
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0.06, Math.min(1, ratio));
    return `<circle cx="73" cy="73" r="${r}" stroke="var(--well)" stroke-width="11" />
      <circle cx="73" cy="73" r="${r}" stroke="var(${colorVar})" stroke-width="11" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - clamped)).toFixed(1)}" />`;
  };

  return `<div class="rings-wrap">
    <svg class="rings-svg" viewBox="0 0 146 146" aria-hidden="true">
      ${ringArc(58, doneToday / dueCount, '--ring-tasks')}
      ${ringArc(42, focusMins / focusGoal, '--ring-focus')}
      ${ringArc(26, doneEvs / totalEvs, '--ring-meet')}
    </svg>
    <div class="rings-legend">
      <div class="rings-row">
        <span class="rings-row__lead"><i class="rings-dot" style="background:var(--ring-tasks)"></i>Tasks closed</span>
        <span class="rings-val">${doneToday} <small>/ ${dueCount}</small></span>
      </div>
      <div class="rings-row">
        <span class="rings-row__lead"><i class="rings-dot" style="background:var(--ring-focus)"></i>Deep focus</span>
        <span class="rings-val">${focusMins} <small>/ ${focusGoal}m</small></span>
      </div>
      <div class="rings-row">
        <span class="rings-row__lead"><i class="rings-dot" style="background:var(--ring-meet)"></i>Sessions</span>
        <span class="rings-val">${doneEvs} <small>/ ${evs.length}</small></span>
      </div>
    </div>
  </div>`;
}

function renderMyTasksBody() {
  const mine = openTasks(Q.me)
    .sort((a, b) => (prioRank[a.priority] - prioRank[b.priority]) || (a.due - b.due))
    .slice(0, 6);

  if (!mine.length) {
    return emptyState('All clear for today', 'Every task assigned to you is complete.', 'check');
  }

  const t0 = todayMs();
  return `<div class="tlist">${mine.map((t) => {
    const late = t.due < t0;
    return `<div class="trow" data-key="${t.id}">
      <input type="checkbox" class="check" data-check="${t.id}" ${t.status === 'done' ? 'checked' : ''} aria-label="Mark ${esc(t.title)} done" />
      <button type="button" class="trow__main" data-open-task="${t.id}">
        <span class="trow__title">${esc(t.title)}</span>
        <span class="trow__meta">
          ${projChip(t.projectId)}
          <span class="trow__due${late ? ' is-late' : ''}">${esc(fmtDue(t.due, false))}</span>
        </span>
      </button>
      ${prioBadge(t.priority)}
    </div>`;
  }).join('')}</div>`;
}

function renderScheduleBody() {
  const t0 = todayMs();
  const now = Date.now();
  const evs = eventsOnDay(t0);
  if (!evs.length) {
    const nextHol = Q.events
      .filter((e) => e.kind === 'holiday' && e.start >= t0)
      .sort((a, b) => a.start - b.start)[0];
    const nextHolHtml = nextHol
      ? `<ul class="next__rest" style="margin-top:8px"><li>
          <button type="button" data-open-ev="${nextHol.id}">
            <span class="next__bar next__bar--holiday"></span>
            <span class="next__time">${esc(new Date(nextHol.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}</span>
            <span class="next__name">🎉 ${esc(nextHol.title)}</span>
          </button>
        </li></ul>`
      : '';
    return emptyState('No events today', 'Your schedule is clear — add your tasks anytime.', 'calendar') + nextHolHtml;
  }
  const upcoming = evs.filter((e) => e.end >= now);
  const hero = upcoming[0] || evs[evs.length - 1];
  const rest = evs.filter((e) => e.id !== hero.id).slice(0, 4);
  const isHeroHol = hero.kind === 'holiday';

  return `
    <button type="button" class="next-hero" data-open-ev="${hero.id}">
      <div class="next-hero__info">
        <span class="next-hero__time">${esc(isHeroHol ? 'All day · Festival & Holiday' : fmtTimeRange(hero.start, hero.end))}</span>
        <span class="next-hero__title">${isHeroHol ? '🎉 ' : ''}${esc(hero.title)}</span>
        <span class="next-hero__sub">${esc(hero.place || 'Workspace')}${isHeroHol ? '' : ` · ${hero.attendees.length} attending`}</span>
      </div>
      <span class="lead">${icon(hero.place === 'Video call' ? 'video' : 'calendar')}</span>
    </button>
    ${rest.length ? `<ul class="next__rest">${rest.map((e) => `<li>
      <button type="button" data-open-ev="${e.id}">
        <span class="next__bar next__bar--${e.kind}"></span>
        <span class="next__time">${esc(e.kind === 'holiday' ? 'All day' : fmtTime(e.start))}</span>
        <span class="next__name">${e.kind === 'holiday' ? '🎉 ' : ''}${esc(e.title)}</span>
      </button>
    </li>`).join('')}</ul>` : ''}
  `;
}

function renderFocusWidget() {
  const sess = activeSession();
  const mins = Q.settings.focusMinutes || 25;
  const topTask = openTasks(Q.me)[0];

  if (sess) {
    return `<div class="focus-box">
      <div class="focus-box__clock">
        <div>
          <p class="muted" style="font-size:13px">${isPaused() ? 'Paused' : 'In focus now'}</p>
          <div class="focus-box__digits" data-home-timer>${esc(timerText())}</div>
        </div>
        <div class="row">
          <button type="button" class="btn btn--glass btn--sm" data-focus-act="toggle">${icon(isPaused() ? 'play' : 'pause')}${isPaused() ? 'Resume' : 'Pause'}</button>
          <button type="button" class="btn btn--danger btn--sm" data-focus-act="stop">${icon('stop')}End</button>
        </div>
      </div>
    </div>`;
  }

  return `<div class="focus-box">
    <div class="focus-box__clock">
      <div>
        <p class="muted" style="font-size:13px">${topTask ? `Suggested: ${esc(topTask.title)}` : 'Hold notifications and work deeply'}</p>
        <div class="focus-box__digits">${mins}:00</div>
      </div>
      <button type="button" class="btn btn--accent" data-focus-start="${mins}" ${topTask ? `data-focus-task="${topTask.id}"` : ''}>${icon('focus')}Start</button>
    </div>
    <div class="focus-box__presets">
      ${[15, 25, 50].map((m) => `<button type="button" class="chip" data-focus-start="${m}">${m} min</button>`).join('')}
    </div>
  </div>`;
}

function renderActiveProjectsBody() {
  const active = Q.projects.filter((p) => p.status !== 'done').slice(0, 4);
  if (!active.length) {
    return emptyState('No projects yet', 'Create your first project to track progress and milestones.', 'folder');
  }
  return `<div class="pmini-list">${active.map((p) => {
    const pct = Math.round(projCompletion(p.id) * 100);
    return `<a href="#/projects/${p.id}" class="pmini hue--${p.hue}">
      <div class="pmini__top">
        ${projIcon(p.id, 'sm')}
        <span class="pmini__name">${esc(p.name)}</span>
        <span class="pmini__pct">${pct}%</span>
      </div>
      <div class="pbar"><i style="width:${pct}%"></i></div>
    </a>`;
  }).join('')}</div>`;
}

function renderActivityBody() {
  const items = Q.activity.slice(0, 6);
  if (!items.length) {
    return emptyState('No activity yet', 'Updates will appear here as you add projects and tasks.', 'sparkle');
  }
  return `<ul class="feed">${items.map((a) => {
    const whoName = getMember(a.who)?.name?.split(' ')[0] || 'Team';
    return `<li class="feed__item">
      ${avatar(a.who, 'sm', { presence: true })}
      <div>
        <p><b>${esc(whoName)}</b> ${esc(a.text)}</p>
        <small>${esc(fmtRel(a.at))}${a.projectId ? ` · <a href="#/projects/${a.projectId}" style="color:var(--accent-ink)">${esc(Q.projects.find((p) => p.id === a.projectId)?.name || '')}</a>` : ''}</small>
      </div>
    </li>`;
  }).join('')}</ul>`;
}

function buildMarkup() {
  const t0 = todayMs();
  const openMine = openTasks(Q.me).length;
  const lateMine = overdueTasks(Q.me).length;
  const focusToday = focusInRange(t0, t0 + DAY_MS, Q.me);
  const evCount = eventsOnDay(t0).filter((e) => e.kind !== 'holiday' && e.attendees.includes(Q.me)).length;

  const dateLine = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  return `
    ${pageHead({
      title: greetingText(),
      sub: `${esc(dateLine)} — ${lateMine ? `${lateMine} overdue, ` : ''}${openMine} open tasks on your plate.`,
      actions: `
        <button type="button" class="btn btn--glass" data-home-new-ev>${icon('calPlus')}Schedule</button>
        <button type="button" class="btn btn--accent" data-home-new-task>${icon('plus')}New task</button>
      `,
      stats: [
        { key: 'open', label: 'Open tasks', value: openMine },
        { key: 'focus', label: 'Focus today', value: focusToday, fmt: 'hours' },
        { key: 'events', label: 'Today’s sessions', value: evCount }
      ]
    })}
    <div class="home-grid">
      ${glassCard({
        id: 'home-rings',
        cls: 'home-col-5',
        title: 'Daily momentum',
        sub: 'Tasks, deep work and meetings today',
        body: `<div data-slot="rings">${renderRingsCard()}</div>`
      })}
      ${glassCard({
        id: 'home-focus',
        cls: 'home-col-7',
        title: 'Focus block',
        sub: 'Quiet notifications while you ship',
        body: `<div data-slot="focus">${renderFocusWidget()}</div>`
      })}
      ${glassCard({
        id: 'home-tasks',
        cls: 'home-col-7',
        title: 'Priority tasks',
        sub: 'Assigned to you across active projects',
        tools: `<a href="#/tasks" class="btn btn--sm btn--ghost">Board</a>`,
        expand: true,
        body: `<div data-slot="tasks">${renderMyTasksBody()}</div>`
      })}
      ${glassCard({
        id: 'home-next',
        cls: 'home-col-5',
        title: 'Up next',
        sub: 'Today on your calendar',
        tools: `<a href="#/calendar" class="btn btn--sm btn--ghost">Calendar</a>`,
        body: `<div data-slot="schedule">${renderScheduleBody()}</div>`
      })}
      ${glassCard({
        id: 'home-projects',
        cls: 'home-col-6',
        title: 'Active projects',
        sub: 'Completion across milestones and tasks',
        tools: `<a href="#/projects" class="btn btn--sm btn--ghost">All</a>`,
        body: `<div data-slot="projects">${renderActiveProjectsBody()}</div>`
      })}
      ${glassCard({
        id: 'home-feed',
        cls: 'home-col-6',
        title: 'Team pulse',
        sub: 'Latest updates across the workspace',
        expand: true,
        body: `<div data-slot="activity">${renderActivityBody()}</div>`
      })}
    </div>
  `;
}

function refreshSlots() {
  if (!root || root.hidden) return;
  const sRings = root.querySelector('[data-slot="rings"]');
  const sTasks = root.querySelector('[data-slot="tasks"]');
  const sSched = root.querySelector('[data-slot="schedule"]');
  const sProj = root.querySelector('[data-slot="projects"]');
  const sAct = root.querySelector('[data-slot="activity"]');
  const sFocus = root.querySelector('[data-slot="focus"]');
  if (sRings) sRings.innerHTML = renderRingsCard();
  if (sTasks) sTasks.innerHTML = renderMyTasksBody();
  if (sSched) sSched.innerHTML = renderScheduleBody();
  if (sProj) sProj.innerHTML = renderActiveProjectsBody();
  if (sAct) sAct.innerHTML = renderActivityBody();
  if (sFocus) sFocus.innerHTML = renderFocusWidget();
}

export const page = {
  title: 'Home',
  mount(el) {
    root = el;
    el.innerHTML = buildMarkup();
    wireExpand(el);
    wireLift(el);

    el.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-home-new-task]')) {
        openNewTask();
        return;
      }
      if (t.closest('[data-home-new-ev]')) {
        openNewEvent();
        return;
      }
      const taskBtn = t.closest('[data-open-task]');
      if (taskBtn) {
        openTaskDrawer(taskBtn.dataset.openTask);
        return;
      }
      const evBtn = t.closest('[data-open-ev]');
      if (evBtn) {
        openEventDrawer(evBtn.dataset.openEv);
        return;
      }
      const startBtn = t.closest('[data-focus-start]');
      if (startBtn) {
        startFocus(Number(startBtn.dataset.focusStart) || 25, startBtn.dataset.focusTask || undefined);
        return;
      }
      const focusAct = t.closest('[data-focus-act]');
      if (focusAct) {
        const act = focusAct.dataset.focusAct;
        if (act === 'toggle') isPaused() ? resumeFocus() : pauseFocus();
        else if (act === 'stop') stopFocus();
      }
    });

    el.addEventListener('change', (e) => {
      const chk = e.target.closest('[data-check]');
      if (!chk) return;
      const task = Q.tasks.find((item) => item.id === chk.dataset.check);
      if (task) toggleTaskDone(task, chk.checked);
    });

    unsubs.push(
      subscribe('tasks', refreshSlots),
      subscribe('events', refreshSlots),
      subscribe('projects', refreshSlots),
      subscribe('activity', refreshSlots),
      subscribe('focus', refreshSlots),
      subscribeFocus((ev) => {
        if (!root || root.hidden) return;
        if (ev === 'tick') {
          const d = root.querySelector('[data-home-timer]');
          if (d) d.textContent = timerText();
        } else {
          const sFocus = root.querySelector('[data-slot="focus"]');
          if (sFocus) sFocus.innerHTML = renderFocusWidget();
        }
      })
    );
  },
  enter({ first }) {
    if (!first) {
      refreshSlots();
    }
    animHead(root);
    revealCards($$('.card', root), { stagger: 0.05 });
  }
};
