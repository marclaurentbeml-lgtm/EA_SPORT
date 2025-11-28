// Basic i18n and currency toggle
const state = {
  lang: localStorage.getItem('lang') || 'fr',
  currency: localStorage.getItem('currency') || 'CFA',
  rates: { USD: 1/600, EUR: 1/650, CFA: 1 }, // naive example: 1 USD ~ 600 CFA, 1 EUR ~ 650 CFA
  cartCount: Number(localStorage.getItem('cartCount') || 0),
  cartTotalCFA: Number(localStorage.getItem('cartTotalCFA') || 0),
  cartItems: (() => { try { return JSON.parse(localStorage.getItem('cartItems')||'{}'); } catch { return {}; } })(),
  user: (() => { try { return JSON.parse(localStorage.getItem('user')||'null'); } catch { return null; } })()
};

const catalogMap = {
  p1: { name: 'Chaussure Pro 1', priceCFA: 35000, image: 'EA_tof/s-l400 (2).jpg' },
  p2: { name: 'Chaussure Pro 2', priceCFA: 40000, image: 'EA_tof/reebok-question-mid-21555597-main.webp' },
  p3: { name: 'Air Max Impact', priceCFA: 40000, image: 'EA_tof/nike-air-max-impact-4-review-19747135-250.webp' },
  p4: { name: 'AE 1 Low', priceCFA: 40000, image: 'EA_tof/adidas-anthony-edwards-1-low-profile-22663480-250.webp' },
  p5: { name: 'All Pro Nitro', priceCFA: 40000, image: 'EA_tof/puma-all-pro-nitro-buy-21140549-250.webp' },
  p6: { name: 'Maillot Performance', priceCFA: 18000, image: 'EA_tof/JS0560_HM1.jpg' }
};
// ----- Cart Dropdown (anchored to .iscart) -----
function ensureCartDropdown() {
  const cart = document.querySelector('.iscart');
  if (!cart) return;
  const li = cart.closest('li') || cart.parentElement;
  if (!li) return;
  if (li.querySelector('.cart-dropdown')) { renderCartDropdown(); return; }
  const panel = document.createElement('div');
  panel.className = 'cart-dropdown';
  panel.innerHTML = `
    <div class="cart-dd-body" data-cart-dd-rows></div>
    <div class="cart-dd-footer">
      <div class="cart-dd-total"><span>Total:</span> <strong class="cart-total">0.00 CFA</strong></div>
    </div>`;
  li.style.position = 'relative';
  li.appendChild(panel);

  // close on outside click
  document.addEventListener('click', (e) => {
    const isCart = e.target.closest && (e.target.closest('.cart-dropdown') || e.target.closest('.iscart'));
    if (!isCart) closeCartDropdown();
  });

  renderCartDropdown();
}

