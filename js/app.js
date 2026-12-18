/* ==========================================================================
   QuickBite Campus — Shared Interactive Logic (No Backend Required)
   Handles: EN/UZ Language Toggle, Shared Header/Footer, Live Queue Mockup,
   Cart Sync, Order & Time Slots, Hallway Kiosk Simulator, Survey & Poster
   ========================================================================== */

(function () {
  const STORAGE_LANG = "qb_lang";
  const STORAGE_THEME = "qb_theme";
  const STORAGE_CART = "qb_cart";
  const STORAGE_SURVEY = "qb_survey_stats";

  // Theme Helpers (Dark / Light Mode)
  function getTheme() {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme(theme, announce) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_THEME, theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#0E131A" : "#FAF8F4");
    }
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      const lbl = theme === "dark" ? t("themeToLight") : t("themeToDark");
      btn.setAttribute("aria-label", lbl);
      btn.setAttribute("title", lbl);
      btn.setAttribute("aria-pressed", String(theme === "dark"));
    }
    if (announce) {
      showToast(theme === "dark" ? t("themeToastDark") : t("themeToastLight"));
    }
  }

  // Helpers
  function getLang() {
    const saved = localStorage.getItem(STORAGE_LANG);
    return saved === "uz" ? "uz" : "en";
  }

  function setLang(lang) {
    localStorage.setItem(STORAGE_LANG, lang);
    document.documentElement.lang = lang;
    applyTranslations();
    window.dispatchEvent(new CustomEvent("qb:langchange", { detail: { lang } }));
  }

  function t(key) {
    const lang = getLang();
    return (window.QB_I18N[lang] && window.QB_I18N[lang][key]) || window.QB_I18N.en[key] || key;
  }

  function formatUZS(amount) {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " UZS";
  }

  function getCart() {
    try {
      const raw = localStorage.getItem(STORAGE_CART);
      if (!raw) return [{ id: "wrap", qty: 1 }, { id: "compote", qty: 1 }];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    updateCartBadge();
  }

  function addToCart(itemId) {
    const cart = getCart();
    const existing = cart.find((c) => c.id === itemId);
    if (existing) existing.qty += 1;
    else cart.push({ id: itemId, qty: 1 });
    saveCart(cart);
    showToast(t("addedToast"));
  }

  function updateQty(itemId, delta) {
    let cart = getCart();
    const existing = cart.find((c) => c.id === itemId);
    if (!existing && delta > 0) {
      cart.push({ id: itemId, qty: 1 });
    } else if (existing) {
      existing.qty += delta;
      if (existing.qty <= 0) {
        cart = cart.filter((c) => c.id !== itemId);
      }
    }
    saveCart(cart);
  }

  function updateCartBadge() {
    const count = getCart().reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll(".cart-count").forEach((el) => {
      el.textContent = count;
    });
    document.querySelectorAll(".bnav-badge").forEach((el) => {
      el.textContent = count;
      el.hidden = count === 0;
    });
  }

  function showToast(msg) {
    let toast = document.getElementById("qb-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "qb-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(window.__qbToastTimer);
    window.__qbToastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  function applyTranslations() {
    const lang = getLang();
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const text = t(key);
      if (text) el.textContent = text;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      el.setAttribute("placeholder", t(key));
    });
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === lang);
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
    });
    const themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) {
      const isDark = document.documentElement.dataset.theme === "dark";
      const lbl = isDark ? t("themeToLight") : t("themeToDark");
      themeBtn.setAttribute("aria-label", lbl);
      themeBtn.setAttribute("title", lbl);
    }
  }

  /* ---------- Render Shared Header, Mobile Bottom Bar & Footer ---------- */
  function initShell() {
    const page = document.body.dataset.page || "home";
    const headerHost = document.getElementById("site-header-host");
    if (headerHost) {
      headerHost.innerHTML = `
        <header class="site-header">
          <div class="container header-inner">
            <a href="./index.html" class="brand" aria-label="QuickBite Campus Home">
              <span class="brand-logo-wrap">
                <img src="./assets/logo.jpg" alt="QuickBite Campus Logo" class="brand-logo-img" />
              </span>
              <span>
                <span data-i18n="brandName">QuickBite Campus</span>
                <span class="brand-sub" data-i18n="brandSub">Smart Pickup &amp; Live Queue</span>
              </span>
            </a>

            <nav class="main-nav" id="main-nav" aria-label="Primary Navigation">
              <a href="./index.html" class="nav-link ${page === "home" ? "active" : ""}" data-i18n="navHome">Home</a>
              <a href="./menu.html" class="nav-link ${page === "menu" ? "active" : ""}" data-i18n="navMenu">Live Menu &amp; Queue</a>
              <a href="./order.html" class="nav-link ${page === "order" ? "active" : ""}" data-i18n="navOrder">Order &amp; Time Slots</a>
              <a href="./kiosk.html" class="nav-link ${page === "kiosk" ? "active" : ""}" data-i18n="navKiosk">No-Phone Access</a>
              <a href="./data.html" class="nav-link ${page === "data" ? "active" : ""}" data-i18n="navData">Data &amp; Poster</a>
            </nav>

            <div class="header-actions">
              <button type="button" class="theme-toggle" id="theme-toggle-btn" aria-label="Toggle Dark Mode">
                <svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                <svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
              </button>
              <div class="lang-toggle" role="group" aria-label="Language switcher">
                <button type="button" class="lang-btn" data-lang="en">EN</button>
                <button type="button" class="lang-btn" data-lang="uz">UZ</button>
              </div>
              <a href="./order.html" class="cart-pill">
                <span data-i18n="cartLabel">Order</span>
                <span class="cart-count">0</span>
              </a>
            </div>
          </div>
        </header>
      `;
    }

    const footerHost = document.getElementById("site-footer-host");
    if (footerHost) {
      footerHost.innerHTML = `
        <footer class="site-footer">
          <div class="container footer-inner">
            <div style="display:flex;align-items:center;gap:0.85rem;">
              <span class="brand-logo-wrap">
                <img src="./assets/logo.jpg" alt="QuickBite Logo" class="brand-logo-img" />
              </span>
              <div>
                <div style="font-weight:700;font-family:var(--font-display);" data-i18n="footerTag">QuickBite Campus</div>
                <div style="font-size:0.82rem;color:var(--ink-muted);" data-i18n="footerNote">v2.0 Interactive Prototype</div>
              </div>
            </div>
            <div class="footer-links">
              <a href="./index.html" data-i18n="navHome">Home</a>
              <a href="./menu.html" data-i18n="navMenu">Live Menu &amp; Queue</a>
              <a href="./order.html" data-i18n="navOrder">Order &amp; Time Slots</a>
              <a href="./kiosk.html" data-i18n="navKiosk">No-Phone Access</a>
              <a href="./data.html" data-i18n="navData">Data &amp; Poster</a>
            </div>
          </div>
        </footer>

        <nav class="mobile-bottom-nav" aria-label="Mobile Bottom Navigation">
          <a href="./index.html" class="bnav-item ${page === "home" ? "active" : ""}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>
            <span data-i18n="mNavHome">Home</span>
          </a>
          <a href="./menu.html" class="bnav-item ${page === "menu" ? "active" : ""}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="17" y2="13"/><line x1="7" y1="17" x2="12" y2="17"/></svg>
            <span data-i18n="mNavMenu">Menu</span>
          </a>
          <a href="./order.html" class="bnav-item ${page === "order" ? "active" : ""}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
            <span class="bnav-badge" hidden>0</span>
            <span data-i18n="mNavOrder">Order</span>
          </a>
          <a href="./kiosk.html" class="bnav-item ${page === "kiosk" ? "active" : ""}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="9" y1="7" x2="15" y2="7"/><line x1="9" y1="11" x2="15" y2="11"/><circle cx="12" cy="17" r="1.2"/></svg>
            <span data-i18n="mNavKiosk">Kiosk</span>
          </a>
          <a href="./data.html" class="bnav-item ${page === "data" ? "active" : ""}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            <span data-i18n="mNavData">Data</span>
          </a>
        </nav>
      `;
    }

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => setLang(btn.dataset.lang));
    });

    const themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        applyTheme(next, true);
      });
    }

    document.documentElement.lang = getLang();
    applyTheme(getTheme(), false);
    applyTranslations();
    updateCartBadge();
  }

  /* ---------- Page 2: Live Menu & Queue ---------- */
  function initMenuPage() {
    const stationsEl = document.getElementById("stations-grid");
    const menuEl = document.getElementById("menu-grid");
    if (!stationsEl || !menuEl) return;

    let isPeak = false;
    let activeCategory = "all";
    let greenOnly = false;
    let jitter = 0;

    function getStationState(station) {
      const base = isPeak ? station.peak : station.normal;
      const wait = Math.max(2, base.wait + jitter);
      const people = Math.max(2, base.people + jitter);
      const level = wait <= 5 ? "green" : wait <= 11 ? "yellow" : "red";
      return { wait, people, level };
    }

    function levelText(level) {
      const lang = getLang();
      if (level === "green") return lang === "uz" ? "Yashil • Tez" : "Green • Fast";
      if (level === "yellow") return lang === "uz" ? "Sariq • O'rtacha" : "Yellow • Moderate";
      return lang === "uz" ? "Qizil • Band" : "Red • Busy";
    }

    function renderStations() {
      const lang = getLang();
      stationsEl.innerHTML = window.QB_DATA.stations
        .map((st) => {
          const state = getStationState(st);
          const pct = Math.min(100, Math.round((state.wait / 20) * 100));
          const minWord = lang === "uz" ? "daq" : "min";
          return `
            <article class="station-card">
              <div class="station-top">
                <span class="status-pill status-${state.level}">
                  <span class="status-dot"></span>
                  ${levelText(state.level)}
                </span>
                <span style="font-size:0.8rem;font-weight:700;color:var(--ink-muted);">${st.window}</span>
              </div>
              <div>
                <h3 style="font-size:1.05rem;">${st.name[lang]}</h3>
                <p style="margin:0.25rem 0 0;font-size:0.86rem;color:var(--ink-secondary);">${st.desc[lang]}</p>
              </div>
              <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:0.2rem;">
                <div class="station-wait">~${state.wait} <span style="font-size:0.9rem;font-weight:600;color:var(--ink-muted);">${minWord}</span></div>
                <div style="font-size:0.84rem;color:var(--ink-secondary);">${state.people} ${t("stPeople")}</div>
              </div>
              <div class="progress-track">
                <div class="progress-bar bar-${state.level}" style="width:${pct}%"></div>
              </div>
            </article>
          `;
        })
        .join("");
    }

    function renderMenu() {
      const lang = getLang();
      const minWord = lang === "uz" ? "daq" : "min";
      const items = window.QB_DATA.menu.filter((item) => {
        const st = window.QB_DATA.stations.find((s) => s.id === item.stationId);
        const state = getStationState(st);
        if (greenOnly && state.level !== "green") return false;
        if (activeCategory !== "all" && item.category !== activeCategory) return false;
        return true;
      });

      menuEl.innerHTML = items
        .map((item) => {
          const st = window.QB_DATA.stations.find((s) => s.id === item.stationId);
          const state = getStationState(st);
          return `
            <article class="menu-card">
              <div>
                <div class="menu-emoji-header">
                  <div class="menu-icon" aria-hidden="true">${item.emoji}</div>
                  <span class="status-pill status-${state.level}">
                    <span class="status-dot"></span>
                    ~${state.wait} ${minWord}
                  </span>
                </div>
                <h3 style="margin-top:0.9rem;font-size:1.1rem;">${item.name[lang]}</h3>
                <p style="margin:0.35rem 0 0;font-size:0.88rem;color:var(--ink-secondary);">${item.desc[lang]}</p>
                <div class="tag-row">
                  <span class="micro-tag">${st.window}</span>
                  <span class="micro-tag">${item.cal}</span>
                </div>
              </div>
              <div class="menu-meta">
                <span class="price-tag">${formatUZS(item.price)}</span>
                <button type="button" class="btn btn-primary btn-sm add-item-btn" data-id="${item.id}">${t("addBtn")}</button>
              </div>
            </article>
          `;
        })
        .join("");

      menuEl.querySelectorAll(".add-item-btn").forEach((btn) => {
        btn.addEventListener("click", () => addToCart(btn.dataset.id));
      });
    }

    function updateClock() {
      const el = document.getElementById("live-clock");
      if (el) {
        const now = new Date();
        el.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      }
    }

    document.querySelectorAll(".filter-tab[data-cat]").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".filter-tab[data-cat]").forEach((x) => x.classList.remove("active"));
        tab.classList.add("active");
        activeCategory = tab.dataset.cat;
        renderMenu();
      });
    });

    const greenToggle = document.getElementById("green-only-btn");
    if (greenToggle) {
      greenToggle.addEventListener("click", () => {
        greenOnly = !greenOnly;
        greenToggle.classList.toggle("active", greenOnly);
        renderMenu();
      });
    }

    const peakBtn = document.getElementById("peak-demo-btn");
    if (peakBtn) {
      peakBtn.addEventListener("click", () => {
        isPeak = !isPeak;
        peakBtn.classList.toggle("btn-primary", isPeak);
        peakBtn.classList.toggle("btn-secondary", !isPeak);
        renderStations();
        renderMenu();
        showToast(isPeak ? (getLang() === "uz" ? "Tig'iz tushlik rejimi yoqildi!" : "Peak lunch rush mode enabled!") : (getLang() === "uz" ? "Oddiy holatga qaytdi" : "Back to standard lunch flow"));
      });
    }

    const refreshBtn = document.getElementById("refresh-queue-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => {
        jitter = jitter === 0 ? 1 : jitter === 1 ? -1 : 0;
        renderStations();
        renderMenu();
        updateClock();
        showToast(t("lastUpdated"));
      });
    }

    window.addEventListener("qb:langchange", () => {
      renderStations();
      renderMenu();
    });

    renderStations();
    renderMenu();
    updateClock();
  }

  /* ---------- Page 3: Order & Time Slots ---------- */
  function initOrderPage() {
    const cartListEl = document.getElementById("order-cart-list");
    const slotGridEl = document.getElementById("slot-grid");
    const quickAddEl = document.getElementById("quick-add-row");
    if (!cartListEl || !slotGridEl) return;

    let selectedSlot = "1200";
    let selectedPayment = "pickup";

    function renderQuickAdd() {
      const lang = getLang();
      const quickIds = ["plov", "wrap", "coffee", "compote"];
      quickAddEl.innerHTML = quickIds
        .map((id) => {
          const item = window.QB_DATA.menu.find((m) => m.id === id);
          return `<button type="button" class="filter-tab quick-add-btn" data-id="${id}">${item.emoji} ${item.name[lang]} (${formatUZS(item.price)})</button>`;
        })
        .join("");
      quickAddEl.querySelectorAll(".quick-add-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          addToCart(btn.dataset.id);
          renderCart();
        });
      });
    }

    function renderCart() {
      const lang = getLang();
      const cart = getCart();
      let total = 0;

      if (cart.length === 0) {
        cartListEl.innerHTML = `<p style="color:var(--ink-muted);padding:0.75rem 0;">${t("emptyCartMsg")}</p>`;
      } else {
        cartListEl.innerHTML = cart
          .map((entry) => {
            const item = window.QB_DATA.menu.find((m) => m.id === entry.id);
            if (!item) return "";
            const sub = item.price * entry.qty;
            total += sub;
            return `
              <div class="cart-item-row">
                <div style="display:flex;align-items:center;gap:0.75rem;">
                  <span style="font-size:1.4rem;">${item.emoji}</span>
                  <div>
                    <div style="font-weight:600;font-size:0.95rem;">${item.name[lang]}</div>
                    <div style="font-size:0.82rem;color:var(--ink-muted);font-family:var(--font-mono);">${formatUZS(item.price)}</div>
                  </div>
                </div>
                <div class="qty-controls">
                  <button type="button" class="qty-btn" data-id="${item.id}" data-delta="-1" aria-label="Decrease">−</button>
                  <span style="min-width:22px;text-align:center;font-weight:700;font-family:var(--font-mono);">${entry.qty}</span>
                  <button type="button" class="qty-btn" data-id="${item.id}" data-delta="1" aria-label="Increase">+</button>
                </div>
              </div>
            `;
          })
          .join("");

        cartListEl.querySelectorAll(".qty-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            updateQty(btn.dataset.id, Number(btn.dataset.delta));
            renderCart();
          });
        });
      }

      const totalEl = document.getElementById("summary-total-val");
      if (totalEl) totalEl.textContent = formatUZS(total);
      updateSummaryMeta();
    }

    function renderSlots() {
      slotGridEl.innerHTML = window.QB_DATA.timeSlots
        .map((slot) => {
          const isFull = slot.spots === 0;
          const isSelected = slot.id === selectedSlot;
          const badgeLbl = isFull ? t("slotFull") : slot.status === "yellow" ? `${slot.spots} ${t("slotLimited")}` : t("slotOpen");
          return `
            <button type="button" class="slot-btn ${isSelected ? "selected" : ""}" data-slot="${slot.id}" ${isFull ? "disabled" : ""}>
              <span class="slot-time">${slot.label}</span>
              <span class="status-pill status-${slot.status}" style="font-size:0.72rem;padding:0.18rem 0.55rem;width:fit-content;">
                <span class="status-dot"></span>
                ${badgeLbl}
              </span>
            </button>
          `;
        })
        .join("");

      slotGridEl.querySelectorAll(".slot-btn:not(:disabled)").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedSlot = btn.dataset.slot;
          renderSlots();
          updateSummaryMeta();
        });
      });
    }

    function paymentLabel(code) {
      if (code === "pickup") return t("payPickupTitle");
      if (code === "id") return t("payIdTitle");
      if (code === "wallet") return t("payWalletTitle");
      return t("payCardTitle");
    }

    function updateSummaryMeta() {
      const slotObj = window.QB_DATA.timeSlots.find((s) => s.id === selectedSlot);
      const slotEl = document.getElementById("summary-slot-val");
      const payEl = document.getElementById("summary-pay-val");
      if (slotEl && slotObj) slotEl.textContent = slotObj.label;
      if (payEl) payEl.textContent = paymentLabel(selectedPayment);
    }

    document.querySelectorAll(".pay-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedPayment = btn.dataset.pay;
        document.querySelectorAll(".pay-option").forEach((b) => b.classList.toggle("selected", b === btn));
        updateSummaryMeta();
      });
    });

    const form = document.getElementById("order-checkout-form");
    const dialog = document.getElementById("order-confirm-dialog");
    if (form && dialog) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const cart = getCart();
        if (cart.length === 0) {
          showToast(t("emptyCartMsg"));
          return;
        }
        const nameInput = document.getElementById("student-name");
        const studentName = (nameInput && nameInput.value.trim()) || "Student Guest";
        const slotObj = window.QB_DATA.timeSlots.find((s) => s.id === selectedSlot);
        const orderCode = "QB-" + (200 + Math.floor(Math.random() * 699));
        const total = cart.reduce((sum, c) => {
          const item = window.QB_DATA.menu.find((m) => m.id === c.id);
          return sum + (item ? item.price * c.qty : 0);
        }, 0);

        document.getElementById("modal-pass-code").textContent = orderCode;
        document.getElementById("modal-pass-details").textContent = `${studentName} • ${slotObj.label} • Window A • ${formatUZS(total)}`;
        document.getElementById("modal-pass-pay").textContent = selectedPayment === "pickup" ? t("modalPayStatusPickup") : t("modalPayStatusPaid");
        dialog.showModal();
      });

      dialog.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => dialog.close());
      });
    }

    window.addEventListener("qb:langchange", () => {
      renderQuickAdd();
      renderCart();
      renderSlots();
    });

    renderQuickAdd();
    renderCart();
    renderSlots();
  }

  /* ---------- Page 4: No-Phone Access Kiosk Simulator ---------- */
  function initKioskPage() {
    const mealHost = document.getElementById("kiosk-meals");
    const slotHost = document.getElementById("kiosk-slots");
    const printBtn = document.getElementById("kiosk-print-btn");
    const resetBtn = document.getElementById("kiosk-reset-btn");
    const stepView = document.getElementById("kiosk-step-view");
    const ticketView = document.getElementById("kiosk-ticket-view");
    if (!mealHost || !slotHost) return;

    const kioskMealIds = ["wrap", "plov", "soup", "manti"];
    const kioskSlotLabels = ["12:00 – 12:10", "12:10 – 12:20", "12:30 – 12:40", "12:40 – 12:50"];
    let chosenMeal = "wrap";
    let chosenSlot = "12:00 – 12:10";

    function renderKiosk() {
      const lang = getLang();
      mealHost.innerHTML = kioskMealIds
        .map((id) => {
          const item = window.QB_DATA.menu.find((m) => m.id === id);
          return `
            <button type="button" class="kiosk-tile ${chosenMeal === id ? "active" : ""}" data-kmeal="${id}">
              <div style="font-size:1.35rem;">${item.emoji}</div>
              <div style="font-weight:700;font-size:0.88rem;margin-top:0.25rem;">${item.name[lang]}</div>
              <div style="font-size:0.78rem;color:var(--ink-muted);font-family:var(--font-mono);">${formatUZS(item.price)}</div>
            </button>
          `;
        })
        .join("");

      mealHost.querySelectorAll(".kiosk-tile").forEach((btn) => {
        btn.addEventListener("click", () => {
          chosenMeal = btn.dataset.kmeal;
          renderKiosk();
        });
      });

      slotHost.innerHTML = kioskSlotLabels
        .map((slot) => `
          <button type="button" class="kiosk-tile ${chosenSlot === slot ? "active" : ""}" data-kslot="${slot}" style="padding:0.6rem 0.75rem;text-align:center;font-family:var(--font-mono);font-weight:700;font-size:0.84rem;">
            ${slot}
          </button>
        `)
        .join("");

      slotHost.querySelectorAll(".kiosk-tile").forEach((btn) => {
        btn.addEventListener("click", () => {
          chosenSlot = btn.dataset.kslot;
          renderKiosk();
        });
      });
    }

    if (printBtn) {
      printBtn.addEventListener("click", () => {
        const lang = getLang();
        const item = window.QB_DATA.menu.find((m) => m.id === chosenMeal);
        const num = "K-" + (101 + Math.floor(Math.random() * 89));
        document.getElementById("ticket-number").textContent = num;
        document.getElementById("ticket-meal").textContent = `${item.name[lang]} • ${formatUZS(item.price)}`;
        document.getElementById("ticket-slot").textContent = `${chosenSlot} • Express Window A`;
        stepView.hidden = true;
        ticketView.hidden = false;
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        ticketView.hidden = true;
        stepView.hidden = false;
      });
    }

    window.addEventListener("qb:langchange", renderKiosk);
    renderKiosk();
  }

  /* ---------- Page 5: Data, Charts, Poster & Google Form ---------- */
  function initDataPage() {
    const waitChartEl = document.getElementById("wait-chart");
    const surveyChartEl = document.getElementById("survey-chart");
    if (!waitChartEl || !surveyChartEl) return;

    let chartMode = "peak";
    const defaultStats = {
      total: 84,
      longWait: 66,
      wantPreorder: 61,
      wantPayAtPickup: 49,
      wantKiosk: 34
    };

    function getStats() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_SURVEY));
        return saved && saved.total ? saved : defaultStats;
      } catch {
        return defaultStats;
      }
    }

    function renderWaitChart() {
      const lang = getLang();
      const rows =
        chartMode === "peak"
          ? [
              { label: lang === "uz" ? "Oddiy navbat (QuickBite'siz)" : "Traditional Line (Before)", val: 21, max: 24, color: "var(--red-dot)" },
              { label: lang === "uz" ? "QuickBite Onlayn Buyurtma" : "QuickBite Pre-Order Slot", val: 3, max: 24, color: "var(--green-dot)" },
              { label: lang === "uz" ? "QuickBite Koridor Kioski" : "QuickBite Hallway Kiosk", val: 4, max: 24, color: "var(--brand)" }
            ]
          : [
              { label: lang === "uz" ? "Oddiy navbat (Kunlik o'rtacha)" : "Traditional Line (All-Day Avg)", val: 14, max: 24, color: "var(--yellow-dot)" },
              { label: lang === "uz" ? "QuickBite Onlayn Buyurtma" : "QuickBite Pre-Order Slot", val: 2, max: 24, color: "var(--green-dot)" },
              { label: lang === "uz" ? "QuickBite Koridor Kioski" : "QuickBite Hallway Kiosk", val: 3, max: 24, color: "var(--brand)" }
            ];
      const unit = lang === "uz" ? "daq" : "min";
      waitChartEl.innerHTML = rows
        .map((r) => {
          const pct = Math.round((r.val / r.max) * 100);
          return `
            <div class="bar-row">
              <div class="bar-label-row">
                <span>${r.label}</span>
                <span style="font-family:var(--font-mono);">${r.val} ${unit}</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill" style="width:${pct}%;background:${r.color};"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    function renderSurveyChart() {
      const lang = getLang();
      const s = getStats();
      const countEl = document.getElementById("survey-total-count");
      if (countEl) countEl.textContent = s.total;

      const metrics = [
        { label: lang === "uz" ? "Tushlikda 15+ daqiqa kutadi" : "Wait 15+ min during lunch rush", count: s.longWait, color: "var(--red-dot)" },
        { label: lang === "uz" ? "Vaqt oralig'i bilan buyurtma beradi" : "Would pre-order with time slots", count: s.wantPreorder, color: "var(--brand)" },
        { label: lang === "uz" ? "'Olganda to'lash'ni xohlaydi" : "Want 'Pay at Pickup' option", count: s.wantPayAtPickup, color: "var(--green-dot)" },
        { label: lang === "uz" ? "Koridor kioskidan foydalanadi" : "Would use No-Phone Hallway Kiosk", count: s.wantKiosk, color: "var(--navy)" }
      ];

      surveyChartEl.innerHTML = metrics
        .map((m) => {
          const pct = Math.min(100, Math.round((m.count / s.total) * 100));
          return `
            <div class="bar-row">
              <div class="bar-label-row">
                <span>${m.label}</span>
                <span style="font-family:var(--font-mono);">${pct}% (${m.count}/${s.total})</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill" style="width:${pct}%;background:${m.color};"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    document.querySelectorAll("[data-chart-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chartMode = btn.dataset.chartMode;
        document.querySelectorAll("[data-chart-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        renderWaitChart();
      });
    });

    // Interactive Mock Google Form that updates live chart
    const surveyForm = document.getElementById("mock-google-form");
    if (surveyForm) {
      surveyForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const s = getStats();
        const fd = new FormData(surveyForm);
        s.total += 1;
        if (fd.get("wait") === "15plus") s.longWait += 1;
        if (fd.get("feature") === "slots") s.wantPreorder += 1;
        if (fd.get("feature") === "kiosk") s.wantKiosk += 1;
        if (fd.get("payment") === "pickup") s.wantPayAtPickup += 1;
        localStorage.setItem(STORAGE_SURVEY, JSON.stringify(s));
        renderSurveyChart();
        surveyForm.reset();
        const msg = document.getElementById("form-thanks-msg");
        if (msg) msg.hidden = false;
        showToast(t("formThanks"));
      });
    }

    // Optional live Google Form iframe loader
    const embedBtn = document.getElementById("load-gform-btn");
    const embedInput = document.getElementById("gform-url-input");
    const embedHost = document.getElementById("live-gform-container");
    if (embedBtn && embedInput && embedHost) {
      embedBtn.addEventListener("click", () => {
        const url = embedInput.value.trim();
        if (!url.startsWith("https://docs.google.com/forms/")) {
          showToast("Please paste a valid https://docs.google.com/forms/... link");
          return;
        }
        embedHost.innerHTML = `<iframe src="${url}" width="100%" height="580" frameborder="0" marginheight="0" marginwidth="0" title="Embedded Google Form">Loading…</iframe>`;
      });
    }

    // Poster Lightbox & Local Preview Upload
    const posterDialog = document.getElementById("poster-dialog");
    const posterTrigger = document.getElementById("poster-frame-btn");
    const posterZoomBtn = document.getElementById("poster-zoom-btn");
    const posterImg = document.getElementById("poster-img");
    const posterModalImg = document.getElementById("poster-modal-img");

    function openPosterModal() {
      if (posterDialog) posterDialog.showModal();
    }
    if (posterTrigger) posterTrigger.addEventListener("click", openPosterModal);
    if (posterZoomBtn) posterZoomBtn.addEventListener("click", openPosterModal);
    if (posterDialog) {
      posterDialog.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => posterDialog.close());
      });
    }

    const posterUpload = document.getElementById("poster-file-input");
    if (posterUpload && posterImg && posterModalImg) {
      posterUpload.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        posterImg.src = url;
        posterModalImg.src = url;
      });
    }

    window.addEventListener("qb:langchange", () => {
      renderWaitChart();
      renderSurveyChart();
    });

    renderWaitChart();
    renderSurveyChart();
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    initShell();
    initMenuPage();
    initOrderPage();
    initKioskPage();
    initDataPage();
  });
})();
