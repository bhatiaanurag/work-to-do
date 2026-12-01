import {
  Pt as Q,
  vt as emit,
  Nt as resetDemoData,
  Tt as getMe,
  O as getLook,
  K as setLook,
  F as subscribeLook,
  u as WALLPAPERS,
  l as ACCENTS,
  t as renderWallSvg,
  k as pageHead,
  x as animHead,
  f as glassCard,
  W as segHtml,
  G as wireSeg,
  Y as switchHtml,
  Jt as revealCards,
  m as confirmModal,
  _ as downloadFile,
  X as notify,
  Kt as esc,
  Vt as $$,
  zt as icon
} from './index.js';

let root = null;
let themeSeg = null;
let glassSeg = null;
let weekSeg = null;

function syncLookControls() {
  if (!root) return;
  const look = getLook();
  themeSeg?.select(look.theme, { silent: true });
  glassSeg?.select(look.glass, { silent: true });

  $$('[data-wall-pick]', root).forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.wallPick === look.wall));
  });
  $$('[data-accent-pick]', root).forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.accentPick === look.accent));
  });
  const solidSwitch = root.querySelector('input[name="solid"]');
  if (solidSwitch) solidSwitch.checked = !!look.solid;
}

function buildView() {
  const look = getLook();
  const s = Q.settings;

  const appearanceBody = `
    <div class="set-list">
      <div class="set-row">
        <div><b>Appearance</b><small>Light, dark or follow your device schedule</small></div>
        <div data-seg-theme>${segHtml('Theme', [['light', 'Light'], ['dark', 'Dark'], ['system', 'Auto']], look.theme, 'seg--sm')}</div>
      </div>
      <div class="set-row">
        <div><b>Glass material</b><small>Tinted adds contrast; Clear lets more wallpaper through</small></div>
        <div data-seg-glass>${segHtml('Glass style', [['tinted', 'Tinted'], ['clear', 'Clear']], look.glass, 'seg--sm')}</div>
      </div>
      <div class="set-row">
        <div><b>Solid surfaces</b><small>Turn off optical refraction and blur</small></div>
        ${switchHtml('solid', look.solid, 'Solid surfaces')}
      </div>
    </div>

    <div style="margin-top:16px">
      <p class="field__label" style="margin-bottom:10px">Accent colour</p>
      <div class="sw-row">
        ${ACCENTS.map(([id, name]) => `<button type="button" class="sw" data-accent-pick="${id}" aria-pressed="${look.accent === id}">
          <span class="sw__dot sw__dot--${id}"></span>
          <span>${esc(name)}</span>
        </button>`).join('')}
      </div>
    </div>

    <div style="margin-top:18px">
      <p class="field__label" style="margin-bottom:10px">Wallpaper</p>
      <div class="wp-grid">
        ${WALLPAPERS.map(([id, name]) => `<button type="button" class="wp" data-wall="${id}" data-wall-pick="${id}" aria-pressed="${look.wall === id}" aria-label="${esc(name)} wallpaper">
          ${renderWallSvg(`wp-${id}`, 'wp__svg')}
          <span class="wp__label">${esc(name)}</span>
        </button>`).join('')}
      </div>
    </div>
  `;

  const profileBody = `
    <form class="mform__grid" data-profile-form style="gap:12px">
      <label class="field field--wide">
        <span class="field__label">Your name</span>
        <input class="input" name="name" value="${esc(s.name)}" required />
      </label>
      <label class="field">
        <span class="field__label">Role</span>
        <input class="input" name="role" value="${esc(s.role)}" required />
      </label>
      <label class="field">
        <span class="field__label">Email</span>
        <input class="input" name="email" type="email" value="${esc(s.email)}" required />
      </label>
      <div class="field--wide" style="display:flex;justify-content:flex-end;margin-top:4px">
        <button type="submit" class="btn btn--accent btn--sm">${icon('check')}Save profile</button>
      </div>
    </form>
  `;

  const focusPrefsBody = `
    <div class="set-list">
      <div class="set-row">
        <div><b>Focus session length</b><small>Default timer when starting from toolbar or keyboard (F)</small></div>
        <select class="input set-select" name="focusMinutes">
          ${[15, 25, 45, 50, 90].map((m) => `<option value="${m}" ${s.focusMinutes === m ? 'selected' : ''}>${m} min</option>`).join('')}
        </select>
      </div>
      <div class="set-row">
        <div><b>Short break</b><small>Suggested rest after completing a block</small></div>
        <select class="input set-select" name="breakMinutes">
          ${[5, 10, 15].map((m) => `<option value="${m}" ${s.breakMinutes === m ? 'selected' : ''}>${m} min</option>`).join('')}
        </select>
      </div>
      <div class="set-row">
        <div><b>Start week on</b><small>Applies to Calendar week and month views</small></div>
        <div data-seg-week>${segHtml('Week start', [['1', 'Monday'], ['0', 'Sunday']], String(s.weekStart ?? 1), 'seg--sm')}</div>
      </div>
    </div>
  `;

  const notifyBody = `
    <div class="set-list">
      <div class="set-row">
        <div><b>Mentions & comments</b><small>Notify when a teammate tags you on a task</small></div>
        ${switchHtml('notify.mentions', s.notify.mentions, 'Mentions')}
      </div>
      <div class="set-row">
        <div><b>Due date reminders</b><small>Morning summary of tasks due today</small></div>
        ${switchHtml('notify.due', s.notify.due, 'Due dates')}
      </div>
      <div class="set-row">
        <div><b>Meeting nudges</b><small>5 minutes before video calls start</small></div>
        ${switchHtml('notify.meetings', s.notify.meetings, 'Meeting nudges')}
      </div>
      <div class="set-row">
        <div><b>Weekly digest</b><small>Friday recap of shipped work and milestones</small></div>
        ${switchHtml('notify.digest', s.notify.digest, 'Weekly digest')}
      </div>
    </div>
  `;

  const dataBody = `
    <div class="set-list">
      <div class="set-row">
        <div><b>Export workspace JSON</b><small>Download all projects, tasks, events and focus history</small></div>
        <button type="button" class="btn btn--glass btn--sm" data-export-json>${icon('download')}Export</button>
      </div>
      <div class="set-row">
        <div><b>Reset demo workspace</b><small>Restore original seeded tasks, projects and notifications</small></div>
        <button type="button" class="btn btn--danger btn--sm" data-reset-demo>${icon('refresh')}Reset data</button>
      </div>
    </div>
  `;

  return `
    ${pageHead({
      title: 'Settings',
      sub: 'Tune the liquid glass material, wallpaper, focus timer and workspace preferences.'
    })}
    <div class="set-grid">
      ${glassCard({
        id: 'set-look',
        cls: 'set-col-7',
        title: 'Look & glass',
        sub: 'Live preview across the entire workspace',
        body: appearanceBody
      })}
      <div class="set-col-5" style="display:grid;gap:var(--gap)">
        ${glassCard({
          id: 'set-profile',
          title: 'Profile',
          sub: 'Shown on tasks, comments and the sidebar',
          body: profileBody
        })}
        ${glassCard({
          id: 'set-focus',
          title: 'Focus & calendar',
          sub: 'Cadence for deep work and scheduling',
          body: focusPrefsBody
        })}
      </div>
      ${glassCard({
        id: 'set-notify',
        cls: 'set-col-7',
        title: 'Notifications',
        sub: 'Automatically held while a focus timer is running',
        body: notifyBody
      })}
      ${glassCard({
        id: 'set-data',
        cls: 'set-col-5',
        title: 'Workspace data',
        sub: 'Local persistence & backup',
        body: dataBody
      })}
    </div>
  `;
}

