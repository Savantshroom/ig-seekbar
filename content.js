// IG 進度條：在目前播放的 Instagram 影片底部疊一條可點、可拖的進度條。
(() => {
  const BAR_H = 22;      // 可點擊範圍高度
  const MIN_SIZE = 200;  // 比這小的影片（縮圖預覽）不處理

  const host = document.createElement('div');
  host.id = 'ig-seekbar';
  host.style.cssText = `position:fixed;z-index:2147483647;display:none;height:${BAR_H}px;`;
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      .bar { position:relative; height:${BAR_H}px; cursor:pointer; touch-action:none; user-select:none;
             font:600 12px/1 -apple-system, BlinkMacSystemFont, sans-serif; color:#fff; }
      .track { position:absolute; left:10px; right:10px; bottom:6px; height:4px; border-radius:3px;
               background:rgba(255,255,255,.35); box-shadow:0 0 4px rgba(0,0,0,.5); }
      .fill { position:absolute; left:0; top:0; bottom:0; width:0; border-radius:3px; background:#fff; }
      .thumb { position:absolute; top:50%; left:0; width:12px; height:12px; margin:-6px 0 0 -6px;
               border-radius:50%; background:#fff; box-shadow:0 0 4px rgba(0,0,0,.6); opacity:0; }
      .bar:hover .track, .bar.drag .track { height:7px; }
      .bar:hover .thumb, .bar.drag .thumb { opacity:1; }
      .tip { display:none; position:absolute; bottom:20px; transform:translateX(-50%); padding:4px 6px;
             border-radius:4px; background:rgba(0,0,0,.8); white-space:nowrap; pointer-events:none;
             font-variant-numeric:tabular-nums; }
      .bar:hover .tip, .bar.drag .tip { display:block; }
    </style>
    <div class="bar">
      <div class="tip"></div>
      <div class="track"><div class="fill"></div><div class="thumb"></div></div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const bar = $('.bar'), track = $('.track'), fill = $('.fill'), thumb = $('.thumb');
  const tip = $('.tip');

  let video = null;
  let drag = null; // { resume: boolean }
  let mouse = { x: -1, y: -1 };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const visibleArea = (r) =>
    Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) *
    Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));

  // 挑畫面上最主要的那支影片
  function pick() {
    // 貼文彈出視窗開著時，只看視窗裡的影片，避免抓到背後動態牆的
    const modals = [...document.querySelectorAll('[role="dialog"]')].filter((d) => {
      const r = d.getBoundingClientRect();
      return r.width > innerWidth / 2 && r.height > innerHeight / 2;
    });
    let best = null, bestScore = 0;
    for (const v of document.querySelectorAll('video')) {
      if (modals.length && !modals.some((d) => d.contains(v))) continue;
      const r = v.getBoundingClientRect();
      if (r.width < MIN_SIZE || r.height < MIN_SIZE) continue;
      if (!Number.isFinite(v.duration) || v.duration <= 0) continue;
      const area = visibleArea(r);
      if (area < r.width * r.height * 0.4) continue;
      const hovered = mouse.x >= r.left && mouse.x <= r.right && mouse.y >= r.top && mouse.y <= r.bottom;
      const score = area * (v.paused ? 1 : 3) * (hovered ? 10 : 1);
      if (score > bestScore) { best = v; bestScore = score; }
    }
    return best;
  }

  const ratioAt = (clientX) => {
    const r = track.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  const seek = (clientX) => {
    // 停在結尾前一點點，避免一放手就跳回開頭
    video.currentTime = Math.min(ratioAt(clientX) * video.duration, video.duration - 0.05);
  };

  bar.addEventListener('pointerdown', (e) => {
    if (!video || e.button !== 0) return;
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    drag = { resume: !video.paused };
    bar.classList.add('drag');
    video.pause();
    seek(e.clientX);
  });

  bar.addEventListener('pointermove', (e) => {
    if (!video) return;
    tip.textContent = `${fmt(ratioAt(e.clientX) * video.duration)} / ${fmt(video.duration)}`;
    const box = bar.getBoundingClientRect();
    tip.style.left = `${Math.min(box.width - 40, Math.max(40, e.clientX - box.left))}px`;
    if (drag) seek(e.clientX);
  });

  const endDrag = () => {
    if (!drag) return;
    if (drag.resume) video.play().catch(() => {});
    drag = null;
    bar.classList.remove('drag');
  };
  bar.addEventListener('pointerup', endDrag);
  bar.addEventListener('pointercancel', endDrag);
  bar.addEventListener('lostpointercapture', endDrag);

  // 不讓點擊傳給 Instagram（否則會變成暫停、按讚或關掉視窗）
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend']) {
    host.addEventListener(type, (e) => e.stopPropagation());
  }

  document.addEventListener('mousemove', (e) => { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });

  let lastPick = 0;
  function frame(now) {
    // Instagram 切頁時可能清掉節點，掉了就掛回去
    if (!host.isConnected) document.documentElement.appendChild(host);

    if (!drag && (now - lastPick > 200 || !video?.isConnected)) {
      video = pick();
      lastPick = now;
    }

    if (video && Number.isFinite(video.duration) && video.duration > 0) {
      const r = video.getBoundingClientRect();
      const left = Math.max(r.left, 0);
      host.style.display = 'block';
      host.style.left = `${left}px`;
      host.style.width = `${Math.min(r.right, innerWidth) - left}px`;
      host.style.top = `${Math.min(r.bottom, innerHeight) - BAR_H}px`;

      const pct = `${(video.currentTime / video.duration) * 100}%`;
      fill.style.width = pct;
      thumb.style.left = pct;
    } else {
      host.style.display = 'none';
    }
    requestAnimationFrame(frame);
  }

  document.getElementById('ig-seekbar')?.remove();
  document.documentElement.appendChild(host);
  requestAnimationFrame(frame);
})();
