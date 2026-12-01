import {
  Pt as Q,
  Ot as subscribe,
  vt as emit,
  wt as logActivity,
  Et as getMember,
  kt as openTasks,
  Rt as openHours,
  Ct as focusInRange,
  Lt as todayMs,
  st as DAY_MS,
  Dt as uid,
  gt as TEAMS,
  ut as PRESENCE,
  k as pageHead,
  x as animHead,
  W as segHtml,
  G as wireSeg,
  Jt as revealCards,
  Xt as wireLift,
  d as avatar,
  R as presenceLabel,
  B as projChip,
  b as emptyState,
  v as openDrawer,
  D as openFormModal,
  i as openNewTask,
  o as openTaskDrawer,
  p as closeDrawer,
  X as notify,
  Kt as esc,
  Vt as $$,
  zt as icon
} from './index.js';

let root = null;
let deptFilter = 'All';
let query = '';

function filteredMembers() {
  const q = query.trim().toLowerCase();
  return Q.members.filter((m) => {
    if (deptFilter !== 'All' && m.team !== deptFilter) return false;
    if (q && ![m.name, m.role, m.city, m.team].some((s) => s.toLowerCase().includes(q))) return false;
    return true;
  });
}

function openMemberDrawer(memberId) {
  const m = getMember(memberId);
  if (!m) return;
  const tasks = openTasks(m.id);
  const hrs = openHours(m.id);
  const pct = Math.min(100, Math.round((hrs / Math.max(1, m.capacity)) * 100));
  const t0 = todayMs();
  const wkFocus = focusInRange(t0 - 7 * DAY_MS, t0 + DAY_MS, m.id);

  openDrawer(
    `<div class="tp">
      <div class="row tp__person">
        ${avatar(m.id, 'xl', { presence: true })}
        <div class="tp__person-info">
          <h2 class="tp__title" style="padding-right:0">${esc(m.name)}</h2>
          <p class="muted" style="margin-top:4px">${esc(m.role)} · ${esc(m.team)}</p>
          <div style="margin-top:8px">${presenceLabel(m.presence)}</div>
        </div>
      </div>

      ${m.id === Q.me ? `<div class="tp__seg">${segHtml('Presence', Object.entries(PRESENCE), m.presence)}</div>` : ''}

      <dl class="tp__meta">
        <div><dt>Location</dt><dd>${icon('pin')}<span>${esc(m.city)} (${esc(m.tz)})</span></dd></div>
        <div><dt>Email</dt><dd>${icon('mail')}<span>${esc(m.email)}</span></dd></div>
        <div><dt>Committed load</dt><dd>${icon('clock')}<span>${hrs}h / ${m.capacity}h (${pct}%)</span></dd></div>
        <div><dt>Focus (7d)</dt><dd>${icon('focus')}<span>${(wkFocus / 60).toFixed(1)} h</span></dd></div>
      </dl>

      <section class="tp__block">
        <header><h3>Open tasks</h3><span class="badge">${tasks.length}</span></header>
        ${tasks.length ? `<div class="tlist">${tasks.slice(0, 6).map((t) => `<div class="trow">
          <button type="button" class="trow__main" data-drawer-task="${t.id}">
            <span class="trow__title">${esc(t.title)}</span>
            <span class="trow__meta">${projChip(t.projectId)}<span>${t.est}h est</span></span>
          </button>
        </div>`).join('')}</div>` : `<p class="tp-none">No open tasks assigned right now.</p>`}
      </section>

      <footer class="tp__foot">
        <button type="button" class="btn btn--accent" data-assign="${m.id}">${icon('plus')}Assign task</button>
      </footer>
    </div>`,
    {
      label: m.name,
      onClose: () => {
        if (location.hash.startsWith('#/team/')) {
          history.replaceState(null, '', '#/team');
        }
      },
      onMount: (drawerEl) => {
        const seg = drawerEl.querySelector('.seg');
        if (seg && m.id === Q.me) {
          wireSeg(seg, (val) => {
            m.presence = val;
            emit('members');
            notify(`Status set to ${PRESENCE[val]}`, { ico: 'user' });
          });
        }
        drawerEl.addEventListener('click', (e) => {
          const tb = e.target.closest('[data-drawer-task]');
          if (tb) {
            openTaskDrawer(tb.dataset.drawerTask);
            return;
          }
          const ab = e.target.closest('[data-assign]');
          if (ab) {
            closeDrawer();
            openNewTask({ assignee: ab.dataset.assign });
          }
        });
      }
    }
  );
}

