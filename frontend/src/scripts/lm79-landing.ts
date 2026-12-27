function initLighting() {
  if (document.querySelector('[data-landing-informative]')) return;
  if (document.querySelector('[data-lm-section]') && !document.getElementById('service-explorer')) {
    document.querySelectorAll<HTMLElement>('[data-lm-section] [data-ip-open]').forEach((button) => { button.hidden = true; });
  }
  const root = document.querySelector<HTMLElement>('#service-explorer[data-lm-section]');
  if (!root || root.dataset.lmReady) return;
  root.dataset.lmReady = 'true';

  const scene = root.querySelector<SVGElement>('[data-lm-scene]');
  const simulator = root.querySelector<HTMLElement>('[data-lm-simulator]');
  const visualLabel = root.querySelector<HTMLElement>('[data-lm-visual-label]');
  const beam = root.querySelector<SVGPathElement>('[data-lm-beam]');
  const floor = root.querySelector<SVGEllipseElement>('[data-lm-floor]');
  const range = root.querySelector<HTMLInputElement>('[data-lm-beam-width]');
  const output = root.querySelector<HTMLOutputElement>('[data-lm-beam-output]');
  const colours: Record<string, string> = { warm: '#ffd18a', neutral: '#fff4d6', cool: '#d9efff' };

  const updateBeam = () => {
    const angle = Number(range?.value || 60);
    const half = 35 + (angle - 20) / 100 * 165;
    beam?.setAttribute('d', `M204 83 L${240 - half} 270 Q240 302 ${240 + half} 270 L276 83Z`);
    floor?.setAttribute('rx', String(half));
    if (output) output.textContent = `${angle}°`;
  };
  range?.addEventListener('input', updateBeam);
  root.querySelectorAll<HTMLButtonElement>('[data-lm-colour]').forEach((button) => {
    button.addEventListener('click', () => {
      scene?.style.setProperty('--lm-light', colours[button.dataset.lmColour || 'neutral']);
      root.querySelectorAll('[data-lm-colour]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    });
  });

  const updateMode = () => {
    const mode = scene?.dataset.mode || 'light';
    if (simulator) simulator.hidden = mode !== 'light';
    const panel = [...root.querySelectorAll<HTMLElement>('[data-ip-panel]')].find((p) => !p.hidden);
    if (visualLabel) visualLabel.textContent = panel?.querySelector('.ip-code')?.textContent || '';
  };
  if (scene) new MutationObserver(updateMode).observe(scene, { attributes: true, attributeFilter: ['data-mode'] });
  // Different measurements can share the same illustration.
  root.addEventListener('click', () => queueMicrotask(updateMode));
  document.addEventListener('ip-search-open', () => queueMicrotask(updateMode));
  document.querySelectorAll('[data-ip-open]').forEach((b) => b.addEventListener('click', () => queueMicrotask(updateMode)));

  const lumens = root.querySelector<HTMLInputElement>('[data-lm-lumens]');
  const watts = root.querySelector<HTMLInputElement>('[data-lm-watts]');
  const result = root.querySelector<HTMLElement>('[data-lm-efficacy]');
  const add = root.querySelector<HTMLButtonElement>('[data-lm-calc-add]');
  const status = root.querySelector<HTMLElement>('[data-lm-calc-status]');
  const format = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

  function calculate() {
    const l = Number(lumens?.value);
    const w = Number(watts?.value);
    const valid = !!lumens?.value.trim() && !!watts?.value.trim()
      && Number.isFinite(l) && Number.isFinite(w) && l >= 0 && w > 0
      && l <= 10000000 && w <= 1000000;
    const efficacy = valid ? `${format(l / w)} lm/W` : '';
    if (result) result.textContent = valid ? efficacy : '—';
    if (add) add.disabled = !valid;
    if (status) status.textContent = valid ? '' : 'Enter a light output of zero or more and a power greater than zero, within the allowed range.';
    return valid ? { l, w, efficacy } : null;
  }
  lumens?.addEventListener('input', calculate);
  watts?.addEventListener('input', calculate);
  add?.addEventListener('click', () => {
    const values = calculate();
    if (!values) return;
    let failed = false;
    const onFail = () => { failed = true; };
    document.addEventListener('lm-specification-failed', onFail, { once: true });
    document.dispatchEvent(new CustomEvent('lm-add-specification', {
      cancelable: true,
      detail: { value: `Declared specifications: ${format(values.l)} lm, ${format(values.w)} W, ${values.efficacy}` },
    }));
    document.removeEventListener('lm-specification-failed', onFail);
    if (status) status.textContent = failed ? 'Your test plan is full. Remove a test and try again.' : 'Specifications added to your test plan.';
  });
  updateBeam();
  updateMode();
}

initLighting();
document.addEventListener('astro:page-load', initLighting);
