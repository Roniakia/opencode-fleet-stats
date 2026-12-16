const $ = (selector) => document.querySelector(selector);
const wave = $("#wave");
for (let i = -20; i <= 20; i++) {
  const path = document.createElementNS(wave.namespaceURI, "path");
  path.setAttribute(
    "d",
    `M390 ${645 + i * 4} C770 ${550 - i * 4} 665 ${75 + i * 5} 1010 ${151 + i * 3} S1300 ${620 - i * 4} 1500 ${240 + i * 7}`,
  );
  wave.append(path);
}

// Illustrative series using the same weights as the synthetic dashboard preview.
const weights = [8, 13, 9, 16, 6, 3, 14, 18, 11, 15, 20, 7, 17, 12];
const sum = weights.reduce((n, value) => n + value, 0);
const format = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const bars = $(".bars");
let active;
function selectDay(button) {
  active?.setAttribute("aria-pressed", "false");
  active = button;
  active.setAttribute("aria-pressed", "true");
  const { date, input, output } = button.dataset;
  $(".readout").innerHTML =
    `<strong>${date}</strong><span>Input: ${input}</span><span>Output: ${output}</span>`;
}
weights.forEach((value, i) => {
  const button = document.createElement("button");
  const date = `Dec ${i + 3}`;
  const input = format.format((24710000 * value) / sum);
  const output = format.format((3770000 * value) / sum);
  Object.assign(button.dataset, { date, input, output });
  button.setAttribute("aria-label", `${date}, ${input} input, ${output} output`);
  button.setAttribute("aria-pressed", "false");
  button.style.setProperty("--h", `${(value / Math.max(...weights)) * 96}%`);
  button.style.setProperty("--split", "13.24%");
  button.onclick = button.onfocus = () => selectDay(button);
  button.onkeydown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) bars.children[(i + step + weights.length) % weights.length].focus();
  };
  bars.append(button);
});
selectDay(bars.lastElementChild);

const dialog = $("dialog");
const promptText = $("textarea");
const copy = $("#copy");
function openPanel(install) {
  $("#setup").hidden = !install;
  $("#movie").hidden = install;
  $("#title").textContent = install ? "Install Fleet Stats" : "Compare models";
  if (!install) $("#movie img").src = "tour.webp";
  dialog.showModal();
}
$("#demo").onclick = () => openPanel(false);
$("#install").onclick = async () => {
  openPanel(true);
  copy.disabled = true;
  copy.textContent = "Loading…";
  try {
    const response = await fetch("install.txt");
    if (!response.ok) throw Error();
    promptText.value = await response.text();
    copy.disabled = false;
    copy.textContent = "Copy prompt";
  } catch {
    promptText.value =
      "Could not load the prompt. Open the manual install guide below for both installation options.";
    copy.textContent = "Unavailable";
  }
};
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(promptText.value);
    copy.textContent = "Copied ✓";
  } catch {
    promptText.select();
    copy.textContent = "Use Ctrl/Cmd + C";
  }
};
