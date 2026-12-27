type Saved = Map<string, { value: string; priority: string }>;
const saved = new Map<HTMLElement, Saved>();

function set(el: HTMLElement, property: string, value: string) {
  let props = saved.get(el);
  if (!props) {
    props = new Map();
    saved.set(el, props);
  }
  if (!props.has(property)) {
    props.set(property, { value: el.style.getPropertyValue(property), priority: el.style.getPropertyPriority(property) });
  }
  el.style.setProperty(property, value, 'important');
}

export function resetVisibilityAlignment() {
  for (const [el, props] of saved) {
    for (const [property, original] of props) {
      if (original.value) el.style.setProperty(property, original.value, original.priority);
      else el.style.removeProperty(property);
    }
  }
  saved.clear();
}

const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
const lcm = (a: number, b: number) => a * b / gcd(a, b);

function visible(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.matches('script,style,template,source,br')) return false;
  const s = getComputedStyle(el);
  return s.display !== 'none' && s.position !== 'absolute' && s.position !== 'fixed';
}

function tracks(template: string): number[] {
  if (!template || template === 'none') return [];
  // Computed grid tracks are resolved pixel values.
  return template.trim().split(/\s+(?![^(]*\))/).map((v) => parseFloat(v)).filter((v) => Number.isFinite(v));
}

/** Realign every grid or flex container affected by an administrator hiding an element. */
export function alignHiddenLandingElements(main: HTMLElement) {
  const containers = [...main.querySelectorAll<HTMLElement>('[data-visibility-changed]')];

  // Read all original layouts before changing them.
  type Plan = () => void;
  const plans: Plan[] = [];

  for (const container of containers) {
    if (container === main || container.closest('[data-landing-hidden]')) continue;
    const cs = getComputedStyle(container);
    const display = cs.display;
    const items = [...container.children].filter(visible).filter((el) => el.tagName !== 'LEGEND');
    if (!items.length) continue;

    if (display === 'grid' || display === 'inline-grid') {
      const columns = tracks(cs.gridTemplateColumns);
      const cols = columns.length;
      if (cols < 2) {
        // A single column still needs to clear explicit positions left by a removed neighbour.
        if (items.length === 1) {
          const only = items[0];
          plans.push(() => {
            set(container, 'grid-template-columns', 'minmax(0, 1fr)');
            set(only, 'grid-column', '1 / -1');
            set(only, 'grid-row', 'auto');
          });
        }
        continue;
      }

      if (items.length === 1) {
        const only = items[0];
        plans.push(() => {
          set(container, 'grid-template-columns', 'minmax(0, 1fr)');
          set(container, 'grid-template-rows', 'auto');
          set(container, 'grid-template-areas', 'none');
          set(only, 'grid-column', '1 / -1');
          set(only, 'grid-row', 'auto');
          set(only, 'width', '100%');
          set(only, 'max-width', '100%');
          set(only, 'justify-self', 'stretch');
        });
        continue;
      }

      const styles = items.map((el) => getComputedStyle(el));
      const fullWidth = styles.map((s) => s.gridColumnStart === '1' && s.gridColumnEnd === '-1');
      const flowing = items.filter((_, i) => !fullWidth[i]);
      if (!flowing.length) continue;

      // Keep full-width headings on their own rows, and distribute the other items evenly.
      const count = flowing.length;
      const targetCols = Math.min(cols, count);
      const remainder = count % targetCols;
      const total = remainder ? lcm(targetCols, remainder) : targetCols;

      plans.push(() => {
        set(container, 'grid-template-areas', 'none');
        set(container, 'grid-auto-flow', 'row');
        set(container, 'grid-template-rows', 'none');
        set(container, 'grid-template-columns', `repeat(${total}, minmax(0, 1fr))`);
        let index = 0;
        items.forEach((el, i) => {
          set(el, 'grid-row', 'auto');
          set(el, 'min-width', '0');
          if (fullWidth[i]) {
            set(el, 'grid-column', '1 / -1');
            return;
          }
          const last = remainder > 0 && index >= count - remainder;
          const span = last ? total / remainder : total / targetCols;
          set(el, 'grid-column', `span ${span} / span ${span}`);
          index++;
        });
      });
    } else if (display === 'flex' || display === 'inline-flex') {
      if (!cs.flexDirection.startsWith('row')) continue;
      const widths = items.map((el) => el.getBoundingClientRect().width);
      const containerWidth = container.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      const gap = parseFloat(cs.columnGap || '0') || 0;
      const used = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);

      // Expand cards and other large flex items; leave compact buttons and logos in their natural flow.
      const large = items.every((el, i) => widths[i] >= containerWidth * .28
        || el.matches('article, figure, section, aside, .ul-hero-copy, [class*="-copy"], [class*="-form"]'));
      if (large && containerWidth > 0) {
        plans.push(() => {
          for (const el of items) {
            set(el, 'flex', '1 1 0');
            set(el, 'min-width', '0');
            set(el, 'max-width', '100%');
          }
        });
      } else if (cs.justifyContent === 'space-between' && items.length === 1) {
        plans.push(() => set(container, 'justify-content', 'flex-start'));
      } else if (used < containerWidth && cs.justifyContent === 'space-between') {
        plans.push(() => set(container, 'justify-content', 'space-between'));
      }
    }
  }

  for (const plan of plans) plan();
}
