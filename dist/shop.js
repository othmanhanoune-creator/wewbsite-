"use strict";

const byId = id => document.getElementById(id);
const productList = byId("products");
const cardEls = [...productList.children];
const catalog = new Map(cardEls.map(card => [card.dataset.id, card.dataset]));
const homeView = byId("home-view");
const shopView = byId("shop");
const productView = byId("product-view");
const shopMenu = byId("shop-menu");
const menuDialog = byId("menu-dialog");
const filterDialog = byId("filter-dialog");
const bagDialog = byId("bag-dialog");
const checkoutDialog = byId("checkout-dialog");
const search = byId("catalog-search");
const age = byId("age");
const budget = byId("budget");
const sort = byId("sort");
const chips = [...document.querySelectorAll("[data-filter]")];
const addButton = byId("add-product");
const basketKey = "little-wood-preview-basket-v1";
const maxQuantity = 9;
const deliveryCost = 495;
const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const prettyPrice = cents => money.format(cents / 100);
let basket = readBasket();
let chosenProduct;
let category = "all";
let catalogueLocation = "#shop";

function shopHash(filters) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value && value !== "all") params.set(name, value);
  }
  return params.size ? `#shop?${params}` : "#shop";
}

function updateFilterUrl() {
  catalogueLocation = shopHash({ type: category, age: age.value, budget: budget.value, q: search.value.trim(), sort: sort.value });
  history.replaceState(null, "", catalogueLocation);
}

function selectOption(control, value, fallback) {
  control.value = [...control.options].some(option => option.value === value) ? value : fallback;
}

function selectCategory(value) {
  category = chips.some(chip => chip.dataset.filter === value) ? value : "all";
  for (const chip of chips) chip.setAttribute("aria-pressed", String(chip.dataset.filter === category));
}

function sortProducts() {
  const ordered = [...cardEls];
  if (sort.value === "price-asc") ordered.sort((a, b) => Number(a.dataset.price) - Number(b.dataset.price));
  if (sort.value === "price-desc") ordered.sort((a, b) => Number(b.dataset.price) - Number(a.dataset.price));
  if (sort.value === "name") ordered.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name, "en-IE"));
  productList.append(...ordered);
}

function applyFilters() {
  const query = search.value.trim().toLocaleLowerCase("en-IE");
  let count = 0;
  for (const card of cardEls) {
    const toy = card.dataset;
    const matchesCategory = category === "all" || toy.categories.split(" ").includes(category);
    const matchesAge = age.value === "all" || Number(toy.age) <= Number(age.value);
    const matchesBudget = budget.value === "all" || Number(toy.price) < Number(budget.value);
    const matchesSearch = `${toy.name} ${toy.description}`.toLocaleLowerCase("en-IE").includes(query);
    card.hidden = !(matchesCategory && matchesAge && matchesBudget && matchesSearch);
    if (!card.hidden) count++;
  }
  byId("results").textContent = `${count} ${count === 1 ? "toy" : "toys"}`;
  byId("empty-results").hidden = count > 0;

  const selections = [];
  if (category !== "all") {
    const label = chips.find(chip => chip.dataset.filter === category).textContent;
    selections.push([label, () => selectCategory("all")]);
  }
  if (age.value !== "all") selections.push([age.selectedOptions[0].textContent, () => { age.value = "all"; }]);
  if (budget.value !== "all") selections.push([budget.selectedOptions[0].textContent, () => { budget.value = "all"; }]);
  if (query) selections.push([`Search: ${search.value.trim()}`, () => { search.value = ""; }]);

  const activeFilters = byId("active-filters");
  activeFilters.replaceChildren(...selections.map(([label, clear]) => {
    const item = element("li");
    const control = element("button", label, "active-filter");
    control.type = "button";
    control.setAttribute("aria-label", `Remove filter: ${label}`);
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(icon.namespaceURI, "use");
    use.setAttribute("href", "#close-i");
    icon.append(use);
    control.append(icon);
    control.addEventListener("click", () => {
      clear();
      applyFilters();
      updateFilterUrl();
      (activeFilters.querySelector("button") || byId("open-filters")).focus({ preventScroll: true });
    });
    item.append(control);
    return item;
  }));
  byId("filter-summary").hidden = selections.length === 0;
}

function renderRoute(moveFocus = false) {
  let [path, query] = location.hash.slice(1).split("?", 2);
  const product = path.startsWith("toy/") ? catalog.get(path.slice(4)) : undefined;
  if (path.startsWith("toy/") && !product) {
    path = "shop";
    query = "";
    history.replaceState(null, "", "#shop");
  }
  const isCatalogue = path === "shop" || path === "catalog-search";
  homeView.hidden = isCatalogue || Boolean(product);
  shopView.hidden = !isCatalogue;
  productView.hidden = !product;
  shopMenu.open = false;
  if (menuDialog.open) menuDialog.close();

  if (product) {
    renderProduct(product);
    document.title = `${product.name} | Little Wood`;
    window.scrollTo(0, 0);
    if (moveFocus) byId("product-title").focus({ preventScroll: true });
    return;
  }

  if (isCatalogue) {
    const params = new URLSearchParams(query);
    catalogueLocation = path === "shop" ? location.hash : "#shop";
    selectOption(age, params.get("age"), "all");
    selectOption(budget, params.get("budget"), "all");
    selectOption(sort, params.get("sort"), "");
    search.value = (params.get("q") || "").slice(0, 80);
    selectCategory(params.get("type"));
    sortProducts();
    applyFilters();
    document.title = "Shop wooden toys | Little Wood";
    window.scrollTo(0, 0);
    if (path === "catalog-search" || params.get("focus") === "search") {
      search.focus({ preventScroll: true });
    } else if (moveFocus) {
      byId("shop-title").focus({ preventScroll: true });
    }
    return;
  }

  document.title = "Little Wood | Wooden toys for little worlds";
  if (!path || path === "home") {
    window.scrollTo(0, 0);
    if (moveFocus) byId("hero-title").focus({ preventScroll: true });
    return;
  }
  const section = byId(path);
  if (section instanceof HTMLDetailsElement) section.open = true;
  section?.scrollIntoView({ block: "start" });
}

