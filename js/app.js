/* NEXA — общий интерфейс магазина. Все данные редактируются в config.js и products.js. */
(() => {
  'use strict';

  const CONFIG = window.STORE_CONFIG || {};
  const PRODUCTS = Array.isArray(window.STORE_PRODUCTS) ? window.STORE_PRODUCTS : [];
  const CART_KEY = 'nexa-store-cart-v2';
  const NOTICE_KEY = 'nexa-store-notice-accepted';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const money = value => `${Number(value || 0).toLocaleString(CONFIG.locale || 'ru-RU')} ${esc(CONFIG.currency || '₽')}`;
  const productById = id => PRODUCTS.find(product => String(product.id) === String(id));

  function readCart() {
    try {
      const stored = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (!Array.isArray(stored)) return [];
      return stored.filter(item => productById(item.id) && Number(item.qty) > 0)
        .map(item => ({ id: String(item.id), qty: Math.max(1, Math.min(99, Math.floor(Number(item.qty) || 1))) }));
    } catch (_) { return []; }
  }
  let cart = readCart();
  function writeCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (_) { /* localStorage may be disabled */ }
    updateCartCount();
  }
  function cartCount() { return cart.reduce((sum, item) => sum + item.qty, 0); }
  function cartTotal() { return cart.reduce((sum, item) => { const p = productById(item.id); return sum + (p ? Number(p.price) * item.qty : 0); }, 0); }
  function updateCartCount() { $$('#cart-count').forEach(node => node.textContent = cartCount()); }

  function toast(message) {
    const node = $('#toast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('show');
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => node.classList.remove('show'), 2300);
  }

  function headerTemplate() {
    const page = document.body.dataset.page || '';
    const active = name => page === name || (name === 'catalog' && ['product','cart','checkout'].includes(page)) ? 'aria-current="page"' : '';
    return `
      <div class="announcement">${esc(CONFIG.announcement || 'Добро пожаловать в наш магазин')}</div>
      <header class="site-header"><div class="container header-inner">
        <a class="logo" href="index.html" aria-label="${esc(CONFIG.brandName || 'NEXA')} — главная">${esc(CONFIG.brandName || 'NEXA')}<span>.</span></a>
        <nav class="main-nav" id="main-nav" aria-label="Основная навигация">
          <a href="catalog.html" ${active('catalog')}>Каталог</a><a href="about.html" ${active('about')}>О магазине</a><a href="delivery.html" ${active('delivery')}>Доставка и оплата</a><a href="faq.html" ${active('faq')}>Вопросы</a><a href="contacts.html" ${active('contacts')}>Контакты</a>
        </nav>
        <div class="header-actions"><a class="cart-link" href="cart.html" aria-label="Корзина, товаров: ${cartCount()}">Корзина <span class="cart-count" id="cart-count">${cartCount()}</span></a><button class="menu-toggle" id="menu-toggle" type="button" aria-label="Открыть меню" aria-expanded="false">☰</button></div>
      </div></header>`;
  }

  function footerTemplate() {
    const socials = [
      CONFIG.telegram ? `<a href="${esc(CONFIG.telegram)}" target="_blank" rel="noopener noreferrer" aria-label="Telegram">TG</a>` : '',
      CONFIG.whatsapp ? `<a href="${esc(CONFIG.whatsapp)}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">WA</a>` : '',
      CONFIG.vk ? `<a href="${esc(CONFIG.vk)}" target="_blank" rel="noopener noreferrer" aria-label="ВКонтакте">VK</a>` : ''
    ].filter(Boolean).join('');
    return `<footer class="site-footer"><div class="container">
      <div class="footer-grid">
        <div class="footer-brand"><a class="logo" href="index.html">${esc(CONFIG.brandName || 'NEXA')}<span>.</span></a><p>${esc(CONFIG.tagline || 'Выбор, которому можно доверять')}. ${esc(CONFIG.heroDescription || 'Каталог товаров и удобный заказ.').slice(0, 130)}</p><div class="social-links">${socials}</div></div>
        <div class="footer-col"><h3>Магазин</h3><a href="catalog.html">Каталог товаров</a><a href="about.html">О магазине</a><a href="contacts.html">Контакты</a><a href="faq.html">Вопросы и ответы</a></div>
        <div class="footer-col"><h3>Покупателям</h3><a href="delivery.html">Доставка и оплата</a><a href="offer.html">Условия продажи</a><a href="privacy.html">Политика конфиденциальности</a><a href="cart.html">Корзина</a></div>
        <div class="footer-col"><h3>Связаться</h3><a href="tel:${esc(CONFIG.phoneLink || '+70000000000')}">${esc(CONFIG.phone || '+7 (000) 000-00-00')}</a><a href="mailto:${esc(CONFIG.email || 'hello@example.com')}">${esc(CONFIG.email || 'hello@example.com')}</a><p>${esc(CONFIG.workingHours || 'Укажите время работы')}</p></div>
      </div>
      <div class="footer-bottom"><span>© <span id="current-year">${new Date().getFullYear()}</span> ${esc(CONFIG.brandName || 'NEXA')}. Все права защищены.</span><span><a href="privacy.html">Конфиденциальность</a><a href="offer.html">Условия продажи</a></span></div>
    </div></footer>`;
  }

  function renderCommon() {
    const header = $('#site-header');
    const footer = $('#site-footer');
    if (header) header.innerHTML = headerTemplate();
    if (footer) footer.innerHTML = footerTemplate();
    const toggle = $('#menu-toggle');
    const nav = $('#main-nav');
    if (toggle && nav) toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      document.body.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? '×' : '☰';
    });
    $$('[data-hero-title]').forEach(node => node.textContent = CONFIG.heroTitle || node.textContent);
    $$('[data-hero-description]').forEach(node => node.textContent = CONFIG.heroDescription || node.textContent);
    $$('[data-contact-phone]').forEach(node => { node.textContent = CONFIG.phone || '+7 (000) 000-00-00'; node.href = `tel:${CONFIG.phoneLink || '+70000000000'}`; });
    $$('[data-contact-email]').forEach(node => { node.textContent = CONFIG.email || 'hello@example.com'; node.href = `mailto:${CONFIG.email || 'hello@example.com'}`; });
    $$('[data-contact-address]').forEach(node => node.textContent = CONFIG.address || 'Укажите адрес магазина');
    $$('[data-contact-hours]').forEach(node => node.textContent = CONFIG.workingHours || 'Укажите время работы');
    $$('[data-delivery-intro]').forEach(node => node.textContent = CONFIG.deliveryIntro || node.textContent);
    $$('[data-delivery-intro-card]').forEach(node => node.textContent = CONFIG.deliveryIntro || node.textContent);
    $$('[data-payment-intro]').forEach(node => node.textContent = CONFIG.paymentIntro || node.textContent);
    const socialRoot = $('#contact-socials');
    if (socialRoot) {
      const links = [
        CONFIG.telegram ? `<a href="${esc(CONFIG.telegram)}" target="_blank" rel="noopener noreferrer">TG</a>` : '',
        CONFIG.whatsapp ? `<a href="${esc(CONFIG.whatsapp)}" target="_blank" rel="noopener noreferrer">WA</a>` : '',
        CONFIG.vk ? `<a href="${esc(CONFIG.vk)}" target="_blank" rel="noopener noreferrer">VK</a>` : ''
      ].filter(Boolean).join('');
      socialRoot.innerHTML = links || '<span class="muted" style="font-size:11px">Добавьте ссылки в js/config.js</span>';
    }
    const year = $('#current-year');
    if (year) year.textContent = new Date().getFullYear();
    updateCartCount();
    renderLocalNotice();
  }

  function renderLocalNotice() {
    let noticeAccepted = false;
    try { noticeAccepted = localStorage.getItem(NOTICE_KEY) === 'yes'; } catch (_) { /* ignore */ }
    if (CONFIG.showCookieNotice === false || noticeAccepted) return;
    const root = $('#cookie-root');
    if (!root) return;
    root.innerHTML = `<aside class="cookie-notice is-visible" aria-label="Уведомление о хранении данных"><p>Сайт сохраняет содержимое корзины и настройки интерфейса в локальном хранилище вашего браузера. Подробнее — в <a href="privacy.html">политике конфиденциальности</a>.</p><button type="button" id="notice-accept">Понятно</button></aside>`;
    $('#notice-accept')?.addEventListener('click', () => {
      try { localStorage.setItem(NOTICE_KEY, 'yes'); } catch (_) { /* ignore */ }
      root.innerHTML = '';
    });
  }

  function productCard(product) {
    const image = product.image || 'assets/products/product-01.svg';
    return `<article class="product-card">
      <a class="product-card-media" href="product.html?id=${encodeURIComponent(product.id)}" aria-label="Открыть ${esc(product.name)}">
        <img src="${esc(image)}" alt="${esc(product.name)}" loading="lazy" onerror="this.onerror=null;this.src='assets/products/product-01.svg'">
        ${product.badge ? `<span class="product-badge">${esc(product.badge)}</span>` : ''}
      </a>
      <div class="product-card-info"><span class="product-category">${esc(product.category || 'Товары')}</span><h3><a href="product.html?id=${encodeURIComponent(product.id)}">${esc(product.name)}</a></h3>
        <div class="product-card-bottom"><span class="product-price">${money(product.price)}${product.oldPrice ? `<del>${money(product.oldPrice)}</del>` : ''}</span><button class="quick-add" type="button" data-add="${esc(product.id)}" aria-label="Добавить ${esc(product.name)} в корзину">+</button></div>
      </div>
    </article>`;
  }

  function addToCart(id, qty = 1) {
    const product = productById(id);
    if (!product) return;
    const existing = cart.find(item => item.id === String(id));
    if (existing) existing.qty = Math.min(99, existing.qty + qty);
    else cart.push({ id: String(id), qty: Math.min(99, Math.max(1, qty)) });
    writeCart();
    toast('Товар добавлен в корзину');
  }

  function renderHome() {
    const featuredRoot = $('#featured-products');
    if (featuredRoot) {
      const featured = PRODUCTS.filter(p => p.featured).slice(0, 4);
      featuredRoot.innerHTML = (featured.length ? featured : PRODUCTS.slice(0, 4)).map(productCard).join('') || '<div class="empty-products">Добавьте товары в js/products.js</div>';
    }
    const categoryRoot = $('#home-categories');
    if (categoryRoot) {
      const categories = [...new Set(PRODUCTS.map(p => p.category).filter(Boolean))].slice(0, 3);
      categoryRoot.innerHTML = categories.map((category, index) => `<a class="category-card" href="catalog.html?category=${encodeURIComponent(category)}"><span class="cat-num">КАТЕГОРИЯ / 0${index + 1}</span><strong>${esc(category)}</strong><span class="cat-arrow">↗</span></a>`).join('') || '<div class="empty-products">Добавьте категории товаров в js/products.js</div>';
    }
  }

  function renderCatalog() {
    const grid = $('#catalog-products');
    const filterRoot = $('#category-filters');
    if (!grid || !filterRoot) return;
    const categories = ['Все', ...new Set(PRODUCTS.map(p => p.category).filter(Boolean))];
    let activeCategory = new URLSearchParams(location.search).get('category') || 'Все';
    if (!categories.includes(activeCategory)) activeCategory = 'Все';
    let search = '';
    let sort = 'default';
    filterRoot.innerHTML = categories.map(category => `<button type="button" class="filter-btn ${category === activeCategory ? 'active' : ''}" data-category="${esc(category)}">${esc(category)}</button>`).join('');
    const searchInput = $('#catalog-search');
    const sortSelect = $('#catalog-sort');
    function draw() {
      let items = PRODUCTS.filter(product => activeCategory === 'Все' || product.category === activeCategory);
      if (search) items = items.filter(product => `${product.name} ${product.category} ${product.shortDescription} ${product.description}`.toLowerCase().includes(search));
      if (sort === 'price-asc') items.sort((a,b) => Number(a.price)-Number(b.price));
      if (sort === 'price-desc') items.sort((a,b) => Number(b.price)-Number(a.price));
      if (sort === 'name') items.sort((a,b) => a.name.localeCompare(b.name, 'ru'));
      const result = $('#catalog-result');
      if (result) result.textContent = `Найдено товаров: ${items.length}`;
      grid.innerHTML = items.map(productCard).join('') || '<div class="empty-products">По вашему запросу ничего не найдено. Попробуйте изменить поиск или категорию.</div>';
      $$('.filter-btn', filterRoot).forEach(button => button.classList.toggle('active', button.dataset.category === activeCategory));
    }
    filterRoot.addEventListener('click', event => {
      const button = event.target.closest('[data-category]');
      if (!button) return;
      activeCategory = button.dataset.category;
      draw();
    });
    searchInput?.addEventListener('input', () => { search = searchInput.value.trim().toLowerCase(); draw(); });
    sortSelect?.addEventListener('change', () => { sort = sortSelect.value; draw(); });
    draw();
  }

  function renderProduct() {
    const root = $('#product-content');
    if (!root) return;
    const id = new URLSearchParams(location.search).get('id');
    const product = productById(id) || PRODUCTS[0];
    if (!product) { root.innerHTML = '<div class="empty-state"><h2>Товар пока не добавлен</h2><p>Добавьте позиции в js/products.js.</p><a class="btn" href="catalog.html">В каталог</a></div>'; return; }
    document.title = `${product.name} — ${CONFIG.brandName || 'NEXA'}`;
    const breadcrumb = $('#product-breadcrumb');
    if (breadcrumb) breadcrumb.textContent = product.name;
    const features = (product.features || []).map(feature => `<li>${esc(feature)}</li>`).join('');
    const specs = (product.specs || []).map(spec => `<tr><td>${esc(spec[0])}</td><td>${esc(spec[1])}</td></tr>`).join('');
    root.innerHTML = `<section class="product-layout">
      <div class="product-gallery"><div class="product-main-image"><img src="${esc(product.image || 'assets/products/product-01.svg')}" alt="${esc(product.name)}" onerror="this.onerror=null;this.src='assets/products/product-01.svg'"></div></div>
      <div class="product-details"><span class="product-category">${esc(product.category || 'Товары')} ${product.badge ? ` / ${esc(product.badge)}` : ''}</span><h1>${esc(product.name)}</h1>
        <div class="product-price">${money(product.price)}${product.oldPrice ? `<del>${money(product.oldPrice)}</del>` : ''}</div>
        <p class="product-description">${esc(product.description || product.shortDescription || 'Добавьте подробное описание товара в js/products.js.')}</p>
        <div class="product-buy"><div class="quantity-control"><button type="button" data-product-qty="minus" aria-label="Уменьшить количество">−</button><output id="product-qty">1</output><button type="button" data-product-qty="plus" aria-label="Увеличить количество">+</button></div><button class="btn" id="product-add" type="button">Добавить в корзину <span class="icon-arrow">↗</span></button></div>
        <div class="product-points"><div class="product-point"><b>✓</b><span>Подробная информация о товаре</span></div><div class="product-point"><b>↗</b><span>Уточнение условий перед подтверждением</span></div></div>
        ${features ? `<div class="product-subsection"><h3>Особенности</h3><ul class="feature-list">${features}</ul></div>` : ''}
        ${specs ? `<div class="product-subsection"><h3>Характеристики</h3><table class="spec-table">${specs}</table></div>` : ''}
        <p class="product-note">Наличие, окончательная стоимость, комплектация и условия получения подтверждаются магазином при обработке заявки.</p>
      </div></section>`;
    let qty = 1;
    $$('[data-product-qty]').forEach(button => button.addEventListener('click', () => {
      qty = Math.max(1, Math.min(99, qty + (button.dataset.productQty === 'plus' ? 1 : -1)));
      const output = $('#product-qty'); if (output) output.textContent = qty;
    }));
    $('#product-add')?.addEventListener('click', () => addToCart(product.id, qty));
    const related = $('#related-products');
    if (related) related.innerHTML = PRODUCTS.filter(p => p.id !== product.id).slice(0, 4).map(productCard).join('');
  }

  function cartRowsTemplate() {
    return cart.map(item => {
      const p = productById(item.id);
      if (!p) return '';
      return `<article class="cart-row"><img class="cart-thumb" src="${esc(p.image || 'assets/products/product-01.svg')}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='assets/products/product-01.svg'">
        <div><h3 class="cart-item-name">${esc(p.name)}</h3><span class="cart-item-category">${esc(p.category || 'Товары')}</span><div class="cart-item-price">${money(p.price)} / шт.</div><div class="cart-row-actions"><div class="cart-qty"><button type="button" data-cart-action="minus" data-id="${esc(p.id)}" aria-label="Уменьшить">−</button><span>${item.qty}</span><button type="button" data-cart-action="plus" data-id="${esc(p.id)}" aria-label="Увеличить">+</button></div><button class="remove-btn" type="button" data-cart-action="remove" data-id="${esc(p.id)}">Удалить</button></div></div>
        <strong class="cart-row-total">${money(Number(p.price) * item.qty)}</strong></article>`;
    }).join('');
  }

  function renderCart() {
    const root = $('#cart-content');
    if (!root) return;
    if (!cart.length) {
      root.onclick = null;
      root.innerHTML = `<div class="empty-state"><h2>В корзине пока пусто.</h2><p>Перейдите в каталог, чтобы выбрать товары. Добавленные позиции появятся здесь.</p><a class="btn" href="catalog.html">Перейти в каталог <span class="icon-arrow">↗</span></a></div>`;
      return;
    }
    root.innerHTML = `<div class="cart-layout"><div class="cart-list">${cartRowsTemplate()}</div><aside class="cart-summary"><h2>Ваш заказ</h2><div class="summary-line"><span>Товаров</span><strong>${cartCount()} шт.</strong></div><div class="summary-line"><span>Стоимость товаров</span><strong>${money(cartTotal())}</strong></div><div class="summary-line"><span>Доставка</span><strong>Уточняется</strong></div><div class="summary-line summary-total"><span>Итого</span><strong>${money(cartTotal())}</strong></div><a class="btn btn--full" href="checkout.html">Оформить заявку <span class="icon-arrow">↗</span></a><p class="summary-note">Итоговая стоимость и условия доставки подтверждаются магазином перед оплатой.</p></aside></div>`;
    root.onclick = event => {
      const button = event.target.closest('[data-cart-action]');
      if (!button) return;
      const item = cart.find(entry => entry.id === button.dataset.id);
      if (!item) return;
      const action = button.dataset.cartAction;
      if (action === 'remove') cart = cart.filter(entry => entry.id !== button.dataset.id);
      if (action === 'plus') item.qty = Math.min(99, item.qty + 1);
      if (action === 'minus') { item.qty -= 1; if (item.qty <= 0) cart = cart.filter(entry => entry.id !== button.dataset.id); }
      writeCart(); renderCart();
    };
  }

  function renderCheckout() {
    const root = $('#checkout-content');
    if (!root) return;
    if (!cart.length) {
      root.innerHTML = '<div class="empty-state"><h2>Корзина пуста.</h2><p>Добавьте товары, прежде чем оформлять заявку.</p><a class="btn" href="catalog.html">Открыть каталог</a></div>';
      return;
    }
    const summary = cart.map(item => { const p = productById(item.id); return `<div class="checkout-mini-row"><span>${esc(p.name)} × ${item.qty}</span><span>${money(p.price * item.qty)}</span></div>`; }).join('');
    root.innerHTML = `<div class="checkout-layout"><form class="form-card" id="checkout-form"><h2>Контактные данные</h2><div class="form-grid">
      <div class="field"><label for="order-name">Имя *</label><input id="order-name" name="name" required autocomplete="name" placeholder="Ваше имя"></div>
      <div class="field"><label for="order-phone">Телефон *</label><input id="order-phone" name="phone" required autocomplete="tel" placeholder="+7…"></div>
      <div class="field field--full"><label for="order-email">Электронная почта</label><input id="order-email" name="email" type="email" autocomplete="email" placeholder="name@example.com"></div>
      <div class="field field--full"><label for="order-address">Город и адрес / пункт выдачи</label><input id="order-address" name="address" autocomplete="street-address" placeholder="Укажите, если уже знаете"></div>
      <div class="field field--full"><label for="order-comment">Комментарий к заказу</label><textarea id="order-comment" name="comment" placeholder="Пожелания или вопросы"></textarea></div>
      <div class="field field--full"><label class="checkbox-line"><input type="checkbox" required><span>Я ознакомился(лась) с <a href="privacy.html" style="color:var(--accent);text-decoration:underline">политикой обработки персональных данных</a> и согласен(на) на обработку данных для ответа на заявку.</span></label></div>
      <div class="field field--full"><button class="btn btn--full" type="submit">Подготовить заявку <span class="icon-arrow">↗</span></button><p class="form-hint">После нажатия откроется почтовое приложение с составом заказа. Заявка не отправляется автоматически с сервера сайта.</p><div class="form-status" id="checkout-status" aria-live="polite"></div></div>
    </div></form><aside class="checkout-summary"><h2>Состав заказа</h2>${summary}<div class="summary-line summary-total"><span>Итого</span><strong>${money(cartTotal())}</strong></div><p class="summary-note">Доставка и дополнительные услуги, если они есть, согласуются отдельно.</p></aside></div>`;
    $('#checkout-form')?.addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const lines = cart.map(item => { const p = productById(item.id); return `• ${p.name} — ${item.qty} шт. × ${money(p.price)} = ${money(p.price * item.qty)}`; }).join('\n');
      const body = [
        'Заявка с сайта ' + (CONFIG.brandName || 'NEXA'), '',
        `Имя: ${data.get('name')}`, `Телефон: ${data.get('phone')}`, `Email: ${data.get('email') || 'не указан'}`, `Адрес: ${data.get('address') || 'не указан'}`, '',
        'Состав заказа:', lines, '', `Сумма товаров: ${money(cartTotal())}`, 'Доставка: уточняется', '', `Комментарий: ${data.get('comment') || 'нет'}`
      ].join('\n');
      const recipient = CONFIG.orderEmail || CONFIG.email || '';
      if (!recipient || recipient.includes('example.com')) {
        $('#checkout-status').textContent = 'Перед приёмом заявок укажите рабочий адрес в js/config.js (orderEmail). Сейчас используется демонстрационный адрес.';
        return;
      }
      const subject = `Заявка на заказ — ${CONFIG.brandName || 'магазин'}`;
      window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      $('#checkout-status').textContent = 'Почтовое приложение должно открыться с подготовленной заявкой. Проверьте письмо и нажмите «Отправить» в почте.';
    });
  }

  function renderContactForm() {
    const form = $('#contact-form');
    if (!form) return;
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const recipient = CONFIG.email || '';
      if (!recipient || recipient.includes('example.com')) {
        $('#contact-status').textContent = 'Перед публикацией укажите рабочую почту в js/config.js (email).';
        return;
      }
      const subject = `Сообщение с сайта ${CONFIG.brandName || 'магазина'}`;
      const body = `Имя: ${data.get('name')}\nТелефон: ${data.get('phone')}\nEmail: ${data.get('email') || 'не указан'}\n\nСообщение:\n${data.get('message')}`;
      window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      $('#contact-status').textContent = 'Почтовое приложение должно открыться с подготовленным сообщением. Нажмите «Отправить» в почте.';
    });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-add]');
    if (button) addToCart(button.dataset.add);
  });

  renderCommon();
  renderHome();
  renderCatalog();
  renderProduct();
  renderCart();
  renderCheckout();
  renderContactForm();
})();
