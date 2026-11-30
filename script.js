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

/* ---------- Cabeçalho: fundo ao rolar, some ao descer, volta ao subir ---------- */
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
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    // threshold 0: o clip-path das capas reduz a área "visível" medida pelo navegador
    { rootMargin: "0px 0px -10% 0px", threshold: 0 },
  );
  document
    .querySelectorAll("[data-reveal]")
    .forEach((item) => revealObserver.observe(item));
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

document.querySelector("#year").textContent = new Date().getFullYear();
