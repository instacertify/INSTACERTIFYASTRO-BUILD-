import { un38Applicable, un38Chemistries, type UnChemistry } from '../lib/un38Landing';

export interface Un38Selection {
  product: string;
  lines: string[];
}

function init() {
  if (document.querySelector('[data-landing-informative]')) return;
  const anchor = document.querySelector<HTMLElement>('.un-section');
  if (!anchor || document.body.dataset.unReady) return;
  document.body.dataset.unReady = 'true';

  const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s);
  const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
  const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const set = (el: HTMLElement | null, value: string) => { if (el && el.textContent !== value) el.textContent = value; };
  const selectedText = (el: HTMLSelectElement | null) => text(el?.selectedOptions[0]);

  const chemistryInputs = $$<HTMLInputElement>('[data-un-chemistry]');
  const level = $<HTMLSelectElement>('[data-un-level]');
  const rechargeable = $<HTMLSelectElement>('[data-un-rechargeable]');
  const shipChemistry = $<HTMLSelectElement>('[data-un-ship-chemistry]');
  const shipType = $<HTMLSelectElement>('[data-un-ship-type]');
  const shipMode = $<HTMLSelectElement>('[data-un-ship-mode]');
  const unit = $<HTMLSelectElement>('[data-un-unit]');
  const metalUnit = $<HTMLSelectElement>('[data-un-metal-unit]');
  const method = $<HTMLSelectElement>('[data-un-calc-method]');
  const voltage = $<HTMLInputElement>('[data-un-voltage]');
  const mah = $<HTMLInputElement>('[data-un-mah]');
  const wh = $<HTMLInputElement>('[data-un-wh]');
  const grams = $<HTMLInputElement>('[data-un-grams]');
  const summaryItems = $$<HTMLInputElement>('[data-un-summary-item]');
  const changeInputs = $$<HTMLInputElement>('[data-un-change]');

  let chemistry: UnChemistry = (chemistryInputs.find((i) => i.checked)?.value || shipChemistry?.value || 'ion') as UnChemistry;
  let activeTest = 1;
  const touched = { tests: false, shipping: false, summary: false };
  let sizeText = '';
  let sizeValid = false;

  const chemistryName = () => {
    const input = chemistryInputs.find((i) => i.value === chemistry);
    return text(input?.parentElement?.querySelector('strong')) || un38Chemistries.find((c) => c.id === chemistry)?.title || '';
  };
  const applicable = () => un38Applicable(
    chemistry,
    level?.value || 'battery',
    chemistry === 'metal' ? rechargeable?.value === 'yes' : true,
  );
  const testTitle = (n: number) => `T.${n} ${text($(`[data-un-detail="${n}"] h3`))}`;

  function selection(): Un38Selection {
    const lines: string[] = [];
    const name = chemistryName();
    if (touched.tests) {
      lines.push(`Battery: ${name} — ${selectedText(level)}`);
      if (chemistry === 'metal' && level?.value === 'battery') lines.push(`Rechargeable: ${rechargeable?.value === 'yes' ? 'Yes' : 'No'}`);
      lines.push(`Applicable UN 38.3 tests: ${applicable().map((n) => `T.${n}`).join(', ')}`);
    }
    if (touched.shipping) {
      const cls = $$('[data-un-class]').find((el) => !el.hidden);
      lines.push(`Shipment: ${name}; ${selectedText(shipType)}; ${selectedText(shipMode)}`);
      if (cls) lines.push(`Suggested classification: ${cls.dataset.unNumber}${shipMode?.value === 'air' ? `; ${cls.dataset.unPi}` : ''}`);
      if (sizeValid && sizeText) lines.push(`Battery rating: ${sizeText}`);
    }
    if (touched.summary) {
      const missing = summaryItems.filter((i) => !i.checked).map((i) => text(i.parentElement?.querySelector('strong')));
      const ready = summaryItems.filter((i) => i.checked).map((i) => text(i.parentElement?.querySelector('strong')));
      if (ready.length) lines.push(`Test summary items present: ${ready.join('; ')}`);
      if (missing.length) lines.push(`Test summary items to check: ${missing.join('; ')}`);
      const change = changeInputs.find((i) => i.checked);
      if (change) lines.push(`Design change: ${text(change.parentElement)}`);
    }
    let product = '';
    if (touched.tests) product = `${name} — ${selectedText(level)} — UN 38.3`;
    else if (touched.shipping) product = `${name} battery — UN 38.3 shipping`;
    else if (touched.summary) product = 'UN 38.3 test summary review';
    return { product: product.slice(0, 190), lines };
  }

  function publish(enquire = false) {
    document.dispatchEvent(new CustomEvent('un38-selection', { detail: { ...selection(), enquire } }));
  }

  function renderTests() {
    const tests = applicable();
    chemistryInputs.forEach((i) => { i.checked = i.value === chemistry; });
    const wrap = $('[data-un-recharge-wrap]');
    if (wrap) wrap.hidden = !(chemistry === 'metal' && level?.value === 'battery');
    set($('[data-un-count]'), String(tests.length));
    set($('[data-un-test-list]'), tests.map((n) => `T.${n}`).join(', '));
    $$('[data-un-test]').forEach((b) => {
      const n = Number(b.dataset.unTest);
      b.dataset.applicable = String(tests.includes(n));
      b.setAttribute('aria-pressed', String(n === activeTest));
    });
    $$('[data-un-detail]').forEach((d) => { d.hidden = Number(d.dataset.unDetail) !== activeTest; });
    $$('[data-un-test], [data-un-detail]').forEach((el) => {
      const n = Number(el.dataset.unTest || el.dataset.unDetail);
      el.querySelectorAll<HTMLElement>('[data-un-yes]').forEach((x) => { x.hidden = !tests.includes(n); });
      el.querySelectorAll<HTMLElement>('[data-un-no]').forEach((x) => { x.hidden = tests.includes(n); });
    });
  }

  function renderShipping() {
    if (!shipChemistry) return;
    shipChemistry.value = chemistry;
    const shipment = shipType?.value || 'alone';
    const air = shipMode?.value === 'air';
    $$('[data-un-class]').forEach((el) => {
      el.hidden = el.dataset.unClass !== `${chemistry}-${shipment}`;
      el.querySelectorAll<HTMLElement>('[data-un-class-air]').forEach((p) => { p.hidden = !air; });
    });
    $$('[data-un-mode-note]').forEach((el) => { el.hidden = el.dataset.unModeNote !== shipMode?.value; });

    const metal = chemistry === 'metal';
    const energy = $('[data-un-energy]');
    const lithium = $('[data-un-lithium]');
    if (energy) energy.hidden = metal;
    if (lithium) lithium.hidden = !metal;
    const direct = method?.value === 'energy';
    const capacity = $('[data-un-capacity]');
    const whWrap = $('[data-un-wh-wrap]');
    if (capacity) capacity.hidden = direct;
    if (whWrap) whWrap.hidden = !direct;

    const fields = metal ? [grams] : direct ? [wh] : [voltage, mah];
    const filled = fields.filter((f) => f && (f.value !== '' || f.validity.badInput));
    let state = 'initial';
    sizeText = '';
    sizeValid = false;
    if (filled.length) {
      const values = fields.map((f) => f && f.value !== '' && f.validity.valid ? Number(f.value) : NaN);
      if (values.some((v) => !Number.isFinite(v) || v <= 0)) {
        // Wait until both capacity fields have a value unless the entered value is invalid.
        const invalid = fields.some((f) => f && (f.validity.badInput || (f.value !== '' && (!f.validity.valid || Number(f.value) <= 0))));
        state = invalid ? 'invalid' : 'initial';
      } else {
        const value = metal ? values[0] : direct ? values[0] : values[0] * values[1] / 1000;
        const cell = (metal ? metalUnit?.value : unit?.value) === 'cell';
        const limit = metal ? (cell ? 1 : 2) : (cell ? 20 : 100);
        state = value <= limit ? 'small' : 'large';
        const formatted = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 }).format(value);
        sizeText = metal ? `${formatted} g lithium` : `${formatted} Wh`;
        sizeValid = true;
      }
    }
    $$('[data-un-size-note]').forEach((el) => { el.hidden = el.dataset.unSizeNote !== state; });
    const output = $('[data-un-energy-value]');
    if (output) { output.hidden = !sizeValid; set(output, sizeText); }
    const limit = $('[data-un-limit]');
    if (limit) {
      if (!limit.dataset.energy) limit.dataset.energy = text(limit);
      const next = metal ? 'Usual limits: 1 g of lithium for cells; 2 g for complete batteries.' : limit.dataset.energy!;
      set(limit, next);
    }
  }

  function renderSummary() {
    const count = summaryItems.filter((i) => i.checked).length;
    set($('[data-un-summary-count]'), `${count} / ${summaryItems.length}`);
    const progress = $<HTMLProgressElement>('[data-un-summary-progress]');
    if (progress) progress.value = count;
    const change = changeInputs.find((i) => i.checked)?.value;
    $$('[data-un-change-result]').forEach((el) => { el.hidden = el.dataset.unChangeResult !== change; });
  }

  function render() {
    renderTests();
    renderShipping();
    renderSummary();
  }

  chemistryInputs.forEach((input) => input.addEventListener('change', () => {
    chemistry = input.value as UnChemistry;
    touched.tests = true;
    render();
    publish();
  }));
  [level, rechargeable].forEach((el) => el?.addEventListener('change', () => {
    touched.tests = true;
    if (el === level) {
      const next = level?.value === 'cell' ? 'cell' : 'battery';
      if (unit) unit.value = next;
      if (metalUnit) metalUnit.value = next;
    }
    render();
    publish();
  }));
  $$('[data-un-test]').forEach((b) => b.addEventListener('click', () => {
    activeTest = Number(b.dataset.unTest);
    renderTests();
  }));

  const shippingControls = [shipChemistry, shipType, shipMode, unit, metalUnit, method, voltage, mah, wh, grams];
  shippingControls.forEach((el) => {
    if (!el) return;
    const update = () => {
      if (el === shipChemistry) chemistry = shipChemistry.value as UnChemistry;
      touched.shipping = true;
      render();
      publish();
    };
    el.addEventListener('change', update);
    if (el instanceof HTMLInputElement) el.addEventListener('input', update);
  });

  [...summaryItems, ...changeInputs].forEach((el) => el.addEventListener('change', () => {
    touched.summary = true;
    renderSummary();
    publish();
  }));

  $$('[data-un-quote]').forEach((b) => b.addEventListener('click', () => {
    const kind = b.dataset.unQuote as keyof typeof touched;
    if (kind in touched) touched[kind] = true;
    publish(true);
  }));

  $('[data-un-download]')?.addEventListener('click', () => {
    const tests = applicable();
    const lines = [
      'Instacertify — UN 38.3 battery test plan', '',
      `Battery chemistry: ${chemistryName()}`,
      `Item: ${selectedText(level)}`, '',
      ...tests.flatMap((n) => [testTitle(n), text($(`[data-un-detail="${n}"] > p`)), '']),
      'Initial guidance only. The partner laboratory will confirm the tests and sample quantities.',
    ];
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'instacertify-un38-3-test-plan.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  document.addEventListener('un38-search-open', (event) => {
    const n = Number((event as CustomEvent<number>).detail);
    if (n >= 1 && n <= 8) {
      activeTest = n;
      renderTests();
    }
  });

  render();
}

init();
document.addEventListener('astro:page-load', init);
