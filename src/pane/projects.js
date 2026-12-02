import {
  Pt as Q,
  Ot as subscribe,
  vt as emit,
  wt as logActivity,
  Mt as getProject,
  Et as getMember,
  It as projectTasks,
  jt as projCompletion,
  pt as PROJ_STATUS,
  mt as COLUMNS,
  Lt as todayMs,
  st as DAY_MS,
  Dt as uid,
  k as pageHead,
  x as animHead,
  f as glassCard,
  W as segHtml,
  G as wireSeg,
  Jt as revealCards,
  Xt as wireLift,
  V as projIcon,
  J as avatarStack,
  d as avatar,
  z as prioBadge,
  b as emptyState,
  j as iconBtn,
  w as fmtDate,
  y as fmtDue,
  Kt as esc,
  Bt as $,
  Vt as $$,
  r as openNewProject,
  i as openNewTask,
  o as openTaskDrawer,
  c as toggleTaskDone,
  D as openFormModal,
  X as notify,
  zt as icon
} from './index.js';
import { renderSpark } from './charts.js';

let root = null;
let statusFilter = 'all';
let activeProjId = null;

function projectVelocity(projId) {
  const t0 = todayMs();
  return Array.from({ length: 7 }, (_, idx) => {
    const start = t0 - (6 - idx) * 7 * DAY_MS;
    const end = start + 7 * DAY_MS;
    return Q.tasks.filter((t) => t.projectId === projId && t.doneAt && t.doneAt >= start && t.doneAt < end).length;
  });
}

function renderIndex() {
  const projs = Q.projects.filter((p) => statusFilter === 'all' || p.status === statusFilter);
  const activeCount = Q.projects.filter((p) => p.status === 'active').length;
  const shippedCount = Q.projects.filter((p) => p.status === 'done').length;
  const avgPct = Q.projects.length
    ? Q.projects.reduce((acc, p) => acc + projCompletion(p.id), 0) / Q.projects.length
    : 0;

  return `
    ${pageHead({
      title: 'Projects',
      sub: 'Roadmaps, milestones and team ownership across every initiative.',
      actions: `<button type="button" class="btn btn--accent" data-new-proj>${icon('plus')}New project</button>`,
      stats: [
        { key: 'act', label: 'Active', value: activeCount },
        { key: 'avg', label: 'Avg completion', value: avgPct, fmt: 'pct' },
        { key: 'ship', label: 'Shipped', value: shippedCount }
      ]
    })}
    <div class="tfilter-wrap">
      <div class="tk-bar__chips">
        <button type="button" class="chip" data-pfilter="all" aria-pressed="${statusFilter === 'all'}">All (${Q.projects.length})</button>
        ${Object.entries(PROJ_STATUS).map(([k, label]) => `<button type="button" class="chip" data-pfilter="${k}" aria-pressed="${statusFilter === k}">${esc(label)}</button>`).join('')}
      </div>
    </div>
    ${projs.length ? `<div class="proj-grid">
      ${projs.map((p) => {
        const tasks = projectTasks(p.id);
        const done = tasks.filter((t) => t.status === 'done').length;
        const pct = Math.round(projCompletion(p.id) * 100);
        const msDone = p.milestones.filter((m) => m.done).length;
        return `<article class="card glass pcard hue--${p.hue}" data-lift>
          <div class="pcard__head">
            <a href="#/projects/${p.id}" class="pcard__lead">
              ${projIcon(p.id, 'lg')}
              <div>
                <h2 class="pcard__title">${esc(p.name)}</h2>
                <p class="pcard__status">${esc(PROJ_STATUS[p.status] || p.status)} · Target ${esc(fmtDate(p.due))}</p>
              </div>
            </a>
            ${iconBtn('star', p.starred ? 'Unpin from sidebar' : 'Pin to sidebar', `data-star="${p.id}"`, `ibtn--sm pcard__star${p.starred ? ' is-on' : ''}`)}
          </div>
          <p class="pcard__sum">${esc(p.summary)}</p>
          <div class="pcard__prog">
            <div class="pcard__prog-meta">
              <span>${done}/${tasks.length} tasks · ${msDone}/${p.milestones.length} milestones</span>
              <b>${pct}%</b>
            </div>
            <div class="pbar"><i style="width:${pct}%"></i></div>
          </div>
          <div class="pcard__foot">
            ${avatarStack(p.members, 'sm', 5)}
            ${renderSpark(projectVelocity(p.id), p.hue)}
          </div>
        </article>`;
      }).join('')}
    </div>` : `<section class="card glass">${emptyState(Q.projects.length ? 'No projects in this stage' : 'No projects yet', Q.projects.length ? 'Try another filter or start a new project.' : 'Click “New project” above to create your first project.', 'folder')}</section>`}
  `;
}

