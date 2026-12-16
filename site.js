const $ = (selector) => document.querySelector(selector);
const dialog = $("dialog");
const promptText = $("textarea");
const copy = $("#copy");
$("#demo").onclick = () => {
  $("#movie img").src = "tour.webp";
  dialog.showModal();
};
async function loadPrompt() {
  try {
    const response = await fetch("install.txt");
    if (!response.ok) throw Error();
    promptText.value = await response.text();
    copy.disabled = false;
    copy.textContent = "Copy prompt";
  } catch {
    promptText.value =
      "Could not load the prompt. Open the manual install guide for both installation options.";
    copy.textContent = "Unavailable";
  }
}
loadPrompt();
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(promptText.value);
    copy.textContent = "Copied ✓";
  } catch {
    promptText.focus();
    promptText.select();
    copy.textContent = "Use Ctrl/Cmd + C";
  }
};

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const iframe = $(".card iframe");
function theme() {
  const value = preference || (systemTheme.matches ? "dark" : "light");
  document.documentElement.dataset.theme = value;
  if (iframe.contentDocument?.documentElement) iframe.contentDocument.documentElement.dataset.theme = value;
  $("meta[name=theme-color]").content = value === "dark" ? "#0b110f" : "#f7faf7";
  const label = `Switch to ${value === "dark" ? "light" : "dark"} mode`;
  $("#theme").setAttribute("aria-label", label);
  $("#theme").title = label;
}
$("#theme").onclick = () => {
  preference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("fleet-theme", preference);
  } catch {}
  theme();
};
systemTheme.addEventListener("change", theme);
theme();

// Only animate metric text, never identifiers, dates, controls or thresholds.
function countUp(doc) {
  const root = doc.documentElement;
  const targets =
    ".fleet-metric-value,.fleet-metric-note,.fleet-meta,.fleet-inspector span,.fleet-inspector strong:last-child,.fleet-table-models td:not(:first-child),.fleet-server-stats strong,.fleet-buckets strong,.fleet-context-heading span,.fleet-counter-label strong";
  const updates = [];
  for (const el of doc.querySelectorAll(targets)) {
    if (!el.getClientRects().length || el.closest(".fleet-drill")) continue;
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.data;
      if (!/\d/.test(text)) continue;
      updates.push((progress) => {
        node.data =
          progress === 1
            ? text
            : text.replace(/(\d+)h (\d+)m|\d+(?:\.\d+)?/g, (match, h, m) => {
                if (h) {
                  const minutes = Math.round((Number(h) * 60 + Number(m)) * progress);
                  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
                }
                return (Number(match) * progress).toFixed(match.includes(".") ? 1 : 0);
              });
      });
    }
  }
  let frame;
  const start = performance.now();
  function update(now) {
    const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 1350));
    const progress = 1 - (1 - t) ** 2;
    root.style.setProperty("--progress", progress);
    updates.forEach((draw) => draw(progress));
    if (t < 1) frame = requestAnimationFrame(update);
    else frame = null;
  }
  update(start);
  return () => {
    if (frame) {
      cancelAnimationFrame(frame);
      update(start + 1400);
    }
  };
}
function mountGallery() {
  const doc = iframe.contentDocument;
  if (!doc?.querySelector(".fleet-metrics") || doc.body.dataset.ready) return;
  doc.body.dataset.ready = "true";
  // Measure the content, not the iframe viewport, so collapsing a section shrinks it again.
  const layout = doc.querySelector(".preview-layout");
  const fitCard = () => {
    const height = Math.ceil(layout.getBoundingClientRect().height);
    iframe.style.setProperty("--content-height", `${height}px`);
  };
  new ResizeObserver(fitCard).observe(layout);
  theme();
  const section = (selector) => doc.querySelector(selector).closest(".preview-section");
  const servers = [...doc.querySelectorAll(".preview-layout > section")];
  const picker = doc.createElement("label");
  picker.id = "server-picker";
  picker.innerHTML =
    'Servers <select aria-label="Server"><option>Sidecar</option><option>Remote A</option></select>';
  servers[0].before(picker);
  const panels = [
    { name: "activity", elements: [section(".fleet-metrics"), section(".fleet-chart")] },
    { name: "models", elements: [section(".fleet-toolbar")] },
    { name: "servers", elements: [picker] },
  ];
  let current = 0,
    finish = () => {};
  function show(index) {
    finish();
    current = (index + panels.length) % panels.length;
    const panel = panels[current];
    $(".card").dataset.view = panel.name;
    doc.querySelectorAll(".slide").forEach((el) => el.classList.remove("slide"));
    panel.elements.forEach((el) => el.classList.add("slide"));
    if (panel.name === "servers")
      servers[picker.querySelector("select").selectedIndex].classList.add("slide");
    fitCard();
    iframe.contentWindow.scrollTo(0, 0);
    finish = countUp(doc);
  }
  picker.onchange = () => show(current);
  const card = $(".card");
  let requested = 0,
    transitioning = false;
  async function move(direction) {
    requested = (requested + direction + panels.length) % panels.length;
    if (transitioning) return;
    transitioning = true;
    while (current !== requested) {
      const step = (requested - current + panels.length) % panels.length === 1 ? 1 : -1;
      if (reduced.matches) {
        show(requested);
        break;
      }
      const exit = card.animate(
        [
          { opacity: 1, translate: "0px" },
          { opacity: 0, translate: `${-step * 32}px` },
        ],
        { duration: 160, easing: "ease-in", fill: "forwards" },
      );
      await exit.finished;
      show(current + step);
      exit.cancel();
      await card.animate(
        [
          { opacity: 0, translate: `${step * 32}px` },
          { opacity: 1, translate: "0px" },
        ],
        { duration: 260, easing: "ease-out" },
      ).finished;
    }
    transitioning = false;
  }
  $(".pager button:first-child").onclick = () => move(-1);
  $(".pager button:last-child").onclick = () => move(1);
  $(".pager").onkeydown = (event) => {
    if (event.key === "ArrowRight") move(1);
    if (event.key === "ArrowLeft") move(-1);
  };
  for (const type of ["pointerdown", "keydown", "input"]) doc.addEventListener(type, () => finish(), true);
  let touch;
  doc.addEventListener("touchstart", (e) => (touch = e.touches.length === 1 ? e.touches[0] : null), {
    passive: true,
  });
  doc.addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX,
      dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
    touch = null;
  });
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    show(current);
  });
  observer.observe(iframe);
}
iframe.addEventListener("load", mountGallery);
mountGallery();