export const page = {
  title: 'Settings',
  mount(el) {
    root = el;
    el.innerHTML = buildView();

    const tEl = el.querySelector('[data-seg-theme] .seg');
    const gEl = el.querySelector('[data-seg-glass] .seg');
    const wEl = el.querySelector('[data-seg-week] .seg');

    if (tEl) themeSeg = wireSeg(tEl, (theme) => setLook({ theme }));
    if (gEl) glassSeg = wireSeg(gEl, (glass) => setLook({ glass }));
    if (wEl) {
      weekSeg = wireSeg(wEl, (val) => {
        Q.settings.weekStart = Number(val);
        emit('settings');
        notify(`Week starts on ${val === '0' ? 'Sunday' : 'Monday'}`, { ico: 'calendar' });
      });
    }

    el.addEventListener('click', async (e) => {
      const t = e.target;
      const wallBtn = t.closest('[data-wall-pick]');
      if (wallBtn) {
        setLook({ wall: wallBtn.dataset.wallPick });
        return;
      }
      const accBtn = t.closest('[data-accent-pick]');
      if (accBtn) {
        setLook({ accent: accBtn.dataset.accentPick });
        return;
      }
      if (t.closest('[data-export-json]')) {
        downloadFile('to-do-workspace.json', JSON.stringify(Q, null, 2), 'application/json');
        notify('Workspace exported', { ico: 'download' });
        return;
      }
      if (t.closest('[data-reset-demo]')) {
        const ok = await confirmModal(
          'Reset demo data?',
          'Every change you made here goes back to the starting data.',
          'Reset'
        );
        if (ok) {
          resetDemoData();
          notify('Demo data reset', { ico: 'refresh' });
          location.reload();
        }
      }
    });

    el.addEventListener('change', (e) => {
      const inp = e.target;
      if (inp.name === 'solid') {
        setLook({ solid: inp.checked });
      } else if (inp.name === 'focusMinutes') {
        Q.settings.focusMinutes = Number(inp.value) || 25;
        emit('settings');
        notify(`Focus length set to ${Q.settings.focusMinutes} min`, { ico: 'focus' });
      } else if (inp.name === 'breakMinutes') {
        Q.settings.breakMinutes = Number(inp.value) || 5;
        emit('settings');
      } else if (inp.name?.startsWith('notify.')) {
        const key = inp.name.split('.')[1];
        Q.settings.notify[key] = inp.checked;
        emit('settings');
      }
    });

    const form = el.querySelector('[data-profile-form]');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      const role = String(fd.get('role') || '').trim();
      const email = String(fd.get('email') || '').trim();
      if (!name) return;
      Q.settings.name = name;
      Q.settings.role = role;
      Q.settings.email = email;
      const me = getMe();
      if (me) {
        me.name = name;
        me.role = role;
        me.email = email;
      }
      emit('settings', 'members');
      notify('Profile updated', { ico: 'check' });
    });

    subscribeLook(syncLookControls);
  },
  enter() {
    syncLookControls();
    themeSeg?.place(false);
    glassSeg?.place(false);
    weekSeg?.place(false);
    animHead(root);
    revealCards($$('.card', root), { stagger: 0.05 });
  }
};