function renderDetail(proj) {
  const tasks = projectTasks(proj.id);
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const pct = projCompletion(proj.id);
  const lead = getMember(proj.lead);
  const t0 = todayMs();

  const tasksBody = tasks.length
    ? `<div class="tlist">${tasks.map((t) => {
        const late = t.status !== 'done' && t.due < t0;
        return `<div class="trow${t.status === 'done' ? ' is-done' : ''}" data-key="${t.id}">
          <input type="checkbox" class="check" data-check="${t.id}" ${t.status === 'done' ? 'checked' : ''} aria-label="Complete ${esc(t.title)}" />
          <button type="button" class="trow__main" data-open-task="${t.id}">
            <span class="trow__title">${esc(t.title)}</span>
            <span class="trow__meta">
              <span>${esc(COLUMNS.find((c) => c.id === t.status)?.name || t.status)}</span>
              <span class="trow__due${late ? ' is-late' : ''}">${esc(fmtDue(t.due, t.status === 'done'))}</span>
            </span>
          </button>
          ${prioBadge(t.priority)}
          ${avatar(t.assignee, 'sm')}
        </div>`;
      }).join('')}</div>`
    : emptyState('No tasks yet', 'Break this project down into actionable tasks.', 'tasks');

  const milestonesBody = `
    <ul class="tp__subs">
      ${proj.milestones.length ? proj.milestones.map((m) => `<li class="tp-sub">
        <label style="justify-content:space-between;width:100%">
          <span style="display:flex;align-items:center;gap:12px">
            <input type="checkbox" class="check" data-ms="${m.id}" ${m.done ? 'checked' : ''} />
            <span>${esc(m.title)}</span>
          </span>
          <small class="muted">${esc(fmtDate(m.due))}</small>
        </label>
      </li>`).join('') : `<li class="tp-none" style="padding:8px 0">No milestones added yet.</li>`}
    </ul>
  `;

  const teamBody = `<div class="set-list">
    ${proj.members.map((mId) => {
      const m = getMember(mId);
      if (!m) return '';
      return `<a href="#/team/${m.id}" class="set-row">
        <div class="row">
          ${avatar(m.id, 'md', { presence: true })}
          <div>
            <b>${esc(m.name)}${m.id === proj.lead ? ' · Lead' : ''}</b>
            <small>${esc(m.role)} · ${esc(m.city)}</small>
          </div>
        </div>
        ${icon('chevR')}
      </a>`;
    }).join('')}
  </div>`;

  return `
    ${pageHead({
      back: '#/projects',
      title: proj.name,
      sub: `${esc(proj.summary)}`,
      actions: `
        ${segHtml('Project status', Object.entries(PROJ_STATUS), proj.status, 'seg--sm')}
        <button type="button" class="btn btn--glass" data-star="${proj.id}">${icon('star')}${proj.starred ? 'Pinned' : 'Pin'}</button>
        <button type="button" class="btn btn--accent" data-proj-new-task="${proj.id}">${icon('plus')}Add task</button>
      `,
      stats: [
        { key: 'comp', label: 'Completion', value: pct, fmt: 'pct' },
        { key: 'open', label: 'Open tasks', value: tasks.length - doneCount },
        { key: 'ms', label: 'Milestones', value: proj.milestones.length }
      ]
    })}
    <div class="pdetail-grid">
      ${glassCard({
        id: 'proj-tasks',
        title: 'Project tasks',
        sub: `Led by ${esc(lead?.name || 'Team')} · Target ${esc(fmtDate(proj.due, true))}`,
        body: tasksBody
      })}
      <div style="display:grid;gap:var(--gap)">
        ${glassCard({
          id: 'proj-ms',
          title: 'Milestones',
          sub: 'Key checkpoints toward launch',
          tools: `<button type="button" class="btn btn--sm btn--glass" data-add-ms="${proj.id}">${icon('plus')}Milestone</button>`,
          body: milestonesBody
        })}
        ${glassCard({
          id: 'proj-team',
          title: 'Project team',
          sub: `${proj.members.length} contributors`,
          body: teamBody
        })}
      </div>
    </div>
  `;
}

