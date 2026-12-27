const side = document.getElementById("side");
const menu = document.getElementById("menu");
const search = document.getElementById("q");
const none = document.getElementById("none");
const said = document.getElementById("said");
const links = [...side.querySelectorAll("li a")];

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
  if (button) {
    const text = button.dataset.copy ?? button.nextElementSibling.textContent;
    const label = button.dataset.label ?? (button.dataset.label = button.textContent);
    const done = await copy(text);
    button.textContent = done ? "Copied" : "Could not copy";
    said.textContent = done ? "Code copied" : "Could not copy the code";
    clearTimeout(button.timer);
    button.timer = setTimeout(() => {
      button.textContent = label;
      said.textContent = "";
    }, 1500);
    return;
  }
  if (event.target.closest("#side a") || (side.classList.contains("open") && !event.target.closest("#side, #menu"))) {
    toggle(false);
  }
});

const phone = matchMedia("(max-width:860px)");

const update = () => {
  const shown = phone.matches ? side.classList.contains("open") : !document.body.classList.contains("folded");
  menu.setAttribute("aria-expanded", shown);
};

const toggle = (open) => {
  side.classList.toggle("open", open);
  update();
};

menu.addEventListener("click", () => {
  if (phone.matches) {
    toggle(!side.classList.contains("open"));
  } else {
    document.body.classList.toggle("folded");
    update();
  }
});

phone.addEventListener("change", () => toggle(false));
update();

search.addEventListener("input", () => {
  const text = search.value.trim().toLowerCase();
  let found = 0;
  for (const group of side.querySelectorAll(".ng")) {
    let shown = 0;
    for (const item of group.querySelectorAll("li")) {
      item.hidden = !item.textContent.toLowerCase().includes(text);
      shown += item.hidden ? 0 : 1;
    }
    group.hidden = shown === 0;
    found += shown;
  }
  none.hidden = found > 0;
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (side.classList.contains("open")) {
      toggle(false);
      menu.focus();
    }
  } else if (event.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    event.preventDefault();
    document.body.classList.remove("folded");
    toggle(phone.matches);
    search.focus();
  } else if (event.key === "Enter" && document.activeElement === search) {
    const first = links.find((link) => !link.parentElement.hidden);
    if (first && search.value.trim()) first.click();
  }
});

const targets = links.map((link) => document.getElementById(link.hash.slice(1)));
let waiting = false;

const mark = () => {
  waiting = false;
  let current = -1;
  let best = -Infinity;
  targets.forEach((target, index) => {
    const top = target.getBoundingClientRect().top;
    if (top < innerHeight * 0.3 && top > best) {
      best = top;
      current = index;
    }
  });
  links.forEach((link, index) => {
    if (index !== current) {
      link.removeAttribute("aria-current");
    } else if (!link.hasAttribute("aria-current")) {
      link.setAttribute("aria-current", "true");
      const box = side.getBoundingClientRect();
      const row = link.getBoundingClientRect();
      if (row.top < box.top + 110 || row.bottom > box.bottom - 30) {
        side.scrollTop += row.top - box.top - box.height / 2;
      }
    }
  });
};

addEventListener("scroll", () => {
  if (!waiting) {
    waiting = true;
    requestAnimationFrame(mark);
  }
}, { passive: true });

mark();