// ----- Cart Page (cart.html) -----
function renderCartPage() {
  const container = document.querySelector('[data-cart-page-rows]');
  if (!container) return; // not on cart page

  const countEl = document.querySelector('[data-cart-page-count]');
  const clearBtn = document.querySelector('[data-clear-cart]');
  const tvaEl = document.querySelector('[data-cart-page-tva]');
  const feesEl = document.querySelector('[data-cart-page-fees]');
  const ttcEl = document.querySelector('[data-cart-page-ttc]');
  const checkoutBtn = document.querySelector('[data-checkout]');
  const deliverySel = document.querySelector('[data-delivery-select]');

  const render = () => {
    container.innerHTML = '';
    const ids = Object.keys(state.cartItems).filter(id => state.cartItems[id] > 0);
    if (!ids.length) {
      container.innerHTML = '<p class="empty">Votre panier est vide.</p>';
    } else {
      ids.forEach(id => {
        const meta = catalogMap[id];
        const qty = state.cartItems[id];
        const price = meta?.priceCFA ?? 0;
        const row = document.createElement('div');
        row.className = 'cart-page-row';
        row.innerHTML = `
          <div class="thumb">${meta?.image ? `<img src="${meta.image}" alt="${meta?.name||id}">` : ''}</div>
          <div class="info">
            <div class="name">${meta?.name || id}</div>
            <div class="unit">${formatPrice(price)}</div>
          </div>
          <div class="controls">
            <button class="qty-btn" data-qty-minus data-product-id="${id}" data-price-cfa="${price}">-</button>
            <span class="qty-val" data-qty data-product-id="${id}">${qty}</span>
            <button class="qty-btn" data-qty-plus data-product-id="${id}" data-price-cfa="${price}">+</button>
          </div>
          <div class="subtotal">${formatPrice(price * qty)}</div>`;
        container.appendChild(row);
      });
    }
    // totals
    if (countEl) countEl.textContent = String(state.cartCount);

    // totals with TVA and fees
    const subTotalCFA = Math.max(0, state.cartTotalCFA);
    const tvaCFA = Math.round(subTotalCFA * 0.18);
    let feesCFA = 0;
    const mode = (deliverySel && deliverySel.value) || localStorage.getItem('deliveryMode') || 'standard';
    switch (mode) {
      case 'pickup': feesCFA = 0; break;
      case 'express': feesCFA = state.cartCount > 0 ? 3500 : 0; break;
      default: feesCFA = state.cartCount > 0 ? 1500 : 0;
    }
    const ttcCFA = subTotalCFA + tvaCFA + feesCFA;

    if (tvaEl) tvaEl.textContent = formatPrice(tvaCFA);
    if (feesEl) feesEl.textContent = formatPrice(feesCFA);
    if (ttcEl) ttcEl.textContent = formatPrice(ttcCFA);

    // also keep the existing cart-total (sous-total) updated
    updateCartUI();
    bindQtyControls();
  };

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.cartItems = {};
      state.cartCount = 0;
      state.cartTotalCFA = 0;
      localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
      localStorage.setItem('cartCount', '0');
      localStorage.setItem('cartTotalCFA', '0');
      render();
    });
  }

  // re-render when currency changes
  const curSel = document.querySelector('[data-select-currency]');
  if (curSel) curSel.addEventListener('change', render);
  if (deliverySel) {
    // initial
    const saved = localStorage.getItem('deliveryMode');
    if (saved) deliverySel.value = saved;
    deliverySel.addEventListener('change', () => {
      localStorage.setItem('deliveryMode', deliverySel.value);
      render();
    });
  }

  render();

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      alert('Merci ! La fonctionnalité de commande sera ajoutée ultérieurement.');
    });
  }
}
// Quick links dropdown anchored to cart icon
function ensureCartLinksDropdown() {
  const cart = document.querySelector('.iscart');
  if (!cart) return;
  const li = cart.closest('li') || cart.parentElement;
  if (!li) return;
  let panel = li.querySelector('.cart-dropdown');
  if (!panel) {
    panel = document.createElement('div');
    li.style.position = 'relative';
    panel.className = 'cart-dropdown';
    li.appendChild(panel);
  }
  const u = state.user;
  const name = u && (u.name || (u.email ? u.email.split('@')[0] : ''));
  panel.innerHTML = `
    <div class="cart-dd-body">
      <ul class="menu-links" style="display:flex;flex-direction:column;gap:.5rem;padding:.75rem;">
        <li><a href="cart.html">Panier</a></li>
        ${u ? `<li><span>${name || 'Compte'}</span></li><li><a href="#" data-logout>Déconnexion</a></li>` : `<li><a href="user.html">Créer un compte</a></li>`}
        <li><a href="catalog.html">Catalogue</a></li>
        <li><a href="tracking.html">Suivi Des Commandes</a></li>
      </ul>
    </div>`;

  // close on outside click
  document.addEventListener('click', (e) => {
    const isCart = e.target.closest && (e.target.closest('.cart-dropdown') || e.target.closest('.iscart'));
    if (!isCart) closeCartLinksDropdown();
  });
}