for (const chip of chips) {
  chip.addEventListener("click", () => {
    selectCategory(chip.dataset.filter);
    applyFilters();
    updateFilterUrl();
  });
}
for (const control of [search, age, budget]) {
  control.addEventListener(control === search ? "input" : "change", () => {
    applyFilters();
    updateFilterUrl();
  });
}
sort.addEventListener("change", () => {
  sortProducts();
  updateFilterUrl();
});
byId("reset-filters").addEventListener("click", () => {
  search.value = "";
  age.value = "all";
  budget.value = "all";
  selectCategory("all");
  applyFilters();
  updateFilterUrl();
  byId("open-filters").focus({ preventScroll: true });
});
byId("open-filters").addEventListener("click", () => filterDialog.showModal());
byId("show-results").addEventListener("click", () => filterDialog.close());
byId("open-menu").addEventListener("click", () => menuDialog.showModal());

document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  const target = !shopView.hidden ? byId("shop-title") : !productView.hidden ? byId("product-title") : byId("main");
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start" });
});

document.addEventListener("click", event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (shopMenu.open && !shopMenu.contains(event.target)) shopMenu.open = false;
  if (!link) return;
  if (menuDialog.open) menuDialog.close();
  if (shopMenu.contains(link)) shopMenu.open = false;
  if (link.hash === location.hash) renderRoute(true);
});
shopMenu.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !shopMenu.open) return;
  shopMenu.open = false;
  shopMenu.querySelector("summary").focus();
});
matchMedia("(max-width: 760px)").addEventListener("change", event => {
  if (!event.matches && menuDialog.open) menuDialog.close();
  if (event.matches) shopMenu.open = false;
});
window.addEventListener("hashchange", () => renderRoute(true));

function setZoom(zoomed) {
  const control = byId("zoom-photo");
  control.setAttribute("aria-pressed", String(zoomed));
  control.setAttribute("aria-label", zoomed ? "Reset product photo zoom" : "Enlarge product photo");
}

function showPhoto(photo) {
  const scene = photo === "scene";
  const image = byId("detail-image");
  image.src = scene ? "assets/hero.webp" : chosenProduct.image;
  image.alt = scene ? "Fernwood Train beside a toy cottage and an arch bridge" : chosenProduct.name;
  for (const button of byId("product-thumbs").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.photo === photo));
  }
  setZoom(false);
}

function renderProduct(product) {
  chosenProduct = product;
  byId("product-title").textContent = product.name;
  byId("product-crumb").textContent = product.name;
  byId("product-price").textContent = prettyPrice(Number(product.price));
  byId("product-description").textContent = product.description;
  byId("product-age").textContent = `${product.age}+ years`;
  byId("product-code").textContent = product.code;
  byId("product-delivery").textContent = prettyPrice(deliveryCost);
  byId("catalogue-back").href = catalogueLocation;
  byId("product-thumbs").hidden = product.id !== "fern-train";
  productView.querySelector(".product-facts").open = false;
  showPhoto("product");
  updateProductAvailability();
}

function updateProductAvailability() {
  if (!chosenProduct) return;
  addButton.disabled = (basket.get(chosenProduct.id) || 0) >= maxQuantity;
  addButton.textContent = addButton.disabled ? "Basket quantity limit reached" : "Add to basket";
}

byId("zoom-photo").addEventListener("click", event => {
  setZoom(event.currentTarget.getAttribute("aria-pressed") !== "true");
});
for (const button of byId("product-thumbs").querySelectorAll("button")) {
  button.addEventListener("click", () => showPhoto(button.dataset.photo));
}

addButton.addEventListener("click", () => {
  if (!chosenProduct) return;
  const quantity = basket.get(chosenProduct.id) || 0;
  if (quantity >= maxQuantity) return;
  basket.set(chosenProduct.id, quantity + 1);
  saveBasket();
  openBasket();
});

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
  updateProductAvailability();
}

function updateBadge() {
  const count = [...basket.values()].reduce((sum, quantity) => sum + quantity, 0);
  byId("bag-count").textContent = count;
  byId("open-bag").setAttribute("aria-label", `Basket, ${count} ${count === 1 ? "item" : "items"}`);
}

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
    content.append(element("h3", "Your basket is empty"), browse);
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

function openBasket() {
  renderBasket();
  bagDialog.showModal();
}
byId("open-bag").addEventListener("click", openBasket);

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
  openBasket();
});

byId("complete-demo").addEventListener("click", () => {
  if (!basket.size) return;
  basket.clear();
  saveBasket();
  byId("checkout-review").hidden = true;
  const success = byId("checkout-success");
  success.hidden = false;
  success.querySelector("h3").focus();
});

for (const dialog of [menuDialog, filterDialog, bagDialog, checkoutDialog]) {
  for (const close of dialog.querySelectorAll(".close")) {
    close.addEventListener("click", () => dialog.close());
  }
  let pointerOnBackdrop = false;
  dialog.addEventListener("pointerdown", event => { pointerOnBackdrop = event.target === dialog; });
  dialog.addEventListener("click", event => {
    if (pointerOnBackdrop && event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        dialog.close();
      }
    }
    pointerOnBackdrop = false;
  });
}

updateBadge();
renderRoute();
