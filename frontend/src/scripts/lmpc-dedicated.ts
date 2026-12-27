import type { lmpcRoles, lmpcProducts, lmpcLabels } from '../lib/lmpcLanding';

  const dataEl = document.getElementById('lm-data');
  if (dataEl) {
    const data = JSON.parse(dataEl.textContent || '{}') as {
      roles: typeof lmpcRoles;
      products: typeof lmpcProducts;
      labels: typeof lmpcLabels;
    };
    type Role = keyof typeof lmpcRoles;
    type Answer = 'present' | 'missing' | 'na';
    const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
    const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const go = (id: string, focus?: string) => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
      if (focus) el?.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    };

    const roleInputs = $$<HTMLInputElement>('input[name="lm-role"]');
    const serviceInputs = $$<HTMLInputElement>('input[name="lm-service"]');
    const products = $$<HTMLInputElement>('[data-lm-product]');
    const channels = $$<HTMLInputElement>('[data-lm-channel]');
    const name = $<HTMLInputElement>('[data-lm-name]');
    const count = $<HTMLSelectElement>('[data-lm-count]');
    const timing = $<HTMLSelectElement>('[data-lm-timing]');
    let touched = false;
    let labelTouched = false;
    let docsTouched = false;
    let origin: 'imported' | 'domestic' = 'imported';
    let currentLabel = 'business';
    let wizard = 0;
    const answers: Record<string, Record<string, Answer>> = { imported: {}, domestic: {} };

    const getRole = () => (roleInputs.find((r) => r.checked)?.value || 'importer') as Role;
    const getService = () => serviceInputs.find((s) => s.checked)?.value || 'New LMPC registration';
    const visibleLabels = () => data.labels.filter((l) => origin === 'imported' || l.id !== 'origin');
    const customDocs = document.querySelector('[data-lm-custom-docs]');
    const currentDocs = () => customDocs
      ? [...customDocs.querySelectorAll<HTMLInputElement>('[data-lm-document]')]
      : $$<HTMLInputElement>(`[data-lm-doc-panel="${getRole()}"] [data-lm-document]`);

    const forms = $$<HTMLFormElement>('.lmpc-landing form[data-lead-form="landing-quote"], .lmpc-landing form[data-lead-form="lmpc-enquiry"]').map((form) => {
      let message = form.querySelector<HTMLInputElement>('input[name="message"]');
      if (!message) {
        message = document.createElement('input');
        message.type = 'hidden';
        message.name = 'message';
        form.appendChild(message);
      }
      const field = form.querySelector<HTMLInputElement>('input[name="product"]')!;
      const note = document.createElement('p');
      note.className = 'lm-selection-note';
      note.id = `${form.dataset.leadForm}-lmpc-selection`;
      note.hidden = true;
      field.insertAdjacentElement('afterend', note);
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' '));
      return { field, message, note, last: '' };
    });

    function showWizard(index: number, focus = false) {
      wizard = Math.max(0, Math.min(2, index));
      $$('[data-lm-wizard-panel]').forEach((p) => { p.hidden = Number(p.dataset.lmWizardPanel) !== wizard; });
      $$('[data-lm-wizard]').forEach((b) => {
        if (Number(b.dataset.lmWizard) === wizard) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
      $('[data-lm-prev]').hidden = wizard === 0;
      $('[data-lm-next]').hidden = wizard === 2;
      $('[data-lm-wizard-status]').textContent = `Step ${wizard + 1} of 3`;
      if (focus) {
        const panel = $(`[data-lm-wizard-panel="${wizard}"]`);
        panel.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true });
      }
    }

    function update() {
      const roleId = getRole();
      const role = data.roles[roleId];
      const service = getService();
      const selectedProducts = products.filter((p) => p.checked).map((p) => data.products[p.value as keyof typeof data.products]);
      const selectedChannels = channels.filter((ch) => ch.checked).map((ch) => ch.value);
      const productName = name.value.trim();

      $('[data-lm-result-title]').textContent = role.title;
      $('[data-lm-route]').textContent = role.route;
      $('[data-lm-service-result]').textContent = service;
      $('[data-lm-authority]').textContent = role.authority;
      $('[data-lm-role-note]').textContent = role.note;
      $('[data-lm-doc-count]').textContent = `${customDocs ? currentDocs().length : role.documents.length} documents`;
      const notes = $('[data-lm-product-notes]');
      notes.replaceChildren(...selectedProducts.map((p) => {
        const li = document.createElement('li');
        const strong = document.createElement('strong');
        strong.textContent = `${p.label}: `;
        li.append(strong, document.createTextNode(p.note));
        return li;
      }));
      notes.hidden = !selectedProducts.length;

      $$('[data-lm-doc-panel]').forEach((p) => { p.hidden = p.dataset.lmDocPanel !== roleId; });
      $$('[data-lm-doc-role]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lmDocRole === roleId)));
      const docs = currentDocs();
      const ready = docs.filter((d) => d.checked).map((d) => d.value);
      const missing = docs.filter((d) => !d.checked).map((d) => d.value);
      const progress = $<HTMLProgressElement>('[data-lm-progress]');
      progress.max = Math.max(1, docs.length);
      progress.value = ready.length;
      $('[data-lm-progress-label]').textContent = `${ready.length} of ${docs.length} documents ready`;

      const active = touched || labelTouched || docsTouched;
      const labelAnswers = answers[origin];
      const labelTitles = (state: Answer) => visibleLabels().filter((l) => labelAnswers[l.id] === state).map((l) => l.title);
      const lines = [
        'LMPC enquiry',
        `Business: ${role.label}`,
        selectedProducts.length && `Product categories: ${selectedProducts.map((p) => p.label).join(', ')}`,
        productName && `Product names: ${productName}`,
        touched && `Number of products: ${count.value}`,
        selectedChannels.length && `Sales channels: ${selectedChannels.join(', ')}`,
        `Service: ${service}`,
        touched && `Timing: ${timing.value}`,
        labelTouched && `Label type: ${origin === 'imported' ? 'Imported product' : 'Made in India'}`,
        labelTouched && labelTitles('present').length && `Label declarations present: ${labelTitles('present').join(', ')}`,
        labelTouched && labelTitles('missing').length && `Label declarations missing or unsure: ${labelTitles('missing').join(', ')}`,
        labelTouched && labelTitles('na').length && `Label declarations marked not applicable: ${labelTitles('na').join(', ')}`,
        labelTouched && visibleLabels().some((l) => !labelAnswers[l.id]) && `Label declarations not checked: ${visibleLabels().filter((l) => !labelAnswers[l.id]).map((l) => l.title).join(', ')}`,
        docsTouched && `Documents ready: ${ready.join(', ') || 'None marked'}`,
        docsTouched && missing.length && `Documents not yet marked ready: ${missing.join(', ')}`,
      ].filter(Boolean);
      const productLabel = productName || selectedProducts.map((p) => p.label).join(', ') || 'Packaged products';
      const value = active ? `${productLabel} — ${role.label} — ${service}`.slice(0, 190) : '';
      forms.forEach((f) => {
        if (!f.field.value || f.field.value === f.last) {
          f.field.value = value;
          f.last = value;
        }
        f.message.value = active ? lines.join('\n').slice(0, 3000) : '';
        f.note.hidden = !active;
        f.note.textContent = active ? `Your enquiry includes your LMPC selections for ${role.label.toLowerCase()}.` : '';
      });
      const summary = $('[data-lm-summary]');
      summary.hidden = !active;
      summary.replaceChildren();
      if (active) {
        const title = document.createElement('strong');
        title.textContent = productName || role.title;
        const detail = document.createElement('p');
        const missingLabels = labelTitles('missing').length;
        detail.textContent = [
          role.label,
          ...selectedProducts.map((p) => p.label),
          service,
          labelTouched && (missingLabels ? `${missingLabels} label ${missingLabels === 1 ? 'declaration needs' : 'declarations need'} attention` : 'Label check included'),
          docsTouched && `${ready.length} of ${docs.length} documents ready`,
        ].filter(Boolean).join(' · ');
        summary.append(title, detail);
      }
    }

    function renderLabel() {
      const visible = visibleLabels();
      if (!visible.some((l) => l.id === currentLabel)) currentLabel = visible[0].id;
      const state = answers[origin];
      $$('[data-lm-origin]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lmOrigin === origin)));
      $$('[data-lm-label]').forEach((b) => {
        const id = b.dataset.lmLabel!;
        const item = data.labels.find((l) => l.id === id)!;
        b.hidden = !visible.some((l) => l.id === id);
        b.setAttribute('aria-pressed', String(id === currentLabel));
        b.querySelector('[data-lm-label-value]')!.textContent = item[origin];
        const answer = state[id];
        b.dataset.state = answer || '';
        b.querySelector('[data-lm-label-state]')!.textContent = answer === 'present' ? '✓' : answer === 'missing' ? '!' : answer === 'na' ? '–' : '';
        const status = answer === 'present' ? 'Present' : answer === 'missing' ? 'Missing or unsure' : answer === 'na' ? 'Not applicable' : 'Not checked';
        b.setAttribute('aria-label', `${item.title}: ${item[origin]}. ${status}`);
      });
      const index = visible.findIndex((l) => l.id === currentLabel);
      const item = visible[index];
      $('[data-lm-detail-ref]').textContent = `Declaration ${index + 1} of ${visible.length} · Rule 6`;
      $('[data-lm-detail-title]').textContent = item.title;
      $('[data-lm-detail-text]').textContent = item.text;
      $$('[data-lm-answer]').forEach((b) => b.setAttribute('aria-pressed', String(state[currentLabel] === b.dataset.lmAnswer)));
      const checked = visible.filter((l) => state[l.id]).length;
      const issues = visible.filter((l) => state[l.id] === 'missing').length;
      const percent = Math.round((checked / visible.length) * 100);
      $('[data-lm-ring]').style.setProperty('--lm-progress', `${percent}%`);
      $('[data-lm-percent]').textContent = `${percent}%`;
      $('[data-lm-label-progress]').textContent = `${checked} of ${visible.length} declarations checked`;
      $('[data-lm-label-status]').textContent = issues
        ? `${issues} ${issues === 1 ? 'declaration needs' : 'declarations need'} attention. Our team can review your artwork.`
        : checked === visible.length
          ? 'You’ve checked every declaration. We can review your artwork to confirm the details.'
          : checked
            ? 'Continue through the remaining declarations on your label.'
            : 'Go through the example label one declaration at a time.';
    }

    function setRole(id: string, syncLabel = true) {
      roleInputs.forEach((r) => { r.checked = r.value === id; });
      if (syncLabel && id !== 'unsure') {
        origin = id === 'importer' ? 'imported' : 'domestic';
        renderLabel();
      }
    }
    function setService(title: string) {
      serviceInputs.forEach((s) => { s.checked = s.value === title; });
    }
    const enquiry = () => {
      update();
      go('closing', 'input[name="name"]');
    };

    const guide = $('[data-lm-guide]');
    guide.addEventListener('change', (event) => {
      touched = true;
      const target = event.target as HTMLInputElement;
      if (target.name === 'lm-role') setRole(target.value);
      update();
    });
    guide.addEventListener('input', () => { touched = true; update(); });
    $$('[data-lm-wizard]').forEach((b) => b.addEventListener('click', () => showWizard(Number(b.dataset.lmWizard))));
    $('[data-lm-next]').addEventListener('click', () => {
      touched = true;
      update();
      showWizard(wizard + 1, true);
    });
    $('[data-lm-prev]').addEventListener('click', () => showWizard(wizard - 1, true));

    $$('[data-lm-quick]').forEach((b) => b.addEventListener('click', () => {
      setRole(b.dataset.lmQuick!);
      touched = true;
      update();
      showWizard(1);
      go('lmpc-guide');
    }));

    $$('[data-lm-doc-role]').forEach((b) => b.addEventListener('click', () => {
      setRole(b.dataset.lmDocRole!);
      touched = true;
      update();
    }));
    $$<HTMLInputElement>('[data-lm-document]').forEach((d) => d.addEventListener('change', () => {
      docsTouched = true;
      update();
    }));

    $('[data-lm-quote]').addEventListener('click', () => { touched = true; enquiry(); });
    $('[data-lm-doc-quote]').addEventListener('click', () => { docsTouched = true; enquiry(); });

    $('[data-lm-reset]').addEventListener('click', () => {
      setRole('importer');
      setService('New LMPC registration');
      [...products, ...channels].forEach((p) => { p.checked = false; });
      name.value = '';
      count.selectedIndex = 0;
      timing.selectedIndex = 0;
      touched = false;
      showWizard(0);
      update();
      roleInputs[0].focus({ preventScroll: true });
    });

    $$('[data-lm-origin]').forEach((b) => b.addEventListener('click', () => {
      origin = b.dataset.lmOrigin === 'domestic' ? 'domestic' : 'imported';
      renderLabel();
      update();
    }));
    $$('[data-lm-label]').forEach((b) => b.addEventListener('click', () => {
      currentLabel = b.dataset.lmLabel!;
      renderLabel();
      if (window.matchMedia('(max-width: 63.99rem)').matches) {
        const detail = $('#lm-label-detail');
        const rect = detail.getBoundingClientRect();
        if (rect.top < 70 || rect.bottom > window.innerHeight) {
          detail.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'center' });
        }
      }
    }));
    function moveLabel(delta: number) {
      const visible = visibleLabels();
      const index = visible.findIndex((l) => l.id === currentLabel);
      currentLabel = visible[(index + delta + visible.length) % visible.length].id;
      renderLabel();
    }
    $('[data-lm-label-prev]').addEventListener('click', () => moveLabel(-1));
    $('[data-lm-label-next]').addEventListener('click', () => moveLabel(1));
    $$('[data-lm-answer]').forEach((b) => b.addEventListener('click', () => {
      answers[origin][currentLabel] = b.dataset.lmAnswer as Answer;
      labelTouched = true;
      renderLabel();
      update();
    }));
    $('[data-lm-label-reset]').addEventListener('click', () => {
      answers[origin] = {};
      labelTouched = Object.values(answers).some((a) => Object.keys(a).length > 0);
      currentLabel = 'business';
      renderLabel();
      update();
    });
    $('[data-lm-label-quote]').addEventListener('click', () => {
      labelTouched = true;
      if (!touched) setService('Product label review');
      enquiry();
    });

    $$('[data-lm-service-quote]').forEach((b) => b.addEventListener('click', () => {
      setService(b.dataset.lmServiceQuote!);
      touched = true;
      enquiry();
    }));
    $$('[data-lm-channel-quote]').forEach((b) => b.addEventListener('click', () => {
      const channel = channels.find((ch) => ch.dataset.lmChannel === b.dataset.lmChannelQuote);
      if (channel) channel.checked = true;
      if (b.dataset.lmChannelQuote === 'retail' && !touched) setService('Product label review');
      touched = true;
      enquiry();
    }));

    const tabs = $$<HTMLButtonElement>('[data-lm-tab]');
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
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (i - 1) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next >= 0) {
          event.preventDefault();
          activateTab(tabs[next], true);
        }
      });
    });

    const mrp = $<HTMLInputElement>('[data-lm-mrp]');
    const qty = $<HTMLInputElement>('[data-lm-qty]');
    const unit = $<HTMLSelectElement>('[data-lm-unit]');
    function calculate() {
      const price = Number(mrp.value);
      const quantity = Number(qty.value);
      const output = $('[data-lm-calc]');
      const note = $('[data-lm-calc-note]');
      if (!Number.isFinite(price) || !Number.isFinite(quantity) || price <= 0 || quantity <= 0 || price > 100000000 || quantity > 100000000) {
        output.textContent = '—';
        note.textContent = 'Enter a retail price and net quantity greater than zero.';
        return;
      }
      let base = quantity;
      let target = unit.value;
      const scales: Record<string, [string, string, number]> = {
        g: ['g', 'kg', 1], kg: ['g', 'kg', 1000],
        ml: ['ml', 'l', 1], l: ['ml', 'l', 1000],
        cm: ['cm', 'm', 1], m: ['cm', 'm', 100],
      };
      const scale = scales[unit.value];
      if (scale) {
        base = quantity * scale[2];
        const factor = unit.value === 'cm' || unit.value === 'm' ? 100 : 1000;
        target = base > factor ? scale[1] : scale[0];
        if (base > factor) base /= factor;
      }
      const result = price / base;
      const rounded = Math.round((result + Number.EPSILON) * 100) / 100;
      output.textContent = `₹${rounded.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} per ${target}`;
      note.textContent = Math.abs(rounded - price) < 0.005
        ? 'This equals your retail price, so a separate unit sale price declaration is generally not required.'
        : 'Rounded to the nearest two decimal places.';
    }
    [mrp, qty, unit].forEach((el) => {
      el.addEventListener('input', calculate);
      el.addEventListener('change', calculate);
    });

    const logoToggle = document.querySelector<HTMLButtonElement>('[data-lm-logo-toggle]');
    logoToggle?.addEventListener('click', () => {
      const paused = logoToggle.getAttribute('aria-pressed') !== 'true';
      logoToggle.setAttribute('aria-pressed', String(paused));
      logoToggle.textContent = paused ? 'Resume moving logos' : 'Pause moving logos';
      document.querySelector('[data-lm-logos]')?.classList.toggle('lm-logos-paused', paused);
    });
    renderLabel();
    calculate();
    update();
  }
