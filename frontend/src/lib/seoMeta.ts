/** Repair generated standard snippets that were cut mid-sentence, then keep Google's ~160 character window. */
export function tidyMetaDescription(raw: string): string {
  let description = raw.trim().replace(/\.\s+See(?:…|\.\.\.)?$/, '.');
  const generated = /\.\s+See the (?:yearly fee|test standard)\b/;
  if (generated.test(description) && (description.length > 160 || !/how to apply\.?$/i.test(description.replace(/…$/, '').trim()))) {
    description = description.replace(/\.\s+See the (?:yearly fee|test standard)[\s\S]*$/, '.');
  }
  if (description.length > 160) description = description.slice(0, 157).replace(/\s+\S*$/, '') + '…';
  return description;
}

const PRIORITY: Record<string, { title: string; description: string }> = {
  '/services/indian-registration-compliances/business-licenses/lmpc-for-packaging': {
    title: 'LMPC Registration in India: Documents, Process & Timeline',
    description: 'LMPC registration for importers, manufacturers and packers in India. Learn about packaged commodity labelling, required documents, process and timeline.',
  },
  '/lmpc-packaging-india': {
    title: 'LMPC Certification for Packaged Products | Instacertify',
    description: 'LMPC certification support for manufacturers, packers and importers selling packaged products in India. Get help with legal metrology labelling rules.',
  },
  '/certification/emea/saber-certification': {
    title: 'SABER Certificate in India: Full Form, Cost & Process',
    description: 'SABER certificate for exports to Saudi Arabia: understand SASO technical regulations, product and shipment certificates, official fees and the process.',
  },
  '/saso-saber': {
    title: 'SABER Certification Services for Saudi Arabia Exports',
    description: 'SABER certification services for exporters to Saudi Arabia. Get support with SASO compliance, product registration and shipment conformity certificates.',
  },
  '/certification/emea/g-mark-lved': {
    title: 'G-Mark Certification for GCC: Benefits and Full Process',
    description: 'G-Mark certification for low voltage equipment in GCC markets: learn about product scope, testing, technical files, notified body review and timeline.',
  },
  '/certification/emea/g-mark-toys': {
    title: 'G-Mark Certification for Toys Exported to GCC Markets',
    description: 'G-Mark certification for toys sold in GCC markets. Get technical file review and support with the Gulf Conformity Mark requirements for exporting toys.',
  },
  '/about': {
    title: 'About Instacertify: Product Certification Experts in India',
    description: 'About Instacertify, a product certification and compliance consultancy in India supporting BIS, CRS, WPC, CDSCO, EPR, SABER and other global approvals.',
  },
};

