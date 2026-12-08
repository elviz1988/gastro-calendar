"use strict";

const months = "Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(" ");
const monthForms = "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(" ");
const weekdayNames = "воскресенье понедельник вторник среда четверг пятница суббота".split(" ");
const shortDays = "Пн Вт Ср Чт Пт Сб Вс".split(" ");

function makeDate(year, month, day) {
  return new Date(year, month, day, 12);
}

function dateKey(date) {
  return [date.getFullYear(), date.getMonth(), date.getDate()].join("-");
}

function dateLabel(date) {
  return date.getDate() + " " + monthForms[date.getMonth()];
}

function forDay(date) {
  const day = date.getDate();
  const month = date.getMonth();
  const year = date.getFullYear();
  return holidays.filter(holiday => {
    if (holiday.month !== month + 1) return false;
    if (holiday.day !== undefined) return holiday.day === day;
    if (date.getDay() !== holiday.weekday) return false;
    if (holiday.nth === -1) return makeDate(year, month, day + 7).getMonth() !== month;
    return Math.ceil(day / 7) === holiday.nth;
  });
}

function nextCelebration(today) {
  const year = today.getFullYear();
  const month = today.getMonth();
  for (let offset = 1; offset <= 366; offset++) {
    const date = makeDate(year, month, today.getDate() + offset);
    const events = forDay(date);
    if (events.length) return { date, events };
  }
  return null;
}

const main = document.getElementById("screen");
const sections = Array.from(document.querySelectorAll("[data-page]"));
let today = new Date();
let selected = today;
let page = "today";
let detail = null;
let activeTab = "history";

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function button(className, label, action) {
  const element = node("button", className, label);
  element.type = "button";
  element.addEventListener("click", action);
  return element;
}

function foodIcon(holiday) {
  const title = holiday.title.toLowerCase();
  if (/вин[оауеиг]|шампанск|херес|портвейн|сидр/.test(title)) return ["wine", "🍇"];
  if (/пи[цк]/.test(title)) return ["dish", "🍕"];
  if (/ча[йяю]|кофе|напитк|коктейл|какао|пив[оау]|сок|виск/.test(title)) return ["drink", "☕"];
  if (/торт|чизкейк|шоколад|пирож|кекс|пряник|слад|морожен|булоч|печен|десерт/.test(title)) return ["dessert", "🍰"];
  if (/гриб|салат|овощ|капуст|морков|огурц|баклаж|чеснок/.test(title)) return ["produce", "🥗"];
  return ["dish", "🍽️"];
}

function cards(items, date, showDate = false) {
  const list = node("div", "cards");
  for (const holiday of items) {
    const card = button("card", "", () => {
      detail = { holiday, date, scroll: main.scrollTop };
      activeTab = "history";
      render(true);
    });
    const [food, symbol] = foodIcon(holiday);
    const icon = node("span", "card-icon", symbol);
    icon.dataset.food = food;
    const text = node("span", "card-text");
    if (showDate) text.append(node("small", "card-date", dateLabel(date)));
    const alias = holiday.title.match(/^(.*?) \(([^()]+)\)$/);
    text.append(alias ? alias[1] : holiday.title);
    if (alias) text.append(node("small", "card-subtitle", alias[2]));
    const arrow = node("span", "arrow", "›");
    icon.setAttribute("aria-hidden", "true");
    arrow.setAttribute("aria-hidden", "true");
    card.dataset.holiday = holiday.title;
    card.append(icon, text, arrow);
    list.append(card);
  }
  return list;
}

function renderToday(content) {
  const hero = node("section", "hero");
  const art = node("img", "hero-art");
  art.src = "citrus-plate.webp";
  art.alt = "";
  const date = node("h1");
  date.append(node("strong", "", today.getDate()), " " + monthForms[today.getMonth()]);
  hero.append(art, node("p", "kicker", "Сегодня"), date,
    node("p", "weekday", weekdayNames[today.getDay()] + " · " + today.getFullYear()));
  content.append(hero, node("h2", "section-title", "Праздники сегодня"));
  const events = forDay(today);
  if (events.length) {
    content.append(cards(events, today));
    return;
  }
  content.append(node("p", "empty", "В календаре нет праздников на сегодня."));
  const upcoming = nextCelebration(today);
  if (upcoming) content.append(node("h2", "section-title", "Ближайшие праздники"),
    cards(upcoming.events, upcoming.date, true));
}

function changeMonth(delta) {
  const year = selected.getFullYear();
  const month = selected.getMonth() + delta;
  const last = makeDate(year, month + 1, 0).getDate();
  selected = makeDate(year, month, Math.min(selected.getDate(), last));
  render();
  main.querySelector(delta < 0 ? ".previous" : ".next").focus();
}

