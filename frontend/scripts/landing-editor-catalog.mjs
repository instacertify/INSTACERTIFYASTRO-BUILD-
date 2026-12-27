/**
 * Refresh the backend landing page editor from the rendered website.
 * Usage: node scripts/landing-editor-catalog.mjs [http://127.0.0.1:4321 | --dist]
 */
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'ultrahtml';
import { catalogVisibility } from '../src/lib/landingVisibility.ts';
import { decodeHTML } from 'entities';
import { correctCopy, normalizeCopy } from '../src/lib/landingCorrections.ts';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.resolve(frontend, '../backend/resources/landing-editor');
const catalogFile = path.join(output, 'catalog.json');
const raw = fs.readFileSync(catalogFile, 'utf8');
const catalog = JSON.parse(raw);
const target = process.argv[2] || 'http://127.0.0.1:4321';

const editorSource = fs.readFileSync(path.join(frontend, 'src/lib/landingEditor.ts'), 'utf8');
const part = editorSource.slice(editorSource.indexOf('const esc ='), editorSource.indexOf('export async function editLandingHtml'));
const catalogLanding = new Function('parse', 'decodeHTML', 'normalizeCopy', 'correctCopy',
  stripTypeScriptTypes(part).replace(/^export /gm, '') + ';return catalogLanding;')(parse, decodeHTML, normalizeCopy, correctCopy);

const all = (n, test, out = []) => {
  if (!n) return out;
  if (n.type === 1 && test(n)) out.push(n);
  for (const c of n.children ?? []) all(c, test, out);
  return out;
};
const find = (n, test) => all(n, test)[0] ?? null;
const has = (n, c) => (n?.attributes?.class ?? '').split(/\s+/).includes(c);
const byClass = (n, c) => find(n, (x) => has(x, c));
const byId = (n, id) => find(n, (x) => x.attributes?.id === id);
const tag = (n, name) => find(n, (x) => x.name === name);
const elements = (n) => (n?.children ?? []).filter((c) => c.type === 1);
const text = (n) => {
  if (!n) return '';
  if (n.type === 2) return decodeHTML(n.value ?? '');
  if (['script', 'style', 'svg'].includes(n.name)) return '';
  if (n.name === 'br') return ' ';
  const inline = ['span', 'strong', 'em', 'b', 'i', 'small', 'a', 'sup', 'sub'].includes(n.name);
  const value = (n.children ?? []).map(text).join('');
  return inline ? value : ` ${value} `;
};
const t = (n) => normalizeCopy(text(n));
const restricted = (v) => /\bFMCS\b|foreign manufacturers? certification scheme/i.test(v);

function nextParagraph(h) {
  if (!h?.parent) return '';
  const siblings = elements(h.parent);
  const next = siblings[siblings.indexOf(h) + 1];
  return next?.name === 'p' ? t(next) : '';
}

function formContent(form) {
  if (!form) return {};
  const header = byClass(form, 'lf-header');
  const ps = elements(header).filter((n) => n.name === 'p');
  return {
    title: t(ps[0]),
    subtitle: t(ps[1]),
    button: t(find(form, (n) => n.name === 'button' && n.attributes.type === 'submit')),
  };
}