function renderGrid() {
  if (!root) return;
  const gridWrap = root.querySelector('[data-team-grid]');
  const chipsWrap = root.querySelector('[data-team-chips]');
  if (chipsWrap) {
    chipsWrap.innerHTML = ['All', ...TEAMS]
      .map((t) => `<button type="button" class="chip" data-dept="${t}" aria-pressed="${deptFilter === t}">${esc(t)}</button>`)
      .join('');
  }
  if (!gridWrap) return;

  const list = filteredMembers();
  if (!list.length) {
    gridWrap.innerHTML = `<section class="card glass">${emptyState('No teammates found', 'Try another department or search term.', 'users')}</section>`;
    return;
  }

  gridWrap.innerHTML = `<div class="team-grid">
    ${list.map((m) => {
      const hrs = openHours(m.id);
      const count = openTasks(m.id).length;
      const pct = Math.min(100, Math.round((hrs / Math.max(1, m.capacity)) * 100));
      const hue = pct > 90 ? 'orange' : pct > 65 ? 'blue' : 'green';
      return `<button type="button" class="card glass mcard hue--${hue}" data-member="${m.id}" data-lift>
        <div class="mcard__top">
          ${avatar(m.id, 'lg', { presence: true })}
          <div style="min-width:0">
            <div class="mcard__name">${esc(m.name)}</div>
            <div class="mcard__role">${esc(m.role)}</div>
          </div>
        </div>
        <div class="mcard__meta">
          ${presenceLabel(m.presence)}
          <span>${esc(m.city)} · ${esc(m.tz)}</span>
        </div>
        <div class="mcard__load">
          <div class="mcard__meta">
            <span>${count} open tasks</span>
            <b class="tnum">${hrs}h / ${m.capacity}h</b>
          </div>
          <div class="pbar"><i style="width:${pct}%"></i></div>
        </div>
      </button>`;
    }).join('')}
  </div>`;
  wireLift(gridWrap);
}

function buildView() {
  const online = Q.members.filter((m) => m.presence === 'online' || m.presence === 'focus').length;
  const focusing = Q.members.filter((m) => m.presence === 'focus').length;
  const cities = new Set(Q.members.map((m) => m.city)).size;

  return `
    ${pageHead({
      title: 'Team',
      sub: 'Live presence, time zones and current sprint capacity across departments.',
      actions: `<button type="button" class="btn btn--accent" data-invite>${icon('userPlus')}Invite member</button>`,
      stats: [
        { key: 'tot', label: 'Members', value: Q.members.length },
        { key: 'on', label: 'Active now', value: online },
        { key: 'foc', label: 'In focus', value: focusing },
        { key: 'cit', label: 'Cities', value: cities }
      ]
    })}
    <div class="tk-bar">
      <div class="tk-bar__chips" data-team-chips></div>
      <div class="tk-bar__search">
        <input type="search" class="input tk-bar__input" data-team-search placeholder="Search people or city…" aria-label="Search team" value="${esc(query)}" />
      </div>
    </div>
    <div data-team-grid></div>
  `;
}

export const page = {
  title: 'Team',
  mount(el) {
    root = el;
    el.innerHTML = buildView();
    renderGrid();

    el.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-team-search]');
      if (inp) {
        query = inp.value;
        renderGrid();
      }
    });

    el.addEventListener('click', (e) => {
      const t = e.target;
      const dept = t.closest('[data-dept]');
      if (dept) {
        deptFilter = dept.dataset.dept;
        renderGrid();
        return;
      }
      const card = t.closest('[data-member]');
      if (card) {
        openMemberDrawer(card.dataset.member);
        return;
      }
      if (t.closest('[data-invite]')) {
        openFormModal({
          title: 'Invite teammate',
          submit: 'Send invite',
          fields: [
            { name: 'name', label: 'Full name', required: true, placeholder: 'Sora Takahashi', wide: true },
            { name: 'email', label: 'Work email', type: 'email', required: true, placeholder: 'sora@pane.app', wide: true },
            { name: 'role', label: 'Role', required: true, placeholder: 'Staff Engineer' },
            { name: 'team', label: 'Department', type: 'select', options: TEAMS.map((d) => [d, d]), value: 'Engineering' },
            { name: 'city', label: 'City', placeholder: 'Osaka', value: 'London' },
            { name: 'capacity', label: 'Weekly capacity (h)', type: 'number', value: 32, min: 10, max: 50 }
          ],
          onSubmit: (vals) => {
            const member = {
              id: uid('m'),
              name: vals.name,
              email: vals.email,
              role: vals.role,
              team: vals.team,
              photo: '',
              presence: 'online',
              city: vals.city || 'Remote',
              tz: 'GMT',
              capacity: Number(vals.capacity) || 32
            };
            Q.members.push(member);
            logActivity('member', `invited ${member.name} to ${member.team}`);
            emit('members', 'activity');
            notify(`Invited ${member.name}`, { ico: 'userPlus' });
          }
        });
      }
    });

    subscribe('members', () => {
      if (!root || root.hidden) return;
      renderGrid();
    });
    subscribe('tasks', () => {
      if (!root || root.hidden) return;
      renderGrid();
    });
  },
  enter({ params, first, same }) {
    if (!same) {
      renderGrid();
      animHead(root);
      revealCards($$('.glass', root), { stagger: 0.04 });
    }
    if (params[0]) {
      setTimeout(() => openMemberDrawer(params[0]), first ? 120 : 20);
    }
  }
};
