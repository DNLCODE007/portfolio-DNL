(() => {
  const canvas = document.querySelector(".space-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("The space background canvas is missing.");
  }

  const siteHeader = document.querySelector(".site-header");
  if (!siteHeader) {
    throw new Error("The site navigation header is missing.");
  }

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not initialize the space background canvas.");
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const starColors = ["#f5f8ff", "#8bbaff", "#00c8f4", "#8c86ff"];
  let width = 0;
  let height = 0;
  let stars = [];
  let meteors = [];
  let frame = 0;
  let headerFrame = 0;
  let lastFrame = 0;
  let nextMeteorAt = 0;
  let previousScrollY = window.scrollY;

  const random = (min, max) => min + Math.random() * (max - min);

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const count = Math.min(180, Math.max(70, Math.round((width * height) / 9000)));
    stars = Array.from({ length: count }, () => ({
      x: random(0, width),
      y: random(0, height),
      radius: Math.random() > 0.97 ? random(1.1, 1.6) : random(0.35, 1),
      alpha: random(0.3, 0.8),
      phase: random(0, Math.PI * 2),
      speed: random(0.6, 1.8),
      color: starColors[Math.floor(random(0, starColors.length))]
    }));
  }

  function drawStars(time) {
    for (const star of stars) {
      const shimmer = reducedMotion.matches ? 1 : 0.72 + Math.sin(time * star.speed + star.phase) * 0.28;
      context.globalAlpha = star.alpha * shimmer;
      context.fillStyle = star.color;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();

      if (star.radius > 1.3) {
        context.globalAlpha *= 0.3;
        context.fillRect(star.x - 3, star.y - 0.25, 6, 0.5);
        context.fillRect(star.x - 0.25, star.y - 3, 0.5, 6);
      }
    }

    context.globalAlpha = 1;
  }

  function createMeteor() {
    const direction = Math.random() > 0.5 ? 1 : -1;
    const angle = random(0.35, 0.9);
    const speed = random(650, 1050);

    return {
      x: direction > 0 ? random(0, width * 0.7) : random(width * 0.3, width),
      y: random(-40, height * 0.5),
      vx: Math.cos(angle) * speed * direction,
      vy: Math.sin(angle) * speed,
      length: random(100, 210),
      duration: random(0.65, 1.05),
      age: 0,
      color: Math.random() > 0.5 ? "#00c8f4" : "#5894ff"
    };
  }

  function drawMeteor(meteor) {
    const progress = meteor.age / meteor.duration;
    const fade = Math.sin(progress * Math.PI);
    const speed = Math.hypot(meteor.vx, meteor.vy);
    const tailX = meteor.x - (meteor.vx / speed) * meteor.length;
    const tailY = meteor.y - (meteor.vy / speed) * meteor.length;
    const trail = context.createLinearGradient(tailX, tailY, meteor.x, meteor.y);
    trail.addColorStop(0, "rgba(40, 120, 255, 0)");
    trail.addColorStop(0.72, meteor.color);
    trail.addColorStop(1, "#ffffff");

    context.globalAlpha = fade;
    context.strokeStyle = trail;
    context.lineWidth = 1.2;
    context.lineCap = "round";
    context.shadowColor = meteor.color;
    context.shadowBlur = 8;
    context.beginPath();
    context.moveTo(tailX, tailY);
    context.lineTo(meteor.x, meteor.y);
    context.stroke();

    context.fillStyle = "#ffffff";
    context.shadowBlur = 14;
    context.beginPath();
    context.arc(meteor.x, meteor.y, 1.5, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.globalAlpha = 1;
  }

  function render(timestamp) {
    const delta = Math.min((timestamp - lastFrame) / 1000, 0.05);
    lastFrame = timestamp;
    context.clearRect(0, 0, width, height);
    drawStars(timestamp / 1000);

    if (reducedMotion.matches) return;

    for (const meteor of meteors) {
      meteor.age += delta;
      meteor.x += meteor.vx * delta;
      meteor.y += meteor.vy * delta;
      drawMeteor(meteor);
    }

    meteors = meteors.filter((meteor) => meteor.age < meteor.duration);
    if (!meteors.length && timestamp >= nextMeteorAt) {
      meteors.push(createMeteor());
      nextMeteorAt = timestamp + random(2600, 6000);
    }

    frame = window.requestAnimationFrame(render);
  }

  function startAnimation() {
    window.cancelAnimationFrame(frame);
    meteors = [];
    lastFrame = performance.now();
    nextMeteorAt = lastFrame + random(900, 2200);

    if (document.hidden) return;
    if (reducedMotion.matches) {
      render(lastFrame);
    } else {
      frame = window.requestAnimationFrame(render);
    }
  }

  function updateHeaderOnScroll() {
    const currentScrollY = window.scrollY;
    const scrollDelta = currentScrollY - previousScrollY;

    if (reducedMotion.matches || currentScrollY < 120 || scrollDelta < -4 || siteHeader.contains(document.activeElement)) {
      siteHeader.classList.remove("is-hidden");
    } else if (scrollDelta > 4) {
      siteHeader.classList.add("is-hidden");
    }

    previousScrollY = currentScrollY;
    headerFrame = 0;
  }

  function onScroll() {
    if (!headerFrame) {
      headerFrame = window.requestAnimationFrame(updateHeaderOnScroll);
    }
  }

  window.addEventListener("resize", () => {
    resizeCanvas();
    startAnimation();
  });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", startAnimation);
  reducedMotion.addEventListener("change", () => {
    startAnimation();
    siteHeader.classList.remove("is-hidden");
    previousScrollY = window.scrollY;
  });

  resizeCanvas();
  startAnimation();

  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  if (!reducedMotion.matches && "IntersectionObserver" in window) {
    document.documentElement.classList.add("has-reveal");
    const revealObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    document.querySelectorAll("[data-reveal]").forEach((element) => revealObserver.observe(element));
  }
})();