function currentContent(main) {
  const h1 = tag(main, 'h1');
  let hero = h1;
  while (hero && hero.name !== 'section') hero = hero.parent;
  if (!hero) return {};
  const prefix = (hero.attributes.class ?? '').match(/\b(ec|ms|lm|wp|ul)-hero\b/)?.[1] ?? 'ul';
  const copy = byClass(hero, `${prefix}-hero-copy`) ?? hero;
  const forms = all(main, (n) => n.name === 'form' && n.attributes['data-lead-form'] !== undefined);
  const top = formContent(find(hero, (n) => n.name === 'form' && n.attributes['data-lead-form'] !== undefined));
  const closing = byId(main, prefix === 'ec' ? 'emc-enquiry' : 'closing');
  const bottom = formContent(find(closing, (n) => n.name === 'form' && n.attributes['data-lead-form'] !== undefined));
  const pointList = byClass(copy, `${prefix}-benefits`) ?? byClass(copy, `${prefix}-hero-points`);
  const points = elements(pointList).filter((n) => n.name === 'li').map((li) => {
    const strong = tag(li, 'strong');
    const small = tag(li, 'small');
    return strong ? [t(strong), t(small)].filter(Boolean).join(': ') : t(li);
  }).filter(Boolean);
  const eyebrow = byClass(copy, `${prefix}-eyebrow`) ?? byClass(copy, 'ul-kicker');
  const search = find(hero, (n) => n.name === 'form' && n.attributes.role === 'search');
  const reply = byClass(copy, `${prefix}-reply`);
  const cta = byClass(copy, 'li-primary') ?? find(copy, (n) => n.name === 'a' && n.attributes.href === '#quote');
  const success = find(hero, (n) => n.attributes['data-form-success'] !== undefined);
  const successText = success ? all(success, (n) => n.name === 'p')[1] : null;

  const result = {
    hero: {
      headline: t(h1),
      subheadline: t(byClass(hero, `${prefix}-lead`)),
      points,
      reply_note: t(reply),
      cta: t(cta),
      form_title: top.title,
      form_subtitle: top.subtitle,
      form_button: top.button,
      form_success: t(successText),
    },
    experience: {
      hero_eyebrow: t(eyebrow),
      search_label: t(tag(search, 'label')),
      search_placeholder: decodeHTML(tag(search, 'input')?.attributes.placeholder ?? ''),
      search_button: t(tag(search, 'button')),
      whatsapp: t(find(hero, (n) => n.name === 'a' && (has(n, `${prefix}-whatsapp`) || (has(n, 'li-link') && (n.attributes.href ?? '').startsWith('https://wa.me/'))))),
      closing: { form_title: bottom.title, form_subtitle: bottom.subtitle, form_button: bottom.button },
    },
  };

  const quick = byClass(hero, 'ec-quick') ?? byClass(hero, 'ul-quick');
  if (quick) {
    const popular = all(quick, (n) => n.name === 'a' || n.name === 'button').map(t).filter(Boolean);
    if (popular.length) result.experience.popular = popular;
  }

  const process = byId(main, 'how-it-works');
  if (process) {
    const steps = prefix === 'wp'
      ? all(process, (n) => has(n, 'wp-process-panel') || (n.name === 'article' && has(n, 'li-card'))).map((p) => ({
          title: t(tag(p, 'h3')),
          text: t(elements(elements(p)[0]).find((n) => n.name === 'p' && !has(n, 'wp-reference'))
            ?? all(p, (n) => n.name === 'p' && !has(n, 'wp-reference'))[0]),
        }))
      : all(byClass(process, `${prefix}-steps`) ?? process, (n) => n.name === 'li')
          .filter((li) => tag(li, 'h3'))
          .map((li) => ({ title: t(tag(li, 'h3')), text: t(tag(li, 'p')) }));
    result.steps = { heading: t(tag(process, 'h2')), items: steps };
  }

  const documents = byId(main, 'documents');
  if (documents) {
    let groups = [];
    if (prefix === 'ec') {
      const list = elements(byClass(documents, 'ec-prepare')).find((n) => n.name === 'ul');
      groups = [{ title: 'Information to prepare', items: elements(list).map((li) => t(tag(li, 'strong')) || t(li)) }];
    } else if (prefix === 'wp') {
      const fieldset = byClass(documents, 'wp-documents');
      groups = [{
        title: t(tag(fieldset, 'legend')),
        items: all(fieldset, (n) => n.name === 'label' && n.attributes['data-wp-doc-extra'] === undefined)
          .map((l) => t(tag(l, 'strong')) || t(l)),
      }];
    } else if (prefix === 'ms' || prefix === 'lm') {
      groups = all(byClass(documents, `${prefix}-checklists`), (n) => n.name === 'fieldset').map((f) => ({
        title: t(tag(f, 'legend')),
        items: all(f, (n) => n.name === 'label').map(t),
      }));
    }
    if (has(documents, 'li-documents')) {
      const docText = (l) => t(tag(l, 'strong')) || t(l);
      if (prefix === 'wp') {
        const group = byClass(documents, 'wp-documents');
        groups = [{
          title: t(byClass(group, 'li-doc-title') ?? tag(group, 'legend')),
          items: all(group, (n) => has(n, 'li-doc') && n.attributes['data-wp-doc-extra'] === undefined).map(docText),
        }];
      } else if (prefix === 'ms' || prefix === 'lm') {
        groups = all(documents, (n) => has(n, 'li-doc-group')).map((f) => ({
          title: t(byClass(f, 'li-doc-title') ?? tag(f, 'legend')),
          items: all(f, (n) => has(n, 'li-doc')).map(t),
        }));
      }
    }
    const h2 = tag(documents, 'h2');
    result.checklist = { heading: t(h2), intro: nextParagraph(h2), ...(groups.length ? { groups } : {}) };
  }

  const faq = byId(main, 'faq');
  if (faq) {
    const list = byClass(faq, `${prefix}-faqs`) ?? faq;
    result.faqs = {
      heading: t(tag(faq, 'h2')),
      items: all(list, (n) => n.name === 'details').flatMap((d) => {
        const summary = tag(d, 'summary');
        if (!summary) return [];
        const answer = normalizeCopy((d.children ?? []).filter((c) => c !== summary).map(text).join(' '));
        return answer ? [{ question: t(summary), answer }] : [];
      }),
    };
  }
  for (const [id, key] of [['reviews', 'reviews'], ['offices', 'offices'], ['work', 'work']]) {
    const section = byId(main, id);
    if (section && tag(section, 'h2')) result[key] = { heading: t(tag(section, 'h2')) };
  }
  const showcase = byId(main, 'image-showcase');
  if (showcase) {
    result.showcase = {
      heading: t(tag(showcase, 'h2')),
      intro: t(byClass(showcase, 'lv-intro') ?? byClass(showcase, 'showcase-intro')),
      points: all(byClass(showcase, 'lv-points'), (n) => n.name === 'li').map((li) => ({
        title: t(tag(li, 'strong')),
        text: t(tag(li, 'p')),
      })),
    };
  }
  if (closing) {
    const h2 = tag(closing, 'h2');
    result.closing = { heading: t(h2), text: nextParagraph(h2) };
  }
  if (!forms.length) delete result.hero.form_title;

  const clean = (v) => {
    if (Array.isArray(v)) return v.map(clean).filter((x) => x !== undefined);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]).filter(([, x]) => x !== undefined));
    }
    if (typeof v === 'string') return v.trim() && !restricted(v) ? v.trim() : undefined;
    return v;
  };
  return clean(result);
}

