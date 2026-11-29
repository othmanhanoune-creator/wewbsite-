"use strict";

const byId = id => document.getElementById(id);
const cardEls = [...document.querySelectorAll(".product-card")];
const catalog = new Map(cardEls.map(card => [card.dataset.id, card.dataset]));
const search = byId("catalog-search");
const age = byId("age");
const budget = byId("budget");
const shopMenu = byId("shop-menu");
const shopView = byId("shop");
const homeView = byId("home-view");
const filterPanel = byId("catalogue-filters");
const narrowCatalogue = matchMedia("(max-width: 850px)");
const chips = [...document.querySelectorAll("[data-filter]")];
const productDialog = byId("product-dialog");
const bagDialog = byId("bag-dialog");
const checkoutDialog = byId("checkout-dialog");
const basketKey = "little-wood-preview-basket-v1";
const maxQuantity = 9;
const deliveryCost = 495;
const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const prettyPrice = cents => money.format(cents / 100);
let basket = readBasket();
let chosenProduct = null;
let category = "all";
let toastTimer;

function readBasket() {
  const quantities = new Map();
  try {
    const saved = JSON.parse(localStorage.getItem(basketKey));
    if (!Array.isArray(saved)) return quantities;
    for (const line of saved) {
      if (!Array.isArray(line)) continue;
      const [id, quantity] = line;
      if (catalog.has(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= maxQuantity) {
        quantities.set(id, quantity);
      }
    }
  } catch {
    // The basket still works in memory if storage is unavailable.
  }
  return quantities;
}

function saveBasket() {
  try {
    localStorage.setItem(basketKey, JSON.stringify([...basket]));
  } catch {
    // Browsing and checkout can continue with this tab's basket.
  }
  updateBadge();
}

function updateBadge() {
  const count = [...basket.values()].reduce((sum, quantity) => sum + quantity, 0);
  byId("bag-count").textContent = count;
  byId("open-bag").setAttribute("aria-label", `Basket, ${count} ${count === 1 ? "item" : "items"}`);
}

function notify(message) {
  clearTimeout(toastTimer);
  byId("toast").textContent = message;
  toastTimer = setTimeout(() => { byId("toast").textContent = ""; }, 3400);
}

function applyFilters() {
  const query = search.value.trim().toLocaleLowerCase("en-IE");
  const selectedAge = age.value;
  const selectedBudget = budget.value;
  let count = 0;
  for (const card of cardEls) {
    const toy = card.dataset;
    const matchesCategory = category === "all" || toy.categories.split(" ").includes(category);
    const matchesAge = selectedAge === "all" || Number(toy.age) <= Number(selectedAge);
    const matchesBudget = selectedBudget === "all" || Number(toy.price) < Number(selectedBudget);
    const matchesSearch = `${toy.name} ${toy.description}`.toLocaleLowerCase("en-IE").includes(query);
    card.hidden = !(matchesCategory && matchesAge && matchesBudget && matchesSearch);
    if (!card.hidden) count++;
  }
  byId("results").textContent = `${count} ${count === 1 ? "toy" : "toys"}`;
  byId("empty-results").hidden = count > 0;
  const selections = [
    category === "all" ? "" : chips.find(chip => chip.dataset.filter === category).textContent,
    selectedAge === "all" ? "" : age.selectedOptions[0].textContent,
    selectedBudget === "all" ? "" : budget.selectedOptions[0].textContent,
    query ? `Search: ${search.value.trim()}` : "",
  ].filter(Boolean);
  const activeFilters = byId("active-filters");
  activeFilters.replaceChildren(...selections.map(label => element("li", label)));
  activeFilters.hidden = selections.length === 0;
  byId("reset-filters").hidden = selections.length === 0;
}

function selectCategory(value) {
  category = chips.some(chip => chip.dataset.filter === value) ? value : "all";
  for (const chip of chips) chip.setAttribute("aria-pressed", String(chip.dataset.filter === category));
  applyFilters();
}

function shopHash(filters) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value && value !== "all") params.set(name, value);
  }
  return params.size ? `#shop?${params}` : "#shop";
}

function updateFilterUrl() {
  const hash = shopHash({ type: category, age: age.value, budget: budget.value, q: search.value.trim() });
  history.replaceState(null, "", hash);
}

function selectOption(control, value) {
  control.value = Array.from(control.options).some(option => option.value === value) ? value : "all";
}

