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

const base = "/windui2-revamped/";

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

const reveal = () => {
  const current = list.querySelector("[aria-current]");
  if (!current) return;
  const box = list.getBoundingClientRect();
  const row = current.getBoundingClientRect();
  if (row.top < box.top + 20 || row.bottom > box.bottom - 40) {
    list.scrollTop += row.top - box.top - box.height / 2;
  }
};

list.scrollTop = Number(store.get("scroll")) || 0;
reveal();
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

const main = document.getElementById("main");
const bar = document.querySelector(".bar");
const script = document.querySelector("script[src]").getAttribute("src");
const pages = new Map();
let visit = 0;
let shown = location.pathname;

const load = (path) => {
  if (!pages.has(path)) {
    const page = fetch(path).then(async (answer) => {
      if (!answer.ok) throw new Error(answer.status);
      const next = new DOMParser().parseFromString(await answer.text(), "text/html");
      if (next.querySelector("script[src]")?.getAttribute("src") !== script) throw new Error("new version");
      return next;
    });
    page.catch(() => pages.delete(path));
    pages.set(path, page);
  }
  return pages.get(path);
};

const near = () => {
  const run = window.requestIdleCallback ?? ((work) => setTimeout(work, 300));
  run(() => main.querySelectorAll(".pager a").forEach((link) => load(link.pathname).catch(() => {})));
};

const go = async (path, top, push) => {
  const mine = ++visit;
  let next;
  try {
    next = await load(path);
  } catch {
    if (mine === visit) location.assign(path);
    return;
  }
  if (mine !== visit) return;
  if (push) {
    history.replaceState({ top: scrollY }, "");
    history.pushState({ top: 0 }, "", path);
  }
  shown = path;
  document.title = next.title;
  for (const name of ["description", "og:title", "og:description"]) {
    const find = `meta[name="${name}"], meta[property="${name}"]`;
    document.querySelector(find).content = next.querySelector(find).content;
  }
  main.replaceChildren(...[...next.getElementById("main").childNodes].map((node) => document.importNode(node, true)));
  bar.querySelectorAll(":scope > :not(#menu)").forEach((node) => node.remove());
  next.querySelectorAll(".bar > :not(#menu)").forEach((node) => bar.append(document.importNode(node, true)));
  for (const link of list.querySelectorAll("a")) {
    if (link.pathname === path) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (phone.matches) show(false);
  reveal();
  scrollTo({ top, behavior: "instant" });
  main.focus({ preventScroll: true });
  main.classList.remove("in");
  void main.offsetWidth;
  main.classList.add("in");
  near();
};

const inside = (event) => {
  const link = event.target.closest?.("a[href]");
  if (!link || link.origin !== location.origin || !link.pathname.startsWith(base) || !link.pathname.endsWith("/") || link.hash) return null;
  return link;
};

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = inside(event);
  if (!link) return;
  event.preventDefault();
  if (link.pathname === shown) {
    visit += 1;
    if (phone.matches) show(false);
    scrollTo({ top: 0, behavior: "smooth" });
  } else {
    go(link.pathname, 0, true);
  }
});

for (const name of ["pointerover", "pointerdown", "focusin"]) {
  document.addEventListener(name, (event) => {
    const link = inside(event);
    if (link) load(link.pathname).catch(() => {});
  }, { passive: true });
}

history.scrollRestoration = "manual";
if (history.state?.top) scrollTo({ top: history.state.top, behavior: "instant" });
addEventListener("pagehide", () => history.replaceState({ top: scrollY }, ""));
addEventListener("popstate", (event) => {
  if (location.pathname !== shown) go(location.pathname, event.state?.top ?? 0, false);
});

const old = location.pathname === base && location.hash.length > 1 && list.querySelector(`a[href="${base}${CSS.escape(location.hash.slice(1))}/"]`);
if (old) location.replace(old.href);
else near();
