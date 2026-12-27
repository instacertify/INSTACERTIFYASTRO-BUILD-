import type { msdsMarkets, msdsProducts } from '../lib/msdsLanding';

  const dataEl = document.getElementById('ms-data');
  if (dataEl) {
    const data = JSON.parse(dataEl.textContent || '{}') as {
      products: typeof msdsProducts;
      markets: typeof msdsMarkets;
    };
    const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const go = (id: string, focus?: string) => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
      if (focus) el?.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    };

    const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-ms-tab]')];
    const activateTab = (tab: HTMLButtonElement, focus = false) => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')!)!.hidden = !active;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', (event) => {
        let next = -1;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (i + 1) % tabs.length;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next >= 0) {
          event.preventDefault();
          activateTab(tabs[next], true);
        }
      });
    });

    const product = $<HTMLSelectElement>('[data-ms-product]');
    const name = $<HTMLInputElement>('[data-ms-name]');
    const market = $<HTMLSelectElement>('[data-ms-market]');
    const purpose = $<HTMLSelectElement>('[data-ms-purpose]');
    const service = $<HTMLSelectElement>('[data-ms-service]');
    const count = $<HTMLSelectElement>('[data-ms-count]');
    const extras = [...document.querySelectorAll<HTMLInputElement>('[data-ms-extra]')];
    let touched = false;
    let regulation = '';

    const forms = [...document.querySelectorAll<HTMLFormElement>('.msds-landing form[data-lead-form="landing-quote"], .msds-landing form[data-lead-form="msds-enquiry"]')].map((form) => {
      let message = form.querySelector<HTMLInputElement>('input[name="message"]');
      if (!message) {
        message = document.createElement('input');
        message.type = 'hidden';
        message.name = 'message';
        form.appendChild(message);
      }
      const field = form.querySelector<HTMLInputElement>('input[name="product"]')!;
      const note = document.createElement('p');
      note.className = 'ms-selection-note';
      note.id = `${form.dataset.leadForm}-msds-selection`;
      note.hidden = true;
      field.insertAdjacentElement('afterend', note);
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' '));
      return { field, message, note, last: '' };
    });

    const purposeNotes: Record<string, string> = {
      'Buyer or supplier requirement': 'Include your company details and the exact product name and grade your buyer will receive.',
      'Export and shipping': 'Tell us whether you’re shipping by road, sea or air. We’ll pay particular attention to transport information in Section 14.',
      'Amazon or other online marketplace': 'The product name on your SDS should match your listing. Share the marketplace’s document request if you have one.',
      'Workplace safety': 'Tell us how the product is used at your workplace so the SDS can address handling, storage and exposure.',
      'Tender or audit': 'Share the tender or audit requirements and your deadline so we can confirm the required format.',
      'Other': 'Tell our team how you plan to use the SDS, and we’ll help you identify the appropriate format.',
    };

    function update() {
      const p = data.products[product.value as keyof typeof data.products];
      const m = data.markets[market.value as keyof typeof data.markets];
      const productName = name.value.trim();
      const selectedExtras = extras.filter((e) => e.checked).map((e) => e.value);
      $('[data-ms-result-title]').textContent = productName || p?.label || 'Start with your product';
      $('[data-ms-standard]').textContent = m.standard;
      $('[data-ms-service-result]').textContent = service.value;
      $('[data-ms-market-note]').textContent = m.note;
      $('[data-ms-product-note]').textContent = p?.note || 'Select a product category to see which information will help us prepare your SDS.';
      $('[data-ms-purpose-note]').textContent = purposeNotes[purpose.value] || '';

      const lines = [
        'MSDS / SDS enquiry',
        p && `Product category: ${p.label}`,
        productName && `Product name: ${productName}`,
        `Destination: ${m.label}`,
        `Framework: ${m.standard}`,
        `Purpose: ${purpose.value}`,
        `Service: ${service.value}`,
        `Number of products: ${count.value}`,
        selectedExtras.length && `Additional help: ${selectedExtras.join(', ')}`,
        regulation && `Regulation enquiry: ${regulation}`,
      ].filter(Boolean);
      const value = touched ? `${productName || p?.label || 'MSDS / SDS'} — ${service.value} — ${m.label}`.slice(0, 190) : '';
      forms.forEach((f) => {
        if (!f.field.value || f.field.value === f.last) {
          f.field.value = value;
          f.last = value;
        }
        f.message.value = touched ? lines.join('\n').slice(0, 3000) : '';
        f.note.hidden = !touched;
        f.note.textContent = touched ? `Your enquiry includes your SDS requirements for ${m.label}.` : '';
      });
      const summary = $('[data-ms-summary]');
      summary.hidden = !touched;
      summary.replaceChildren();
      if (touched) {
        const title = document.createElement('strong');
        title.textContent = productName || p?.label || 'Your SDS enquiry';
        const detail = document.createElement('p');
        detail.textContent = [m.label, service.value, count.value, ...selectedExtras].join(' · ');
        summary.append(title, detail);
      }
    }

    $('.ms-guide-fields').addEventListener('input', () => { touched = true; update(); });
    $('.ms-guide-fields').addEventListener('change', () => { touched = true; update(); });

    $('[data-ms-quote]').addEventListener('click', () => {
      touched = true;
      update();
      go('closing', 'input[name="name"]');
    });
    $('[data-ms-reset]').addEventListener('click', () => {
      $('.ms-guide-fields').querySelectorAll<HTMLSelectElement>('select').forEach((s) => {
        const initial = [...s.options].findIndex((o) => o.defaultSelected);
        s.selectedIndex = initial >= 0 ? initial : 0;
      });
      name.value = '';
      extras.forEach((e) => { e.checked = false; });
      regulation = '';
      touched = false;
      update();
      product.focus({ preventScroll: true });
    });

    document.querySelectorAll<HTMLAnchorElement>('[data-ms-regulation]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const id = link.dataset.msRegulation;
        if (id === 'reach') {
          market.value = 'eu';
          extras.find((e) => e.dataset.msExtra === 'reach')!.checked = true;
          regulation = 'EU REACH and CLP';
        } else if (id === 'transport') {
          purpose.value = 'Export and shipping';
          regulation = 'UN transport information';
        } else {
          regulation = 'UN GHS';
        }
        touched = true;
        update();
        go('closing', 'input[name="name"]');
      });
    });

    const sdsButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-ms-sds]')];
    sdsButtons.forEach((button) => {
      button.addEventListener('click', () => {
        sdsButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        const index = Number(button.dataset.msSds);
        $('[data-ms-detail-number]').textContent = String(index + 1).padStart(2, '0');
        $('[data-ms-detail-title]').textContent = button.dataset.title || '';
        $('[data-ms-detail-text]').textContent = button.dataset.description || '';
        if (window.matchMedia('(max-width: 63.99rem)').matches) {
          const detail = $('#ms-sds-detail');
          const rect = detail.getBoundingClientRect();
          if (rect.top < 70 || rect.bottom > window.innerHeight) {
            detail.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'center' });
          }
        }
      });
    });
    const search = $<HTMLInputElement>('[data-ms-section-search]');
    search.addEventListener('input', () => {
      const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let found = 0;
      sdsButtons.forEach((b) => {
        const match = terms.every((t) => (b.dataset.msSearch || '').includes(t));
        b.hidden = !match;
        if (match) found++;
      });
      $('[data-ms-search-empty]').hidden = found > 0;
      $('[data-ms-search-status]').textContent = terms.length ? `${found} SDS sections found` : '';
    });

    const docs = [...document.querySelectorAll<HTMLInputElement>('[data-ms-document]')];
    docs.forEach((d) => d.addEventListener('change', () => {
      const ready = docs.filter((item) => item.checked).length;
      $<HTMLProgressElement>('[data-ms-progress]').value = ready;
      $('[data-ms-progress-label]').textContent = `${ready} of ${docs.length} items ready`;
    }));

    const logoToggle = document.querySelector<HTMLButtonElement>('[data-ms-logo-toggle]');
    logoToggle?.addEventListener('click', () => {
      const paused = logoToggle.getAttribute('aria-pressed') !== 'true';
      logoToggle.setAttribute('aria-pressed', String(paused));
      logoToggle.textContent = paused ? 'Resume moving logos' : 'Pause moving logos';
      document.querySelector('[data-ms-logos]')?.classList.toggle('ms-logos-paused', paused);
    });
    update();
  }
