type RGBA = [number, number, number, number];
type Background = { colors: RGBA[]; unknown: boolean };

function start() {
  const body = document.body;
  if (!body.classList.contains('ad-landing-enhanced')) return;
  const main = document.getElementById('main');
  if (!main || body.dataset.landingContrastReady) return;
  body.dataset.landingContrastReady = 'true';

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const parsed = new Map<string, RGBA>();

  function parse(value: string): RGBA {
    const cached = parsed.get(value);
    if (cached) return cached;
    let result: RGBA = [0, 0, 0, 0];
    const match = value.match(/^rgba?\(([^)]+)\)$/);
    if (match) {
      const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      result = [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
    } else if (value) {
      ctx!.clearRect(0, 0, 1, 1);
      ctx!.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx!.fillStyle = value;
      ctx!.fillRect(0, 0, 1, 1);
      const d = ctx!.getImageData(0, 0, 1, 1).data;
      result = [d[0], d[1], d[2], d[3] / 255];
    }
    parsed.set(value, result);
    return result;
  }

  function over(front: RGBA, back: RGBA): RGBA {
    const alpha = front[3] + back[3] * (1 - front[3]);
    if (!alpha) return [0, 0, 0, 0];
    return [
      (front[0] * front[3] + back[0] * back[3] * (1 - front[3])) / alpha,
      (front[1] * front[3] + back[1] * back[3] * (1 - front[3])) / alpha,
      (front[2] * front[3] + back[2] * back[3] * (1 - front[3])) / alpha,
      alpha,
    ];
  }

  function luminance(color: RGBA): number {
    const [r, g, b] = color.slice(0, 3).map((v) => {
      const c = v / 255;
      return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
    });
    return .2126 * r + .7152 * g + .0722 * b;
  }

  function contrast(a: RGBA, b: RGBA): number {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  }

  const forced = window.matchMedia('(forced-colors: active)');
  let frame = 0;
  let timer = 0;

  function update() {
    frame = 0;
    const previous = [...main!.querySelectorAll<HTMLElement>('[data-landing-contrast]')];
    previous.forEach((el) => el.removeAttribute('data-landing-contrast'));
    if (forced.matches) return;

    const cache = new Map<Element, Background>();
    function background(el: Element): Background {
      const cached = cache.get(el);
      if (cached) return cached;
      const layers: RGBA[][] = [];
      let unknown = false;
      for (let p: Element | null = el; p; p = p.parentElement) {
        const style = getComputedStyle(p);
        const base = parse(style.backgroundColor);
        let image = style.backgroundImage;
        if (image && image !== 'none') {
          if (image.includes('url(')) {
            unknown = true;
            break;
          }
          if (image.startsWith('repeating-linear-gradient')) {
            image = image.split(/, (?=linear-gradient|radial-gradient)/).slice(1).join(', ');
          }
          const stops = (image.match(/(?:rgba?|color|oklch|oklab|lab|lch)\([^)]*\)/g) ?? []).map(parse);
          if (stops.length) {
            const combined = stops.map((stop) => over(stop, base));
            layers.push(combined);
            if (combined.every((c) => c[3] >= .98)) break;
          }
        }
        if (base[3] > 0) {
          layers.push([base]);
          if (base[3] >= .98) break;
        }
      }
      let colors: RGBA[] = [[255, 255, 255, 1]];
      for (const layer of layers.reverse()) {
        const next: RGBA[] = [];
        for (const back of colors) for (const front of layer) next.push(over(front, back));
        colors = next.slice(0, 16);
      }
      const result = { colors, unknown };
      cache.set(el, result);
      return result;
    }

    const changes: [HTMLElement, string][] = [];
    for (const el of main!.querySelectorAll<HTMLElement>('*')) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.closest('script, style, noscript, svg, .ec-waves, [data-landing-hidden]')) continue;
      const field = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
      if (el instanceof HTMLInputElement && ['hidden', 'checkbox', 'radio', 'range', 'file', 'color'].includes(el.type)) continue;
      const hasText = field || [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim());
      if (!hasText) continue;

      const style = getComputedStyle(el);
      const fg = parse(style.color);
      if (fg[3] === 0 || style.webkitTextFillColor === 'rgba(0, 0, 0, 0)') continue;
      const bg = background(el);
      if (bg.unknown) continue;

      const ratio = Math.min(...bg.colors.map((c) => contrast(over(fg, c), c)));
      const light = bg.colors.every((c) => luminance(c) > .4);
      const dark = bg.colors.every((c) => luminance(c) < .22);
      const [r, g, b] = fg;
      const neutral = Math.max(r, g, b) - Math.min(r, g, b) < 48;
      const muted = light && neutral && fg[3] > .9 && luminance(fg) > .035 && luminance(fg) < .3;

      if (muted) {
        changes.push([el, 'dark']);
      } else if (ratio < 4.5) {
        if (dark) changes.push([el, 'light']);
        else if (light) changes.push([el, neutral ? 'dark' : 'blue']);
        else {
          const white: RGBA = [255, 255, 255, 1];
          const black: RGBA = [36, 54, 64, 1];
          const w = Math.min(...bg.colors.map((c) => contrast(white, c)));
          const d = Math.min(...bg.colors.map((c) => contrast(black, c)));
          changes.push([el, w > d ? 'light' : 'dark']);
        }
      }
    }
    changes.forEach(([el, value]) => el.setAttribute('data-landing-contrast', value));
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }
  function settle() {
    schedule();
    window.clearTimeout(timer);
    timer = window.setTimeout(schedule, 300);
  }

  update();
  const observer = new MutationObserver((records) => {
    if (records.some((r) => r.type !== 'attributes' || r.attributeName !== 'data-landing-contrast')) schedule();
  });
  observer.observe(main, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class', 'hidden', 'open', 'style', 'aria-selected', 'aria-pressed', 'aria-current', 'aria-expanded', 'aria-invalid', 'disabled', 'data-applicable', 'data-success'],
  });
  for (const event of ['change', 'click', 'toggle', 'pointerover', 'pointerout', 'focusin', 'focusout']) {
    main.addEventListener(event, (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (event.type.startsWith('pointer') || event.type.startsWith('focus')) {
        const control = target.closest('a, button, label, summary, article, [role="tab"], [role="button"]');
        if (!control) return;
        const related = (event as MouseEvent | FocusEvent).relatedTarget;
        if (related instanceof Node && control.contains(related)) return;
      }
      settle();
    }, true);
  }
  window.addEventListener('resize', settle);
  forced.addEventListener('change', schedule);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
document.addEventListener('astro:page-load', start);