function renderCalendar(content) {
  const year = selected.getFullYear();
  const month = selected.getMonth();
  const first = makeDate(year, month, 1);
  const days = makeDate(year, month + 1, 0).getDate();
  const calendar = node("section", "calendar");
  const header = node("div", "month-bar");
  const previous = button("previous", "‹", () => changeMonth(-1));
  const next = button("next", "›", () => changeMonth(1));
  previous.setAttribute("aria-label", "Предыдущий месяц");
  next.setAttribute("aria-label", "Следующий месяц");
  header.append(previous, node("h2", "", months[month] + " " + year), next);
  const grid = node("div", "grid");
  shortDays.forEach(day => grid.append(node("span", "day-name", day)));

  for (let i = 0; i < (first.getDay() + 6) % 7; i++) grid.append(node("span"));
  for (let day = 1; day <= days; day++) {
    const date = makeDate(year, month, day);
    const events = forDay(date);
    const className = events.length ? "day marked" : "day";
    const cell = button(className, day, () => {
      selected = date;
      render();
      main.querySelector('.day[aria-pressed="true"]').focus();
    });
    cell.setAttribute("aria-label", dateLabel(date) + (events.length ? ", есть праздники" : ""));
    if (dateKey(date) === dateKey(today)) cell.setAttribute("aria-current", "date");
    cell.setAttribute("aria-pressed", String(day === selected.getDate()));
    grid.append(cell);
  }

  const events = forDay(selected);
  calendar.append(header, grid);
  content.append(node("h1", "heading", "Календарь"), calendar);
  const result = node("section");
  result.setAttribute("aria-live", "polite");
  result.append(node("h2", "section-title", "Праздники " + dateLabel(selected)));
  result.append(events.length ? cards(events, selected) : node("p", "empty", "На эту дату праздников пока нет."));
  content.append(result);
}

function recipeCard(recipe) {
  const article = node("article", "article");
  article.append(node("h2", "", recipe.title));
  for (const [label, tag, items] of [
    ["Ингредиенты", "ul", recipe.ingredients],
    ["Приготовление", "ol", recipe.steps],
  ]) {
    const list = node(tag);
    items.forEach(item => list.append(node("li", "", item)));
    article.append(node("h3", "", label), list);
  }
  return article;
}

function renderDetail(content) {
  const { holiday, date } = detail;
  const story = stories.find(entry => entry.match.test(holiday.title));
  const head = node("header", "detail-heading");
  head.append(node("p", "kicker", dateLabel(date)), node("h1", "", holiday.title));
  const tabs = node("div", "tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Информация о празднике");
  for (const [key, label] of [["history", "История"], ["recipes", "Рецепты"]]) {
    const tab = button("", label, () => {
      activeTab = key;
      render();
      document.getElementById(key).focus();
    });
    tab.id = key;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(key === activeTab));
    tab.setAttribute("aria-controls", "holiday-panel");
    tab.tabIndex = key === activeTab ? 0 : -1;
    tab.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const target = event.key === "Home" ? "history"
        : event.key === "End" ? "recipes"
          : key === "history" ? "recipes" : "history";
      document.getElementById(target).click();
    });
    tabs.append(tab);
  }

  const panel = node("section");
  panel.id = "holiday-panel";
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", activeTab);
  if (activeTab === "history") {
    const article = node("article", "article");
    article.append(node("h2", "", story?.heading || "О празднике"));
    article.append(node("p", "", story?.history ||
      "Дата указана в исходном гастрономическом календаре. Историческая справка пока не добавлена."));
    panel.append(article);
  } else if (story?.recipe) {
    panel.append(recipeCard(story.recipe));
  } else {
    panel.append(node("p", "empty", "Рецепт для этого праздника пока не добавлен."));
  }
  content.append(button("back", "‹ Назад", closeDetail), head, tabs, panel);
}

function render(reset = false) {
  const scroll = reset ? 0 : main.scrollTop;
  const content = node("div", "content");
  if (detail) renderDetail(content);
  else if (page === "today") renderToday(content);
  else renderCalendar(content);
  main.replaceChildren(content);
  main.scrollTop = scroll;
  for (const tab of sections) {
    if (tab.dataset.page === page) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  if (reset) main.focus({ preventScroll: true });
}

function closeDetail() {
  const { holiday, scroll } = detail;
  detail = null;
  render();
  main.scrollTop = scroll;
  const opener = Array.from(main.querySelectorAll(".card")).find(card => card.dataset.holiday === holiday.title);
  (opener || main).focus({ preventScroll: true });
}

function jumpTo(target) {
  detail = null;
  page = target;
  selected = today;
  render(true);
}

for (const tab of sections) {
  tab.addEventListener("click", () => jumpTo(tab.dataset.page));
}

window.backWithinApp = () => {
  if (detail) closeDetail();
  else if (page === "calendar") jumpTo("today");
  else return false;
  return true;
};

window.refreshToday = () => {
  const current = new Date();
  if (dateKey(current) === dateKey(today)) return;
  today = current;
  if (!detail) render();
};

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) window.refreshToday();
});
window.setInterval(window.refreshToday, 30000);
render(true);