function toggleCartLinksDropdown() {
  const cart = document.querySelector('.iscart');
  if (!cart) return;
  ensureCartLinksDropdown();
  const panel = cart.closest('li')?.querySelector('.cart-dropdown');
  if (!panel) return;
  panel.classList.toggle('open');
}
function closeCartLinksDropdown() { document.querySelector('.cart-dropdown')?.classList.remove('open'); }

const i18n = {
  fr: {
    home: 'Maison',
    shop: 'Catalogue',
    login: 'Se connecter',
    account: 'Mon Compte',
    track: 'Suivi Des Commandes',
    heroTitle: "Equipe-toi pour gagner",
    heroCta: 'Voir le catalogue',
    formTitle: 'Connexion',
    email: 'Email',
    password: 'Mot de passe',
    submit: 'Se connecter'
  },
  en: {
    home: 'Home',
    shop: 'Catalog',
    login: 'Sign in',
    account: 'My Account',
    track: 'Order Tracking',
    heroTitle: 'Gear up to win',
    heroCta: 'Browse catalog',
    formTitle: 'Sign in',
    email: 'Email',
    password: 'Password',
    submit: 'Sign in'
  }
};

function formatPrice(cfaValue) {
  const { currency, rates } = state;
  if (currency === 'CFA') return `${Math.round(cfaValue)} CFA`;
  const val = cfaValue * rates[currency];
  const fmt = new Intl.NumberFormat(state.lang === 'fr' ? 'fr-FR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const symbol = currency === 'USD' ? '$' : '€';
  return `${symbol}${fmt.format(val)}`;
}

function applyPrices() {
  // Only update visible price labels, not buttons or qty controls
  document.querySelectorAll('.price[data-price-cfa]')?.forEach(el => {
    const cfa = parseFloat(el.getAttribute('data-price-cfa')) || 0;
    el.textContent = formatPrice(cfa);
  });
  updateCartUI();
}

function applyTexts() {
  const t = i18n[state.lang] || i18n.fr;
  document.querySelectorAll('[data-i18n]')?.forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key]) el.textContent = t[key];
  });
}

function bindSelectors() {
  const langSel = document.querySelector('[data-select-lang]');
  const curSel = document.querySelector('[data-select-currency]');
  if (langSel) {
    langSel.value = state.lang;
    langSel.addEventListener('change', e => {
      state.lang = e.target.value;
      localStorage.setItem('lang', state.lang);
      applyTexts();
      applyPrices();
    });
  }
  if (curSel) {
    curSel.value = state.currency;
    curSel.addEventListener('change', e => {
      state.currency = e.target.value;
      localStorage.setItem('currency', state.currency);
      applyPrices();
    });
  }
}

// Bind +/- quantity controls
function bindQtyControls() {
  document.querySelectorAll('[data-qty-plus]')?.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const pid = btn.getAttribute('data-product-id');
      const price = Number(btn.getAttribute('data-price-cfa')) || 0;
      if (!pid || price <= 0) return;
      changeQty(pid, +1, price);
    });
  });
  document.querySelectorAll('[data-qty-minus]')?.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const pid = btn.getAttribute('data-product-id');
      const price = Number(btn.getAttribute('data-price-cfa')) || 0;
      if (!pid || price <= 0) return;
      changeQty(pid, -1, price);
    });
  });
}

