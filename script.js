const root = document.documentElement;
root.classList.add("js");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const motionAllowed = !reducedMotion.matches;

/* ---------- Menu móvel ---------- */
const header = document.querySelector(".site-header");
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#main-nav");
menuButton.hidden = false;

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("is-open", open);
  header.classList.toggle("menu-open", open);
  if (open) header.classList.remove("is-hidden");
}

menuButton.addEventListener("click", () => {
  setMenu(menuButton.getAttribute("aria-expanded") !== "true");
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    menuButton.getAttribute("aria-expanded") === "true"
  ) {
    setMenu(false);
    menuButton.focus();
  }
});

window
  .matchMedia("(max-width: 760px)")
  .addEventListener("change", () => setMenu(false));

/* ---------- Cabeçalho: some ao descer, volta ao subir ---------- */
let lastScroll = window.scrollY;
let headerTicking = false;

function updateHeader() {
  const current = window.scrollY;
  const delta = current - lastScroll;
  header.classList.toggle("is-scrolled", current > 8);

  if (Math.abs(delta) > 6) {
    const hide =
      delta > 0 &&
      current > 240 &&
      !navigation.classList.contains("is-open") &&
      !header.contains(document.activeElement);
    header.classList.toggle("is-hidden", hide);
    lastScroll = current;
  }
  headerTicking = false;
}

window.addEventListener(
  "scroll",
  () => {
    if (!headerTicking) {
      requestAnimationFrame(updateHeader);
      headerTicking = true;
    }
  },
  { passive: true },
);
header.addEventListener("focusin", () => header.classList.remove("is-hidden"));
updateHeader();

/* ---------- Link ativo conforme a seção visível ---------- */
const navLinks = [...navigation.querySelectorAll('a[href^="#"]')];

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        // data-nav liga seções sem link próprio (ex.: estudo de caso) ao item do menu
        const target = entry.target.dataset.nav || entry.target.id;
        navLinks.forEach((link) => {
          const active = link.hash === `#${target}`;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  document
    .querySelectorAll("main > section[id]")
    .forEach((section) => sectionObserver.observe(section));
}

/* ---------- Revelação ao rolar ---------- */
if (motionAllowed && "IntersectionObserver" in window) {
  root.classList.add("reveal-ready");
  // Esconde ao sair da tela e anima de novo ao voltar
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const item = entry.target;
        if (entry.isIntersecting) {
          item.classList.add("is-visible");
          return;
        }
        const top = entry.rootBounds ? entry.rootBounds.top : 0;
        item.dataset.from = entry.boundingClientRect.top < top ? "top" : "bottom";
        item.classList.remove("is-visible");
      });
    },
    // threshold 0 por causa do clip-path das capas
    { rootMargin: "0px 0px -10% 0px", threshold: 0 },
  );
  const revealItems = [...document.querySelectorAll("[data-reveal]")];
  revealItems.forEach((item) => revealObserver.observe(item));

  // Corrige o lado de entrada após pulos pelo menu
  let revealTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (revealTicking) return;
      revealTicking = true;
      requestAnimationFrame(() => {
        const viewHeight = window.innerHeight;
        revealItems.forEach((item) => {
          if (item.classList.contains("is-visible")) return;
          const box = item.getBoundingClientRect();
          if (box.bottom < 0) item.dataset.from = "top";
          else if (box.top > viewHeight) item.dataset.from = "bottom";
        });
        revealTicking = false;
      });
    },
    { passive: true },
  );
}

/* ---------- Horário local no hero ---------- */
const clock = document.querySelector(".clock");
const localTime = document.querySelector("#local-time");

if (clock && localTime) {
  const formatter = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  const tick = () => {
    const now = new Date();
    localTime.textContent = formatter.format(now);
    localTime.dateTime = now.toISOString();
  };
  tick();
  clock.hidden = false;
  setInterval(tick, 30000);
}

