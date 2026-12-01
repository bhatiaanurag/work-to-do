import { Bt as $, Vt as $$, Kt as esc, in as gsap, $t as reduced, Gt as dur } from './index.js';

let chartSeq = 0;

/**
 * Interactive SVG Area + Line chart using Pane's built-in `.chart*` classes.
 */
export function renderAreaChart(container, { labels, series, height = 220, formatValue = (v) => String(v) }) {
  const id = `ch-${++chartSeq}`;
  const W = 640;
  const H = height;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allVals = series.flatMap((s) => s.values);
  const maxVal = Math.max(4, Math.ceil(Math.max(...allVals, 1) * 1.15));
  const steps = 4;

  const xAt = (i) => padL + (labels.length <= 1 ? plotW / 2 : (i / (labels.length - 1)) * plotW);
  const yAt = (v) => padT + plotH - (Math.max(0, v) / maxVal) * plotH;

  const smoothPath = (pts) => {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  };

  let gridHtml = '';
  for (let s = 0; s <= steps; s++) {
    const val = Math.round((maxVal / steps) * s);
    const y = yAt(val).toFixed(1);
    gridHtml += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" />`;
    gridHtml += `<text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end">${esc(formatValue(val))}</text>`;
  }

  const labelStride = Math.max(1, Math.ceil(labels.length / 7));
  let xLabelsHtml = '';
  labels.forEach((lab, i) => {
    if (i % labelStride === 0 || i === labels.length - 1) {
      xLabelsHtml += `<text x="${xAt(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(lab)}</text>`;
    }
  });

  let defsHtml = '';
  let pathsHtml = '';
  let dotsHtml = '';

  series.forEach((s, idx) => {
    const tone = s.tone || 'accent';
    const pts = s.values.map((v, i) => [xAt(i), yAt(v)]);
    const lineD = smoothPath(pts);
    if (s.area !== false && pts.length > 1) {
      const gradId = `${id}-g${idx}`;
      defsHtml += `<linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" class="chart__stop0" style="--area:var(--${tone === 'accent' ? 'accent-ink' : tone})"/>
        <stop offset="100%" class="chart__stop1" style="--area:var(--${tone === 'accent' ? 'accent-ink' : tone})"/>
      </linearGradient>`;
      const areaD = `${lineD} L${pts.at(-1)[0].toFixed(1)},${(padT + plotH).toFixed(1)} L${pts[0][0].toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
      pathsHtml += `<path class="chart__area" d="${areaD}" fill="url(#${gradId})" />`;
    }
    pathsHtml += `<path class="chart__line chart__line--${tone}${s.dashed ? ' is-dashed' : ''}" d="${lineD}" />`;
    dotsHtml += `<circle class="chart__dot chart__dot--${tone}" data-s="${idx}" cx="${pts.at(-1)?.[0] ?? 0}" cy="${pts.at(-1)?.[1] ?? 0}" r="4.5" style="opacity:0" />`;
  });

  container.innerHTML = `<div class="chart" tabindex="0" aria-label="Interactive chart">
    <svg class="chart__svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}">
      <defs>${defsHtml}</defs>
      <g class="chart__grid">${gridHtml}</g>
      <g class="chart__x">${xLabelsHtml}</g>
      ${pathsHtml}
      <line class="chart__cross" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" />
      ${dotsHtml}
    </svg>
    <div class="chart__tip" aria-hidden="true"></div>
  </div>`;

  const wrap = $('.chart', container);
  const svg = $('.chart__svg', wrap);
  const cross = $('.chart__cross', wrap);
  const tip = $('.chart__tip', wrap);
  const dots = $$('.chart__dot', wrap);

  if (!reduced()) {
    $$('.chart__line', svg).forEach((pathEl) => {
      const len = pathEl.getTotalLength?.() || 600;
      gsap.fromTo(pathEl, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: dur(0.95), ease: 'power3.out', clearProps: 'strokeDasharray,strokeDashoffset' });
    });
  }

  function showAt(clientX) {
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const relX = ((clientX - rect.left) / rect.width) * W;
    const idx = Math.max(0, Math.min(labels.length - 1, Math.round(((relX - padL) / plotW) * (labels.length - 1))));
    const cx = xAt(idx);
    cross.setAttribute('x1', cx.toFixed(1));
    cross.setAttribute('x2', cx.toFixed(1));
    cross.style.opacity = '1';

    dots.forEach((dot, sIdx) => {
      const v = series[sIdx].values[idx] ?? 0;
      dot.setAttribute('cx', cx.toFixed(1));
      dot.setAttribute('cy', yAt(v).toFixed(1));
      dot.style.opacity = '1';
    });

    tip.innerHTML = `<b>${esc(labels[idx])}</b>` + series.map((s) => {
      const tone = s.tone || 'accent';
      const v = s.values[idx] ?? 0;
      return `<span><i class="tone--${tone}"></i>${esc(s.name)}<strong>${esc(formatValue(v))}</strong></span>`;
    }).join('');
    tip.style.opacity = '1';
    const pxX = ((cx / W) * rect.width);
    const tipW = tip.offsetWidth || 160;
    const left = Math.max(8, Math.min(rect.width - tipW - 8, pxX - tipW / 2));
    tip.style.transform = `translate(${left.toFixed(0)}px, 6px)`;
  }

  let chartRaf = null;
  let lastClientX = 0;
  function onPointerMove(e) {
    lastClientX = e.clientX;
    if (!chartRaf) {
      chartRaf = requestAnimationFrame(() => {
        chartRaf = null;
        showAt(lastClientX);
      });
    }
  }

  function hideTip() {
    if (chartRaf) {
      cancelAnimationFrame(chartRaf);
      chartRaf = null;
    }
    cross.style.opacity = '0';
    tip.style.opacity = '0';
    dots.forEach((d) => { d.style.opacity = '0'; });
  }

  wrap.addEventListener('pointermove', onPointerMove, { passive: true });
  wrap.addEventListener('pointerleave', hideTip);
}

/**
 * Vertical Bar chart using `.bars`, `.bars__col`, `.bars__track`, `.bars__bar`, `.bars__lab`.
 */
export function renderBars(items, { tone = 'accent', formatTitle = (v) => String(v) } = {}) {
  const max = Math.max(1, ...items.map((d) => d.value));
  return `<div class="bars">${items.map((d) => {
    const pct = Math.max(4, Math.round((d.value / max) * 100));
    return `<div class="bars__col${d.hi ? ' is-hi' : ''}" title="${esc(`${d.label}: ${formatTitle(d.value)}`)}">
      <div class="bars__track"><span class="bars__bar bars__bar--${d.tone || tone}" style="height:${pct}%"></span></div>
      <span class="bars__lab">${esc(d.label)}</span>
    </div>`;
  }).join('')}</div>`;
}

/**
 * Donut chart using `.donut`, `.donut__track`, `.donut__arc`, `.donut__mid`.
 */
export function renderDonut(segments, { centerBig, centerSub }) {
  const r = 40;
  const circ = 2 * Math.PI * r;
  const total = Math.max(1, segments.reduce((acc, s) => acc + s.value, 0));
  let offset = 0;

  const arcs = segments.filter((s) => s.value > 0).map((s) => {
    const len = (s.value / total) * circ;
    const dash = `${Math.max(2, len - 3).toFixed(2)} ${circ.toFixed(2)}`;
    const html = `<circle class="donut__arc tone-stroke--${s.tone || 'accent'}" cx="52" cy="52" r="${r}" stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(2)}" />`;
    offset += len;
    return html;
  }).join('');

  const legend = segments.map((s) => `<div class="donut-item"><i class="tone--${s.tone || 'accent'}"></i><span>${esc(s.label)}</span><b>${s.value}</b></div>`).join('');

  return `<div class="donut-wrap">
    <div class="donut">
      <svg viewBox="0 0 104 104" aria-hidden="true">
        <circle class="donut__track" cx="52" cy="52" r="${r}" />
        ${arcs}
      </svg>
      <div class="donut__mid"><b>${esc(String(centerBig))}</b><span>${esc(centerSub)}</span></div>
    </div>
    <div class="donut-legend">${legend}</div>
  </div>`;
}

/**
 * Compact inline sparkline SVG.
 */
export function renderSpark(values, hue = 'accent', width = 88, height = 26) {
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const span = Math.max(1, max - min);
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * (width - 4) + 2;
    const y = height - 3 - ((v - min) / span) * (height - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="spark" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
    <polyline fill="none" class="chart__line chart__line--${hue}" stroke-width="2" points="${pts}" />
  </svg>`;
}