function renderRoute(moveFocus = false) {
  const hash = location.hash.slice(1);
  const [path, query] = hash.split("?", 2);
  const showCatalogue = path === "shop" || path === "catalog-search";
  const enteredCatalogue = showCatalogue && shopView.hidden;
  homeView.hidden = showCatalogue;
  shopView.hidden = !showCatalogue;
  shopMenu.open = false;
  document.title = showCatalogue ? "Shop wooden toys | Little Wood" : "Little Wood · Wooden toys for little worlds";

  if (showCatalogue) {
    const params = new URLSearchParams(query);
    selectOption(age, params.get("age"));
    selectOption(budget, params.get("budget"));
    search.value = (params.get("q") || "").slice(0, 80);
    if (enteredCatalogue || !moveFocus) filterPanel.open = !narrowCatalogue.matches;
    selectCategory(params.get("type"));
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      if (path === "catalog-search" || params.get("focus") === "search") {
        search.focus({ preventScroll: true });
      } else if (moveFocus) {
        byId("shop-title").focus({ preventScroll: true });
      }
    });
    return;
  }

  requestAnimationFrame(() => {
    updateRailControls();
    if (!path || path === "home") {
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      byId(path)?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  });
}

for (const chip of chips) {
  chip.addEventListener("click", () => {
    selectCategory(chip.dataset.filter);
    updateFilterUrl();
  });
}
for (const control of [search, age, budget]) {
  control.addEventListener(control === search ? "input" : "change", () => {
    applyFilters();
    updateFilterUrl();
  });
}
byId("reset-filters").addEventListener("click", () => {
  search.value = "";
  age.value = "all";
  budget.value = "all";
  selectCategory("all");
  updateFilterUrl();
  byId("shop-title").focus({ preventScroll: true });
});

for (const link of document.querySelectorAll("[data-jump]")) {
  link.href = shopHash({ type: link.dataset.jump, age: link.dataset.filterAge, budget: link.dataset.filterBudget });
  link.addEventListener("click", () => {
    if (link.hash === location.hash) renderRoute(true);
  });
}
const searchLink = document.querySelector("[data-search-link]");
searchLink.href = shopHash({ focus: "search" });
searchLink.addEventListener("click", () => {
  if (searchLink.hash === location.hash) search.focus();
});
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  const target = shopView.hidden ? byId("main") : byId("shop-title");
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start" });
});
for (const link of document.querySelectorAll("[data-open-help]")) {
  link.addEventListener("click", () => { byId(link.dataset.openHelp).open = true; });
}
document.addEventListener("click", event => {
  if (shopMenu.open && !shopMenu.contains(event.target)) shopMenu.open = false;
});
shopMenu.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !shopMenu.open) return;
  shopMenu.open = false;
  shopMenu.querySelector("summary").focus();
});
window.addEventListener("hashchange", () => renderRoute(true));
narrowCatalogue.addEventListener("change", event => { filterPanel.open = !event.matches; });

const featuredRail = byId("featured-rail");
const railButtons = [...document.querySelectorAll("[data-rail-step]")];
function updateRailControls() {
  if (homeView.hidden) return;
  railButtons[0].disabled = featuredRail.scrollLeft <= 2;
  railButtons[1].disabled = featuredRail.scrollLeft + featuredRail.clientWidth >= featuredRail.scrollWidth - 2;
}
for (const button of railButtons) {
  button.addEventListener("click", () => {
    const gap = Number.parseFloat(getComputedStyle(featuredRail).columnGap) || 0;
    const step = featuredRail.firstElementChild.getBoundingClientRect().width + gap;
    featuredRail.scrollBy({ left: step * Number(button.dataset.railStep) });
  });
}
featuredRail.addEventListener("scroll", updateRailControls, { passive: true });
window.addEventListener("resize", updateRailControls);

function setZoom(zoomed) {
  const control = byId("zoom-photo");
  control.setAttribute("aria-pressed", String(zoomed));
  control.setAttribute("aria-label", zoomed ? "Reset product photo zoom" : "Enlarge product photo");
}

function openProduct(id) {
  chosenProduct = catalog.get(id);
  if (!chosenProduct) return;
  byId("product-title").textContent = chosenProduct.name;
  byId("product-price").textContent = prettyPrice(Number(chosenProduct.price));
  byId("product-description").textContent = chosenProduct.description;
  byId("product-age").textContent = `${chosenProduct.age}+`;
  byId("product-code").textContent = chosenProduct.code;
  const image = byId("detail-image");
  image.src = chosenProduct.image;
  image.alt = chosenProduct.name;
  setZoom(false);
  const addButton = byId("add-product");
  addButton.disabled = (basket.get(chosenProduct.id) || 0) >= maxQuantity;
  addButton.textContent = addButton.disabled ? "Basket quantity limit reached" : "Add to basket";
  productDialog.showModal();
  productDialog.scrollTop = 0;
}

for (const button of document.querySelectorAll("[data-open-product]")) {
  button.addEventListener("click", () => {
    if (shopMenu.contains(button)) {
      shopMenu.open = false;
      shopMenu.querySelector("summary").focus({ preventScroll: true });
    }
    openProduct(button.dataset.openProduct);
  });
}

