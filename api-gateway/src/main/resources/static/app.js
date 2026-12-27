(() => {
  const state = {
    products: [],
    cart: loadCart(),
    wishlist: loadWishlist(),
    activeFilter: "all",
    sortBy: "default",
    selectedProduct: null,
    quickViewProduct: null,
    currentUser: loadStoredUser(),
    activeTab: "catalog"
  };

  let noticeTimer = null;

  function loadStoredUser() {
    try {
      const raw = localStorage.getItem("northside_user");
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function saveStoredUser(user) {
    state.currentUser = user;
    if (user) localStorage.setItem("northside_user", JSON.stringify(user));
    else localStorage.removeItem("northside_user");
    renderAuthState();
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem("northside_cart");
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  function saveCart() {
    localStorage.setItem("northside_cart", JSON.stringify(state.cart));
    renderCartBadge();
  }

  function loadWishlist() {
    try {
      const raw = localStorage.getItem("northside_wishlist");
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  function saveWishlist() {
    localStorage.setItem("northside_wishlist", JSON.stringify(state.wishlist));
    renderWishlistBadge();
  }

  function isWishlisted(productId) {
    return state.wishlist.some(item => item.id === productId);
  }

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function money(amount) {
    const num = Number(amount || 0);
    return "Rs. " + num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(iso) {
    if (!iso) return "-";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  }

  function tagClass(status) {
    const s = String(status || "").toUpperCase();
    if (["CONFIRMED", "SUCCESS", "UP"].includes(s)) return "tag tag-ok";
    if (["PENDING", "PAYMENT_PENDING", "CREATED"].includes(s)) return "tag tag-warn";
    if (["FAILED", "PAYMENT_FAILED", "CANCELLED", "DOWN", "REFUNDED"].includes(s)) return "tag tag-err";
    if (["SHIPPED", "DELIVERED"].includes(s)) return "tag tag-info";
    return "tag";
  }

  function productCategory(p) {
    const text = (p.name + " " + (p.description || "")).toLowerCase();
    if (text.includes("laptop") || text.includes("macbook") || text.includes("notebook")) return "laptop";
    if (text.includes("headphone") || text.includes("speaker") || text.includes("earbud") || text.includes("audio")) return "audio";
    if (text.includes("phone") || text.includes("mobile") || text.includes("galaxy")) return "phone";
    return "accessories";
  }

  function productImagePath(p) {
    const text = (p.name + " " + (p.description || "")).toLowerCase();
    if (text.includes("laptop") || text.includes("macbook") || text.includes("notebook")) return "/images/laptop.png";
    if (text.includes("headphone") || text.includes("earbud") || text.includes("audio") || text.includes("speaker")) return "/images/headphones.png";
    if (text.includes("phone") || text.includes("mobile") || text.includes("galaxy")) return "/images/smartphone.png";
    if (text.includes("watch") || text.includes("fitness")) return "/images/smartwatch.png";
    if (text.includes("keyboard") || text.includes("mouse")) return "/images/keyboard.png";
    return null;
  }

  function productVisual(p, index) {
    const cat = productCategory(p);
    const themes = ["thumb-teal", "thumb-amber", "thumb-slate", "thumb-sage"];
    const theme = themes[index % themes.length];
    const imgPath = productImagePath(p);
    if (imgPath) {
      return { theme, media: `<img src="${imgPath}" alt="${esc(p.name)}" class="product-img" loading="lazy">` };
    }
    const icons = {
      laptop: `<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="12" x="3" y="4" rx="2"/><line x1="2" x2="22" y1="20" y2="20"/></svg>`,
      phone: `<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>`,
      audio: `<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>`,
      accessories: `<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`
    };
    return { theme, media: icons[cat] || icons.accessories };
  }

  function showNotice(message, type = "success") {
    const el = document.getElementById("notice");
    el.textContent = message;
    el.className = "notice " + type;
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => el.classList.add("hidden"), 5000);
  }

  async function api(path, options = {}) {
    const opts = { headers: { "Content-Type": "application/json", ...(options.headers || {}) }, ...options };
    const res = await fetch(path, opts);
    if (res.status === 204) return null;
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
    if (!res.ok) {
      let msg = data?.message || data?.error || ("Request failed (" + res.status + ")");
      if (data?.messages && typeof data.messages === "object") msg = Object.values(data.messages).join(" | ");
      throw new Error(msg);
    }
    return data;
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".nav-link").forEach(btn => btn.classList.toggle("active", btn.dataset.tab === tab));
    document.querySelectorAll(".tab-panel").forEach(panel => panel.classList.toggle("active", panel.id === "tab-" + tab));
    if (tab === "catalog") loadProducts();
    if (tab === "inventory") loadInventory();
    if (tab === "orders") loadOrders();
    if (tab === "payments") loadPayments();
    if (tab === "account") { renderAuthState(); loadUsers(); }
    if (tab === "system") loadSystemStatus();
  }

  async function loadProducts(search = "") {
    try {
      const q = search ? "?search=" + encodeURIComponent(search) : "";
      const products = await api("/api/products" + q);
      state.products = products || [];
      renderProductGrid();
    } catch (err) { showNotice("Could not load products: " + err.message, "error"); }
  }

  function renderProductGrid() {
    const grid = document.getElementById("productGrid");
    const empty = document.getElementById("catalogEmpty");
    const countEl = document.getElementById("resultCount");
    let filtered = state.activeFilter === "all" ? [...state.products] : state.products.filter(p => productCategory(p) === state.activeFilter);
    if (state.sortBy === "price-asc") filtered.sort((a, b) => a.price - b.price);
    else if (state.sortBy === "price-desc") filtered.sort((a, b) => b.price - a.price);
    else if (state.sortBy === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));

    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "items"} shown`;
    if (!filtered.length) { grid.innerHTML = ""; empty.classList.remove("hidden"); return; }
    empty.classList.add("hidden");
    grid.innerHTML = filtered.map((p, idx) => {
      const vis = productVisual(p, idx);
      const out = p.quantity <= 0;
      const wished = isWishlisted(p.id);
      const stockClass = out ? "stock-out" : (p.quantity <= 5 ? "stock-low" : "stock-ok");
      const stockLabel = out ? "Out of stock" : (p.quantity <= 5 ? `Only ${p.quantity} left` : `${p.quantity} in stock`);
      return `
        <article class="product-card">
          <div class="product-thumb clickable ${vis.theme}" data-qv="${esc(p.id)}">
            <span class="product-id-pill">#${esc(p.id)}</span>
            <span class="stock-pill ${stockClass}">${esc(stockLabel)}</span>
            ${vis.media}
            <button type="button" class="wish-btn ${wished ? "active" : ""}" data-wish="${esc(p.id)}" title="${wished ? "Remove from wishlist" : "Save to wishlist"}" aria-label="Toggle wishlist">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
            </button>
          </div>
          <div class="product-body">
            <button type="button" class="product-title-btn" data-qv="${esc(p.id)}">${esc(p.name)}</button>
            <p class="product-desc">${esc(p.description || "Everyday quality item ready for dispatch.")}</p>
            <div class="product-price-row"><span class="product-price">${money(p.price)}</span></div>
            <div class="product-actions">
              <button type="button" class="btn btn-outline btn-small" data-cart="${esc(p.id)}" ${out ? "disabled" : ""}>Add to Cart</button>
              <button type="button" class="btn btn-primary btn-small" data-buy="${esc(p.id)}" ${out ? "disabled" : ""}>${out ? "Sold Out" : "Buy Now"}</button>
            </div>
          </div>
        </article>`;
    }).join("");

    grid.querySelectorAll("[data-wish]").forEach(btn => btn.addEventListener("click", e => {
      e.stopPropagation();
      const product = state.products.find(x => x.id === Number(btn.dataset.wish));
      if (product) toggleWishlist(product);
    }));
    grid.querySelectorAll("[data-qv]").forEach(el => el.addEventListener("click", () => {
      const product = state.products.find(x => x.id === Number(el.dataset.qv));
      if (product) openQuickView(product);
    }));
    grid.querySelectorAll("[data-buy]").forEach(btn => btn.addEventListener("click", () => {
      const product = state.products.find(x => x.id === Number(btn.dataset.buy));
      if (product) openCheckout(product);
    }));
    grid.querySelectorAll("[data-cart]").forEach(btn => btn.addEventListener("click", () => {
      const product = state.products.find(x => x.id === Number(btn.dataset.cart));
      if (product) addToCart(product);
    }));
  }

  function addToCart(product, qty = 1) {
    const amount = Math.max(1, Number(qty || 1));
    const existing = state.cart.find(item => item.id === product.id);
    if (existing) {
      if (existing.qty + amount > product.quantity) { showNotice(`Only ${product.quantity} available for ${product.name}.`, "error"); return; }
      existing.qty += amount;
    } else {
      if (amount > product.quantity) { showNotice(`Only ${product.quantity} available for ${product.name}.`, "error"); return; }
      state.cart.push({ id: product.id, name: product.name, price: product.price, qty: amount, max: product.quantity });
    }
    saveCart();
    showNotice(`Added ${amount} x ${product.name} to cart.`);
  }

  function renderWishlistBadge() {
    document.getElementById("wishlistCount").textContent = state.wishlist.length;
  }

  function toggleWishlist(product) {
    const idx = state.wishlist.findIndex(x => x.id === product.id);
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
      showNotice(`Removed ${product.name} from wishlist.`);
    } else {
      state.wishlist.push({ id: product.id, name: product.name, price: product.price, quantity: product.quantity, description: product.description });
      showNotice(`Saved ${product.name} to wishlist.`);
    }
    saveWishlist();
    renderProductGrid();
    if (!document.getElementById("wishlistDrawer").classList.contains("hidden")) renderWishlistDrawer();
    if (state.quickViewProduct?.id === product.id) {
      document.getElementById("qvWishlistBtn").textContent = isWishlisted(product.id) ? "Saved in Wishlist" : "Save to Wishlist";
    }
  }

  function openWishlistDrawer() {
    renderWishlistDrawer();
    document.getElementById("wishlistBackdrop").classList.remove("hidden");
    document.getElementById("wishlistDrawer").classList.remove("hidden");
  }

  function closeWishlistDrawer() {
    document.getElementById("wishlistBackdrop").classList.add("hidden");
    document.getElementById("wishlistDrawer").classList.add("hidden");
  }

  function renderWishlistDrawer() {
    const wrap = document.getElementById("wishlistItems");
    if (!state.wishlist.length) { wrap.innerHTML = `<p class="empty-state">Your wishlist is empty. Click the heart on any product to save it here.</p>`; return; }
    wrap.innerHTML = state.wishlist.map(item => {
      const live = state.products.find(p => p.id === item.id) || item;
      const out = (live.quantity ?? 1) <= 0;
      return `
        <div class="cart-item">
          <div>
            <div class="cart-item-title">${esc(live.name)}</div>
            <div class="cart-item-sub">${money(live.price)} &middot; ${out ? "Out of stock" : `${live.quantity} in stock`}</div>
          </div>
          <div class="cart-qty-controls">
            <button type="button" class="btn btn-outline btn-small" data-wish-cart="${esc(live.id)}" ${out ? "disabled" : ""}>Add to Cart</button>
            <button type="button" class="btn btn-danger btn-small" data-wish-rem="${esc(live.id)}">x</button>
          </div>
        </div>`;
    }).join("");

    wrap.querySelectorAll("[data-wish-cart]").forEach(b => b.addEventListener("click", () => {
      const id = Number(b.dataset.wishCart);
      const live = state.products.find(p => p.id === id) || state.wishlist.find(p => p.id === id);
      if (!live) return;
      addToCart(live, 1);
      state.wishlist = state.wishlist.filter(x => x.id !== id);
      saveWishlist(); renderWishlistDrawer(); renderProductGrid();
    }));
    wrap.querySelectorAll("[data-wish-rem]").forEach(b => b.addEventListener("click", () => {
      const id = Number(b.dataset.wishRem);
      state.wishlist = state.wishlist.filter(x => x.id !== id);
      saveWishlist(); renderWishlistDrawer(); renderProductGrid();
    }));
  }

  function openQuickView(product) {
    state.quickViewProduct = product;
    const vis = productVisual(product, product.id || 0);
    const out = product.quantity <= 0;
    document.getElementById("qvMeta").textContent = `Item #${product.id} • ${productCategory(product).toUpperCase()}`;
    document.getElementById("qvTitle").textContent = product.name;
    document.getElementById("qvDesc").textContent = product.description || "Everyday quality item ready for dispatch.";
    document.getElementById("qvPrice").textContent = money(product.price);
    const stockEl = document.getElementById("qvStock");
    stockEl.className = "tag " + (out ? "tag-err" : (product.quantity <= 5 ? "tag-warn" : "tag-ok"));
    stockEl.textContent = out ? "Out of stock" : `${product.quantity} in stock`;
    const visEl = document.getElementById("qvVisual");
    visEl.className = "qv-visual " + vis.theme;
    visEl.innerHTML = vis.media;
    const qtyInput = document.getElementById("qvQty");
    qtyInput.value = 1;
    qtyInput.max = Math.max(1, product.quantity);
    document.getElementById("qvAddCartBtn").disabled = out;
    document.getElementById("qvBuyNowBtn").disabled = out;
    document.getElementById("qvWishlistBtn").textContent = isWishlisted(product.id) ? "Saved in Wishlist" : "Save to Wishlist";
    document.getElementById("quickViewBackdrop").classList.remove("hidden");
    document.getElementById("quickViewModal").classList.remove("hidden");
  }

  function closeQuickView() {
    document.getElementById("quickViewBackdrop").classList.add("hidden");
    document.getElementById("quickViewModal").classList.add("hidden");
    state.quickViewProduct = null;
  }

  function renderCartBadge() {
    document.getElementById("cartCount").textContent = state.cart.reduce((sum, x) => sum + x.qty, 0);
  }

  function openCartDrawer() {
    renderCartDrawer();
    document.getElementById("cartUserId").value = state.currentUser ? state.currentUser.id : "";
    document.getElementById("cartBackdrop").classList.remove("hidden");
    document.getElementById("cartDrawer").classList.remove("hidden");
  }

  function closeCartDrawer() {
    document.getElementById("cartBackdrop").classList.add("hidden");
    document.getElementById("cartDrawer").classList.add("hidden");
  }

  function renderCartDrawer() {
    const wrap = document.getElementById("cartItems");
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    document.getElementById("cartSubtotal").textContent = money(subtotal);
    if (!state.cart.length) { wrap.innerHTML = `<p class="empty-state">Your cart is empty.</p>`; return; }
    wrap.innerHTML = state.cart.map(item => `
      <div class="cart-item">
        <div>
          <div class="cart-item-title">${esc(item.name)}</div>
          <div class="cart-item-sub">${money(item.price)} each</div>
          <button type="button" class="cart-link-btn" data-cart-save="${esc(item.id)}">Save for later</button>
        </div>
        <div class="cart-qty-controls">
          <button type="button" class="btn btn-light btn-small" data-cart-dec="${esc(item.id)}">-</button>
          <span>${esc(item.qty)}</span>
          <button type="button" class="btn btn-light btn-small" data-cart-inc="${esc(item.id)}">+</button>
          <button type="button" class="btn btn-danger btn-small" data-cart-rem="${esc(item.id)}">x</button>
        </div>
      </div>`).join("");

    wrap.querySelectorAll("[data-cart-save]").forEach(b => b.addEventListener("click", () => {
      const id = Number(b.dataset.cartSave);
      const item = state.cart.find(x => x.id === id);
      if (!item) return;
      if (!isWishlisted(id)) {
        const live = state.products.find(p => p.id === id);
        state.wishlist.push({ id, name: item.name, price: item.price, quantity: live?.quantity ?? item.max ?? 1, description: live?.description || "" });
        saveWishlist();
      }
      state.cart = state.cart.filter(x => x.id !== id);
      saveCart(); renderCartDrawer(); renderProductGrid();
      showNotice(`Moved ${item.name} to wishlist.`);
    }));

    wrap.querySelectorAll("[data-cart-dec]").forEach(b => b.addEventListener("click", () => {
      const item = state.cart.find(x => x.id === Number(b.dataset.cartDec));
      if (!item) return;
      item.qty -= 1;
      if (item.qty <= 0) state.cart = state.cart.filter(x => x.id !== item.id);
      saveCart(); renderCartDrawer();
    }));
    wrap.querySelectorAll("[data-cart-inc]").forEach(b => b.addEventListener("click", () => {
      const item = state.cart.find(x => x.id === Number(b.dataset.cartInc));
      if (!item) return;
      if (item.qty < (item.max || 99)) item.qty += 1;
      saveCart(); renderCartDrawer();
    }));
    wrap.querySelectorAll("[data-cart-rem]").forEach(b => b.addEventListener("click", () => {
      state.cart = state.cart.filter(x => x.id !== Number(b.dataset.cartRem));
      saveCart(); renderCartDrawer();
    }));
  }

  async function checkoutCart() {
    if (!state.cart.length) { showNotice("Add at least one item to cart first.", "error"); return; }
    const userId = Number(document.getElementById("cartUserId").value);
    if (!userId) { showNotice("Enter your Customer ID (or sign in on the Account tab).", "error"); return; }
    const paymentMethod = document.getElementById("cartPaymentMethod").value;
    try {
      for (const item of state.cart) {
        await api("/api/orders", {
          method: "POST",
          body: JSON.stringify({ userId, productId: item.id, quantity: item.qty, paymentMethod, shippingAddress: state.currentUser?.address || "", simulatePaymentFailure: false })
        });
      }
      state.cart = []; saveCart(); closeCartDrawer();
      showNotice("All cart items ordered successfully!");
      loadProducts();
    } catch (err) { showNotice("Cart checkout failed: " + err.message, "error"); }
  }

  function openCheckout(product) {
    state.selectedProduct = product;
    document.getElementById("orderProductId").value = product.id;
    document.getElementById("orderProductSummary").textContent = `${product.name} — ${money(product.price)} (${product.quantity} available)`;
    document.getElementById("orderQty").value = 1;
    document.getElementById("orderQty").max = product.quantity;
    document.getElementById("orderUserId").value = state.currentUser ? state.currentUser.id : "";
    document.getElementById("orderAddress").value = state.currentUser?.address || "";
    document.getElementById("orderSimFail").checked = false;
    updateOrderTotal();
    document.getElementById("checkoutBox").classList.remove("hidden");
    document.getElementById("checkoutBox").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function updateOrderTotal() {
    if (!state.selectedProduct) return;
    const qty = Math.max(1, Number(document.getElementById("orderQty").value || 1));
    document.getElementById("orderTotalText").textContent = money(state.selectedProduct.price * qty);
  }

  async function loadOrders(userId = null) {
    try {
      const path = userId ? "/api/orders/user/" + encodeURIComponent(userId) : "/api/orders";
      renderOrders((await api(path)) || []);
    } catch (err) { showNotice("Could not load orders: " + err.message, "error"); }
  }

  function renderOrders(orders) {
    const stats = document.getElementById("ordersStats");
    const confirmed = orders.filter(o => o.status === "CONFIRMED" || o.status === "DELIVERED").length;
    const totalValue = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    stats.innerHTML = `
      <div class="stat-box"><div class="stat-label">Total Orders</div><div class="stat-value">${orders.length}</div></div>
      <div class="stat-box"><div class="stat-label">Confirmed / Delivered</div><div class="stat-value">${confirmed}</div></div>
      <div class="stat-box"><div class="stat-label">Order Volume</div><div class="stat-value">${money(totalValue)}</div></div>`;
    const body = document.getElementById("ordersBody");
    const empty = document.getElementById("ordersEmpty");
    if (!orders.length) { body.innerHTML = ""; empty.classList.remove("hidden"); return; }
    empty.classList.add("hidden");
    const statuses = ["CREATED", "PAYMENT_PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];
    body.innerHTML = orders.map(o => `
      <tr>
        <td>${esc(o.id)}</td><td><strong>${esc(o.orderNumber)}</strong></td><td>#${esc(o.userId)}</td>
        <td>${esc(o.productName)}</td><td>${esc(o.quantity)}</td><td><strong>${money(o.totalAmount)}</strong></td>
        <td><span class="${tagClass(o.status)}">${esc(o.status)}</span></td>
        <td><span class="${tagClass(o.paymentStatus)}">${esc(o.paymentStatus || "-")}</span></td>
        <td><div class="inline-actions">
          <select data-status-select="${esc(o.id)}">${statuses.map(s => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
          <button type="button" class="btn btn-outline btn-small" data-update-order="${esc(o.id)}">Save</button>
          <button type="button" class="btn btn-danger btn-small" data-delete-order="${esc(o.id)}">Delete</button>
        </div></td>
      </tr>`).join("");
    body.querySelectorAll("[data-update-order]").forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.dataset.updateOrder;
      const status = body.querySelector(`[data-status-select="${id}"]`).value;
      try { await api(`/api/orders/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }); showNotice(`Order #${id} updated to ${status}.`); loadOrders(); }
      catch (err) { showNotice(err.message, "error"); }
    }));
    body.querySelectorAll("[data-delete-order]").forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.dataset.deleteOrder;
      try { await api(`/api/orders/${id}`, { method: "DELETE" }); showNotice(`Order #${id} deleted.`); loadOrders(); }
      catch (err) { showNotice(err.message, "error"); }
    }));
  }

  async function loadPayments() {
    try { renderPayments((await api("/api/payments")) || []); }
    catch (err) { showNotice("Could not load payments: " + err.message, "error"); }
  }

  function renderPayments(payments) {
    const stats = document.getElementById("paymentsStats");
    const successCount = payments.filter(p => p.status === "SUCCESS").length;
    const settled = payments.filter(p => p.status === "SUCCESS").reduce((s, p) => s + Number(p.amount || 0), 0);
    stats.innerHTML = `
      <div class="stat-box"><div class="stat-label">Transactions</div><div class="stat-value">${payments.length}</div></div>
      <div class="stat-box"><div class="stat-label">Successful</div><div class="stat-value">${successCount}</div></div>
      <div class="stat-box"><div class="stat-label">Settled Amount</div><div class="stat-value">${money(settled)}</div></div>`;
    const body = document.getElementById("paymentsBody");
    const empty = document.getElementById("paymentsEmpty");
    if (!payments.length) { body.innerHTML = ""; empty.classList.remove("hidden"); return; }
    empty.classList.add("hidden");
    body.innerHTML = payments.map(p => `
      <tr>
        <td>${esc(p.id)}</td><td><strong>${esc(p.transactionId)}</strong></td><td>#${esc(p.orderId)}</td><td>#${esc(p.userId)}</td>
        <td><strong>${money(p.amount)}</strong></td><td>${esc(p.paymentMethod)}</td>
        <td><span class="${tagClass(p.status)}">${esc(p.status)}</span></td><td>${esc(formatDate(p.paymentDate))}</td>
        <td>${p.status === "SUCCESS" ? `<button type="button" class="btn btn-danger btn-small" data-refund="${esc(p.id)}">Refund</button>` : "-"}</td>
      </tr>`).join("");
    body.querySelectorAll("[data-refund]").forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.dataset.refund;
      try { await api(`/api/payments/${id}/refund`, { method: "PUT" }); showNotice(`Payment #${id} marked as refunded.`); loadPayments(); }
      catch (err) { showNotice(err.message, "error"); }
    }));
  }

  async function loadInventory() {
    try {
      state.products = (await api("/api/products")) || [];
      const body = document.getElementById("inventoryBody");
      body.innerHTML = state.products.map(p => `
        <tr>
          <td>${esc(p.id)}</td><td><strong>${esc(p.name)}</strong></td><td>${esc(p.description || "")}</td>
          <td><strong>${money(p.price)}</strong></td>
          <td><span class="tag ${p.quantity > 0 ? "tag-ok" : "tag-err"}">${esc(p.quantity)}</span></td>
          <td><div class="inline-actions">
            <button type="button" class="btn btn-outline btn-small" data-edit-prod="${esc(p.id)}">Edit</button>
            <button type="button" class="btn btn-danger btn-small" data-del-prod="${esc(p.id)}">Delete</button>
          </div></td>
        </tr>`).join("");
      body.querySelectorAll("[data-edit-prod]").forEach(btn => btn.addEventListener("click", () => {
        const p = state.products.find(x => x.id === Number(btn.dataset.editProd));
        if (!p) return;
        document.getElementById("prodId").value = p.id;
        document.getElementById("prodName").value = p.name;
        document.getElementById("prodDesc").value = p.description || "";
        document.getElementById("prodPrice").value = p.price;
        document.getElementById("prodQty").value = p.quantity;
        document.getElementById("productFormTitle").textContent = "Edit Product #" + p.id;
        document.getElementById("saveProductBtn").textContent = "Update Product";
        document.getElementById("resetProductFormBtn").classList.remove("hidden");
      }));
      body.querySelectorAll("[data-del-prod]").forEach(btn => btn.addEventListener("click", async () => {
        const id = btn.dataset.delProd;
        try { await api(`/api/products/${id}`, { method: "DELETE" }); showNotice(`Product #${id} deleted.`); loadInventory(); }
        catch (err) { showNotice(err.message, "error"); }
      }));
    } catch (err) { showNotice("Could not load inventory: " + err.message, "error"); }
  }

  function resetProductForm() {
    document.getElementById("productForm").reset();
    document.getElementById("prodId").value = "";
    document.getElementById("productFormTitle").textContent = "Add New Product";
    document.getElementById("saveProductBtn").textContent = "Save Product";
    document.getElementById("resetProductFormBtn").classList.add("hidden");
  }

  function renderAuthState() {
    const header = document.getElementById("headerUser");
    const signedPanel = document.getElementById("signedInPanel");
    const authGrid = document.getElementById("authGrid");
    if (state.currentUser) {
      header.textContent = `${state.currentUser.name} (#${state.currentUser.id})`;
      signedPanel.classList.remove("hidden"); authGrid.classList.add("hidden");
      document.getElementById("profileIdText").textContent = "#" + state.currentUser.id;
      document.getElementById("profileName").value = state.currentUser.name || "";
      document.getElementById("profileEmail").value = state.currentUser.email || "";
      document.getElementById("profilePhone").value = state.currentUser.phone || "";
      document.getElementById("profileAddress").value = state.currentUser.address || "";
    } else {
      header.textContent = "Sign in";
      signedPanel.classList.add("hidden"); authGrid.classList.remove("hidden");
    }
  }

  async function loadUsers() {
    try {
      const users = (await api("/api/users")) || [];
      const body = document.getElementById("usersBody");
      body.innerHTML = users.map(u => `
        <tr>
          <td>${esc(u.id)}</td><td><strong>${esc(u.name)}</strong></td><td>${esc(u.email)}</td>
          <td>${esc(u.phone || "-")}</td><td>${esc(u.address || "-")}</td>
          <td><span class="tag tag-info">${esc(u.role)}</span></td>
          <td><button type="button" class="btn btn-danger btn-small" data-del-user="${esc(u.id)}">Delete</button></td>
        </tr>`).join("");
      body.querySelectorAll("[data-del-user]").forEach(btn => btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.delUser);
        try {
          await api(`/api/users/${id}`, { method: "DELETE" });
          if (state.currentUser?.id === id) saveStoredUser(null);
          showNotice(`User #${id} deleted.`); loadUsers();
        } catch (err) { showNotice(err.message, "error"); }
      }));
    } catch (err) { showNotice("Could not load users: " + err.message, "error"); }
  }

  async function loadSystemStatus() {
    const services = [
      { name: "API Gateway", port: "8080", db: "-", url: "/actuator/health" },
      { name: "Product Service (via Gateway)", port: "8081", db: "productdb", url: "/api/products" },
      { name: "User Service (via Gateway)", port: "8082", db: "userdb", url: "/api/users" },
      { name: "Order Service (via Gateway)", port: "8083", db: "orderdb", url: "/api/orders" },
      { name: "Payment Service (via Gateway)", port: "8084", db: "paymentdb", url: "/api/payments" }
    ];
    const body = document.getElementById("systemBody");
    body.innerHTML = services.map(s => `<tr><td><strong>${esc(s.name)}</strong></td><td>${esc(s.port)}</td><td><code>${esc(s.db)}</code></td><td><code>${esc(s.url)}</code></td><td><span class="tag tag-warn">CHECKING</span></td></tr>`).join("");
    const rows = body.querySelectorAll("tr");
    await Promise.all(services.map(async (s, i) => {
      const cell = rows[i].lastElementChild;
      try {
        const res = await fetch(s.url);
        cell.innerHTML = res.ok ? `<span class="tag tag-ok">UP</span>` : `<span class="tag tag-err">HTTP ${res.status}</span>`;
      } catch { cell.innerHTML = `<span class="tag tag-err">DOWN</span>`; }
    }));
  }

  document.querySelectorAll(".nav-link").forEach(btn => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
  document.getElementById("brandLink").addEventListener("click", e => { e.preventDefault(); switchTab("catalog"); });
  document.getElementById("headerAccountBtn").addEventListener("click", () => switchTab("account"));
  document.getElementById("openCartBtn").addEventListener("click", openCartDrawer);
  document.getElementById("closeCartBtn").addEventListener("click", closeCartDrawer);
  document.getElementById("cartBackdrop").addEventListener("click", closeCartDrawer);
  document.getElementById("clearCartBtn").addEventListener("click", () => { state.cart = []; saveCart(); renderCartDrawer(); showNotice("Cart cleared."); });
  document.getElementById("checkoutCartBtn").addEventListener("click", checkoutCart);

  document.getElementById("openWishlistBtn").addEventListener("click", openWishlistDrawer);
  document.getElementById("closeWishlistBtn").addEventListener("click", closeWishlistDrawer);
  document.getElementById("wishlistBackdrop").addEventListener("click", closeWishlistDrawer);
  document.getElementById("clearWishlistBtn").addEventListener("click", () => { state.wishlist = []; saveWishlist(); renderWishlistDrawer(); renderProductGrid(); showNotice("Wishlist cleared."); });
  document.getElementById("moveAllToCartBtn").addEventListener("click", () => {
    if (!state.wishlist.length) { showNotice("Wishlist is empty.", "error"); return; }
    let moved = 0;
    const remaining = [];
    for (const item of state.wishlist) {
      const live = state.products.find(p => p.id === item.id) || item;
      if ((live.quantity ?? 0) > 0) { addToCart(live, 1); moved++; }
      else remaining.push(item);
    }
    state.wishlist = remaining;
    saveWishlist(); renderWishlistDrawer(); renderProductGrid();
    if (moved > 0) showNotice(`Moved ${moved} item(s) to cart.`);
  });

  document.getElementById("closeQuickViewBtn").addEventListener("click", closeQuickView);
  document.getElementById("quickViewBackdrop").addEventListener("click", closeQuickView);
  document.getElementById("qvWishlistBtn").addEventListener("click", () => { if (state.quickViewProduct) toggleWishlist(state.quickViewProduct); });
  document.getElementById("qvAddCartBtn").addEventListener("click", () => {
    if (!state.quickViewProduct) return;
    addToCart(state.quickViewProduct, document.getElementById("qvQty").value);
    closeQuickView();
  });
  document.getElementById("qvBuyNowBtn").addEventListener("click", () => {
    if (!state.quickViewProduct) return;
    const p = state.quickViewProduct;
    const qty = Math.max(1, Number(document.getElementById("qvQty").value || 1));
    closeQuickView();
    openCheckout(p);
    document.getElementById("orderQty").value = Math.min(qty, p.quantity);
    updateOrderTotal();
  });

  document.getElementById("sortSelect").addEventListener("change", e => {
    state.sortBy = e.target.value;
    renderProductGrid();
  });

  document.querySelectorAll("#filterChips .chip").forEach(chip => chip.addEventListener("click", () => {
    document.querySelectorAll("#filterChips .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active"); state.activeFilter = chip.dataset.filter; renderProductGrid();
  }));

  document.getElementById("searchForm").addEventListener("submit", e => { e.preventDefault(); loadProducts(document.getElementById("searchInput").value.trim()); });
  document.getElementById("clearSearchBtn").addEventListener("click", () => {
    document.getElementById("searchInput").value = ""; state.activeFilter = "all";
    document.querySelectorAll("#filterChips .chip").forEach(c => c.classList.toggle("active", c.dataset.filter === "all"));
    loadProducts();
  });

  document.getElementById("closeCheckoutBtn").addEventListener("click", () => document.getElementById("checkoutBox").classList.add("hidden"));
  document.getElementById("orderQty").addEventListener("input", updateOrderTotal);

  document.getElementById("orderForm").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = {
      userId: Number(document.getElementById("orderUserId").value),
      productId: Number(document.getElementById("orderProductId").value),
      quantity: Number(document.getElementById("orderQty").value),
      paymentMethod: document.getElementById("orderPaymentMethod").value,
      shippingAddress: document.getElementById("orderAddress").value.trim(),
      simulatePaymentFailure: document.getElementById("orderSimFail").checked
    };
    try {
      const order = await api("/api/orders", { method: "POST", body: JSON.stringify(payload) });
      document.getElementById("checkoutBox").classList.add("hidden");
      showNotice(`Order ${order.orderNumber} saved (${order.status}, payment: ${order.paymentStatus}).`, order.status === "PAYMENT_FAILED" ? "error" : "success");
      loadProducts();
    } catch (err) { showNotice("Order failed: " + err.message, "error"); }
  });

  document.getElementById("filterMyOrdersBtn").addEventListener("click", () => {
    if (!state.currentUser) { showNotice("Sign in on the Account tab first to filter your orders.", "error"); return; }
    loadOrders(state.currentUser.id);
  });
  document.getElementById("refreshOrdersBtn").addEventListener("click", () => loadOrders());
  document.getElementById("refreshPaymentsBtn").addEventListener("click", () => loadPayments());
  document.getElementById("refreshSystemBtn").addEventListener("click", () => loadSystemStatus());

  document.getElementById("productForm").addEventListener("submit", async e => {
    e.preventDefault();
    const id = document.getElementById("prodId").value;
    const payload = { name: document.getElementById("prodName").value.trim(), description: document.getElementById("prodDesc").value.trim(), price: Number(document.getElementById("prodPrice").value), quantity: Number(document.getElementById("prodQty").value) };
    try {
      if (id) { await api(`/api/products/${id}`, { method: "PUT", body: JSON.stringify(payload) }); showNotice(`Product #${id} updated.`); }
      else { await api("/api/products", { method: "POST", body: JSON.stringify(payload) }); showNotice("Product added."); }
      resetProductForm(); loadInventory();
    } catch (err) { showNotice(err.message, "error"); }
  });
  document.getElementById("resetProductFormBtn").addEventListener("click", resetProductForm);

  document.getElementById("registerForm").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = { name: document.getElementById("regName").value.trim(), email: document.getElementById("regEmail").value.trim(), password: document.getElementById("regPassword").value, phone: document.getElementById("regPhone").value.trim(), address: document.getElementById("regAddress").value.trim(), role: "CUSTOMER" };
    try {
      const user = await api("/api/users", { method: "POST", body: JSON.stringify(payload) });
      saveStoredUser(user); document.getElementById("registerForm").reset();
      showNotice(`Account created and signed in as ${user.name} (#${user.id}).`); loadUsers();
    } catch (err) { showNotice(err.message, "error"); }
  });

  document.getElementById("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = { email: document.getElementById("loginEmail").value.trim(), password: document.getElementById("loginPassword").value };
    try {
      const user = await api("/api/users/login", { method: "POST", body: JSON.stringify(payload) });
      saveStoredUser(user); document.getElementById("loginForm").reset();
      showNotice(`Signed in as ${user.name}.`);
    } catch (err) { showNotice(err.message, "error"); }
  });

  document.getElementById("profileForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!state.currentUser) return;
    const payload = { name: document.getElementById("profileName").value.trim(), email: document.getElementById("profileEmail").value.trim(), phone: document.getElementById("profilePhone").value.trim(), address: document.getElementById("profileAddress").value.trim() };
    try {
      const updated = await api(`/api/users/${state.currentUser.id}`, { method: "PUT", body: JSON.stringify(payload) });
      saveStoredUser(updated); showNotice("Profile updated."); loadUsers();
    } catch (err) { showNotice(err.message, "error"); }
  });

  document.getElementById("signOutBtn").addEventListener("click", () => { saveStoredUser(null); showNotice("Signed out."); });

  renderAuthState();
  renderCartBadge();
  renderWishlistBadge();
  loadProducts();
})();
