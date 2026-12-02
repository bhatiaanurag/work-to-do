import {
  Pt as Q,
  Ot as subscribe,
  _t as visibleTasks,
  At as overdueTasks,
  Lt as todayMs,
  mt as COLUMNS,
  ft as prioRank,
  k as pageHead,
  x as animHead,
  W as segHtml,
  G as wireSeg,
  Jt as revealCards,
  C as flipList,
  d as avatar,
  B as projChip,
  z as prioBadge,
  b as emptyState,
  j as iconBtn,
  y as fmtDue,
  Kt as esc,
  Bt as $,
  Vt as $$,
  i as openNewTask,
  o as openTaskDrawer,
  s as setTaskStatus,
  c as toggleTaskDone,
  zt as icon
} from './index.js';

let root = null;
let viewMode = 'board';
let filterProject = 'all';
let filterMine = false;
let searchQuery = '';
let draggedTaskId = null;

function filteredTasks() {
  const q = searchQuery.trim().toLowerCase();
  return visibleTasks()
    .filter((t) => {
      if (filterMine && t.assignee !== Q.me) return false;
      if (filterProject !== 'all' && t.projectId !== filterProject) return false;
      if (q && !t.title.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => (prioRank[a.priority] - prioRank[b.priority]) || (a.order - b.order));
}

function renderCard(t) {
  const t0 = todayMs();
  const late = t.status !== 'done' && t.due < t0;
  const subDone = t.subtasks.filter((s) => s.done).length;

  return `<article class="tk-card${t.status === 'done' ? ' is-done' : ''}" draggable="true" data-task-id="${t.id}" data-key="${t.id}">
    <div class="tk-card__top">
      ${projChip(t.projectId)}
      ${prioBadge(t.priority)}
    </div>
    <button type="button" class="tk-card__title" data-open="${t.id}">${esc(t.title)}</button>
    <div class="tk-card__foot">
      <div class="tk-card__meta">
        <span class="tk-card__due${late ? ' is-late' : ''}">${icon('calendar')}${esc(fmtDue(t.due, t.status === 'done'))}</span>
        ${t.subtasks.length ? `<span>${icon('tasks')}${subDone}/${t.subtasks.length}</span>` : ''}
        ${t.comments.length ? `<span>${icon('chat')}${t.comments.length}</span>` : ''}
      </div>
      ${avatar(t.assignee, 'xs')}
    </div>
  </article>`;
}

function renderBoard(tasks) {
  return `<div class="tk-board">
    ${COLUMNS.map((col) => {
      const colTasks = tasks.filter((t) => t.status === col.id);
      return `<section class="tk-col glass" data-col="${col.id}">
        <header class="tk-col__head">
          <div class="tk-col__title">
            <i class="tk-dot tk-dot--${col.id}"></i>
            <h2>${esc(col.name)}</h2>
            <span class="badge">${colTasks.length}</span>
          </div>
          ${iconBtn('plus', `Add to ${col.name}`, `data-add-col="${col.id}"`, 'ibtn--sm')}
        </header>
        <div class="tk-col__list" data-drop="${col.id}">
          ${colTasks.length ? colTasks.map(renderCard).join('') : `<p class="muted" style="font-size:13px;padding:12px 4px;text-align:center">Drop tasks here</p>`}
        </div>
      </section>`;
    }).join('')}
  </div>`;
}

function renderList(tasks) {
  if (!tasks.length) {
    return `<section class="card glass">${emptyState('No matching tasks', 'Try clearing a filter or adding a new task.', 'tasks')}</section>`;
  }
  const t0 = todayMs();
  return `<section class="card glass">
    <div class="tlist">
      ${tasks.map((t) => {
        const late = t.status !== 'done' && t.due < t0;
        return `<div class="trow${t.status === 'done' ? ' is-done' : ''}" data-key="${t.id}">
          <input type="checkbox" class="check" data-check="${t.id}" ${t.status === 'done' ? 'checked' : ''} aria-label="Complete ${esc(t.title)}" />
          <button type="button" class="trow__main" data-open="${t.id}">
            <span class="trow__title">${esc(t.title)}</span>
            <span class="trow__meta">
              ${projChip(t.projectId)}
              <span>${esc(COLUMNS.find((c) => c.id === t.status)?.name || t.status)}</span>
              <span class="trow__due${late ? ' is-late' : ''}">${esc(fmtDue(t.due, t.status === 'done'))}</span>
            </span>
          </button>
          ${prioBadge(t.priority)}
          ${avatar(t.assignee, 'sm')}
        </div>`;
      }).join('')}
    </div>
  </section>`;
}

function renderChips() {
  const activeProjs = Q.projects.filter((p) => p.status !== 'done');
  return `
    <button type="button" class="chip" data-filter-mine aria-pressed="${filterMine}">${icon('user')}Assigned to me</button>
    <button type="button" class="chip" data-filter-proj="all" aria-pressed="${filterProject === 'all'}">All projects</button>
    ${activeProjs.map((p) => `<button type="button" class="chip hue--${p.hue}" data-filter-proj="${p.id}" aria-pressed="${filterProject === p.id}"><i></i>${esc(p.name)}</button>`).join('')}
  `;
}

function renderContent(animate = false) {
  if (!root) return;
  const all = visibleTasks();
  const openEl = root.querySelector('[data-stat="open"] .stat__value b');
  const doingEl = root.querySelector('[data-stat="doing"] .stat__value b');
  const lateEl = root.querySelector('[data-stat="late"] .stat__value b');
  const openCount = all.filter((t) => t.status !== 'done').length;
  const doingCount = all.filter((t) => t.status === 'doing').length;
  const lateCount = overdueTasks().length;
  if (openEl) { openEl.textContent = String(openCount); openEl.dataset.count = String(openCount); }
  if (doingEl) { doingEl.textContent = String(doingCount); doingEl.dataset.count = String(doingCount); }
  if (lateEl) { lateEl.textContent = String(lateCount); lateEl.dataset.count = String(lateCount); }

  const contentEl = root.querySelector('[data-tk-content]');
  const chipsEl = root.querySelector('[data-tk-chips]');
  if (chipsEl) chipsEl.innerHTML = renderChips();
  if (!contentEl) return;

  const tasks = filteredTasks();
  const apply = () => {
    contentEl.innerHTML = viewMode === 'board' ? renderBoard(tasks) : renderList(tasks);
  };
  if (animate) flipList(contentEl, apply);
  else apply();
}

function buildView() {
  const all = visibleTasks();
  const open = all.filter((t) => t.status !== 'done').length;
  const inProg = all.filter((t) => t.status === 'doing').length;
  const late = overdueTasks().length;

  return `
    ${pageHead({
      title: 'Tasks',
      sub: 'Drag cards across stages or click any task to inspect subtasks and comments.',
      actions: `
        ${segHtml('View mode', [['board', 'Board'], ['list', 'List']], viewMode)}
        <button type="button" class="btn btn--accent" data-new-task>${icon('plus')}New task</button>
      `,
      stats: [
        { key: 'open', label: 'Open', value: open },
        { key: 'doing', label: 'In progress', value: inProg },
        { key: 'late', label: 'Overdue', value: late }
      ]
    })}
    <div class="tk-bar">
      <div class="tk-bar__chips" data-tk-chips>${renderChips()}</div>
      <div class="tk-bar__search">
        <input type="search" class="input tk-bar__input" data-tk-search placeholder="Filter tasks…" aria-label="Filter tasks" value="${esc(searchQuery)}" />
      </div>
    </div>
    <div data-tk-content></div>
  `;
}

export const page = {
  title: 'Tasks',
  mount(el) {
    root = el;
    el.innerHTML = buildView();
    renderContent(false);

    const seg = $('.seg', el);
    if (seg) {
      wireSeg(seg, (val) => {
        viewMode = val;
        renderContent(true);
      });
    }

    el.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-tk-search]');
      if (inp) {
        searchQuery = inp.value;
        renderContent(false);
      }
    });

    el.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-new-task]')) {
        openNewTask(filterProject !== 'all' ? { projectId: filterProject } : {});
        return;
      }
      const addCol = t.closest('[data-add-col]');
      if (addCol) {
        openNewTask({
          status: addCol.dataset.addCol,
          ...(filterProject !== 'all' ? { projectId: filterProject } : {})
        });
        return;
      }
      if (t.closest('[data-filter-mine]')) {
        filterMine = !filterMine;
        renderContent(true);
        return;
      }
      const projBtn = t.closest('[data-filter-proj]');
      if (projBtn) {
        filterProject = projBtn.dataset.filterProj;
        renderContent(true);
        return;
      }
      const openBtn = t.closest('[data-open]');
      if (openBtn) {
        openTaskDrawer(openBtn.dataset.open, {
          onClose: () => {
            if (location.hash.startsWith('#/tasks/')) {
              history.replaceState(null, '', '#/tasks');
            }
          }
        });
      }
    });

    el.addEventListener('change', (e) => {
      const chk = e.target.closest('[data-check]');
      if (!chk) return;
      const task = Q.tasks.find((item) => item.id === chk.dataset.check);
      if (task) toggleTaskDone(task, chk.checked);
    });

    // HTML5 Drag & Drop across Kanban columns
    el.addEventListener('dragstart', (e) => {
      const card = e.target.closest('.tk-card');
      if (!card) return;
      draggedTaskId = card.dataset.taskId;
      card.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedTaskId);
      }
    });

    el.addEventListener('dragend', (e) => {
      const card = e.target.closest('.tk-card');
      if (card) card.classList.remove('is-dragging');
      $$('.tk-col.is-over', el).forEach((c) => c.classList.remove('is-over'));
      draggedTaskId = null;
    });

    el.addEventListener('dragover', (e) => {
      const col = e.target.closest('.tk-col');
      if (!col || !draggedTaskId) return;
      e.preventDefault();
      $$('.tk-col', el).forEach((c) => c.classList.toggle('is-over', c === col));
    });

    el.addEventListener('drop', (e) => {
      const col = e.target.closest('.tk-col');
      if (!col) return;
      e.preventDefault();
      col.classList.remove('is-over');
      const id = draggedTaskId || e.dataTransfer?.getData('text/plain');
      const task = Q.tasks.find((item) => item.id === id);
      if (task && col.dataset.col && task.status !== col.dataset.col) {
        setTaskStatus(task, col.dataset.col);
      }
    });

    subscribe('tasks', () => {
      if (!root || root.hidden) return;
      renderContent(true);
    });
    subscribe('projects', () => {
      if (!root || root.hidden) return;
      renderContent(false);
    });
  },
  enter({ params, first, same }) {
    if (!same) {
      renderContent(false);
      animHead(root);
      revealCards($$('.glass', root), { stagger: 0.04 });
    }
    if (params[0]) {
      setTimeout(() => {
        openTaskDrawer(params[0], {
          onClose: () => {
            if (location.hash.startsWith('#/tasks/')) {
              history.replaceState(null, '', '#/tasks');
            }
          }
        });
      }, first ? 120 : 20);
    }
  }
};
