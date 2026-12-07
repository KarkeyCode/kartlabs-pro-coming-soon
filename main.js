(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;

  // 1. Subtle 3D pointer tilt on the hero screenshot (desktop pointers only)
  const shot = document.getElementById('hero-shot');
  const shotCard = shot ? shot.querySelector('.shot-card') : null;
  if (shot && shotCard && finePointer && !reducedMotion) {
    shot.addEventListener('pointermove', (e) => {
      const rect = shotCard.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      shotCard.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
      shotCard.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`);
    });
    shot.addEventListener('pointerleave', () => {
      shotCard.style.setProperty('--rx', '0deg');
      shotCard.style.setProperty('--ry', '0deg');
    });
  }

  // 2. Scroll progress fallback for browsers without native CSS scroll()
  if (!CSS.supports('animation-timeline', 'scroll()') && !reducedMotion) {
    const bar = document.getElementById('progress');
    if (bar) {
      const updateBar = () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const pct = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        bar.style.transform = `scaleX(${pct})`;
      };
      window.addEventListener('scroll', updateBar, { passive: true });
      updateBar();
    }
  }

  // 3. Minimalist 3D scroll reveal fallback when native view() is unsupported
  if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)') && !reducedMotion) {
    const panels = document.querySelectorAll('.panel');
    panels.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'perspective(1000px) translateY(28px) rotateX(8deg)';
      el.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.6s ease';
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'perspective(1000px) translateY(0) rotateX(0deg)';
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    panels.forEach((el) => io.observe(el));
  }

  // 4. Subtle, minimalist winter snow with gentle scroll-speed parallax
  const canvas = document.getElementById('snow');
  const toggleBtn = document.getElementById('snow-toggle');
  if (!canvas || reducedMotion) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let enabled = true;
  let rafId = 0;
  let width = 0;
  let height = 0;
  let lastScrollY = window.scrollY;
  let scrollBoost = 0;

  const flakes = Array.from({ length: 38 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.9 + Math.random() * 1.6,
    speed: 0.18 + Math.random() * 0.42,
    drift: (Math.random() - 0.5) * 0.25,
    phase: Math.random() * Math.PI * 2,
    depth: 0.4 + Math.random() * 0.8
  }));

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
    const delta = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    scrollBoost = Math.max(-8, Math.min(8, scrollBoost + delta * 0.08));
  }, { passive: true });

  function getSnowColor() {
    return getComputedStyle(document.documentElement).getPropertyValue('--snow-color').trim() || 'rgba(150,160,170,0.35)';
  }

  function tick() {
    if (!enabled) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = getSnowColor();
    scrollBoost *= 0.92;

    for (const f of flakes) {
      f.phase += 0.012;
      const py = f.y * height + f.speed - scrollBoost * f.depth * 0.35;
      const px = f.x * width + Math.sin(f.phase) * 0.35 + f.drift;
      f.y = ((py % height) + height) % height / height;
      f.x = ((px % width) + width) % width / width;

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
      toggleBtn.textContent = enabled ? 'Snow: on' : 'Snow: off';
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
