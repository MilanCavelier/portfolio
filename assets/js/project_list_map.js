(function (root) {
  const CSS = `
.gm-stage{--gm-card:var(--color1,#fff);--gm-fg:var(--bgcolor1,#1d1b19);
  position:absolute;top:0;left:0;right:0;bottom:0;overflow:visible;cursor:grab;touch-action:none;
  -webkit-user-select:none;user-select:none;color:var(--gm-fg)}
.gm-stage.gm-drag{cursor:grabbing}
.gm-item{position:absolute;left:0;top:0;display:block;text-decoration:none;color:inherit;will-change:transform}
.gm-card{width:100%;background:var(--gm-card);overflow:hidden;text-align:center;
  transition:transform .25s cubic-bezier(.2,.8,.3,1.2);transform-origin:center}
.gm-item:hover .gm-card{transform:scale(1.3)}
.gm-item:focus-visible .gm-card{transform:scale(1.3)}
.gm-pic{display:block}
.gm-pic img{width:100%;height:auto;display:block}
.gm-title{padding:6px 4px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;
 
  function injectCSS() {
    if (document.getElementById('gm-style')) return;
    const s = document.createElement('style');
    s.id = 'gm-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
 
  class GlobeMenu {
    /**
     * @param {HTMLElement} container  the "host" <div> (need a defined height)
     * @param {Object} opts
     *   items       [{title, href, img, size=1}]
     *   base        Thumbnail original size in px (96)
     *   fov         Camera distance as a multiple of the globe radius (2.5, must be > 1; lower = stronger perspective)
     *   radius      Globe radius, and ratio of the smallest container (0.38)
     *   autoRotate  Rotation speed when navigating (0.002, 0 to disable)
     */
    constructor(container, opts = {}) {
      injectCSS();
      this.o = Object.assign({
        items: [], base: 128, fov: 2.5, radius: 0.38, autoRotate: 0.002,
        refSize: 800,
        minScale: 0.4,
        maxScale: 3,
        scaleExp: 1
      }, opts);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.o.autoRotate = 0;
      this.host = container;
      if (getComputedStyle(container).position === 'static') {
        this._restorePos = true;
        container.style.position = 'relative';
      }
      this.stage = document.createElement('div');
      this.stage.className = 'gm-stage';
      container.appendChild(this.stage);
 
      const N = this.o.items.length, ga = Math.PI * (3 - Math.sqrt(5));
      this.nodes = this.o.items.map((it, i) => {
        const size = it.size || 1;
        const y = 1 - (i + 0.5) * 2 / N, r = Math.sqrt(1 - y * y), a = i * ga;
        const el = document.createElement('a');
        el.className = 'gm-item';
        el.href = it.href || '#';
        el.draggable = false;
        el.innerHTML =
          '<div class="gm-card"><div class="gm-pic">' +
          '<img src="' + it.img + '" alt="" draggable="false">' +
          '</div><div class="gm-title"></div></div>';
        el.querySelector('.gm-title').textContent = it.title || '';
        this.stage.appendChild(el);
        return { el, size, x: Math.cos(a) * r, y, z: Math.sin(a) * r };
      });
 
      this.vx = 0; this.vy = 0; this.down = false; this.moved = 0;
      this._bind();
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(container);
      this._resize();
      this._raf = requestAnimationFrame(() => this._frame());
    }
 
    _resize() {
      this.W = this.stage.clientWidth;
      this.H = this.stage.clientHeight;
      const m = Math.min(this.W, this.H);
      this.R = m * this.o.radius;

      const { refSize, minScale, maxScale, scaleExp } = this.o;
      const k = Math.min(maxScale, Math.max(minScale, Math.pow(m / refSize, scaleExp)));
      for (const n of this.nodes) {
        n.el.style.width = this.o.base * n.size * k + 'px';
      }
    }

    _bind() {
      const st = this.stage;
      st.addEventListener('pointerdown', e => {
        this.down = true; this.captured = false; this.moved = 0;
        this.pid = e.pointerId; this.lx = e.clientX; this.ly = e.clientY;
      });
      st.addEventListener('pointermove', e => {
        if (!this.down) return;
        const dx = e.clientX - this.lx, dy = e.clientY - this.ly;
        this.lx = e.clientX; this.ly = e.clientY;
        this.moved += Math.abs(dx) + Math.abs(dy);
        
        if (!this.captured && this.moved > 6) {
          this.captured = true;
          st.setPointerCapture(this.pid);
          st.classList.add('gm-drag');
        }
        this.vx = dx * 0.006; this.vy = -dy * 0.006;
      });
      const up = () => { this.down = false; this.captured = false; st.classList.remove('gm-drag'); };
      st.addEventListener('pointerup', up);
      st.addEventListener('pointercancel', up);
      st.addEventListener('click', e => { if (this.moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    }
 
    _rotate(dx, dy) {
      const cy = Math.cos(dx), sy = Math.sin(dx), cx = Math.cos(dy), sx = Math.sin(dy);
      for (const n of this.nodes) {
        const x = n.x * cy + n.z * sy; let z = -n.x * sy + n.z * cy;
        const y = n.y * cx - z * sx; z = n.y * sx + z * cx;
        n.x = x; n.y = y; n.z = z;
      }
    }
 
    _frame() {
      if (this.down) { this._rotate(this.vx, this.vy); this.vx *= 0.5; this.vy *= 0.5; }
      else { this.vx += (this.o.autoRotate - this.vx) * 0.04; this.vy *= 0.95; this._rotate(this.vx, this.vy); }
      const { W, H, R } = this, { fov } = this.o;
      for (const n of this.nodes) {
        const s = fov / (fov - n.z);
        n.el.style.transform = 'translate(' + (W / 2 + n.x * R * s) + 'px,' + (H / 2 + n.y * R * s) + 'px) translate(-50%,-50%) scale(' + s + ')';
        n.el.style.opacity = (0.35 + 0.65 * (n.z + 1) / 2).toFixed(2);
        n.el.style.zIndex = Math.round((n.z + 1) * 100);
      }
      this._raf = requestAnimationFrame(() => this._frame());
    }

    destroy() {
      cancelAnimationFrame(this._raf);
      this._ro.disconnect();
      this.stage.remove();
      if (this._restorePos) this.host.style.position = '';
    }
  }
 
  root.GlobeMenu = GlobeMenu;
})(window);