// Apply qty change and sync state/storage/UI
function changeQty(productId, delta, priceCFA) {
  const current = Math.max(0, Number(state.cartItems[productId]||0));
  let next = current + delta;
  if (next < 0) next = 0; // no negative quantity
  const diff = next - current;
  if (diff === 0) {
    // Legacy case: allow removing even if product qty wasn't tracked yet
    if (delta < 0 && state.cartCount > 0 && state.cartTotalCFA > 0) {
      state.cartCount = Math.max(0, state.cartCount - 1);
      state.cartTotalCFA = Math.max(0, state.cartTotalCFA - Math.max(0, Number(priceCFA)||0));
      // keep per-product at 0
      localStorage.setItem('cartCount', String(state.cartCount));
      localStorage.setItem('cartTotalCFA', String(state.cartTotalCFA));
      localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
      updateCartUI(true);
      syncQtyUI();
    }
    return;
  }

  // Update totals
  state.cartCount = Math.max(0, state.cartCount + diff);
  state.cartTotalCFA = Math.max(0, state.cartTotalCFA + (diff * Math.max(0, Number(priceCFA)||0)));
  state.cartItems[productId] = next;

  // Persist
  localStorage.setItem('cartCount', String(state.cartCount));
  localStorage.setItem('cartTotalCFA', String(state.cartTotalCFA));
  localStorage.setItem('cartItems', JSON.stringify(state.cartItems));

  // UI
  updateCartUI(true);
  syncQtyUI();
}

// Reflect item quantities into product cards
function syncQtyUI() {
  document.querySelectorAll('[data-qty][data-product-id]')?.forEach(span => {
    const pid = span.getAttribute('data-product-id');
    const q = Math.max(0, Number(state.cartItems[pid]||0));
    span.textContent = String(q);
  });
}