function renderAll(animate = true) {
  if (!root) return;
  const proj = activeProjId ? getProject(activeProjId) : null;
  root.innerHTML = proj ? renderDetail(proj) : renderIndex();
  wireLift(root);

  const seg = $('.seg', root);
  if (seg && proj) {
    wireSeg(seg, (nextStatus) => {
      proj.status = nextStatus;
      logActivity('project', `marked ${proj.name} as ${PROJ_STATUS[nextStatus]}`, proj.id);
      emit('projects', 'activity');
      notify(`${proj.name} → ${PROJ_STATUS[nextStatus]}`, { ico: 'folder' });
    });
  }

  if (animate) {
    animHead(root);
    revealCards($$('.card', root), { stagger: 0.04 });
  }
}

export const page = {
  title: (params) => {
    const p = params?.[0] ? getProject(params[0]) : null;
    return p ? p.name : 'Projects';
  },
  mount(el) {
    root = el;

    el.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-new-proj]')) {
        openNewProject();
        return;
      }
      const pfilter = t.closest('[data-pfilter]');
      if (pfilter) {
        statusFilter = pfilter.dataset.pfilter;
        renderAll(false);
        return;
      }
      const starBtn = t.closest('[data-star]');
      if (starBtn) {
        const p = getProject(starBtn.dataset.star);
        if (p) {
          p.starred = !p.starred;
          emit('projects');
          notify(p.starred ? `Pinned ${p.name}` : `Unpinned ${p.name}`, { ico: 'star' });
          renderAll(false);
        }
        return;
      }
      const addTaskBtn = t.closest('[data-proj-new-task]');
      if (addTaskBtn) {
        openNewTask({ projectId: addTaskBtn.dataset.projNewTask });
        return;
      }
      const openTaskBtn = t.closest('[data-open-task]');
      if (openTaskBtn) {
        openTaskDrawer(openTaskBtn.dataset.openTask);
        return;
      }
      const addMsBtn = t.closest('[data-add-ms]');
      if (addMsBtn) {
        const p = getProject(addMsBtn.dataset.addMs);
        if (!p) return;
        const defDate = new Date(todayMs() + 14 * DAY_MS).toISOString().slice(0, 10);
        openFormModal({
          title: 'New milestone',
          submit: 'Add',
          fields: [
            { name: 'title', label: 'Milestone title', required: true, placeholder: 'Public beta sign-off', wide: true },
            { name: 'due', label: 'Target date', type: 'date', value: defDate, wide: true }
          ],
          onSubmit: (vals) => {
            const [y, m, d] = vals.due.split('-').map(Number);
            p.milestones.push({
              id: uid('ms'),
              title: vals.title,
              due: new Date(y, m - 1, d, 17, 0).getTime(),
              done: false
            });
            logActivity('project', `added milestone “${vals.title}”`, p.id);
            emit('projects', 'activity');
            notify(`Added milestone “${vals.title}”`, { ico: 'flag' });
          }
        });
      }
    });

    el.addEventListener('change', (e) => {
      const chk = e.target.closest('[data-check]');
      if (chk) {
        const task = Q.tasks.find((item) => item.id === chk.dataset.check);
        if (task) toggleTaskDone(task, chk.checked);
        return;
      }
      const msChk = e.target.closest('[data-ms]');
      if (msChk && activeProjId) {
        const p = getProject(activeProjId);
        const ms = p?.milestones.find((m) => m.id === msChk.dataset.ms);
        if (ms) {
          ms.done = msChk.checked;
          emit('projects');
          notify(ms.done ? `Completed milestone: ${ms.title}` : `Reopened ${ms.title}`, { ico: 'check' });
        }
      }
    });

    subscribe('projects', () => {
      if (!root || root.hidden) return;
      renderAll(false);
    });
    subscribe('tasks', () => {
      if (!root || root.hidden) return;
      renderAll(false);
    });
  },
  enter({ params }) {
    activeProjId = params[0] || null;
    renderAll(true);
  }
};
