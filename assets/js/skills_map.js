(function () {
  const GAP = 20; // gap width, in pixels

  const container = document.getElementById("skills_map");

  /* Squarified treemap algorithm: tiles as close to squares as possible */
  function layout(items, x, y, l, h) {
    const result = [];
    let i = 0;
    while (i < items.length) {
      const side = Math.min(l, h);
      let row = [], sum = 0, worst = Infinity;
      while (i < items.length) {
        const attempt = sum + items[i].area;
        const max = row.length ? row[0].area : items[i].area;
        const min = items[i].area;
        const ratio = Math.max(side * side * max / (attempt * attempt),
                               attempt * attempt / (side * side * min));
        if (ratio > worst) break;
        worst = ratio;
        sum = attempt;
        row.push(items[i++]);
      }
      const thickness = sum / side;
      let pos = 0;
      for (const r of row) {
        const length = r.area / thickness;
        result.push(l >= h
          ? { ...r, x: x, y: y + pos, l: thickness, h: length }
          : { ...r, x: x + pos, y: y, l: length, h: thickness });
        pos += length;
      }
      if (l >= h) { x += thickness; l -= thickness; }
      else        { y += thickness; h -= thickness; }
    }
    return result;
  }

  function draw() {
    const L = container.clientWidth, H = container.clientHeight;
    if (!L || !H) return;
    const valid = skills.filter(e => e.size > 0).sort((a, b) => b.size - a.size);
    const total = valid.reduce((s, e) => s + e.size, 0);
    const totalArea = (L + GAP) * (H + GAP);
    const items = valid.map(e => ({ ...e, area: e.size / total * totalArea }));

    container.textContent = "";
    layout(items, 0, 0, L + GAP, H + GAP).forEach((c, i) => {
      const l = Math.max(c.l - GAP, 1), h = Math.max(c.h - GAP, 1);
      const pct = (c.size / total).toLocaleString("en-US",
        { style: "percent", maximumFractionDigits: 1 });
      const div = document.createElement("div");
      div.className = "tw-tile";
      div.title = c.name + ": " + pct;
      div.setAttribute("role", "img");
      div.setAttribute("aria-label", div.title);
      Object.assign(div.style, {
        left: c.x + "px", top: c.y + "px", width: l + "px", height: h + "px",
      });

      /* Text scales with the tile; hidden if too small (shown on hover) */
      const fontPx = Math.min(28, Math.max(11, Math.sqrt(l * h) / 8));
      div.style.fontSize = fontPx + "px";
      if (l >= 40 && h >= 20) {
        if (h >= fontPx * 2.6) {
          const name = document.createElement("span");
          name.className = "tw-name";
          name.textContent = c.name;
          div.appendChild(name);
        }
        const p = document.createElement("span");
        p.className = "tw-pct";
        p.textContent = pct;
        div.appendChild(p);
      }
      container.appendChild(div);
    });
  }

  new ResizeObserver(draw).observe(container);
})();