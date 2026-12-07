(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;

  // 1. Hero entrance trigger
  const hero = document.getElementById('hero');
  if (hero) {
    requestAnimationFrame(() => hero.classList.add('go'));
  }

  // 2. Scroll-linked nav solid state, RPM gauge, marquee motion & progress fallback
  const nav = document.getElementById('nav');
  const progress = document.getElementById('progress');
  const nativeScrollTimeline = CSS.supports('animation-timeline', 'scroll()');
  const gaugeRpm = document.getElementById('gauge-rpm');
  const gaugeZone = document.getElementById('gauge-zone');
  const gaugeFill = document.getElementById('gauge-fill');
  const gaugeDot = document.getElementById('gauge-dot');
  const mqTrack = document.getElementById('mq-track');

  const zones = [
    [0.2, 'IDLE'],
    [0.5, 'MID-RANGE'],
    [0.82, 'FULL TUCK'],
    [1.01, 'REDLINE']
  ];

  let mqOffset = 0;

  function onScroll() {
    const y = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(1, Math.max(0, y / maxScroll));

    if (nav) nav.classList.toggle('solid', y > 40);
    if (progress && !nativeScrollTimeline) {
      progress.style.transform = `scaleX(${pct})`;
    }

    if (gaugeRpm && gaugeFill && gaugeDot && gaugeZone) {
      const rpm = Math.round(2800 + pct * (16000 - 2800));
      gaugeRpm.textContent = rpm.toLocaleString();
      gaugeFill.style.height = `${(pct * 100).toFixed(1)}%`;
      gaugeDot.style.top = `${(pct * 100).toFixed(1)}%`;
      const found = zones.find(([limit]) => pct <= limit);
      if (found) gaugeZone.textContent = found[1];
    }

    if (mqTrack && !reducedMotion) {
      mqOffset = -(y * 0.25) % (mqTrack.scrollWidth / 2 || 1000);
      mqTrack.style.transform = `translate3d(${mqOffset.toFixed(1)}px, 0, 0)`;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 3. Active nav link + 3D reveal observer
  const reveals = document.querySelectorAll('.rv');
  if (reducedMotion) {
    reveals.forEach((el) => el.classList.add('in'));
  } else {
    const rvObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          rvObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });
    reveals.forEach((el) => rvObserver.observe(el));
  }

  const navLinks = Array.from(document.querySelectorAll('.nav ul a'));
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (sections.length) {
    const secObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${entry.target.id}`));
        }
      });
    }, { rootMargin: '-40% 0px -45% 0px' });
    sections.forEach((s) => secObserver.observe(s));
  }

  // 4. Tactile 3D pointer tilt on showcase frame
  const stage = document.getElementById('stage-3d');
  const frameInner = stage ? stage.querySelector('.frame-inner') : null;
  if (stage && frameInner && finePointer && !reducedMotion) {
    stage.addEventListener('pointermove', (e) => {
      const rect = frameInner.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      frameInner.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
      frameInner.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`);
    });
    stage.addEventListener('pointerleave', () => {
      frameInner.style.setProperty('--rx', '0deg');
      frameInner.style.setProperty('--ry', '0deg');
    });
  }

  // 4b. Native <dialog> lightbox for gallery screenshots
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-cap');
  if (lightbox && lbImg && lbCap) {
    document.querySelectorAll('.g-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const img = btn.querySelector('img');
        lbImg.src = btn.dataset.full || (img ? img.src : '');
        lbImg.alt = img ? img.alt : '';
        lbCap.textContent = btn.dataset.cap || '';
        lightbox.showModal();
      });
    });
    // Fallback backdrop click dismiss for browsers without closedby="any"
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });
  }

  // 5. Subtle multi-depth winter snow canvas
  const canvas = document.getElementById('snow');
  const toggleBtn = document.getElementById('snow-toggle');
  if (!canvas || reducedMotion) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let enabled = true;
  let rafId = 0;
  let width = 0;
  let height = 0;
  let lastY = window.scrollY;
  let scrollVel = 0;

  const flakes = Array.from({ length: 48 }, () => {
    const depth = 0.35 + Math.random() * 0.9;
    return {
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + depth * 1.4,
      alpha: 0.14 + depth * 0.34,
      speed: 0.2 + depth * 0.48,
      drift: (Math.random() - 0.5) * 0.2,
      phase: Math.random() * Math.PI * 2,
      depth
    };
  });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => {
    const delta = window.scrollY - lastY;
    lastY = window.scrollY;
    scrollVel = Math.max(-10, Math.min(10, scrollVel + delta * 0.08));
  }, { passive: true });

  function tick() {
    if (!enabled) return;
    ctx.clearRect(0, 0, width, height);
    scrollVel *= 0.91;

    for (const f of flakes) {
      f.phase += 0.011;
      const py = f.y * height + f.speed - scrollVel * f.depth * 0.38;
      const px = f.x * width + Math.sin(f.phase) * 0.35 + f.drift;
      f.y = ((py % height) + height) % height / height;
      f.x = ((px % width) + width) % width / width;

      ctx.fillStyle = `rgba(245, 241, 232, ${f.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x * width, f.y * height, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    rafId = requestAnimationFrame(tick);
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      enabled = !enabled;
      toggleBtn.setAttribute('aria-pressed', String(enabled));
      canvas.classList.toggle('is-off', !enabled);
      if (enabled) {
        rafId = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(rafId);
      }
    });
  }

  resize();
  rafId = requestAnimationFrame(tick);
})();