function clean(value: string): string {
  return String(value ?? '')
    .replace(/<(?:\/?(?:p|div|br|li|h[1-6]))\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(?:amp;)?#0?39;|&(?:amp;)?apos;/gi, "'")
    .replace(/&(?:amp;)?quot;/gi, '"')
    .replace(/&(?:amp;)?lt;/gi, '<')
    .replace(/&(?:amp;)?gt;/gi, '>')
    .replace(/&(?:amp;)?nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\bIpv6\b/g, 'IPv6')
    .replace(/\s+/g, ' ')
    .trim();
}

const distance = (n: number, lo: number, hi: number) => n < lo ? lo - n : n > hi ? n - hi : 0;

function best(candidates: string[], lo: number, hi: number): string {
  return candidates
    .filter(Boolean)
    .map((value, index) => ({ value, index, score: distance(value.length, lo, hi) }))
    .sort((a, b) => a.score - b.score || a.index - b.index)[0]?.value ?? '';
}

function trimWords(value: string, max: number): string {
  let out = value.length <= max ? value : value.slice(0, max + 1).replace(/\s+\S*$/, '');
  let previous = '';
  while (out !== previous) {
    previous = out;
    out = out.replace(/[\s,;:–—\-|/(&]+$/, '')
      .replace(/\s+(?:and|or|the|a|an|of|for|to|in|on|with|by|as|at|from|is|are|under|including|its|your|our|&)$/i, '');
    const open = out.lastIndexOf('(');
    if (open >= 0 && out.indexOf(')', open) < 0) out = out.slice(0, open);
  }
  return out.trim();
}

export function optimizeTitle(raw: string, path: string): string {
  if (PRIORITY[path]) return PRIORITY[path].title;
  let title = clean(raw);
  const page = path.match(/\/page\/(\d+)$/)?.[1];
  if (page) {
    const suffix = ` – Page ${page}`;
    const base = title.replace(/\s*[|–—-]\s*page\s*\d+.*$/i, '').replace(/\s+[|–—-]\s+Instacertify$/i, '');
    const candidates = [base + suffix, base.replace(/:\s.*$/, '') + suffix];
    const fitting = candidates.find((c) => c.length <= 60);
    return fitting ?? trimWords(base, 60 - suffix.length) + suffix;
  }
  if (title.length >= 50 && title.length <= 60) return title;

  if (title.length > 60) {
    const candidates = [title];
    const withoutBrand = title.replace(/\s+[|–—-]\s+Instacertify(?: Equipment)?$/i, '');
    candidates.push(withoutBrand);
    const compact = withoutBrand
      .replace(/^ISI Mark for\s+/i, 'ISI Mark: ')
      .replace(/^CRS Registration for\s+/i, 'CRS: ')
      .replace(/Medical [Ee]lectrical [Ee]quipment/g, 'Medical Equipment')
      .replace(/\s+and\s+/g, ' & ');
    candidates.push(compact);

    const standard = compact.match(/^(.+?)\s+[–—-]\s+((?:IS|IEC|ISO|EN)\b.+)$/);
    if (standard) {
      const [, name, code] = standard;
      const shortName = name.replace(/^(?:ISI Mark:|CRS:)\s*/, '');
      candidates.push(`${code} – ${shortName}`);
      const room = 60 - code.length - 3;
      if (room >= 20) {
        candidates.push(`${trimWords(name, room)} – ${code}`);
        candidates.push(`${code} – ${trimWords(shortName, room)}`);
      }
    }
    // Keep the first descriptive segment when it is long enough on its own.
    const parts = withoutBrand.split(/\s+[|–—]\s+|:\s+/);
    if (parts.length > 1 && parts[0].length >= 35) candidates.push(parts[0]);

    const good = candidates.filter((c) => c.length >= 50 && c.length <= 60);
    if (good.length) return good[0];
    if (withoutBrand.length <= 60 && withoutBrand.length < 50) {
      const expanded = expandTitle(withoutBrand, path);
      if (expanded.length <= 60) return expanded;
    }
    const within = candidates.filter((c) => c.length <= 60 && c.length >= 35);
    if (within.length) return best(within, 50, 60);
    // Preserve identifying standard numbers rather than cutting them off.
    if (standard) return best(candidates, 50, 60);
    return trimWords(compact, 60);
  }
  return expandTitle(title, path);
}

function expandTitle(title: string, path: string): string {
  const base = title.replace(/\s+[|–—-]\s+Instacertify$/i, '');
  const suffixes = path.startsWith('/equipment')
    ? [' | Instacertify', ' | Laboratory Equipment', ' | Testing Equipment', ' | Instacertify Equipment', ' – Instruments & Quotations']
    : path.startsWith('/resources/events')
      ? [' | Instacertify', ' | Industry Event Guide', ' | Exhibition Dates & Venue', ' – Dates, Venue and Details']
      : path.startsWith('/resources/standards')
        ? [' | Instacertify', ' | BIS Guide', ' – BIS Standard Guide', ' | Indian Standards Guide', ' – Requirements & Testing']
        : path.startsWith('/resources/') || path.startsWith('/news-item/')
          ? [' | Instacertify', ' | Instacertify Guide', ' – Compliance Guide', ' | Compliance Resources']
          : [' | Instacertify', ' | Compliance Guide', ' – Requirements & Process', ' | Instacertify Services', ' – Testing & Compliance'];
  const candidates = [title];
  const shortSuffixes = path.startsWith('/equipment')
    ? [' | Guide', ' | Quotes', ' | Details', ' | Overview', ' – Instruments', ' | Instacertify']
    : path.startsWith('/resources/events')
      ? [' | Expo', ' | Event', ' | Details', ' | Overview', ' | Event Guide', ' | Instacertify']
      : [' | Guide', ' | Details', ' | Overview', ' | Explained', ' | India Guide', ' | Instacertify'];
  suffixes.push(...shortSuffixes);
  for (const suffix of suffixes) {
    if (!base.toLowerCase().includes(suffix.replace(/^[\s|–-]+/, '').toLowerCase())) {
      candidates.push(base + suffix);
    }
  }
  const fitting = candidates.filter((c) => c.length >= 50 && c.length <= 60);
  if (fitting.length) return fitting[0];
  return best(candidates.filter((c) => c.length <= 60), 50, 60) || title;
}

function sentences(value: string): string[] {
  return value.split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/).map((s) => s.trim()).filter(Boolean);
}

function finish(value: string): string {
  const out = value.trim().replace(/[\s,;:–—-]+$/, '');
  if (!out) return '';
  return /[.!?]["'”’)]?$/.test(out) ? out : out + '.';
}

function additions(path: string): string[] {
  if (path.startsWith('/equipment')) {
    return [
      'Request a quote.',
      'Request an equipment quote.',
      'Contact Instacertify for an equipment quotation.',
      'Explore the available instruments and request a quotation from Instacertify.',
      'Browse testing and laboratory instruments, and contact Instacertify to request a quotation.',
    ];
  }
  if (path.startsWith('/resources/events')) {
    return [
      'See event details.',
      'Read more about this event.',
      'Find details about the exhibition on Instacertify.',
      'Explore event details and related product compliance resources on Instacertify.',
      'Explore the event and find product testing and certification resources from Instacertify.',
    ];
  }
  if (path.startsWith('/resources/standards')) {
    return [
      'Read the standard guide.',
      'See the applicable requirements.',
      'Read the guide to requirements and testing.',
      'Read the full guide for certification requirements, testing and application details.',
      'Use the Instacertify standards library to review requirements and prepare your application.',
    ];
  }
  if (path.startsWith('/resources/') || path.startsWith('/news-item/')) {
    return [
      'Read the full article.',
      'Read more on Instacertify.',
      'Read the full article on Instacertify.',
      'Read the full article and explore related compliance resources on Instacertify.',
      'Read more and explore related product testing and certification resources from Instacertify.',
    ];
  }
  return [
    'Contact Instacertify.',
    'Request a free assessment.',
    'Contact Instacertify for guidance.',
    'Contact Instacertify to discuss your compliance requirements.',
    'Contact Instacertify for guidance on the requirements that apply to your products.',
    'Contact Instacertify for help understanding the requirements and preparing your application.',
  ];
}

function decodeHtml(value: string): string {
  return clean(value.replace(/&#(x[\da-f]+|\d+);/gi, (all, code: string) => {
    const n = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
  }));
}

export function optimizeDescription(raw: string, path: string, contentHtml = '', title = ''): string {
  if (PRIORITY[path]) return PRIORITY[path].description;
  let description = clean(raw);
  const truncated = /(?:…|\.\.\.)$/.test(description)
    || (description.length >= 120 && !/[.!?)"'”’]$/.test(description) && !/See the yearly/.test(description));

  if (truncated && contentHtml) {
    const prefix = description.replace(/\s*(?:…|\.\.\.)$/, '').trim();
    const needle = prefix.slice(0, Math.min(70, prefix.length)).toLowerCase();
    if (needle.length >= 25) {
      const blocks = contentHtml.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .matchAll(/<(p|li|div|dd)\b[^>]*>([\s\S]*?)<\/\1>/gi);
      for (const block of blocks) {
        const text = decodeHtml(block[2]);
        const at = text.toLowerCase().indexOf(needle);
        if (at < 0) continue;
        const recovered = text.slice(at);
        if (recovered.length > prefix.length && recovered.toLowerCase().startsWith(prefix.slice(0, -1).toLowerCase())) {
          let full = '';
          for (const sentence of sentences(recovered)) {
            if (!/[.!?]["'”’)]?$/.test(sentence)) break;
            const next = full ? `${full} ${sentence}` : sentence;
            if (next.length > 155) break;
            full = next;
          }
          if (full.length >= 140) return full;
          if (full.length >= 40 && full.length >= prefix.length * 0.6) {
            description = full;
            break;
          }
        }
      }
    }
  }

  const result = buildDescription(description, path, title);
  return result;
}

function buildDescription(raw: string, path: string, title = ''): string {
  let description = clean(raw);
  if (!description) return description;

  if (/^\/resources\/standards\//.test(path)) {
    const m = description.match(/^((?:Mandatory|Voluntary):.*?\))\.\s+See the (?:yearly fee|test standard)[\s\S]*$/i);
    if (m && (description.length > 155 || !/how to apply\.?$/i.test(description))) {
      description = m[1] + '.';
      if (description.length > 155) {
        const code = m[1].match(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/);
        if (code) {
          const suffix = ` (${code[1]}).`;
          description = trimWords(m[1].slice(0, code.index), 155 - suffix.length) + suffix;
        }
      }
    }
  }

  const truncated = /(?:…|\.\.\.)$/.test(description);
  // Keep complete descriptions that already fit within the usual search snippet.
  const keepComplete = !truncated && description.length > 155 && description.length <= 160 && /[.!?]$/.test(description);
  if (keepComplete) return description;
  if (truncated || description.length > 155) {
    const body = description.replace(/\s*(?:…|\.\.\.)$/, '').trim();
    const parts = sentences(body);
    let complete = '';
    for (const part of parts) {
      if (!/[.!?]["'”’)]?$/.test(part)) break;
      const next = complete ? `${complete} ${part}` : part;
      if (next.length > 155) break;
      complete = next;
    }
    if (!truncated && body.length <= 155) {
      description = body;
    } else if (complete.length >= 40) {
      description = complete;
    } else if (title) {
      const subject = clean(title).replace(/\s+[|–—-]\s+Instacertify.*$/i, '').replace(/[.!?]+$/, '');
      description = path.startsWith('/resources/') || path.startsWith('/news-item/')
        ? `${subject}: read this guide from Instacertify.`
        : `${subject}: learn about the requirements and get guidance from Instacertify.`;
      if (description.length > 155) description = finish(subject);
    } else {
      const limited = body.length > 155 ? trimWords(body, 154) : body;
      const clauses = [...limited.matchAll(/[,;:]\s+|\s+[–—]\s+/g)]
        .map((m) => limited.slice(0, m.index))
        .filter((c) => c.length >= 55);
      description = finish(trimWords(clauses.at(-1) ?? limited, 154));
    }
  } else if (!/[.!?…)"'”’]$/.test(description)) {
    // Two imported descriptions were cut without an ellipsis.
    if (description.length >= 120) {
      const parts = sentences(description);
      const complete = parts.filter((_, i) => i < parts.length - 1).join(' ');
      if (complete.length >= 40) description = complete;
    } else {
      description = finish(description);
    }
  }

  if (description.length >= 140 && description.length <= 155) return description;
  if (description.length > 155) return description;

  const base = finish(description);
  const common = [
    'Learn more.',
    'See details.',
    'Read the details.',
    'Explore the details.',
    'Find out more here.',
    'Explore more details.',
    'See the full details.',
    'Read more about this topic.',
    'Explore the details on this page.',
    'Find more information on Instacertify.',
    'Explore more information from Instacertify.',
    'Find additional details and related information here.',
  ];
  const candidates = [description, ...[...additions(path), ...common].map((a) => `${base} ${a}`)];
  // Combine two short additions only if needed for very short descriptions.
  if (base.length < 65) {
    for (const a of additions(path)) {
      const second = path.startsWith('/resources/') ? 'Browse related guides and services.' : 'Share your requirements with our team.';
      candidates.push(`${base} ${a} ${second}`);
    }
  }
  const fitting = candidates.filter((c) => c.length >= 140 && c.length <= 155);
  if (fitting.length) return fitting[0];
  return best(candidates.filter((c) => c.length <= 155), 140, 155) || description;
}