/* ---------- Interações só para mouse ---------- */
if (finePointer.matches && motionAllowed) {
  // Círculo "Ver código" que acompanha o cursor sobre as capas
  const cursor = document.createElement("div");
  cursor.className = "cursor";
  cursor.setAttribute("aria-hidden", "true");
  const cursorLabel = document.createElement("span");
  cursor.append(cursorLabel);
  document.body.append(cursor);
  root.classList.add("has-cursor");

  let targetX = 0;
  let targetY = 0;
  let cursorX = 0;
  let cursorY = 0;
  let cursorFrame = null;
  let cursorPlaced = false;

  const renderCursor = () => {
    cursorX += (targetX - cursorX) * 0.18;
    cursorY += (targetY - cursorY) * 0.18;
    cursor.style.translate = `${cursorX}px ${cursorY}px`;
    const moving =
      Math.abs(targetX - cursorX) + Math.abs(targetY - cursorY) > 0.2;
    cursorFrame = moving ? requestAnimationFrame(renderCursor) : null;
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!cursorPlaced) {
        cursorX = targetX;
        cursorY = targetY;
        cursorPlaced = true;
      }
      if (!cursorFrame) cursorFrame = requestAnimationFrame(renderCursor);
    },
    { passive: true },
  );

  document.querySelectorAll("[data-cursor]").forEach((element) => {
    element.addEventListener("pointerenter", () => {
      cursorLabel.textContent = element.dataset.cursor;
      cursor.classList.add("is-active");
    });
    element.addEventListener("pointerleave", () => {
      cursor.classList.remove("is-active");
    });
  });

  // Botões magnéticos: seguem levemente o ponteiro
  document.querySelectorAll("[data-magnetic]").forEach((element) => {
    const strength = Number(element.dataset.magnetic) || 0.3;
    let bounds = null;

    element.addEventListener("pointerenter", () => {
      bounds = element.getBoundingClientRect();
    });
    element.addEventListener("pointermove", (event) => {
      if (!bounds) bounds = element.getBoundingClientRect();
      const x = event.clientX - (bounds.left + bounds.width / 2);
      const y = event.clientY - (bounds.top + bounds.height / 2);
      element.style.translate = `${x * strength}px ${y * strength}px`;
    });
    element.addEventListener("pointerleave", () => {
      element.style.translate = "";
      bounds = null;
    });
  });
}

