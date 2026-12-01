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
        navLinks.forEach((link) => {
          const active = link.hash === `#${entry.target.id}`;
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
  const layer = document.createElement("div");
  layer.className = "trail-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);

  const TRAIL_LIFE = 650; // duração do rastro (ms)
  const SAMPLE_STEP = 4; // distância entre amostras (px)
  const points = [];
  let pointer = null;
  let head = null;
  let trailFrame = null;

  const fmt = (n) => n.toFixed(1);
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const direction = (a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    return { x: dx / length, y: dy / length };
  };
  // Sentido do arco entre dois pontos
  const sweep = (center, from, to) =>
    (from.x - center.x) * (to.y - center.y) - (from.y - center.y) * (to.x - center.x) > 0 ? 1 : 0;
  const arc = (radius, to, flag) => `A${fmt(radius)} ${fmt(radius)} 0 0 ${flag} ${fmt(to.x)} ${fmt(to.y)}`;
  const circle = (x, y, r, flag) =>
    `M${fmt(x - r)} ${fmt(y)}a${fmt(r)} ${fmt(r)} 0 1 ${flag} ${fmt(2 * r)} 0a${fmt(r)} ${fmt(r)} 0 1 ${flag} ${fmt(-2 * r)} 0`;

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

  // Suaviza a linha central
  const smooth = (line) =>
    line.map((p, i) => {
      if (i === 0 || i === line.length - 1) return p;
      const a = line[i - 1];
      const c = line[i + 1];
      return { x: (a.x + 2 * p.x + c.x) / 4, y: (a.y + 2 * p.y + c.y) / 4, r: p.r };
    });

  // Monta o contorno do rastro
  const trailPath = (source) => {
    if (!source.length) return "";
    const tip = source[source.length - 1];
    if (source.length === 1) return circle(tip.x, tip.y, tip.r, 1);

    const line = smooth(smooth(resample(source)));
    const n = line.length;
    if (n < 2) return circle(tip.x, tip.y, tip.r, 1);

    // Bordas esquerda e direita, considerando a variação do raio
    const left = [];
    const right = [];
    for (let i = 0; i < n; i++) {
      const a = line[Math.max(0, i - 1)];
      const b = line[Math.min(n - 1, i + 1)];
      const t = direction(a, b);
      const span = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const slope = Math.max(-0.95, Math.min(0.95, (b.r - a.r) / span));
      const side = Math.sqrt(1 - slope * slope);
      const p = line[i];
      const bx = p.x - t.x * slope * p.r;
      const by = p.y - t.y * slope * p.r;
      left.push({ x: bx - t.y * side * p.r, y: by + t.x * side * p.r });
      right.push({ x: bx + t.y * side * p.r, y: by - t.x * side * p.r });
    }

    // Curvas pelos pontos médios, sem quinas
    const edge = (side) => {
      let d = "";
      for (let i = 1; i < side.length - 1; i++) {
        const m = mid(side[i], side[i + 1]);
        d += `Q${fmt(side[i].x)} ${fmt(side[i].y)} ${fmt(m.x)} ${fmt(m.y)}`;
      }
      const last = side[side.length - 1];
      return `${d}L${fmt(last.x)} ${fmt(last.y)}`;
    };

    const front = line[n - 1];
    const back = line[0];
    const headDir = direction(line[n - 2], front);
    const tailDir = direction(line[1], back);
    const nose = { x: front.x + headDir.x * front.r, y: front.y + headDir.y * front.r };
    const tail = { x: back.x + tailDir.x * back.r, y: back.y + tailDir.y * back.r };
    const rightBack = right.slice().reverse();

    let d = `M${fmt(left[0].x)} ${fmt(left[0].y)}${edge(left)}`;
    d += arc(front.r, nose, sweep(front, left[n - 1], nose));
    d += arc(front.r, right[n - 1], sweep(front, nose, right[n - 1]));
    d += edge(rightBack);
    if (back.r > 0.5) {
      d += arc(back.r, tail, sweep(back, right[0], tail));
      d += arc(back.r, left[0], sweep(back, tail, left[0]));
    }
    d += "Z";

    // Preenche dobras de curvas fechadas sem tocar a borda
    let area = 0;
    const outline = left.concat(rightBack);
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i];
      const b = outline[(i + 1) % outline.length];
      area += a.x * b.y - b.x * a.y;
    }
    const flag = area > 0 ? 1 : 0;
    for (let i = 0; i < n; i += 3) {
      if (line[i].r > 2) d += circle(line[i].x, line[i].y, line[i].r * 0.9, flag);
    }
    return d;
  };

  const drawTrail = (now) => {
    if (pointer && head) {
      // Ponta segue o mouse com atraso (efeito elástico)
      head.x += (pointer.x - head.x) * 0.22;
      head.y += (pointer.y - head.y) * 0.22;
      const last = points[points.length - 1];
      if (!last || Math.hypot(head.x - last.x, head.y - last.y) > 1) {
        points.push({ x: head.x, y: head.y, t: now });
      }
    }
    while (points.length && now - points[0].t > TRAIL_LIFE) points.shift();

    // Raio: grosso na ponta, fino na cauda
    const maxRadius = Math.min(58, Math.max(32, window.innerWidth * 0.034));
    const live = points
      .map((p) => ({ x: p.x, y: p.y, r: maxRadius * Math.pow(Math.max(0, 1 - (now - p.t) / TRAIL_LIFE), 0.75) }))
      .filter((p) => p.r > 0.4);
    const path = trailPath(live);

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
    }
  });
}

document.querySelector("#year").textContent = new Date().getFullYear();
