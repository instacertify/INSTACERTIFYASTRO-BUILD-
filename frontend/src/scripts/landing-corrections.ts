import { correctCopy, normalizeCopy, type Correction } from '../lib/landingCorrections';

const source = document.getElementById('landing-corrections');
const main = document.getElementById('main');

if (source && main) {
  const rules = JSON.parse(source.textContent || '[]') as Correction[];
  const changed = new WeakMap<Node, string>();
  const skip = 'script,style,svg,textarea,noscript,code,pre';

  const scopeOf = (el: Element | null): string | undefined => {
    let current = el;
    while (current && current !== main) {
      if (current.parentElement === main) {
        if (current.id) return current.id;
        if (current.classList.contains('ul-library')) return 'knowledge-library';
        if (current.classList.contains('ul-finder')) return 'bis-fees';
        if (/(?:^|\s)[\w-]*hero(?:\s|$)/.test(current.className)) return 'landing-hero';
        if (current.className.includes('declaration')) return 'landing-declaration';
      }
      current = current.parentElement;
    }
    return undefined;
  };

  const apply = (root: Node) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    if (root.nodeType === Node.TEXT_NODE) nodes.push(root as Text);
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      const parent = node.parentElement;
      if (!parent || parent.closest(skip)) continue;
      const value = node.nodeValue ?? '';
      if (changed.get(node) === value || !normalizeCopy(value)) continue;
      const option = parent.closest('option');
      if (option && !option.hasAttribute('value')) option.setAttribute('value', option.value);
      const next = correctCopy(value, rules, scopeOf(parent));
      if (next !== value) {
        node.nodeValue = next;
        changed.set(node, next);
      }
    }
    const elements: Element[] = [];
    if (root instanceof Element) elements.push(root, ...root.querySelectorAll('[placeholder],[aria-label],[alt],[title]'));
    for (const el of elements) {
      if (el.closest(skip) && !(el instanceof HTMLTextAreaElement)) continue;
      for (const attr of ['placeholder', 'aria-label', 'alt', 'title']) {
        const value = el.getAttribute(attr);
        if (value) {
          const next = correctCopy(value, rules, scopeOf(el));
          if (next !== value) el.setAttribute(attr, next);
        }
      }
    }
  };

  // Initial HTML is already corrected during rendering. Only process later changes,
  // so a replacement that matches another rule is not applied twice.
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        if (changed.get(mutation.target) !== mutation.target.nodeValue) apply(mutation.target);
      } else {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE) apply(node);
        });
      }
    }
  });
  observer.observe(main, { childList: true, subtree: true, characterData: true });
}
