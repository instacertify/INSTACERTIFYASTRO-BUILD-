import type { wpcDevices, wpcRadios, wpcApplicants, wpcBlockers, wpcProducts } from '../lib/wpcLanding';
  import { bandsForRadio, type wpcBands } from '../lib/wpcRf';
  import { openLandingDisclosures } from '../scripts/landing-disclosures';

  const dataEl = document.getElementById('wp-data');
  if (dataEl) {
    const data = JSON.parse(dataEl.textContent || '{}') as {
      devices: typeof wpcDevices;
      radios: typeof wpcRadios;
      applicants: typeof wpcApplicants;
      blockers: typeof wpcBlockers;
      products: typeof wpcProducts;
      bands: typeof wpcBands;
      category: string;
    };
    const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
    const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const available = (id: string) => {
      const el = document.getElementById(id);
      return !!el && !el.closest('[hidden], [data-landing-hidden]');
    };
    const go = (id: string, focus?: string) => {
      const el = document.getElementById(id);
      openLandingDisclosures(el);
      el?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
      if (focus && window.matchMedia('(pointer: fine)').matches) {
        const fields = [...(el?.querySelectorAll<HTMLInputElement>('input[name="name"], input[name="phone"], input[name="product"]') ?? [])];
        const target = fields.find((f) => !f.value && f.getClientRects().length) ?? el?.querySelector<HTMLElement>(focus);
        target?.focus({ preventScroll: true });
      }
    };
    const devices = $$<HTMLInputElement>('input[name="wp-device"]');
    const radios = $$<HTMLInputElement>('[data-wp-radio]');
    const applicant = $<HTMLSelectElement>('[data-wp-applicant]');
    const report = $<HTMLSelectElement>('[data-wp-report]');
    const existing = $<HTMLSelectElement>('[data-wp-existing]');
    const model = $<HTMLInputElement>('[data-wp-model]');
    const docs = $$<HTMLInputElement>('[data-wp-doc]');
    const approvals = $$<HTMLInputElement>('[data-wp-approval]');
    let touched = false;
    let docsTouched = false;
    let blocker = '';

    const forms = $$<HTMLFormElement>('.wpc-landing form[data-lead-form="landing-quote"], .wpc-landing form[data-lead-form="wpc-enquiry"]').map((form) => {
      let message = form.querySelector<HTMLInputElement>('input[name="message"]');
      if (!message) {
        message = document.createElement('input');
        message.type = 'hidden';
        message.name = 'message';
        form.appendChild(message);
      }
      const field = form.querySelector<HTMLInputElement>('input[name="product"]')!;
      const note = document.createElement('p');
      note.className = 'wp-selection-note';
      note.id = `${form.dataset.leadForm}-wpc-selection`;
      note.hidden = true;
      field.insertAdjacentElement('afterend', note);
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' '));
      const details = document.createElement('details');
      details.className = 'wp-enquiry-details';
      details.hidden = true;
      const detailSummary = document.createElement('summary');
      detailSummary.textContent = 'View details included in your enquiry';
      const detailText = document.createElement('p');
      const removeSelection = document.createElement('button');
      removeSelection.type = 'button';
      removeSelection.textContent = 'Remove selected plan';
      details.append(detailSummary, detailText, removeSelection);
      note.insertAdjacentElement('afterend', details);
      return { field, message, note, details, detailText, removeSelection, last: '' };
    });

    const whatsappLinks = $$<HTMLAnchorElement>('a[href^="https://wa.me/"], a[href^="https://api.whatsapp.com/"]').map((link) => ({
      link, original: link.href,
    }));

    const selectedText = (s: HTMLSelectElement) => s.selectedOptions[0]?.textContent?.trim() || '';
    const deviceId = () => (devices.find((d) => d.checked)?.value || 'audio') as keyof typeof wpcDevices;

    const bandInputs = $$<HTMLInputElement>('[data-wr-band]');
    const reportChecks = $$<HTMLInputElement>('[data-wr-check]');
    let selectedBands = new Set<string>();
    let previousRadios: string[] = [];
    let bandsInitialized = false;
    let rebuildBands = false;
    let bandFilter = 'common';
    const shownBands = new Set<string>();
    let checksTouched = false;
    const radioBands: Record<string, string[]> = {
      bluetooth: ['b24'], zigbee: ['b24'], wifi: ['b24', 'b5', 'b6'],
      nfc: ['nfc'], rfid: ['uhf', 'lf'], cellular: ['cellular'], licensed: ['licensed'],
    };
    const setText = (selector: string, value: string) => {
      const el = document.querySelector<HTMLElement>(selector);
      if (el && el.textContent !== value) el.textContent = value;
    };
    const bandInfo = (key: string) => {
      const row = bandInputs.find((input) => input.dataset.wrBand === key)?.closest<HTMLElement>('[data-wr-row]');
      const fallback = data.bands[key];
      const read = (selector: string, value: string) => row?.querySelector(selector)?.textContent?.trim() || value;
      return {
        label: read('[data-wr-label]', fallback.label),
        band: read('[data-wr-frequency]', fallback.band),
        gsr: read('[data-wr-gsr]', fallback.gsr),
        standard: read('[data-wr-standard]', fallback.standard),
        note: read('[data-wr-note]', fallback.note),
      };
    };
    function syncBands(id: string, current: string[]) {
      if (!bandsInitialized || rebuildBands) {
        selectedBands = new Set(current.flatMap((r) => bandsForRadio(r, id)));
        bandsInitialized = true;
        rebuildBands = false;
      } else {
        const removed = previousRadios.filter((r) => !current.includes(r));
        const added = current.filter((r) => !previousRadios.includes(r));
        for (const r of removed) {
          for (const b of radioBands[r] ?? []) {
            if (!current.some((other) => (radioBands[other] ?? []).includes(b))) selectedBands.delete(b);
          }
        }
        for (const r of added) bandsForRadio(r, id).forEach((b) => selectedBands.add(b));
      }
      previousRadios = [...current];
    }

    function update() {
      const id = deviceId();
      const d = data.devices[id];
      const a = data.applicants[applicant.value as keyof typeof data.applicants];
      const selectedRadios = radios.filter((r) => r.checked).map((r) => r.dataset.wpRadio as keyof typeof wpcRadios);
      const radioNames = selectedRadios.map((r) => data.radios[r].label);

      syncBands(id, selectedRadios);
      const bandKeys = Object.keys(data.bands).filter((key) => selectedBands.has(key));
      const bandList = bandKeys.map((key) => ({ key, ...bandInfo(key), special: !!data.bands[key].special }));
      const gsrList = [...new Set(bandList.filter((b) => !b.special).map((b) => b.gsr))];

      let route = 'One-time WPC ETA self-declaration';
      let explanation = 'For eligible licence-exempt products, you make one declaration based on an accredited RF test report and the correct GSR numbers.';
      if (selectedRadios.includes('licensed')) {
        route = 'WPC licensing assessment';
        explanation = 'Your device uses licensed radio or satellite technology. We’ll check the frequencies and determine which licence or approval is required.';
      } else if (id === 'drone') {
        route = 'Specialist WPC assessment';
        explanation = 'We’ll check the RF report, applicable frequencies and any separate import restrictions for your drone or specialist equipment.';
      } else if (!selectedRadios.length && !bandKeys.length) {
        route = 'Let’s review your device';
        explanation = 'Select your device’s wireless connections, or send us its datasheet so we can identify the appropriate RF tests and GSR numbers.';
      } else if (selectedRadios.includes('cellular')) {
        route = 'WPC ETA and telecom compliance check';
        explanation = 'We’ll check each radio in your cellular device and identify any separate TEC or other telecom requirements.';
      }

      if (existing.value === 'product') {
        route = 'Review your previous WPC declaration';
        explanation = 'A WPC ETA is made once for a product and needs no periodic renewal. We’ll check whether your previous declaration still covers this product and model.';
      }

      const reports: Record<string, string> = {
        none: 'We’ll identify the RF standards and coordinate testing through an independent accredited partner laboratory.',
        available: 'We’ll check the laboratory’s accreditation and RF test scope, and confirm that the report covers your model and every wireless function.',
        foreign: 'We’ll check the laboratory’s accreditation and compare your FCC or CE RF test results with India’s GSR limits.',
        unsure: 'Send us the reports you have. We’ll check whether they are accredited RF reports suitable for your WPC declaration.',
      };
      let existingNote = '';
      if (existing.value === 'product') {
        existingNote = 'We’ll check your previous ETA against the product model. If the product is unchanged, you can continue to use that ETA.';
      } else if (existing.value === 'module') {
        existingNote = applicant.value === 'manufacturer'
          ? 'If your product is manufactured in India and uses an approved module without modification, the finished product may not need a separate ETA.'
          : 'An approved module can support your application, but a finished product manufactured outside India generally needs its own ETA before import.';
      } else if (existing.value === 'unsure') {
        existingNote = 'We’ll help you check with your supplier whether an existing ETA covers the product or its wireless module.';
      }

      $$('[data-wp-hero-icon], [data-wp-plan-icon]').forEach((icon) => {
        const key = icon.getAttribute('data-wp-hero-icon') || icon.getAttribute('data-wp-plan-icon');
        icon.classList.toggle('wp-is-hidden', key !== id);
      });
      $$<HTMLButtonElement>('[data-wp-hero-device]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wpHeroDevice === id)));
      $('[data-wp-hero-name]').textContent = d.label;
      $('[data-wp-hero-radio]').textContent = radioNames.join(' · ') || 'Wireless connections to be confirmed';
      $('[data-wp-hero-route]').textContent = route;
      $('[data-wp-plan-title]').textContent = route;
      $('[data-wp-plan-text]').textContent = explanation;
      $('[data-wp-plan-note]').textContent = d.note;
      $('[data-wp-plan-report]').textContent = reports[report.value];
      $('[data-wp-plan-applicant]').textContent = a.text;
      setText('[data-wp-hero-gsr]', gsrList.join(', ') || (bandKeys.length ? 'To be confirmed' : 'Select a frequency'));
      setText('[data-wp-plan-gsr]', bandList.length
        ? bandList.map((b) => `${b.gsr} · ${b.standard}`).join('; ')
        : 'Select your frequencies to see the suggested GSR numbers and RF standards.');
      bandInputs.forEach((input) => {
        const key = input.dataset.wrBand!;
        input.checked = selectedBands.has(key);
        const row = input.closest<HTMLElement>('[data-wr-row]')!;
        if (input.checked) shownBands.add(key);
        const common = ['b24', 'b5', 'b6', 'nfc', 'uhf', 'cellular'];
        const index = bandInputs.indexOf(input);
        const isCommon = common.includes(key) || !['lf', 'b433', 'srd', 'uwb', 'licensed'].includes(key) || (!Object.keys(data.bands).some((k) => common.includes(k)) && index < 6);
        row.hidden = (bandFilter === 'selected' && !input.checked)
          || (bandFilter === 'common' && !isCommon && !shownBands.has(key));
        const note = row.querySelector<HTMLElement>('[data-wr-note]');
        if (note) note.hidden = !input.checked;
      });
      const emptyBands = document.querySelector<HTMLElement>('[data-wr-empty]');
      if (emptyBands) emptyBands.hidden = !(bandFilter === 'selected' && !bandKeys.length);
      setText('[data-wr-product]', model.value.trim() || d.label);
      setText('[data-wr-route]', route);
      const preview = document.querySelector<HTMLElement>('[data-wr-preview]');
      if (preview) {
        const signature = JSON.stringify(bandList);
        if (preview.dataset.signature !== signature) {
          preview.dataset.signature = signature;
          preview.replaceChildren(...bandList.map((b) => {
            const li = document.createElement('li');
            const title = document.createElement('strong');
            title.textContent = `${b.label} (${b.band})`;
            const standard = document.createElement('span');
            standard.textContent = b.standard;
            const gsr = document.createElement('b');
            gsr.textContent = b.gsr;
            li.append(title, standard, gsr);
            return li;
          }));
        }
      }
      let previewNote = 'We confirm these details against your accredited RF test report before you declare.';
      if (!bandKeys.length) previewNote = 'Select the frequencies your product uses, or send us its datasheet.';
      else if (selectedBands.has('licensed') || id === 'drone') previewNote = 'This product needs an individual review. We’ll confirm the applicable process and any import requirements.';
      else if (selectedBands.has('cellular')) previewNote = 'We’ll review the cellular radio separately and match the other wireless functions to their GSR numbers.';
      else if (existing.value === 'product') previewNote = 'We’ll check your previous declaration. If the product is unchanged, you can reuse its ETA.';
      setText('[data-wr-preview-note]', previewNote);
      const extra = $<HTMLElement>('[data-wp-existing-note]');
      extra.hidden = !existingNote;
      extra.textContent = existingNote;
      $('[data-wp-connections]').replaceChildren(...(selectedRadios.length ? selectedRadios : []).map((r) => {
        const span = document.createElement('span');
        span.textContent = data.radios[r].label;
        span.title = data.radios[r].band;
        const band = document.createElement('small');
        band.textContent = data.radios[r].band;
        span.append(band);
        return span;
      }));
      if (!selectedRadios.length) {
        const span = document.createElement('span');
        span.textContent = 'Select a connection';
        $('[data-wp-connections]').append(span);
      }
      const related = [...d.related];
      if (selectedRadios.includes('cellular') && !related.some((r) => r.includes('TEC'))) related.push('TEC / MTCTE for cellular models');
      $('[data-wp-related]').replaceChildren(...related.map((r) => {
        const li = document.createElement('li');
        if (available('wpc-approvals')) {
          const link = document.createElement('a');
          link.href = '#wpc-approvals';
          link.textContent = r;
          li.append(link);
        } else {
          li.textContent = r;
        }
        return li;
      }));

      $$('[data-wp-suggested]').forEach((badge) => {
        const approval = badge.dataset.wpSuggested;
        const patterns: Record<string, RegExp> = { bis: /BIS/i, tec: /TEC/i, lmpc: /LMPC/i };
        badge.hidden = !touched || !approval || !patterns[approval] || !related.some((r) => patterns[approval].test(r));
      });

      const foreignDoc = document.querySelector<HTMLElement>('[data-wp-doc-extra="foreign"]');
      const existingApprovalDoc = document.querySelector<HTMLElement>('[data-wp-doc-extra="existing"]');
      if (foreignDoc) foreignDoc.hidden = applicant.value !== 'foreign';
      if (existingApprovalDoc) existingApprovalDoc.hidden = !['product', 'module'].includes(existing.value);
      const activeDocs = docs.filter((doc) => !doc.closest('label')!.hidden);
      const ready = activeDocs.filter((doc) => doc.checked);
      const missing = activeDocs.filter((doc) => !doc.checked);
      const percent = Math.round(ready.length / activeDocs.length * 100);
      $<HTMLElement>('[data-wp-ring]').style.setProperty('--wp-progress', `${percent}%`);
      $('[data-wp-percent]').textContent = `${percent}%`;
      $('[data-wp-progress]').textContent = `${ready.length} of ${activeDocs.length} items ready`;
      $('[data-wp-progress-text]').textContent = ready.length === activeDocs.length
        ? 'You have the main information. We’ll review it before filing.'
        : ready.length ? 'We’ll help you collect and prepare the remaining information.' : 'Start by ticking off what you have.';

      const active = touched || docsTouched || !!blocker || approvals.some((p) => p.checked);
      const documentContext = $<HTMLElement>('[data-wp-document-context]');
      documentContext.hidden = !active;
      documentContext.textContent = active ? `${model.value.trim() || d.label} · ${a.label}` : '';
      const extraApprovals = approvals.filter((p) => p.checked).map((p) => p.value);
      $('[data-wp-approval-status]').textContent = extraApprovals.length
        ? `Selected approvals: ${extraApprovals.join(', ')}`
        : 'Choose the additional approvals you want us to review.';
      const challenge = data.blockers.find((b) => b.id === blocker);
      const productName = model.value.trim() || d.label;
      const lines = [
        data.category ? `${data.category} enquiry` : 'WPC self-declaration enquiry',
        `Device: ${d.label}`,
        model.value.trim() && `Product or model: ${model.value.trim()}`,
        `Wireless connections: ${radioNames.join(', ') || 'To be confirmed'}`,
        bandList.length && `Suggested frequencies, RF standards and GSR numbers:\n${bandList.map((b) => `- ${b.label} (${b.band}): ${b.standard}; ${b.gsr}`).join('\n')}`,
        checksTouched && `RF report checks completed: ${reportChecks.filter((c) => c.checked).map((c) => c.value).join(', ') || 'None marked'}`,
        checksTouched && reportChecks.some((c) => !c.checked) && `RF report checks not yet completed: ${reportChecks.filter((c) => !c.checked).map((c) => c.value).join(', ')}`,
        `Business: ${a.label}`,
        `Suggested route: ${route}`,
        `RF test report: ${selectedText(report)}`,
        `Previous declaration: ${selectedText(existing)}`,
        challenge && `Help needed: ${challenge.label}`,
        docsTouched && `Information ready: ${ready.map((doc) => doc.value).join(', ') || 'None marked'}`,
        docsTouched && missing.length && `Information not yet marked ready: ${missing.map((doc) => doc.value).join(', ')}`,
        extraApprovals.length && `Additional approvals to check: ${extraApprovals.join(', ')}`,
      ].filter(Boolean);
      const value = active ? `${productName} — ${data.category || 'WPC self-declaration'}`.slice(0, 190) : '';
      forms.forEach((f) => {
        if (!f.field.value || f.field.value === f.last) {
          f.field.value = value;
          f.last = value;
        }
        f.message.value = active ? lines.join('\n').slice(0, 3000) : '';
        f.note.hidden = !active;
        f.note.textContent = active ? 'Your enquiry includes your WPC plan and selected requirements.' : '';
        f.details.hidden = !active;
        f.detailText.textContent = active ? f.message.value : '';
        if (!active) f.details.open = false;
      });
      whatsappLinks.forEach(({ link, original }) => {
        if (!active) {
          link.href = original;
          return;
        }
        const url = new URL(original);
        const base = url.searchParams.get('text') || (data.category ? `Hi Instacertify, I need help with ${data.category}.` : 'Hi Instacertify, I need help with WPC certification.');
        url.searchParams.set('text', `${base}\n\n${lines.join('\n')}`.slice(0, 1800));
        link.href = url.toString();
      });
      const summary = $<HTMLElement>('[data-wp-summary]');
      summary.hidden = !active;
      summary.replaceChildren();
      if (active) {
        const title = document.createElement('strong');
        title.textContent = productName;
        const detail = document.createElement('p');
        detail.textContent = [route, ...radioNames, ...gsrList, a.label, challenge?.label, ...extraApprovals].filter(Boolean).join(' · ');
        summary.append(title, detail);
      }
    }

    let previousDevice = deviceId();
    function selectDevice(id: string, force = false) {
      const changedDevice = previousDevice !== id;
      devices.forEach((d) => { d.checked = d.value === id; });
      if (changedDevice || force) {
        rebuildBands = true;
        const defaults: string[] = data.devices[id as keyof typeof wpcDevices].radios;
        radios.forEach((r) => { r.checked = defaults.includes(r.dataset.wpRadio!); });
      }
      if (changedDevice && model.value && model.value === searchedProduct) {
        model.value = '';
        searchedProduct = '';
      }
      previousDevice = id as keyof typeof wpcDevices;
      touched = true;
      update();
    }
    let searchedProduct = '';
    devices.forEach((d) => d.addEventListener('change', () => selectDevice(d.value)));
    $$<HTMLButtonElement>('[data-wp-hero-device]').forEach((b) => b.addEventListener('click', () => selectDevice(b.dataset.wpHeroDevice!)));
    $('[data-wp-hero-go]').addEventListener('click', () => {
      touched = true;
      update();
      go(available('wpc-rf') ? 'wpc-rf' : available('wpc-explorer') ? 'wpc-explorer' : 'quote');
    });

    bandInputs.forEach((input) => input.addEventListener('change', () => {
      const key = input.dataset.wrBand!;
      const setRadio = (name: string, checked: boolean) => {
        const radio = radios.find((r) => r.dataset.wpRadio === name);
        if (radio) radio.checked = checked;
      };
      const isRadio = (name: string) => radios.some((r) => r.dataset.wpRadio === name && r.checked);
      if (input.checked) selectedBands.add(key);
      else selectedBands.delete(key);

      if (key === 'b24') {
        if (input.checked) {
          if (!['bluetooth', 'wifi', 'zigbee'].some(isRadio)) {
            const preferred = data.devices[deviceId()].radios.find((r) => ['bluetooth', 'wifi', 'zigbee'].includes(r));
            setRadio(preferred || 'bluetooth', true);
          }
        } else {
          setRadio('bluetooth', false);
          setRadio('zigbee', false);
          if (!selectedBands.has('b5') && !selectedBands.has('b6')) setRadio('wifi', false);
        }
      } else if (key === 'b5' || key === 'b6') {
        if (input.checked) setRadio('wifi', true);
        else if (!selectedBands.has('b5') && !selectedBands.has('b6')) {
          const shared = isRadio('bluetooth') || isRadio('zigbee');
          if (!selectedBands.has('b24') || shared) setRadio('wifi', false);
        }
      } else if (key === 'uhf' || key === 'lf') {
        setRadio('rfid', selectedBands.has('uhf') || selectedBands.has('lf'));
      } else {
        const radio = data.bands[key].radio;
        if (radio) setRadio(radio, input.checked);
      }
      previousRadios = radios.filter((r) => r.checked).map((r) => r.dataset.wpRadio!);
      touched = true;
      update();
    }));
    $$<HTMLButtonElement>('[data-wr-filter]').forEach((button) => button.addEventListener('click', () => {
      bandFilter = button.dataset.wrFilter || 'all';
      $$<HTMLButtonElement>('[data-wr-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      update();
    }));
    const updateChecks = () => {
      const count = reportChecks.filter((c) => c.checked).length;
      setText('[data-wr-check-status]', `${count} of ${reportChecks.length} report checks completed`);
      const progress = document.querySelector<HTMLElement>('[data-wr-progress]');
      if (progress) progress.style.width = `${reportChecks.length ? count / reportChecks.length * 100 : 0}%`;
    };
    reportChecks.forEach((check) => check.addEventListener('change', () => {
      checksTouched = true;
      touched = true;
      updateChecks();
      update();
    }));
    $$<HTMLButtonElement>('[data-wr-quote], [data-wr-check-quote]').forEach((button) => button.addEventListener('click', () => {
      if (button.hasAttribute('data-wr-check-quote')) {
        blocker = ['available', 'foreign'].includes(report.value) || reportChecks.some((c) => c.checked) ? 'review' : 'report';
      }
      updateChecks();
      enquiry(button);
    }));
    const controls = $('.wp-explorer-controls');
    const reportDoc = docs.find((d) => d.dataset.wpDoc === 'report');
    const existingDoc = docs.find((d) => d.dataset.wpDoc === 'existing');
    const changed = (event: Event) => {
      if ((event.target as HTMLInputElement).name === 'wp-device') return;
      touched = true;
      if (event.type === 'change') {
        if (event.target === report && reportDoc) {
          reportDoc.checked = ['available', 'foreign'].includes(report.value);
          docsTouched = true;
        }
        if (event.target === existing && existingDoc) {
          existingDoc.checked = ['product', 'module'].includes(existing.value);
          docsTouched = true;
        }
      }
      update();
    };
    controls.addEventListener('input', changed);
    controls.addEventListener('change', changed);
    docs.forEach((d) => d.addEventListener('change', () => {
      docsTouched = true;
      if (d === reportDoc) {
        if (d.checked && !['available', 'foreign'].includes(report.value)) report.value = 'available';
        if (!d.checked && ['available', 'foreign'].includes(report.value)) report.value = 'none';
      }
      update();
    }));
    approvals.forEach((a) => a.addEventListener('change', () => { touched = true; update(); }));

    const enquiry = (source?: Element) => {
      touched = true;
      update();
      let target = available('closing') ? 'closing' : 'quote';
      if (source && available('quote')) {
        const top = document.getElementById('quote')!;
        const bottom = document.getElementById('closing');
        if (!bottom || !available('closing') || Math.abs(top.getBoundingClientRect().top - source.getBoundingClientRect().top) < Math.abs(bottom.getBoundingClientRect().top - source.getBoundingClientRect().top)) {
          target = 'quote';
        }
      }
      go(target, 'input[name="name"]');
    };
    $('[data-wp-plan-quote]').addEventListener('click', (event) => enquiry(event.currentTarget as Element));
    $('[data-wp-doc-quote]').addEventListener('click', (event) => { docsTouched = true; enquiry(event.currentTarget as Element); });
    $('[data-wp-approval-quote]').addEventListener('click', (event) => enquiry(event.currentTarget as Element));
    $('[data-wp-hero-quote]').addEventListener('click', () => {
      touched = true;
      update();
      go('quote', 'input[name="name"]');
    });
    $$<HTMLButtonElement>('[data-wp-help-quote]').forEach((b) => b.addEventListener('click', (event) => {
      blocker = b.dataset.wpHelpQuote!;
      if (blocker === 'foreign') applicant.value = 'foreign';
      enquiry(event.currentTarget as Element);
    }));
    $$<HTMLAnchorElement>('[data-wp-next]').forEach((link) => link.addEventListener('click', () => {
      touched = true;
      update();
    }));
    const resetPlan = () => {
      applicant.selectedIndex = 0;
      report.selectedIndex = 0;
      existing.selectedIndex = 0;
      model.value = '';
      searchedProduct = '';
      docs.forEach((d) => { d.checked = false; });
      approvals.forEach((a) => { a.checked = false; });
      blocker = '';
      docsTouched = false;
      checksTouched = false;
      reportChecks.forEach((c) => { c.checked = false; });
      updateChecks();
      bandFilter = 'common';
      shownBands.clear();
      $$<HTMLButtonElement>('[data-wr-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wrFilter === 'common')));
      selectDevice('audio', true);
      touched = false;
      clearFinder();
      update();
    };
    $('[data-wp-reset]').addEventListener('click', () => {
      resetPlan();
      devices[0].focus({ preventScroll: true });
    });
    forms.forEach((f) => f.removeSelection.addEventListener('click', () => {
      resetPlan();
      f.field.focus({ preventScroll: true });
    }));

    const finder = $<HTMLFormElement>('[data-wp-finder]');
    const finderInput = finder.querySelector<HTMLInputElement>('input')!;
    const finderResults = $<HTMLElement>('[data-wp-finder-results]');
    const finderStatus = $<HTMLElement>('[data-wp-finder-status]');
    type Match = { name: string; device: keyof typeof wpcDevices; radios: string[]; custom?: boolean };
    let matches: Match[] = [];
    function clearFinder() {
      finderInput.value = '';
      finderResults.hidden = true;
      finderResults.replaceChildren();
      finderStatus.textContent = '';
      matches = [];
    }
    const normalize = (value: string) => value.toLowerCase().replace(/wi[\s-]?fi/g, 'wifi').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    function chooseMatch(match: Match) {
      selectDevice(match.device, true);
      radios.forEach((r) => { r.checked = match.radios.includes(r.dataset.wpRadio!); });
      model.value = match.name.slice(0, 80);
      searchedProduct = model.value;
      clearFinder();
      update();
      $<HTMLButtonElement>('[data-wp-hero-go]').focus({ preventScroll: true });
    }
    function renderFinder() {
      const query = finderInput.value.trim();
      finderResults.replaceChildren();
      if (!query) {
        clearFinder();
        return;
      }
      const words = normalize(query).split(' ').filter(Boolean);
      const candidates = [
        ...data.products.map((p) => ({ ...p, search: `${p.name} ${p.keywords}` })),
        ...Object.entries(data.devices).map(([device, d]) => ({
          name: d.label, device: device as keyof typeof wpcDevices, radios: [...d.radios] as string[],
          search: `${d.label} ${d.short}`,
        })),
      ];
      const normalizedQuery = normalize(query);
      matches = candidates
        .filter((p) => {
          const haystack = normalize(p.search);
          return words.length > 0 && words.every((word) => haystack.includes(word));
        })
        .sort((a, b) => Number(normalize(b.name).includes(normalizedQuery)) - Number(normalize(a.name).includes(normalizedQuery)))
        .slice(0, 4);
      const productDevices = new Set(matches.filter((m) => data.products.some((p) => p.name === m.name)).map((m) => m.device));
      matches = matches.filter((m) => !productDevices.has(m.device) || m.name !== data.devices[m.device].label);
      if (!matches.length) matches = [{ name: query, device: 'other', radios: [], custom: true }];
      matches.forEach((match) => {
        const button = document.createElement('button');
        button.type = 'button';
        const name = document.createElement('strong');
        name.textContent = match.custom ? `Use “${match.name}”` : match.name;
        const detail = document.createElement('span');
        detail.textContent = data.devices[match.device].label;
        button.append(name, detail);
        button.addEventListener('click', () => chooseMatch(match));
        finderResults.append(button);
      });
      finderResults.hidden = false;
      finderStatus.textContent = matches[0].custom ? 'No matching category. You can continue with your product name.' : `${matches.length} matching ${matches.length === 1 ? 'product' : 'products'} available.`;
    }
    finderInput.addEventListener('input', renderFinder);
    finder.querySelectorAll<HTMLButtonElement>('[data-lc-popular]').forEach((button) => {
      button.addEventListener('click', () => {
        finderInput.value = button.dataset.lcPopular ?? '';
        renderFinder();
        finderInput.focus();
      });
    });
    finderInput.addEventListener('focus', () => { if (finderInput.value.trim()) renderFinder(); });
    finder.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!finderInput.value.trim()) {
        finderInput.focus();
        return;
      }
      renderFinder();
      if (matches[0]) chooseMatch(matches[0]);
    });
    finder.addEventListener('keydown', (event) => {
      const buttons = [...finderResults.querySelectorAll<HTMLButtonElement>('button')];
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === 'Escape') {
        finderResults.hidden = true;
        finderInput.focus();
      } else if (event.key === 'ArrowDown' && buttons.length) {
        event.preventDefault();
        finderResults.hidden = false;
        buttons[Math.min(index + 1, buttons.length - 1)].focus();
      } else if (event.key === 'ArrowUp' && index >= 0) {
        event.preventDefault();
        if (index === 0) finderInput.focus();
        else buttons[index - 1].focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (!finder.contains(event.target as Node)) finderResults.hidden = true;
    });

    $$<HTMLButtonElement>('[data-wp-journey]').forEach((b) => b.addEventListener('click', () => {
      $$<HTMLButtonElement>('[data-wp-journey]').forEach((other) => other.setAttribute('aria-pressed', String(other === b)));
      $$<HTMLElement>('[data-wp-journey-panel]').forEach((p) => { p.hidden = p.dataset.wpJourneyPanel !== b.dataset.wpJourney; });
    }));

    $$<HTMLElement>('.wpc-landing [role="tablist"]').forEach((list) => {
      const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
      const activate = (index: number, focus = false) => {
        tabs.forEach((tab, i) => {
          tab.setAttribute('aria-selected', String(i === index));
          tab.tabIndex = i === index ? 0 : -1;
          document.getElementById(tab.getAttribute('aria-controls')!)!.hidden = i !== index;
        });
        if (focus) tabs[index].focus({ preventScroll: true });
      };
      tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => activate(i));
        tab.addEventListener('keydown', (event) => {
          let next = -1;
          if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (i + 1) % tabs.length;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
          if (event.key === 'Home') next = 0;
          if (event.key === 'End') next = tabs.length - 1;
          if (next >= 0) {
            event.preventDefault();
            activate(next, true);
          }
        });
      });
      if (list.classList.contains('wp-process-tabs')) {
        $$<HTMLButtonElement>('[data-wp-step-go]').forEach((b) => b.addEventListener('click', () => activate(Number(b.dataset.wpStepGo), true)));
      }
    });

    const logoToggle = document.querySelector<HTMLButtonElement>('[data-wp-logo-toggle]');
    logoToggle?.addEventListener('click', () => {
      const paused = logoToggle.getAttribute('aria-pressed') !== 'true';
      logoToggle.setAttribute('aria-pressed', String(paused));
      logoToggle.textContent = paused ? 'Resume moving logos' : 'Pause moving logos';
      document.querySelector('[data-wp-logos]')?.classList.toggle('wp-logos-paused', paused);
    });
    const pageNav = $<HTMLElement>('[data-wp-page-nav]');
    let navIndex = 0;
    [...pageNav.querySelectorAll<HTMLAnchorElement>('a')].forEach((link) => {
      const id = link.dataset.wpTarget!;
      if (!available(id)) {
        link.closest('li')!.hidden = true;
      } else {
        link.querySelector('span')!.textContent = String(++navIndex);
      }
    });
    pageNav.hidden = navIndex === 0;
    $$<HTMLAnchorElement>('[data-wp-next]').forEach((link) => {
      link.hidden = !available(link.dataset.wpTarget!);
    });

    if ('IntersectionObserver' in window) {
      const navLinks = [...pageNav.querySelectorAll<HTMLAnchorElement>('a')].filter((a) => !a.closest('li')!.hidden);
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        });
      }, { rootMargin: '-20% 0px -55% 0px' });
      navLinks.forEach((link) => {
        const section = document.getElementById(link.getAttribute('href')!.slice(1));
        if (section) observer.observe(section);
      });
      const heroPanel = $('.wp-hero-connect');
      new IntersectionObserver(([entry]) => {
        heroPanel.classList.toggle('wp-offscreen', !entry.isIntersecting);
      }).observe(heroPanel);
    }

    const faqItems = $$<HTMLDetailsElement>('#wp-faq-list > details');
    const faqSearch = $<HTMLInputElement>('#wp-faq-query');
    const faqMore = $<HTMLButtonElement>('[data-wp-faq-more]');
    let faqExpanded = false;
    const faqLimit = 4;
    function filterFaqs(announce = false) {
      const words = normalize(faqSearch.value).split(' ').filter(Boolean);
      let count = 0;
      faqItems.forEach((item, index) => {
        const content = normalize(item.textContent || '');
        const match = words.every((word) => content.includes(word));
        if (match) count++;
        item.hidden = !match || (!words.length && !faqExpanded && index >= faqLimit);
      });
      faqMore.hidden = words.length > 0 || faqItems.length <= faqLimit;
      faqMore.setAttribute('aria-expanded', String(faqExpanded));
      faqMore.textContent = faqExpanded ? 'Show fewer questions' : `Show all ${faqItems.length} questions`;
      $<HTMLElement>('[data-wp-faq-empty]').hidden = count > 0 || faqItems.length === 0;
      if (announce) $('[data-wp-faq-status]').textContent = `${count} matching questions`;
    }
    if (faqItems.length) {
      $<HTMLElement>('[data-wp-faq-search]').hidden = false;
      faqSearch.addEventListener('input', () => {
        filterFaqs(true);
        if (faqSearch.value.trim()) {
          const first = faqItems.find((item) => !item.hidden);
          if (first) first.open = true;
        }
      });
      faqMore.addEventListener('click', () => {
        faqExpanded = !faqExpanded;
        filterFaqs();
        if (!faqExpanded) faqMore.scrollIntoView({ behavior: 'instant', block: 'nearest' });
      });
      filterFaqs();
    }

    update();
  }