byId("zoom-photo").addEventListener("click", event => {
  setZoom(event.currentTarget.getAttribute("aria-pressed") !== "true");
});

byId("add-product").addEventListener("click", () => {
  if (!chosenProduct) return;
  const { id, name } = chosenProduct;
  const quantity = basket.get(id) || 0;
  if (quantity >= maxQuantity) return;
  basket.set(id, quantity + 1);
  saveBasket();
  productDialog.close();
  notify(`${name} added to your basket.`);
});

function subtotal() {
  return [...basket].reduce((total, [id, quantity]) => total + Number(catalog.get(id).price) * quantity, 0);
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function renderBasket() {
  const body = byId("bag-body");
  body.replaceChildren();
  const hasItems = basket.size > 0;
  byId("bag-bottom").hidden = !hasItems;
  if (!hasItems) {
    const content = element("div", undefined, "bag-empty");
    const browse = element("button", "Continue shopping", "button quiet");
    browse.type = "button";
    browse.addEventListener("click", () => bagDialog.close());
    content.append(element("h3", "Your basket is empty"), element("p", "Explore the toy shelf to find something to try."), browse);
    body.append(content);
    return;
  }
  for (const [id, quantity] of basket) {
    const toy = catalog.get(id);
    const line = element("div", undefined, "bag-line");
    const image = element("img");
    image.src = toy.image;
    image.alt = "";
    image.width = 72;
    image.height = 72;
    const copy = element("div");
    const controls = element("div", undefined, "qty");
    const controlSpecs = [
      ["−", "Decrease quantity of", quantity - 1],
      ["+", "Increase quantity of", quantity + 1],
      ["Remove", "Remove", 0],
    ];
    for (const [label, action, next] of controlSpecs) {
      if (label === "+") controls.append(element("span", quantity));
      const button = element("button", label, label === "Remove" ? "remove" : "");
      button.type = "button";
      button.dataset.quantityAction = label;
      button.setAttribute("aria-label", `${action} ${toy.name}`);
      button.disabled = next > maxQuantity;
      button.addEventListener("click", () => {
        if (next > 0) basket.set(id, next);
        else basket.delete(id);
        saveBasket();
        renderBasket();
        const updated = [...body.querySelectorAll("[data-quantity-action]")].find(
          item => item.getAttribute("aria-label") === button.getAttribute("aria-label") && !item.disabled
        );
        (updated || body.querySelector("button:not(:disabled)") || bagDialog.querySelector(".close")).focus();
      });
      controls.append(button);
    }
    copy.append(element("h3", toy.name), element("p", prettyPrice(Number(toy.price) * quantity)), controls);
    line.append(image, copy);
    body.append(line);
  }
  byId("bag-subtotal").textContent = prettyPrice(subtotal());
}

byId("open-bag").addEventListener("click", () => {
  renderBasket();
  bagDialog.showModal();
});

byId("show-checkout").addEventListener("click", () => {
  if (!basket.size) return;
  const amount = subtotal();
  const data = [
    ["Delivery to", "Republic of Ireland"],
    ["Subtotal", prettyPrice(amount)],
    ["Sample delivery", prettyPrice(deliveryCost)],
    ["Demo total", prettyPrice(amount + deliveryCost)],
  ];
  const summary = byId("checkout-summary");
  summary.replaceChildren();
  for (const [label, value] of data) {
    const row = element("div");
    row.append(element("dt", label), element("dd", value));
    summary.append(row);
  }
  byId("checkout-success").hidden = true;
  byId("checkout-review").hidden = false;
  bagDialog.close();
  checkoutDialog.showModal();
  byId("checkout-title").focus();
});

byId("back-to-bag").addEventListener("click", () => {
  checkoutDialog.close();
  renderBasket();
  bagDialog.showModal();
});

byId("complete-demo").addEventListener("click", () => {
  if (!basket.size) return;
  basket = new Map();
  saveBasket();
  byId("checkout-review").hidden = true;
  const success = byId("checkout-success");
  success.hidden = false;
  success.querySelector("h3").focus();
});

for (const dialog of [productDialog, bagDialog, checkoutDialog]) {
  for (const close of dialog.querySelectorAll(".close")) close.addEventListener("click", () => dialog.close());
  let pointerOnBackdrop = false;
  dialog.addEventListener("pointerdown", event => { pointerOnBackdrop = event.target === dialog; });
  dialog.addEventListener("click", event => {
    if (pointerOnBackdrop && event.target === dialog) dialog.close();
    pointerOnBackdrop = false;
  });
}

updateBadge();
renderRoute();
