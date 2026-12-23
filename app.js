(() => {
  'use strict';
  const fa = new Intl.NumberFormat('fa-IR');
  const money = (n) => `${fa.format(n)} تومان`;
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const botLink = (bot, start = '') => `https://t.me/${encodeURIComponent(bot)}${start ? `?start=${encodeURIComponent(start)}` : ''}`;
  const grid = document.querySelector('#packageGrid');
  const faqList = document.querySelector('#faqList');
  const dialog = document.querySelector('.order-dialog');
  const form = document.querySelector('#orderForm');
  const select = document.querySelector('#selectedPackage');
  const formTotal = document.querySelector('#formTotal');
  const toast = document.querySelector('.toast');
  let config;
  let toastTimer;
  let motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function renderPackages() {
    const mode = config.purchaseMode;
    document.querySelectorAll('[data-link="trial"]').forEach(a => a.href = botLink(config.telegramBot, config.trialStart));
    document.querySelectorAll('[data-link="bot"]').forEach(a => a.href = botLink(config.telegramBot));
    document.querySelectorAll('[data-link="support"]').forEach(a => a.href = `https://t.me/${encodeURIComponent(config.supportUsername)}`);
    document.querySelectorAll('[data-trial-days]').forEach(el => el.textContent = fa.format(config.trialDays));
    document.querySelectorAll('[data-support-handle]').forEach(el => el.textContent = `@${config.supportUsername}`);
    document.querySelectorAll('[data-support-message]').forEach(el => el.textContent = config.supportMessage);
    select.innerHTML = config.packages.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} — ${money(p.priceToman)}</option>`).join('');
    grid.innerHTML = config.packages.map((p, i) => {
      const featured = Boolean(p.highlight);
      const bot = botLink(config.telegramBot, `buy_${p.id}`);
      const actions = [
        mode !== 'site' ? `<a class="button ${featured ? 'button-primary' : 'button-outline'} package-action" href="${bot}" target="_blank" rel="noopener noreferrer">خرید از ربات تلگرام <span aria-hidden="true">↗</span></a>` : '',
        mode !== 'telegram' ? `<button class="button ${featured ? 'button-outline' : 'button-primary'} package-action" type="button" data-order="${escapeHtml(p.id)}">خرید از سایت <span aria-hidden="true">←</span></button>` : ''
      ].filter(Boolean).join('');
      return `<article class="package-card reveal ${featured ? 'is-featured' : ''}" style="--card-index:${i}">
        ${featured ? `<span class="package-ribbon">${escapeHtml(p.highlight)}</span>` : ''}
        <div class="package-top"><span class="package-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v18M5 8h14M5 16h14"/><circle cx="12" cy="12" r="9"/></svg></span><span class="package-days">${fa.format(p.days)} روزه</span></div>
        <h3>${escapeHtml(p.name)}</h3><p class="package-description">${escapeHtml(p.description)}</p>
        <div class="package-price"><strong data-count="${p.priceToman}">${money(p.priceToman)}</strong><small>برای ${fa.format(p.days)} روز</small><span class="unit-price">هر گیگ ${featured ? 'فقط ' : ''}${money(p.priceToman / p.gigabytes)}</span></div>
        <ul class="package-details"><li><span aria-hidden="true">✓</span>${fa.format(p.gigabytes)} گیگ حجم</li><li><span aria-hidden="true">✓</span>چند موقعیت اتصال</li><li><span aria-hidden="true">✓</span>تحویل از ربات تلگرام</li></ul>
        <div class="package-actions">${actions}</div>
      </article>`;
    }).join('');
    grid.setAttribute('aria-busy', 'false');
    observeReveals(grid.querySelectorAll('.reveal'));
    observeCounters(grid.querySelectorAll('[data-count]'));
  }

  function updateTotal() {
    const p = config.packages.find(item => item.id === select.value);
    formTotal.textContent = p ? `مبلغ بسته: ${money(p.priceToman)} — ${fa.format(p.days)} روز اعتبار` : '';
  }
  function openOrder(packageId) {
    select.value = packageId || config.packages[0].id;
    updateTotal();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    window.setTimeout(() => document.querySelector('#customerName').focus(), 40);
  }

  function setupMenu() {
    const toggle = document.querySelector('.menu-toggle');
    const menu = document.querySelector('#mobileMenu');
    const shade = document.querySelector('.menu-shade');
    const close = () => {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'باز کردن منو');
      menu.classList.remove('is-open'); menu.inert = true; shade.hidden = true;
      document.body.classList.remove('menu-open');
    };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
      menu.classList.toggle('is-open', open); menu.inert = !open; shade.hidden = !open;
      document.body.classList.toggle('menu-open', open);
      if (open) menu.querySelector('a').focus();
    });
    shade.addEventListener('click', close);
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
    window.addEventListener('resize', () => { if (window.innerWidth > 760) close(); }, {passive:true});
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }

  function setupFaq() {
    faqList.addEventListener('click', event => {
      const button = event.target.closest('.faq-question');
      if (!button || !faqList.contains(button)) return;
      const opening = button.getAttribute('aria-expanded') !== 'true';
      faqList.querySelectorAll('.faq-question[aria-expanded="true"]').forEach(openButton => {
        openButton.setAttribute('aria-expanded', 'false');
        openButton.closest('.faq-item').classList.remove('is-open');
        document.getElementById(openButton.getAttribute('aria-controls')).inert = true;
      });
      if (opening) {
        button.setAttribute('aria-expanded', 'true');
        button.closest('.faq-item').classList.add('is-open');
        document.getElementById(button.getAttribute('aria-controls')).inert = false;
      }
    });
  }

  function renderFaq(items) {
    faqList.innerHTML = items.map((item, index) => `
      <article class="faq-item reveal">
        <h3><button class="faq-question" type="button" aria-expanded="false" aria-controls="faq-a${index + 1}" id="faq-q${index + 1}"><span>${escapeHtml(item.question)}</span><i aria-hidden="true"></i></button></h3>
        <div class="faq-answer" id="faq-a${index + 1}" role="region" aria-labelledby="faq-q${index + 1}" inert><div class="faq-answer-inner"><p>${escapeHtml(item.answer)}</p></div></div>
      </article>`).join('');
    faqList.setAttribute('aria-busy', 'false');
    observeReveals(faqList.querySelectorAll('.reveal'));
  }

  function setupTabs() {
    const tabs = [...document.querySelectorAll('.guide-tab')];
    const activate = (tab, focus = false) => {
      tabs.forEach(t => {
        const active = t === tab;
        t.classList.toggle('is-active', active); t.setAttribute('aria-selected', String(active)); t.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !active; panel.classList.toggle('is-active', active);
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', e => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        activate(tabs[next], true);
      });
    });
  }

  function observeReveals(elements = document.querySelectorAll('.reveal')) {
    if (!('IntersectionObserver' in window) || motionReduced) { elements.forEach(el => el.classList.add('is-visible')); return; }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), {threshold:0.12, rootMargin:'0px 0px -24px 0px'});
    elements.forEach(el => observer.observe(el));
  }

  function observeCounters(elements) {
    if (!('IntersectionObserver' in window) || motionReduced) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target, target = Number(el.dataset.count), duration = 720, start = performance.now();
      const step = now => {
        const t = Math.min(1, (now - start) / duration), ease = 1 - Math.pow(1 - t, 3);
        el.textContent = money(Math.round(target * (0.8 + 0.2 * ease)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step); observer.unobserve(el);
    }), {threshold:0.5});
    elements.forEach(el => observer.observe(el));
  }

  function showToast(message) {
    toast.textContent = message; toast.classList.add('is-visible');
    clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3800);
  }

  document.addEventListener('click', e => {
    const button = e.target.closest('[data-order]');
    if (button && config) openOrder(button.dataset.order);
  });
  document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  select.addEventListener('change', updateTotal);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = new FormData(form);
    if (!form.reportValidity()) return;
    const p = config.packages.find(item => item.id === data.get('package'));
    if (!p) return;
    const name = String(data.get('name')).trim();
    const contact = String(data.get('contact')).trim();
    const text = `سلام، برای خرید بستهٔ ${p.name} پیام می‌دم.\nنام: ${name}\nراه تماس: ${contact}\nبسته: ${p.gigabytes} گیگ، ${p.days} روزه\nمبلغ: ${money(p.priceToman)}\n\n${config.supportMessage}`;
    const url = `https://t.me/${encodeURIComponent(config.supportUsername)}?text=${encodeURIComponent(text)}`;
    const link = document.createElement('a'); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.click();
    dialog.close(); showToast('تلگرام با متن آماده باز شد؛ پیام را مرور کن و خودت بفرست.');
  });
  setupMenu(); setupFaq(); setupTabs(); observeReveals();
  fetch('faq.json')
    .then(response => { if (!response.ok) throw new Error('faq'); return response.json(); })
    .then(renderFaq)
    .catch(() => { faqList.innerHTML = '<p class="loading-note">سوال‌ها بارگذاری نشدند. برای راهنمایی به پشتیبانی پیام بده.</p>'; faqList.setAttribute('aria-busy', 'false'); });
  fetch('packages.json')
    .then(response => { if (!response.ok) throw new Error('config'); return response.json(); })
    .then(data => { config = data; renderPackages(); })
    .catch(() => { grid.innerHTML = '<p class="loading-note">در بارگذاری تعرفه‌ها مشکلی پیش آمد. برای دیدن بسته‌ها از ربات تلگرام کمک بگیر.</p>'; grid.setAttribute('aria-busy','false'); });
})();
