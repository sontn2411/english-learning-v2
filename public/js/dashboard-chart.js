document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('daily-progress-chart');
  if (!container) return;

  const nodes = Array.from(document.querySelectorAll('.js-chart-point'));
  if (!nodes.length) return;

  const data = nodes.map((el) => ({
    label: el.dataset.label || '',
    date: el.dataset.date || '',
    saved: Number(el.dataset.saved || 0),
    reviewed: Number(el.dataset.reviewed || 0),
    correct: Number(el.dataset.correct || 0),
    wrong: Number(el.dataset.wrong || 0),
  }));

  const maxRaw = Math.max(
    8,
    ...data.flatMap((d) => [d.saved, d.reviewed, d.correct, d.wrong])
  );
  const step = Math.ceil(maxRaw / 4);
  const yMax = step * 4;

  const W = 760;
  const H = 210;
  const padL = 38;
  const padR = 18;
  const padT = 18;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yFor = (val) => padT + plotH - (val / yMax) * plotH;
  const slotW = plotW / data.length;
  const barW = Math.min(22, slotW * 0.28);

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('class', 'w-full h-full overflow-visible');

  const defs = document.createElementNS(svgNS, 'defs');
  defs.innerHTML = `
    <linearGradient id="barSavedGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#60A5FA" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="barReviewedGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6EE7B7" />
      <stop offset="100%" stop-color="#10B981" />
    </linearGradient>
  `;
  svg.appendChild(defs);

  // Horizontal grid lines & Y ticks
  for (let i = 0; i <= 4; i += 1) {
    const val = i * step;
    const y = yFor(val);

    const line = document.createElementNS(svgNS, 'line');
    line.setAttribute('x1', padL);
    line.setAttribute('x2', W - padR);
    line.setAttribute('y1', y);
    line.setAttribute('y2', y);
    line.setAttribute('stroke', i === 0 ? 'rgba(124, 77, 37, 0.25)' : 'rgba(124, 77, 37, 0.12)');
    line.setAttribute('stroke-dasharray', i === 0 ? '' : '3 3');
    svg.appendChild(line);

    const tick = document.createElementNS(svgNS, 'text');
    tick.setAttribute('x', padL - 8);
    tick.setAttribute('y', y + 4);
    tick.setAttribute('text-anchor', 'end');
    tick.setAttribute('fill', '#6B4423');
    tick.setAttribute('font-size', '11');
    tick.setAttribute('font-weight', '600');
    tick.textContent = String(val);
    svg.appendChild(tick);
  }

  const correctPoints = [];
  const wrongPoints = [];

  data.forEach((d, idx) => {
    const cx = padL + slotW * (idx + 0.5);

    // Bar 1: Từ lưu mới
    const hSaved = (d.saved / yMax) * plotH;
    const ySaved = padT + plotH - hSaved;
    const rectSaved = document.createElementNS(svgNS, 'rect');
    rectSaved.setAttribute('x', cx - barW - 2);
    rectSaved.setAttribute('y', ySaved);
    rectSaved.setAttribute('width', barW);
    rectSaved.setAttribute('height', Math.max(0, hSaved));
    rectSaved.setAttribute('rx', '4');
    rectSaved.setAttribute('fill', 'url(#barSavedGrad)');
    svg.appendChild(rectSaved);

    if (d.saved > 0) {
      const lbl = document.createElementNS(svgNS, 'text');
      lbl.setAttribute('x', cx - barW / 2 - 2);
      lbl.setAttribute('y', ySaved - 4);
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('fill', '#1D4ED8');
      lbl.setAttribute('font-size', '10');
      lbl.setAttribute('font-weight', '700');
      lbl.textContent = String(d.saved);
      svg.appendChild(lbl);
    }

    // Bar 2: Từ ôn tập
    const hRev = (d.reviewed / yMax) * plotH;
    const yRev = padT + plotH - hRev;
    const rectRev = document.createElementNS(svgNS, 'rect');
    rectRev.setAttribute('x', cx + 2);
    rectRev.setAttribute('y', yRev);
    rectRev.setAttribute('width', barW);
    rectRev.setAttribute('height', Math.max(0, hRev));
    rectRev.setAttribute('rx', '4');
    rectRev.setAttribute('fill', 'url(#barReviewedGrad)');
    svg.appendChild(rectRev);

    if (d.reviewed > 0) {
      const lbl = document.createElementNS(svgNS, 'text');
      lbl.setAttribute('x', cx + barW / 2 + 2);
      lbl.setAttribute('y', yRev - 4);
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('fill', '#047857');
      lbl.setAttribute('font-size', '10');
      lbl.setAttribute('font-weight', '700');
      lbl.textContent = String(d.reviewed);
      svg.appendChild(lbl);
    }

    // X label
    const xLbl = document.createElementNS(svgNS, 'text');
    xLbl.setAttribute('x', cx);
    xLbl.setAttribute('y', H - 6);
    xLbl.setAttribute('text-anchor', 'middle');
    xLbl.setAttribute('fill', '#3B1F0E');
    xLbl.setAttribute('font-size', '11');
    xLbl.setAttribute('font-weight', '700');
    xLbl.textContent = d.label;
    svg.appendChild(xLbl);

    correctPoints.push({ x: cx, y: yFor(d.correct) });
    wrongPoints.push({ x: cx, y: yFor(d.wrong) });
  });

  function drawLineAndMarkers(points, color, symbol) {
    const polyline = document.createElementNS(svgNS, 'polyline');
    polyline.setAttribute(
      'points',
      points.map((p) => `${p.x},${p.y}`).join(' ')
    );
    polyline.setAttribute('fill', 'none');
    polyline.setAttribute('stroke', color);
    polyline.setAttribute('stroke-width', '2.5');
    polyline.setAttribute('stroke-linecap', 'round');
    polyline.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(polyline);

    points.forEach((p) => {
      const c = document.createElementNS(svgNS, 'circle');
      c.setAttribute('cx', p.x);
      c.setAttribute('cy', p.y);
      c.setAttribute('r', '7');
      c.setAttribute('fill', color);
      c.setAttribute('stroke', '#FFF9ED');
      c.setAttribute('stroke-width', '2');
      svg.appendChild(c);

      const t = document.createElementNS(svgNS, 'text');
      t.setAttribute('x', p.x);
      t.setAttribute('y', p.y + 3.2);
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('fill', '#FFFFFF');
      t.setAttribute('font-size', '8');
      t.setAttribute('font-weight', '700');
      t.textContent = symbol;
      svg.appendChild(t);
    });
  }

  drawLineAndMarkers(correctPoints, '#22C55E', '✓');
  drawLineAndMarkers(wrongPoints, '#EF4444', '✕');

  container.innerHTML = '';
  container.appendChild(svg);
});
