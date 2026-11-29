"use strict";

const byId = id => document.getElementById(id);
const cardEls = [...document.querySelectorAll(".product-card")];
const catalog = new Map(cardEls.map(card => [card.dataset.id, card.dataset]));
const search = byId("catalog-search");
const age = byId("age");
const budget = byId("budget");
const shopMenu = byId("shop-menu");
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
  byId("results").textContent = `${count} ${count === 1 ? "toy" : "toys"} found.`;
  byId("empty-results").hidden = count > 0;
}

function selectCategory(value) {
  category = value;
  for (const chip of chips) chip.setAttribute("aria-pressed", String(chip.dataset.filter === value));
  applyFilters();
}

for (const chip of chips) chip.addEventListener("click", () => selectCategory(chip.dataset.filter));
search.addEventListener("input", applyFilters);
age.addEventListener("change", applyFilters);
budget.addEventListener("change", applyFilters);
byId("reset-filters").addEventListener("click", () => {
  search.value = "";
  age.value = "all";
  budget.value = "all";
  selectCategory("all");
  chips[0].focus({ preventScroll: true });
});

for (const link of document.querySelectorAll("[data-jump]")) {
  link.addEventListener("click", () => {
    search.value = "";
    age.value = link.dataset.filterAge || "all";
    budget.value = link.dataset.filterBudget || "all";
    shopMenu.open = false;
    const destination = link.dataset.jump;
    selectCategory(chips.some(chip => chip.dataset.filter === destination) ? destination : "all");
  });
}

document.addEventListener("click", event => {
  if (shopMenu.open && !shopMenu.contains(event.target)) shopMenu.open = false;
});
shopMenu.addEventListener("keydown", event => {
  if (event.key === "Escape" && shopMenu.open) {
    shopMenu.open = false;
    shopMenu.querySelector("summary").focus();
  }
});

const featuredRail = byId("featured-rail");
const railButtons = [...document.querySelectorAll("[data-rail-step]")];
function updateRailControls() {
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
updateRailControls();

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
  image.src = `assets/${chosenProduct.id}.webp`;
  image.alt = chosenProduct.name;
  setZoom(false);
  const addButton = byId("add-product");
  addButton.disabled = (basket.get(chosenProduct.id) || 0) >= maxQuantity;
  addButton.textContent = addButton.disabled ? "Basket quantity limit reached" : "Add to basket";
  productDialog.showModal();
  productDialog.scrollTop = 0;
}

for (const card of cardEls) {
  card.querySelector("button").addEventListener("click", () => openProduct(card.dataset.id));
}
for (const button of document.querySelectorAll("[data-open-product]")) {
  button.addEventListener("click", () => openProduct(button.dataset.openProduct));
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
    image.src = `assets/${toy.id}.webp`;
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
applyFilters();
