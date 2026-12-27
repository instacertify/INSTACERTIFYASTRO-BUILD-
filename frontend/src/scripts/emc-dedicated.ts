import type { EmcProduct, EmcTest, emcMarkets } from '../lib/emcLanding';
  import { openLandingDisclosures } from '../scripts/landing-disclosures';

  const dataEl = document.getElementById('ec-data');
  if (dataEl) {
    const data = JSON.parse(dataEl.textContent || '{}') as {
      products: EmcProduct[];
      tests: EmcTest[];
      markets: typeof emcMarkets;
    };
    const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
    const product = $<HTMLSelectElement>('[data-guide-product]');
    const power = $<HTMLSelectElement>('[data-guide-power]');
    const market = $<HTMLSelectElement>('[data-guide-market]');
    const purpose = $<HTMLSelectElement>('[data-guide-purpose]');
    const wireless = $<HTMLInputElement>('[data-guide-wireless]');
    const model = $<HTMLInputElement>('[data-guide-model]');
    const directorySearch = $<HTMLInputElement>('[data-directory-search]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    type PlanTest = { id: string; title: string; standard: string; description: string };
    let plan: PlanTest[] = [];
    let selected = new Set<string>();
    let extras = new Set<string>();
    let purposeTouched = false;

    const forms = [...document.querySelectorAll<HTMLFormElement>('.emc-landing form[data-lead-form="landing-quote"], .emc-landing form[data-lead-form="emc-finder-enquiry"]')];
    const formState = forms.map((form) => {
      let message = form.querySelector<HTMLInputElement>('input[name="message"]');
      if (!message) {
        message = document.createElement('input');
        message.type = 'hidden';
        message.name = 'message';
        form.appendChild(message);
      }
      const field = form.querySelector<HTMLInputElement>('input[name="product"]')!;
      const note = document.createElement('p');
      note.className = 'ec-form-note';
      note.hidden = true;
      note.id = `${form.dataset.leadForm}-selection-note`;
      field.insertAdjacentElement('afterend', note);
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' '));
      return { form, field, message, note, last: '' };
    });

    const scrollTo = (id: string, focus?: string) => {
      const target = document.getElementById(id);
      openLandingDisclosures(target);
      target?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
      if (focus) target?.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    };

    const normalize = (value: string) => value.toLowerCase()
      .replace(/fliker/g, 'flicker')
      .replace(/wi-fi/g, 'wifi')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    const compact = (value: string) => normalize(value).replace(/ /g, '');

    function matches(text: string, query: string) {
      const q = normalize(query);
      if (!q) return true;
      const normalized = normalize(text);
      const words = normalized.split(' ');
      const ignored = new Set(['emi', 'emc', 'test', 'tests', 'testing', 'for', 'and', 'the', 'of', 'in', 'india']);
      const terms = q.split(' ').filter((t) => !ignored.has(t));
      if (!terms.length) return true;
      const all = terms.every((term) => {
        if (/^\d+$/.test(term)) return words.includes(term);
        if (term.length <= 3) return words.some((w) => w === term || w === `${term}s`);
        const singular = term.endsWith('s') ? term.slice(0, -1) : term;
        return words.some((w) => w.startsWith(term) || w.startsWith(singular));
      });
      if (all) return true;
      if (/\d/.test(q) && compact(q).length >= 4) {
        const candidates = text.match(/(?:IEC|EN|CISPR|ISO|IS|ETSI|MIL-STD|IEEE|AIS|RTCA)[\s-]*(?:EN\s*)?[\d][\d.-]*(?:-\d+)*/gi) || [];
        return candidates.some((candidate) => compact(candidate) === compact(q));
      }
      return false;
    }

    function syncForms() {
      const p = data.products.find((item) => item.id === product.value);
      const chosen = plan.filter((t) => selected.has(t.id));
      const hasPlan = !!(p || chosen.length || model.value.trim() || purposeTouched);
      const name = model.value.trim() || p?.short || '';
      const lines = [
        'EMI/EMC testing enquiry',
        p && `Product category: ${p.label}`,
        model.value.trim() && `Product name or model: ${model.value.trim()}`,
        p && !p.specialist && `Power supply: ${power.selectedOptions[0].text}`,
        `Target market: ${data.markets[market.value].label}`,
        `Purpose: ${purpose.value}`,
        (wireless.checked || p?.id === 'telecom') && 'Wireless connectivity: Yes',
        p && `Standards to review: ${p.standards.join(', ')}`,
        chosen.length && `Tests: ${chosen.map((t) => t.title).join('; ')}`,
      ].filter(Boolean);
      const message = hasPlan ? lines.join('\n').slice(0, 3000) : '';
      let value = '';
      if (hasPlan) {
        value = name ? `${name} — EMI/EMC testing` : `EMI/EMC testing — ${chosen.length ? chosen.map((t) => t.title).join(', ') : purpose.value}`;
        if (name && chosen.length && chosen.length <= 2) value = `${name} — ${chosen.map((t) => t.title).join(', ')}`;
        value = value.slice(0, 190);
      }
      formState.forEach((state) => {
        if (!state.field.value || state.field.value === state.last) {
          state.field.value = value;
          state.last = value;
        }
        state.message.value = message;
        state.note.hidden = !hasPlan;
        state.note.textContent = hasPlan
          ? `Your enquiry includes ${chosen.length ? `${chosen.length} selected ${chosen.length === 1 ? 'test' : 'tests'}` : 'your testing requirements'} for ${data.markets[market.value].label}.`
          : '';
      });
      const summary = $('[data-enquiry-summary]');
      summary.hidden = !hasPlan;
      summary.replaceChildren();
      if (hasPlan) {
        const title = document.createElement('strong');
        title.textContent = name || 'Your testing enquiry';
        const detail = document.createElement('p');
        detail.textContent = [
          data.markets[market.value].label,
          purpose.value,
          chosen.length ? `${chosen.length} selected ${chosen.length === 1 ? 'test' : 'tests'}` : '',
        ].filter(Boolean).join(' · ');
        summary.append(title, detail);
      }
      document.querySelectorAll<HTMLButtonElement>('[data-add-test]').forEach((button) => {
        const added = selected.has(button.dataset.addTest!);
        button.firstChild!.textContent = added ? 'Added to enquiry ' : 'Add to my enquiry ';
        button.setAttribute('aria-pressed', String(added));
      });
    }

    function renderPlan() {
      const p = data.products.find((item) => item.id === product.value);
      const active = !!(p || plan.length);
      $('[data-plan-initial]').hidden = active;
      $('[data-plan-content]').hidden = !active;
      $('[data-guide-reset]').hidden = !active;
      $('[data-plan-title]').textContent = p ? p.label : plan.length ? 'Your selected tests' : 'Tell us what you make';
      $('[data-plan-standards]').replaceChildren(...(p?.standards ?? []).map((s) => {
        const li = document.createElement('li');
        li.textContent = s;
        return li;
      }));
      $('[data-plan-standards]').hidden = !p;
      ($('[data-plan-standards]').previousElementSibling as HTMLElement).hidden = !p;
      $('[data-plan-note]').textContent = p?.note ?? 'Choose a product category to add the relevant standards to your enquiry.';
      $('[data-plan-tests]').replaceChildren(...plan.map((t) => {
        const li = document.createElement('li');
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = selected.has(t.id);
        input.addEventListener('change', () => {
          if (input.checked) selected.add(t.id);
          else selected.delete(t.id);
          updateCount();
          syncForms();
        });
        const span = document.createElement('span');
        const title = document.createElement('strong');
        title.textContent = t.title;
        const standard = document.createElement('small');
        standard.textContent = t.standard;
        span.append(title, standard);
        label.append(input, span);
        li.append(label);
        return li;
      }));
      let marketNote = data.markets[market.value].note;
      if (p && !p.specialist && power.value === 'battery') {
        marketNote += ' For battery-only products, additional tests depend on charging connections and external ports.';
      } else if (p && !p.specialist && power.value === 'unsure') {
        marketNote += ' We will confirm which power-related tests apply once your power supply is known.';
      }
      $('[data-plan-market]').textContent = marketNote;
      updateCount();
      syncForms();
    }

    function updateCount() {
      const count = plan.filter((t) => selected.has(t.id)).length;
      $('[data-plan-count]').textContent = `${count} of ${plan.length} selected`;
    }

    function buildPlan() {
      const p = data.products.find((item) => item.id === product.value);
      const previouslyUnchecked = new Set(plan.filter((t) => !selected.has(t.id)).map((t) => t.id));
      let ids: string[] = [];
      if (p && !p.specialist) {
        ids = ['re', 'ce', 'esd', 'rs', 'cs', 'eft', 'surge', 'magnetic'];
        if (power.value === 'ac' || power.value === 'unsure') ids.push('dips', 'harmonics', 'flicker');
        if (power.value === 'dc') ids.push('ripple');
        if (power.value === 'battery') ids = ['re', 'esd', 'rs'];
      }
      if ((wireless.checked || p?.id === 'telecom') && p?.id !== 'shielding') ids.push('wireless');
      ids.push(...extras);
      plan = p?.specialist
        ? p.specialist.map((t, i) => ({ ...t, id: `${p.id}-${i}` }))
        : [];
      [...new Set(ids)].forEach((id) => {
        const t = data.tests.find((test) => test.id === id);
        if (!t) return;
        const emissionStandards: Record<string, string> = {
          medical: 'IEC 60601-1-2',
          multimedia: 'CISPR 32',
          lighting: 'CISPR 15',
          household: 'CISPR 14-1',
          industrial: 'CISPR 11',
          telecom: 'ETSI EN 301 489-1',
          ev: 'IEC 61851-21-2',
          power: 'CISPR 11, CISPR 32 or IEC 62040-2',
          railway: 'EN 50121 series',
          control: 'IEC 62052-11, IEC 60255-26 or IEC 61326-1',
          generic: 'IEC 61000-6-3 or IEC 61000-6-4',
        };
        let standard = t.standard;
        if (p && (id === 're' || id === 'ce') && emissionStandards[p.id]) standard = emissionStandards[p.id];
        plan.push({ ...t, standard });
      });
      selected = new Set(plan.filter((t) => !previouslyUnchecked.has(t.id)).map((t) => t.id));
      renderPlan();
    }

    function chooseProduct(id: string) {
      product.value = id;
      plan = [];
      selected.clear();
      extras.clear();
      const specialized = !!data.products.find((p) => p.id === id)?.specialist;
      power.disabled = specialized;
      if (id === 'automotive') power.value = 'dc';
      else if (id && power.value === 'dc' && previousProduct === 'automotive') power.value = 'ac';
      previousProduct = id;
      buildPlan();
    }
    let previousProduct = '';

    product.addEventListener('change', () => chooseProduct(product.value));
    power.addEventListener('change', buildPlan);
    wireless.addEventListener('change', buildPlan);
    market.addEventListener('change', renderPlan);
    purpose.addEventListener('change', () => { purposeTouched = true; syncForms(); });
    model.addEventListener('input', syncForms);

    $('[data-guide-reset]').addEventListener('click', () => {
      product.value = '';
      power.value = 'ac';
      power.disabled = false;
      market.value = 'india';
      purpose.selectedIndex = 0;
      wireless.checked = false;
      model.value = '';
      plan = [];
      selected.clear();
      extras.clear();
      purposeTouched = false;
      previousProduct = '';
      renderPlan();
      product.focus({ preventScroll: true });
    });

    document.querySelectorAll<HTMLElement>('[data-pick-product]').forEach((el) => {
      el.addEventListener('click', (event) => {
        event.preventDefault();
        chooseProduct(el.dataset.pickProduct!);
        const title = $('[data-plan-title]');
        if (window.matchMedia('(max-width: 63.99rem)').matches) {
          $('.ec-plan').scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
        } else {
          scrollTo('emc-test-finder');
        }
        title.focus({ preventScroll: true });
      });
    });

    document.querySelectorAll<HTMLButtonElement>('[data-add-test]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.dataset.addTest!;
        if (selected.has(id)) {
          selected.delete(id);
          extras.delete(id);
          if (!product.value) plan = plan.filter((t) => t.id !== id);
        } else {
          extras.add(id);
          selected.add(id);
          if (!plan.some((t) => t.id === id)) {
            const t = data.tests.find((test) => test.id === id);
            if (t) plan.push(t);
          }
        }
        renderPlan();
        const test = data.tests.find((t) => t.id === id);
        if (test) $('[data-selection-status]').textContent = `${test.title} ${selected.has(id) ? 'added to' : 'removed from'} your enquiry.`;
      });
    });

    $('[data-plan-quote]').addEventListener('click', () => {
      syncForms();
      scrollTo('emc-enquiry', 'input[name="name"]');
    });

    document.querySelectorAll<HTMLAnchorElement>('[data-purpose-link]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        purpose.value = link.dataset.purposeLink!;
        purposeTouched = true;
        syncForms();
        scrollTo('emc-enquiry', 'input[name="name"]');
      });
    });

    let directoryExpanded = false;
    let testsExpanded = false;
    let testFilter = 'All';
    const directoryItems = [...document.querySelectorAll<HTMLDetailsElement>('[data-directory-product]')];
    const testItems = [...document.querySelectorAll<HTMLElement>('[data-directory-test]')];

    function renderDirectory(openMatches = false) {
      const query = directorySearch.value.trim();
      let productCount = 0;
      let testCount = 0;
      directoryItems.forEach((item) => {
        const match = matches(item.dataset.search || '', query);
        if (match) productCount++;
        item.hidden = !match || (!query && !directoryExpanded && productCount > 6);
        if (query && match && openMatches) item.open = true;
      });
      testItems.forEach((item) => {
        const match = matches(item.dataset.search || '', query) && (testFilter === 'All' || item.dataset.group === testFilter);
        if (match) testCount++;
        item.hidden = !match || (!query && !testsExpanded && testFilter === 'All' && testCount > 6);
      });
      const directoryMore = $<HTMLButtonElement>('[data-directory-more]');
      const testsMore = $<HTMLButtonElement>('[data-tests-more]');
      directoryMore.hidden = !!query;
      directoryMore.textContent = directoryExpanded ? 'Show fewer product categories' : `Show all ${directoryItems.length} product categories`;
      directoryMore.setAttribute('aria-expanded', String(directoryExpanded));
      testsMore.hidden = !!query || testFilter !== 'All';
      testsMore.textContent = testsExpanded ? 'Show fewer tests' : `Show all ${testItems.length} tests`;
      testsMore.setAttribute('aria-expanded', String(testsExpanded));
      $('[data-directory-clear]').hidden = !query;
      $('[data-directory-status]').textContent = query
        ? `${productCount} product ${productCount === 1 ? 'category' : 'categories'} and ${testCount} ${testCount === 1 ? 'test' : 'tests'} found for “${query}”`
        : '';
      $('[data-directory-empty]').hidden = !query || productCount + testCount > 0;
      $('.ec-directory').hidden = !!query && productCount === 0;
      $('#emc-tests').hidden = !!query && testCount === 0 && testFilter === 'All';
      document.querySelectorAll<HTMLButtonElement>('[data-test-filter]').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.testFilter === testFilter));
      });
    }

    function searchDirectory(query: string) {
      directorySearch.value = query;
      testFilter = 'All';
      directoryItems.forEach((item) => { item.open = false; });
      renderDirectory(true);
      const productCount = directoryItems.filter((item) => !item.hidden).length;
      const firstTest = testItems.some((item) => !item.hidden);
      scrollTo(productCount === 0 && firstTest ? 'emc-tests' : 'emc-standards');
    }

    $<HTMLFormElement>('[data-hero-search]').addEventListener('submit', (event) => {
      event.preventDefault();
      searchDirectory($<HTMLInputElement>('#ec-hero-search').value);
    });
    document.querySelectorAll<HTMLAnchorElement>('[data-search-term]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        searchDirectory(link.dataset.searchTerm!);
      });
    });
    directorySearch.addEventListener('input', () => renderDirectory(true));
    $('[data-directory-clear]').addEventListener('click', () => {
      directorySearch.value = '';
      directoryItems.forEach((item) => { item.open = false; });
      renderDirectory();
      directorySearch.focus();
    });
    $('[data-directory-more]').addEventListener('click', () => {
      directoryExpanded = !directoryExpanded;
      renderDirectory();
    });
    $('[data-tests-more]').addEventListener('click', () => {
      testsExpanded = !testsExpanded;
      renderDirectory();
    });
    document.querySelectorAll<HTMLButtonElement>('[data-test-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        testFilter = button.dataset.testFilter || 'All';
        renderDirectory();
      });
    });

    const logoSection = document.querySelector<HTMLElement>('[data-emc-logos]');
    const logoToggle = document.querySelector<HTMLButtonElement>('[data-logo-toggle]');
    logoToggle?.addEventListener('click', () => {
      const paused = logoToggle.getAttribute('aria-pressed') !== 'true';
      logoToggle.setAttribute('aria-pressed', String(paused));
      logoSection?.classList.toggle('ec-logos-paused', paused);
    });

    renderPlan();
    renderDirectory();
  }