async function load(p) {
  if (target === '--dist') {
    const dist = path.join(frontend, 'dist');
    for (const candidate of [path.join(dist, p + '.html'), path.join(dist, p, 'index.html'), path.join(dist, 'client', p + '.html'), path.join(dist, 'client', p, 'index.html')]) {
      if (fs.existsSync(candidate)) return fs.readFileSync(candidate, 'utf8');
    }
    throw new Error(`No built page for /${p}`);
  }
  const response = await fetch(`${target.replace(/\/$/, '')}/${p}`);
  if (!response.ok) throw new Error(`/${p} returned ${response.status}`);
  return response.text();
}

const api = process.env.API_URL;
const paths = new Set(Object.keys(catalog));
if (api) {
  const response = await fetch(`${api.replace(/\/$/, '')}/api/v1/landing-pages`);
  if (!response.ok) throw new Error(`Landing page list returned ${response.status}`);
  const data = await response.json();
  for (const p of Array.isArray(data) ? data : data.data ?? []) if (p.path) paths.add(p.path);
}

// Keep messages that only appear after a visitor interacts with the page.
const sourceFiles = [];
const collect = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(file);
    else if (/\.(astro|ts)$/.test(entry.name)) sourceFiles.push(fs.readFileSync(file, 'utf8'));
  }
};
for (const dir of ['components', 'scripts', 'lib']) collect(path.join(frontend, 'src', dir));
const sources = sourceFiles.join('\n').replace(/\\'/g, "'");

const displayKeys = new Set(['title', 'text', 'label', 'description', 'note', 'points', 'subtitle', 'action', 'short', 'band', 'related', 'name', 'summary', 'caption', 'question', 'answer', 'q', 'a', 'gsr', 'date', 'standard', 'standards', 'examples', 'authority', 'documents', 'domestic', 'imported', 'route', 'timeline', 'badge']);

const qualitySource = fs.readFileSync(path.join(frontend, 'src/lib/landingQuality.ts'), 'utf8');
const nameSource = qualitySource.slice(qualitySource.indexOf('export function landingName'), qualitySource.indexOf('function serviceDescription'));
const previousDirectoryNames = new Set([...nameSource.matchAll(/^\s*'[^']+':\s*'([^']+)'/gm)].map((m) => m[1].charAt(0).toUpperCase() + m[1].slice(1)));
for (const name of ['EMI/EMC testing: CISPR and IEC 61000', 'MSDS and SDS authoring: shipping documents']) previousDirectoryNames.add(name);

const updated = {};
const visibility = { pages: {}, data: {} };
const visibilitySeen = new Map();
for (const p of paths) {
  const html = await load(p);
  const mainHtml = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/)?.[1];
  if (!mainHtml) throw new Error(`No main content for /${p}`);
  const current = catalogLanding(mainHtml);
  const main = parse(mainHtml);
  const old = catalog[p] ?? { sections: [], texts: [], images: [], links: [], topic: {} };
  const seen = new Set(current.texts.map((x) => `${x.section}\0${x.text}`));
  const add = (value, section) => {
    const valueText = normalizeCopy(value ?? '');
    if (valueText.length < 2 || valueText.length > 3000 || !/\p{L}/u.test(valueText) || restricted(valueText)) return;
    if (/^(https?:\/\/|\/|#|mailto:|tel:)/.test(valueText)) return;
    const key = `${section}\0${valueText}`;
    if (seen.has(key)) return;
    seen.add(key);
    current.texts.push({ text: valueText, section });
  };
  const existing = new Set(current.texts.map((x) => x.text));
  for (const script of all(main, (n) => n.name === 'script' && n.attributes.type === 'application/json')) {
    const id = script.attributes.id ?? '';
    if (!['ul-data', 'wp-data', 'lm-data', 'ms-data', 'ec-data'].includes(id)) continue;
    let data;
    try { data = JSON.parse((script.children ?? []).map((c) => c.value ?? '').join('')); } catch { continue; }
    const walk = (v, key, section) => {
      if (typeof v === 'string') {
        if (displayKeys.has(key) && !existing.has(normalizeCopy(v))) add(v, section);
      } else if (Array.isArray(v)) v.forEach((x) => walk(x, key, section));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k, section);
    };
    for (const [group, value] of Object.entries(data)) {
      let section = '';
      if (id === 'wp-data') section = group === 'bands' ? 'wpc-rf' : group === 'blockers' ? 'wpc-help' : 'wpc-explorer';
      if (id === 'ec-data') section = group === 'tests' ? 'emc-standards' : 'emc-test-finder';
      if (id === 'ms-data') section = 'msds-guide';
      if (id === 'lm-data') section = group === 'labels' ? 'lmpc-label' : 'lmpc-guide';
      if (id === 'ul-data') section = group === 'explorer' ? 'service-explorer' : ['routes', 'roles', 'stages'].includes(group) ? 'compliance-planner' : '';
      if (group === 'search' || group === 'category') continue;
      walk(value, '', section);
    }
  }
  const sectionIds = new Set(current.sections.map((s) => s.id));
  for (const entry of old.texts ?? []) {
    if (seen.has(`${entry.section}\0${entry.text}`)) continue;
    if (entry.section && !sectionIds.has(entry.section)) continue;
    // The services showcase lists only the services currently rendered on this page.
    if (entry.section === 'landing-related' && (
      ['All certification, registration and testing services', 'Certification and registration', 'Testing', 'Export and shipping'].includes(entry.text)
      || previousDirectoryNames.has(entry.text)
    )) continue;
    // Dynamic messages remain editable when their wording is still in the website source.
    if (entry.text.length >= 12 && sources.includes(entry.text) && !existing.has(entry.text)) add(entry.text, entry.section);
  }
  if (current.sections.some((s) => s.id === 'testing-fees')) {
    current.sections.find((s) => s.id === 'testing-fees').label = t(tag(byId(main, 'testing-fees'), 'h2')) || 'Testing fees';
  }
  current.texts = current.texts.filter((entry) => !restricted(entry.text));
  current.links = current.links.filter((entry) => !restricted(`${entry.href} ${entry.text}`));
  current.images = current.images.filter((entry) => !restricted(entry.alt));
  for (const section of current.sections) {
    if (section.id === 'trust' && section.label === 'trust') section.label = 'Trust strip (numbers and logos)';
  }
  const grouped = {};
  for (const r of catalogVisibility(parse(mainHtml))) {
    (grouped[r.section] ??= []).push([
      r.tag, r.label, r.kind, r.sig, r.path, r.cls ?? '', r.title ?? '', r.occurrence ?? 0, r.required ? 1 : 0,
    ]);
  }
  const encoded = JSON.stringify(grouped);
  if (!visibilitySeen.has(encoded)) {
    visibilitySeen.set(encoded, p);
    visibility.data[p] = grouped;
  }
  visibility.pages[p] = visibilitySeen.get(encoded);
  updated[p] = { ...old, path: p, found: true, ...current, topic: old.topic ?? {}, current: currentContent(main) };
  console.log(`/${p}: ${current.sections.length} sections, ${current.texts.length} texts`);
}

const loadLib = (name) => import(pathToFileURL(path.join(frontend, 'src/lib', name + '.ts')).href);
const [emc, msds, lmpc, wpc, rf] = await Promise.all(['emcLanding', 'msdsLanding', 'lmpcLanding', 'wpcLanding', 'wpcRf'].map(loadLib));
const list = (data, fields) => (Array.isArray(data) ? data.map((item, i) => [String(item.id ?? i), item]) : Object.entries(data))
  .map(([id, item]) => ({ item_id: String(item.id ?? id), ...Object.fromEntries(fields.filter((f) => item[f] !== undefined).map((f) => [f, item[f]])) }));

const wpcHtml = await load('wpc-certification');
const wpcMain = parse(wpcHtml.match(/<main\b[^>]*>([\s\S]*)<\/main>/)?.[1] ?? '');
const wpcProcess = byId(wpcMain, 'how-it-works');
const approvals = byId(wpcMain, 'wpc-approvals');

const interactive = {
  wpc: {
    bands: list(rf.wpcBands, ['label', 'band', 'gsr', 'date', 'standard', 'note']),
    checks: list(rf.wpcReportChecks, ['title', 'text']),
    devices: list(wpc.wpcDevices, ['label', 'short', 'note', 'related']),
    radios: list(wpc.wpcRadios, ['label', 'band']),
    applicants: list(wpc.wpcApplicants, ['label', 'text']),
    products: wpc.wpcProducts.map((p, i) => ({ item_id: String(i), ...p, radios: p.radios })),
    blockers: list(wpc.wpcBlockers, ['label', 'title', 'text', 'points', 'action']),
    process: all(wpcProcess, (n) => has(n, 'wp-process-panel') || (n.name === 'article' && has(n, 'li-card'))).map((p, i) => {
      const dd = all(p, (n) => n.name === 'dd');
      return { item_id: String(i), you: t(dd[0]), us: t(dd[1]) };
    }),
    approvals: all(byClass(approvals, 'wp-approvals') ?? byClass(approvals, 'li-grid'), (n) => n.name === 'article').map((a, i) => ({
      item_id: ['wpc', 'bis', 'tec', 'lmpc'][i],
      title: t(tag(a, 'h3')),
      subtitle: t(byClass(a, 'wp-reference')),
      text: t(elements(a).filter((n) => n.name === 'p' && !has(n, 'wp-reference'))[0]),
      href: decodeHTML(tag(a, 'a')?.attributes.href ?? ''),
    })),
  },
  emc: {
    tests: list(emc.emcTests, ['title', 'standard', 'description', 'keywords']),
    products: list(emc.emcProducts, ['label', 'short', 'examples', 'standards', 'note', 'keywords']),
    markets: list(emc.emcMarkets, ['label', 'note']),
  },
  msds: {
    products: list(msds.msdsProducts, ['label', 'note']),
    markets: list(msds.msdsMarkets, ['label', 'standard', 'note']),
    sections: list(msds.sdsSections, ['title', 'text']),
  },
  lmpc: {
    roles: list(lmpc.lmpcRoles, ['label', 'title', 'description', 'route', 'authority', 'note', 'documents']),
    products: list(lmpc.lmpcProducts, ['label', 'note']),
    // Example prices on product labels are retained by the website and are not consulting prices.
    labels: list(lmpc.lmpcLabels, ['title', 'text', 'imported', 'domestic']),
  },
};
fs.copyFileSync(path.join(frontend, 'src/lib/landingShowcaseDefaults.json'), path.join(output, 'showcase-defaults.json'));
fs.writeFileSync(path.join(output, 'elements.json'), JSON.stringify(visibility) + '\n');
fs.writeFileSync(catalogFile, JSON.stringify(updated) + (raw.endsWith('\n') ? '\n' : ''));
fs.writeFileSync(path.join(output, 'dedicated-defaults.json'), JSON.stringify(interactive, null, 2) + '\n');
console.log(`Updated ${Object.keys(updated).length} landing pages.`);