/* ---------- Rastro do cursor: inverte as cores por onde passa ---------- */
if (finePointer.matches && motionAllowed) {
  const hero = document.querySelector(".hero");
  const layer = document.createElement("div");
  layer.className = "trail-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);

  const TRAIL_LIFE = 650; // duração do rastro (ms)
  const SAMPLE_STEP = 5; // distância entre amostras (px)
  const FULL_SPEED = 1.6; // velocidade da grossura máxima (px/ms)
  const points = [];
  let pointer = null;
  let head = null;
  let speed = 0;
  let lastFrame = 0;
  let trailFrame = null;

  const fmt = (n) => n.toFixed(1);
  // Círculo no mesmo sentido das cápsulas
  const circle = (x, y, r) =>
    `M${fmt(x - r)} ${fmt(y)}a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(2 * r)} 0a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(-2 * r)} 0`;

  // Reamostra a linha em passos iguais
  const resample = (source) => {
    const output = [source[0]];
    let carried = 0;
    for (let i = 1; i < source.length; i++) {
      const a = source[i - 1];
      const b = source[i];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      let distance = SAMPLE_STEP - carried;
      while (distance <= length) {
        const k = distance / length;
        output.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, r: a.r + (b.r - a.r) * k });
        distance += SAMPLE_STEP;
      }
      carried = length - (distance - SAMPLE_STEP);
    }
    const last = source[source.length - 1];
    const previous = output[output.length - 1];
    if (Math.hypot(last.x - previous.x, last.y - previous.y) > 0.5) output.push(last);
    return output;
  };

  // Suaviza a linha central e a grossura
  const smooth = (line) =>
    line.map((p, i) => {
      if (i === 0 || i === line.length - 1) return p;
      const a = line[i - 1];
      const c = line[i + 1];
      return { x: (a.x + 2 * p.x + c.x) / 4, y: (a.y + 2 * p.y + c.y) / 4, r: (a.r + 2 * p.r + c.r) / 4 };
    });

  // Cápsula entre dois círculos vizinhos (tangentes externas + arcos)
  const capsule = (a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    // Um círculo dentro do outro: fica só o maior
    if (dist <= Math.abs(a.r - b.r)) {
      const big = a.r > b.r ? a : b;
      return circle(big.x, big.y, big.r);
    }
    const ux = dx / dist;
    const uy = dy / dist;
    const cos = (a.r - b.r) / dist;
    const sin = Math.sqrt(1 - cos * cos);
    const n1 = { x: ux * cos - uy * sin, y: uy * cos + ux * sin };
    const n2 = { x: ux * cos + uy * sin, y: uy * cos - ux * sin };
    const a1 = `${fmt(a.x + n1.x * a.r)} ${fmt(a.y + n1.y * a.r)}`;
    const b1 = `${fmt(b.x + n1.x * b.r)} ${fmt(b.y + n1.y * b.r)}`;
    const b2 = `${fmt(b.x + n2.x * b.r)} ${fmt(b.y + n2.y * b.r)}`;
    const a2 = `${fmt(a.x + n2.x * a.r)} ${fmt(a.y + n2.y * a.r)}`;
    const bigB = b.r > a.r ? 1 : 0;
    return `M${a1}L${b1}A${fmt(b.r)} ${fmt(b.r)} 0 ${bigB} 0 ${b2}L${a2}A${fmt(a.r)} ${fmt(a.r)} 0 ${1 - bigB} 0 ${a1}Z`;
  };

  // Monta o rastro: todas as formas no mesmo sentido se somam sem buracos
  const trailPath = (source) => {
    if (source.length === 1) return circle(source[0].x, source[0].y, source[0].r);
    const line = smooth(smooth(resample(source)));
    let d = "";
    for (let i = 1; i < line.length; i++) d += capsule(line[i - 1], line[i]);
    return d;
  };

  const drawTrail = (now) => {
    const dt = Math.min(64, Math.max(1, now - lastFrame));
    lastFrame = now;
    const maxRadius = Math.min(58, Math.max(32, window.innerWidth * 0.034));

    if (pointer && head) {
      // Ponta segue o mouse com leve atraso, igual em qualquer taxa de quadros
      const follow = 1 - Math.pow(1 - 0.35, dt / 16.7);
      const moveX = (pointer.x - head.x) * follow;
      const moveY = (pointer.y - head.y) * follow;
      head.x += moveX;
      head.y += moveY;
      // Grossura pela velocidade: devagar = fino, rápido = grosso
      speed += (Math.hypot(moveX, moveY) / dt - speed) * 0.2;
      const last = points[points.length - 1];
      if (!last || Math.hypot(head.x - last.x, head.y - last.y) > 1) {
        const size = Math.pow(Math.min(1, speed / FULL_SPEED), 0.8);
        points.push({ x: head.x, y: head.y, t: now, r: maxRadius * size });
      }
    }
    while (points.length && now - points[0].t > TRAIL_LIFE) points.shift();

    // Afina com o tempo; trechos parados viram partes separadas
    const runs = [[]];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    points.forEach((p) => {
      const r = p.r * Math.pow(Math.max(0, 1 - (now - p.t) / TRAIL_LIFE), 0.75);
      if (r > 0.4) {
        runs[runs.length - 1].push({ x: p.x, y: p.y, r });
        minX = Math.min(minX, p.x - r);
        minY = Math.min(minY, p.y - r);
        maxX = Math.max(maxX, p.x + r);
        maxY = Math.max(maxY, p.y + r);
      } else if (runs[runs.length - 1].length) runs.push([]);
    });

    // Camada do tamanho do rastro, abaixo do cabeçalho e do topo (onde ela não aparece)
    const coverBottom = Math.max(header.getBoundingClientRect().bottom, hero ? hero.getBoundingClientRect().bottom : 0, 0);
    const left = Math.max(0, Math.floor(minX) - 2);
    const top = Math.max(coverBottom, Math.floor(minY) - 2);
    const width = Math.min(window.innerWidth, Math.ceil(maxX) + 2) - left;
    const height = Math.min(window.innerHeight, Math.ceil(maxY) + 2) - top;
    const visible = width > 0 && height > 0;
    if (visible) layer.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px`;

    const path = visible
      ? runs
          .filter((run) => run.length)
          .map((run) => trailPath(run.map((p) => ({ x: p.x - left, y: p.y - top, r: p.r }))))
          .join("")
      : "";

    // Filtro só fica ativo enquanto há rastro
    layer.classList.toggle("is-active", Boolean(path));
    layer.style.clipPath = path ? `path("${path}")` : "";

    const headMoving =
      pointer &&
      head &&
      Math.abs(pointer.x - head.x) + Math.abs(pointer.y - head.y) > 0.5;
    trailFrame = points.length || headMoving ? requestAnimationFrame(drawTrail) : null;
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      pointer = { x: event.clientX, y: event.clientY };
      if (!head) head = { ...pointer };
      if (!trailFrame) trailFrame = requestAnimationFrame(drawTrail);
    },
    { passive: true },
  );
  // Mouse saiu da janela
  document.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) {
      pointer = null;
      head = null;
      speed = 0;
    }
  });
}

/* ---------- Abas da janela de código ---------- */
const codeTabs = [...document.querySelectorAll(".code-tab")];

function selectTab(tab) {
  codeTabs.forEach((item) => {
    const active = item === tab;
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
    document.getElementById(item.getAttribute("aria-controls")).hidden = !active;
  });
}

codeTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab));
  // Setas do teclado trocam de aba
  tab.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = codeTabs[(index + step + codeTabs.length) % codeTabs.length];
    selectTab(next);
    next.focus();
  });
});

document.querySelector("#year").textContent = new Date().getFullYear();

/* ---------- Animações infinitas só rodam visíveis na tela ---------- */
const loopObserver = new IntersectionObserver((entries) =>
  entries.forEach((entry) => entry.target.classList.toggle("is-offscreen", !entry.isIntersecting)),
);
document.querySelectorAll(".marquee, .status-dot").forEach((element) => loopObserver.observe(element));