// ----- Cart Drawer -----
function ensureCartDrawer() {
  if (document.querySelector('.cart-drawer-overlay')) return;
  const overlay = document.createElement('div');
  overlay.className = 'cart-drawer-overlay';
  overlay.innerHTML = `
    <div class="cart-drawer">
      <div class="cart-drawer-header">
        <h3>Panier</h3>
        <button class="cart-drawer-close" aria-label="Fermer">×</button>
      </div>
      <div class="cart-drawer-body" data-cart-rows></div>
      <div class="cart-drawer-footer">
        <div class="summary">
          <div class="line"><span>Total articles</span><strong data-dd-count>0</strong></div>
          <div class="line"><span>Livraison</span>
            <strong>
              <select data-drawer-delivery>
                <option value="pickup">Retrait magasin (0 CFA)</option>
                <option value="standard">Standard (1500 CFA)</option>
                <option value="express">Express (3500 CFA)</option>
              </select>
            </strong>
          </div>
          <div class="line"><span>Sous-total</span><strong class="cart-total">0.00 CFA</strong></div>
          <div class="line"><span>TVA (18%)</span><strong data-dd-tva>0.00 CFA</strong></div>
          <div class="line"><span>Frais</span><strong data-dd-fees>0.00 CFA</strong></div>
          <div class="line total"><span>Total TTC</span><strong data-dd-ttc>0.00 CFA</strong></div>
        </div>
        <div class="actions">
          <a class="btn ghost" href="catalog.html"><i class="ri-arrow-left-line"></i> Continuer</a>
          <button class="primary-button btn" data-clear-cart>Vider le panier</button>
          <a class="primary-button btn" href="cart.html">Commander</a>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target.classList.contains('cart-drawer-overlay')) closeCartDrawer();
  });
  overlay.querySelector('.cart-drawer-close')?.addEventListener('click', closeCartDrawer);
  overlay.querySelector('[data-clear-cart]')?.addEventListener('click', () => {
    state.cartItems = {};
    state.cartCount = 0;
    state.cartTotalCFA = 0;
    localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
    localStorage.setItem('cartCount', '0');
    localStorage.setItem('cartTotalCFA', '0');
    renderCartDrawer();
    updateCartUI(true);
    syncQtyUI();
  });

  renderCartDrawer();
}

function openCartDrawer() {
  ensureCartDrawer();
  renderCartDrawer();
  document.querySelector('.cart-drawer-overlay')?.classList.add('open');
}
function closeCartDrawer() { document.querySelector('.cart-drawer-overlay')?.classList.remove('open'); }

function renderCartDrawer() {
  const rows = document.querySelector('[data-cart-rows]');
  if (!rows) return;
  rows.innerHTML = '';
  const ids = Object.keys(state.cartItems).filter(id => state.cartItems[id] > 0);
  if (!ids.length) {
    rows.innerHTML = '<p style="padding:1rem;">Votre panier est vide.</p>';
  } else {
    ids.forEach(id => {
      const meta = catalogMap[id];
      const qty = state.cartItems[id];
      const price = meta?.priceCFA ?? 0;
      const row = document.createElement('div');
      row.className = 'cart-row';
      row.innerHTML = `
        <div class="thumb">${meta?.image ? `<img src="${meta.image}" alt="${meta?.name||id}">` : ''}</div>
        <div class="info">
          <div class="name">${meta?.name || id}</div>
          <div class="unit">${formatPrice(price)}</div>
        </div>
        <div class="qty">
          <button class="qty-btn" data-qty-minus data-product-id="${id}" data-price-cfa="${price}">-</button>
          <span class="qty-val" data-qty data-product-id="${id}">${qty}</span>
          <button class="qty-btn" data-qty-plus data-product-id="${id}" data-price-cfa="${price}">+</button>
        </div>`;
      rows.appendChild(row);
    });
  }
  // rebind qty buttons inside drawer
  bindQtyControls();
  // update totals and summary like cart page
  const countEl = document.querySelector('[data-dd-count]');
  const tvaEl = document.querySelector('[data-dd-tva]');
  const feesEl = document.querySelector('[data-dd-fees]');
  const ttcEl = document.querySelector('[data-dd-ttc]');
  const deliverySel = document.querySelector('[data-drawer-delivery]');

  if (countEl) countEl.textContent = String(state.cartCount);
  const subTotalCFA = Math.max(0, state.cartTotalCFA);
  const tvaCFA = Math.round(subTotalCFA * 0.18);
  let feesCFA = 0;
  const saved = localStorage.getItem('deliveryMode');
  if (deliverySel) {
    deliverySel.value = saved || deliverySel.value || 'standard';
  }
  const mode = (deliverySel && deliverySel.value) || saved || 'standard';
  switch (mode) {
    case 'pickup': feesCFA = 0; break;
    case 'express': feesCFA = state.cartCount > 0 ? 3500 : 0; break;
    default: feesCFA = state.cartCount > 0 ? 1500 : 0;
  }
  const ttcCFA = subTotalCFA + tvaCFA + feesCFA;
  if (tvaEl) tvaEl.textContent = formatPrice(tvaCFA);
  if (feesEl) feesEl.textContent = formatPrice(feesCFA);
  if (ttcEl) ttcEl.textContent = formatPrice(ttcCFA);
  // keep subtotal formatted in footer
  updateCartUI();

  if (deliverySel && !deliverySel._bound) {
    deliverySel._bound = true;
    deliverySel.addEventListener('change', () => {
      localStorage.setItem('deliveryMode', deliverySel.value);
      renderCartDrawer();
    });
  }
}

function enhanceInteractions() {
  document.querySelectorAll('.btn, .primary-button')?.forEach(btn => {
    btn.addEventListener('mouseenter', () => btn.classList.add('hover'));
    btn.addEventListener('mouseleave', () => btn.classList.remove('hover'));
  });

  // Cart bump effect
  const cart = document.querySelector('.iscart');
  if (cart) {
    cart.addEventListener('click', (e) => {
      // bump animation
      cart.classList.remove('bump');
      void cart.offsetWidth;
      cart.classList.add('bump');
      // open drawer with summary interface
      e.preventDefault();
      openCartDrawer();
    });
  }

  // Mobile hamburger menu toggle
  const trigger = document.querySelector('.trigger');
  const mobileMenu = document.getElementById('mobileMenu');
  const mobileOverlay = document.getElementById('mobileOverlay');
  if (trigger && mobileMenu) {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const next = !mobileMenu.classList.contains('open');
      mobileMenu.classList.toggle('open', next);
      if (mobileOverlay) mobileOverlay.classList.toggle('open', next);
      document.body.style.overflow = next ? 'hidden' : '';
    });
    document.addEventListener('click', (e) => {
      const isMenu = e.target.closest && (e.target.closest('#mobileMenu') || e.target.closest('.trigger'));
      if (!isMenu) {
        mobileMenu.classList.remove('open');
        if (mobileOverlay) mobileOverlay.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
    if (mobileOverlay) {
      mobileOverlay.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        mobileOverlay.classList.remove('open');
        document.body.style.overflow = '';
      });
    }
  }
}

function purchaseKey() {
  const email = state.user?.email || 'guest';
  return `purchaseCount::${email}`;
}
function getPurchaseCount() {
  return Math.max(0, Number(localStorage.getItem(purchaseKey())||'0'));
}
function loginKey() {
  const email = state.user?.email || 'guest';
  return `loginCount::${email}`;
}
function getLoginCount() {
  return Math.max(0, Number(localStorage.getItem(loginKey())||'0'));
}
function renderPurchaseBadge() {
  const count = getPurchaseCount();
  const links = Array.from(document.querySelectorAll('header .second-links a'));
  links.forEach(a => {
    if (a.textContent && a.textContent.trim().toLowerCase() === 'achat') {
      let badge = a.querySelector('[data-purchase-badge]');
      if (!badge) {
        badge = document.createElement('span');
        badge.setAttribute('data-purchase-badge','');
        badge.style.marginLeft = '6px';
        badge.style.padding = '2px 6px';
        badge.style.borderRadius = '10px';
        badge.style.background = '#11182733';
        badge.style.border = '1px solid #9993';
        badge.style.fontSize = '12px';
        a.appendChild(badge);
      }
      badge.textContent = String(count);
    }
  });
}

function renderAuthHeader() {
  const ul = document.querySelector('header .second-links');
  if (!ul) return;
  const u = state.user;
  let accountLink = ul.querySelector('[data-i18n="account"]') || ul.querySelector('[data-auth-name]');
  const logoutExisting = ul.querySelector('[data-logout]');
  if (u) {
    const name = u.name || (u.email ? u.email.split('@')[0] : 'Compte');
    if (!accountLink) {
      accountLink = document.createElement('a');
      const li = document.createElement('li');
      li.appendChild(accountLink);
      ul.appendChild(li);
    }
    accountLink.textContent = name;
    accountLink.setAttribute('href', '#');
    accountLink.setAttribute('data-auth-name', 'true');
    if (!logoutExisting) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#';
      a.textContent = 'Déconnexion';
      a.setAttribute('data-logout', '');
      li.appendChild(a);
      ul.appendChild(li);
    }
  } else {
    const loginLink = ul.querySelector('[data-i18n="login"]');
    if (loginLink) loginLink.closest('li')?.remove();
    if (accountLink && accountLink.hasAttribute('data-auth-name')) accountLink.closest('li')?.remove();
    if (logoutExisting) logoutExisting.closest('li')?.remove();
  }
  renderPurchaseBadge();
}

function controlCurrencyVisibility() {
  const curSel = document.querySelector('[data-select-currency]');
  if (!curSel) return;
  const p = (location.pathname || '').toLowerCase();
  const allow = p.endsWith('index.html') || p.endsWith('cart.html') || p === '/' || p === '';
  curSel.style.display = allow ? '' : 'none';
}

function bindAuthEvents() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-logout]');
    if (a) {
      e.preventDefault();
      state.user = null;
      localStorage.removeItem('user');
      renderAuthHeader();
      ensureCartLinksDropdown();
      renderPurchaseBadge();
    }
  });
  const form = document.querySelector('form.auth-card');
  if (form && !form._bound) {
    form._bound = true;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (form.querySelector('#email')?.value || '').trim();
      const password = (form.querySelector('#password')?.value || '').trim();
      if (!email || !password) return;
      const nameInput = (form.querySelector('#name')?.value || '').trim();
      const city = (form.querySelector('#city')?.value || '').trim();
      const phone = (form.querySelector('#phone')?.value || '').trim();
      const district = (form.querySelector('#district')?.value || '').trim();
      const name = nameInput || (email.includes('@') ? email.split('@')[0] : 'Client');
      state.user = { email, name, city, phone, district };
      localStorage.setItem('user', JSON.stringify(state.user));
      // increment login count for this user
      try {
        const key = `loginCount::${email}`;
        const cur = Math.max(0, Number(localStorage.getItem(key)||'0'));
        localStorage.setItem(key, String(cur+1));
      } catch {}
      renderAuthHeader();
      ensureCartLinksDropdown();
      renderPurchaseBadge();
      alert('Un email de validation a été envoyé à ' + email + '.');
      window.location.href = 'index.html';
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  bindSelectors();
  applyTexts();
  applyPrices();
  enhanceInteractions();
  renderAuthHeader();
  controlCurrencyVisibility();
  bindAuthEvents();
  initSlideshow();
  initCalculator();
  bindAddToCart();
  bindQtyControls();
  updateCartUI();
  syncQtyUI();
  ensureCartDropdown();
  // build quick links dropdown content initially
  ensureCartLinksDropdown();
  renderCartPage();
});

function initSlideshow() {
  const hero = document.querySelector('.hero.slideshow');
  if (!hero) return;
  const list = (hero.getAttribute('data-images') || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (!list.length) return;

  // Preload
  list.forEach(src => { const img = new Image(); img.src = src; });

  let i = 0;
  const apply = () => {
    hero.style.backgroundImage = `url('${list[i]}')`;
  };
  apply();
  setInterval(() => {
    i = (i + 1) % list.length;
    apply();
  }, 5000);
}

function initCalculator() {
  const input = document.querySelector('[data-calc-cfa]');
  const result = document.querySelector('[data-calc-result]');
  const curSel = document.querySelector('[data-select-currency]');
  if (!input || !result || !curSel) return;

  const compute = () => {
    const raw = Number(input.value);
    const val = isNaN(raw) || raw < 0 ? 0 : raw; // non-negative
    if (raw < 0) input.value = 0;
    const out = formatPrice(val);
    result.textContent = out;
  };
  input.addEventListener('input', compute);
  curSel.addEventListener('change', compute);
  compute();
}

// Bind add-to-cart on catalog buttons and on price click
function bindAddToCart() {
  // Buttons with data-add-to-cart
  document.querySelectorAll('[data-add-to-cart]')?.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const val = Number(btn.getAttribute('data-price-cfa')) || 0;
      const pid = btn.getAttribute('data-product-id') || null;
      if (val <= 0) return;
      addToCart(val, pid);
    });
  });

  // Do NOT add-to-cart on price click (demandé)
}

// Add to cart using CFA base value
function addToCart(cfaValue, productId = null) {
  const add = Math.max(0, Number(cfaValue) || 0);
  state.cartCount += 1;
  state.cartTotalCFA += add;
  if (productId) {
    state.cartItems[productId] = Math.max(0, Number(state.cartItems[productId]||0)) + 1;
  }
  localStorage.setItem('cartCount', String(state.cartCount));
  localStorage.setItem('cartTotalCFA', String(state.cartTotalCFA));
  localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
  updateCartUI(true);
  syncQtyUI();
}

// Update cart UI and optionally animate cart icon
function updateCartUI(animate = false) {
  document.querySelectorAll('.item-number')?.forEach(el => {
    el.textContent = String(state.cartCount);
  });
  const totalEl = document.querySelector('.cart-total');
  if (totalEl) totalEl.textContent = formatPrice(state.cartTotalCFA);
  // update total in dropdown if present
  document.querySelectorAll('.cart-dropdown .cart-total')?.forEach(el => {
    el.textContent = formatPrice(state.cartTotalCFA);
  });
  if (animate) {
    const cart = document.querySelector('.iscart');
    if (cart) {
      cart.classList.remove('bump');
      void cart.offsetWidth; // reflow
      cart.classList.add('bump');
    }
  }
}
