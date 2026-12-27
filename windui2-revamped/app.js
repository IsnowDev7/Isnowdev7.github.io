const side = document.getElementById("side");
const list = document.getElementById("list");
const menu = document.getElementById("menu");
const fold = document.getElementById("fold");
const shade = document.getElementById("shade");
const search = document.getElementById("q");
const none = document.getElementById("none");
const said = document.getElementById("said");
const phone = matchMedia("(max-width:860px)");
const root = document.documentElement;

if (location.hash.length > 1) {
  const old = [...list.querySelectorAll("a")].find((link) => link.getAttribute("href") === location.hash.slice(1) + ".html");
  if (old) location.replace(old.href);
}

const store = {
  get(key) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      return;
    }
  },
};

const isOpen = () => (phone.matches ? root.classList.contains("open") : !root.classList.contains("folded"));

const show = (open, focus) => {
  if (phone.matches) {
    root.classList.toggle("open", open);
  } else {
    root.classList.toggle("folded", !open);
    store.set("folded", open ? "" : "1");
  }
  menu.setAttribute("aria-expanded", open);
  if (focus) (open ? fold : menu).focus({ preventScroll: true });
};

if (store.get("folded")) root.classList.add("folded");
menu.setAttribute("aria-expanded", isOpen());
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("ready")));

menu.addEventListener("click", () => show(true, true));
fold.addEventListener("click", () => show(false, true));
shade.addEventListener("click", () => show(false));
phone.addEventListener("change", () => {
  root.classList.remove("open");
  menu.setAttribute("aria-expanded", isOpen());
});

const current = list.querySelector("[aria-current]");
const saved = Number(store.get("scroll"));
list.scrollTop = saved || 0;
if (current) {
  const box = list.getBoundingClientRect();
  const row = current.getBoundingClientRect();
  if (row.top < box.top + 20 || row.bottom > box.bottom - 40) {
    list.scrollTop += row.top - box.top - box.height / 2;
  }
}
addEventListener("pagehide", () => store.set("scroll", list.scrollTop));

const copy = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.append(box);
    box.select();
    const done = document.execCommand("copy");
    box.remove();
    return done;
  }
};

document.addEventListener("click", async (event) => {
  const button = event.target.closest(".copy, .tn");
  if (!button) return;
  const theme = button.classList.contains("tn");
  const done = await copy(theme ? button.dataset.copy : button.nextElementSibling.textContent);
  const label = button.dataset.label ?? (button.dataset.label = button.textContent);
  button.classList.toggle("copied", done);
  if (theme) button.textContent = done ? "Copied" : "Could not copy";
  said.textContent = done ? "Code copied" : "Could not copy the code";
  clearTimeout(button.timer);
  button.timer = setTimeout(() => {
    button.classList.remove("copied");
    if (theme) button.textContent = label;
    said.textContent = "";
  }, 1500);
});

search.addEventListener("input", () => {
  const text = search.value.trim().toLowerCase();
  let found = 0;
  for (const group of list.querySelectorAll(".ng")) {
    let shown = 0;
    for (const item of group.querySelectorAll("li")) {
      item.hidden = !item.textContent.toLowerCase().includes(text);
      shown += item.hidden ? 0 : 1;
    }
    group.hidden = shown === 0;
    found += shown;
  }
  none.hidden = found > 0;
  list.scrollTop = 0;
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && phone.matches && isOpen()) {
    show(false, true);
  } else if (event.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    event.preventDefault();
    show(true);
    requestAnimationFrame(() => search.focus({ preventScroll: true }));
  } else if (event.key === "Enter" && document.activeElement === search && search.value.trim()) {
    list.querySelector("li:not([hidden]) a")?.click();
  }
});
