import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import type {
  CategoryDef,
  Citation,
  DisputeItem,
  EntryFrontmatter,
  EntrySense,
  EraDef,
  InfoboxRow,
  RelationEdge,
  TimelineNode,
  VerificationStatus,
} from '../shared/types';

const ROOT = process.cwd();
const LEGACY_FILE = path.join(ROOT, 'legacy', 'data.js');
const CONTENT_DIR = path.join(ROOT, 'content');
const ENTRIES_DIR = path.join(CONTENT_DIR, 'entries');

function loadLegacyData(): any {
  const code = fs.readFileSync(LEGACY_FILE, 'utf8');
  const win: Record<string, any> = {};
  new Function('window', code)(win);
  return win.D;
}

function writeYaml(relPath: string, data: unknown) {
  const full = path.join(CONTENT_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, YAML.stringify(data, { lineWidth: 100 }), 'utf8');
}

function writeMarkdown(group: string, fm: EntryFrontmatter, bodyMd: string) {
  const full = path.join(ENTRIES_DIR, group, `${fm.slug}.md`);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const front = YAML.stringify(fm, { lineWidth: 100 }).trim();
  const content = `---\n${front}\n---\n\n${bodyMd.trim()}\n`;
  fs.writeFileSync(full, content, 'utf8');
}

function slugifyEn(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'entry';
}

function statusFromFlags(obj: { todo?: any; q?: any }): VerificationStatus {
  if (obj.todo) return 'stub';
  if (obj.q) return 'needs_citation';
  return 'verified';
}

const PT_LABELS: Record<string, string> = {
  pre: '前文明',
  old: '本世代前史',
  p1: '第一部',
  p15: '第1.5部',
  p2: '第二部',
};

export function migrateHonkai3() {
  const D = loadLegacyData();
  if (fs.existsSync(ENTRIES_DIR)) {
    fs.rmSync(ENTRIES_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(ENTRIES_DIR, { recursive: true });

  // 1. Corrected Wikipedia Category Tree
  // Specifically fixes: 太虚剑派 under 势力与组织 › 本世代组织, 瓯夏市/火星世界泡/太虚山 under 世界与地点, 崩坏/终焉之茧 under 崩坏概念
  const categories: CategoryDef[] = [
    { slug: 'factions', name: '势力与组织', name_en: 'Factions & Organizations', description: '跨越前文明、本世代与火星篇的各大抗崩坏组织、门派与团体。', sort_order: 10 },
    { slug: 'factions-pre', name: '前文明组织', name_en: 'Previous Era Organizations', parent: 'factions', description: '上世代文明建立的抗崩坏机构与战士团体。', sort_order: 11 },
    { slug: 'factions-current', name: '本世代组织', name_en: 'Current Era Organizations', parent: 'factions', description: '本世代的抗崩坏组织与江湖门派（含天命、逆熵、世界蛇、太虚剑派等）。', sort_order: 12 },
    { slug: 'factions-other', name: '异星与火星团体', name_en: 'Extraterrestrial & Mars Groups', parent: 'factions', description: '第1.5部与第二部登场的异星文明及主角团体。', sort_order: 13 },

    { slug: 'characters', name: '人物', name_en: 'Characters', description: '按主要登场篇章归类的角色条目。', sort_order: 20 },
    { slug: 'chars-pre', name: '前文明人物', name_en: 'Previous Era Characters', parent: 'characters', sort_order: 21 },
    { slug: 'chars-old', name: '本世代前史人物', name_en: 'Historical Era Characters', parent: 'characters', sort_order: 22 },
    { slug: 'chars-p1', name: '第一部人物', name_en: 'Part 1 Characters', parent: 'characters', sort_order: 23 },
    { slug: 'chars-p15', name: '第1.5部人物', name_en: 'Part 1.5 Characters', parent: 'characters', sort_order: 24 },
    { slug: 'chars-p2', name: '第二部人物', name_en: 'Part 2 Characters', parent: 'characters', sort_order: 25 },

    { slug: 'events', name: '历史与事件', name_en: 'History & Events', description: '从五万年前到第二部终章的关键剧情事件。', sort_order: 30 },
    { slug: 'events-pre', name: '前文明事件', name_en: 'Previous Era Events', parent: 'events', sort_order: 31 },
    { slug: 'events-old', name: '本世代前史事件', name_en: 'Historical Events', parent: 'events', sort_order: 32 },
    { slug: 'events-p1', name: '第一部事件', name_en: 'Part 1 Events', parent: 'events', sort_order: 33 },
    { slug: 'events-p15', name: '第1.5部事件', name_en: 'Part 1.5 Events', parent: 'events', sort_order: 34 },
    { slug: 'events-p2', name: '第二部事件', name_en: 'Part 2 Events', parent: 'events', sort_order: 35 },

    { slug: 'locations', name: '世界与地点', name_en: 'Worlds & Locations', description: '重要地理地点、城市与世界泡。', sort_order: 40 },

    { slug: 'lore-artifacts', name: '崩坏、律者与器物', name_en: 'Honkai, Herrschers & Artifacts', description: '崩坏机制、序列律者及前文明遗留的神之键。', sort_order: 50 },
    { slug: 'honkai-concepts', name: '崩坏概念', name_en: 'Honkai Concepts', parent: 'lore-artifacts', sort_order: 51 },
    { slug: 'herrschers', name: '律者', name_en: 'Herrschers', parent: 'lore-artifacts', description: '十四位序列律者及序列之外的律者形态。', sort_order: 52 },
    { slug: 'divine-keys', name: '神之键', name_en: 'Divine Keys', parent: 'lore-artifacts', description: '前文明以律者核心与魂钢锻造的十三把弑神兵装。', sort_order: 53 },

    { slug: 'maintenance', name: '维基考据与维护', name_en: 'Canon & Maintenance', description: '设定分歧、待核说法与待补正文追踪。', sort_order: 90 },
    { slug: 'disputes-cat', name: '含设定分歧条目', name_en: 'Entries with Canon Disputes', parent: 'maintenance', sort_order: 91 },
    { slug: 'needs-citation', name: '待核条目', name_en: 'Needs Citation (待核)', parent: 'maintenance', sort_order: 92 },
    { slug: 'stubs', name: '待补条目', name_en: 'Stubs (待补)', parent: 'maintenance', sort_order: 93 },
  ];
  writeYaml('categories.yaml', categories);

  // 2. Eras
  const eras: EraDef[] = D.ERAS.map((e: any, idx: number) => ({
    id: e.id,
    name: e.name,
    date_range: e.d,
    sort_order: idx + 1,
  }));
  writeYaml('eras.yaml', eras);

  // Reclassification map for legacy FAC items so directory taxonomy is accurate
  const facSlugOf = (id: string): string => {
    if (id === 'mars' || id === 'ousia') return `loc-${id}`;
    if (id === 'honkai' || id === 'cocoon') return `concept-${id}`;
    return `faction-${id}`;
  };

  const chById = new Map<string, any>(D.CH.map((c: any) => [c.id, c]));
  const evById = new Map<string, any>(D.EV.map((e: any) => [e.id, e]));
  const facById = new Map<string, any>(D.FAC.map((f: any) => [f.id, f]));
  const dispById = new Map<string, any>(D.DISP.map((d: any) => [d.id, d]));

  // 3. Timeline (Main + Taixu chronology nodes grouped cleanly)
  const timeline: TimelineNode[] = [
    ...D.TL.map((t: any, idx: number) => ({
      id: `tl-${String(idx + 1).padStart(2, '0')}`,
      era: t.era,
      date: t.d,
      title: t.t,
      summary: t.p,
      linked_slugs: [
        ...(t.e || []).map((id: string) => `event-${id}`),
        ...(t.c || []).map((id: string) => `char-${id}`),
        ...(t.f || []).map((id: string) => facSlugOf(id)),
      ],
      needs_verification: Boolean(t.q),
      is_stub: Boolean(t.todo),
      group: 'main',
    })),
    ...D.TX.map((t: any, idx: number) => ({
      id: `tx-${String(idx + 1).padStart(2, '0')}`,
      era: t.d === '第一部' ? 'p1' : 'old',
      date: t.d,
      title: `【太虚山】${t.t}`,
      summary: t.p,
      linked_slugs: [
        'faction-taixu',
        ...(t.c || []).map((id: string) => `char-${id}`),
        ...(t.f ? [facSlugOf(t.f)] : []),
      ],
      is_stub: Boolean(t.todo),
      group: 'taixu',
    })),
  ];
  writeYaml('timeline.yaml', timeline);

  const relations: RelationEdge[] = [];
  const relSeen = new Set<string>();
  const addRel = (source: string, target: string, label: string, needsVerification?: boolean) => {
    const key = `${source}|${target}|${label}`;
    const rev = `${target}|${source}|${label}`;
    if (source === target || relSeen.has(key) || relSeen.has(rev)) return;
    relSeen.add(key);
    relations.push({
      source,
      target,
      label,
      ...(needsVerification ? { needs_verification: true } : {}),
    });
  };

  for (const r of D.R) {
    addRel(`char-${r[0]}`, `char-${r[1]}`, r[2], Boolean(r[3]));
  }

  const disputes: DisputeItem[] = [];
  const attachDisp = (dispId: string | string[] | undefined, entrySlug: string, entryTitle: string, citations: Citation[], cats: string[]) => {
    const ids = dispId ? ([] as string[]).concat(dispId) : [];
    for (const id of ids) {
      const d = dispById.get(id);
      if (!d) continue;
      if (!cats.includes('disputes-cat')) cats.push('disputes-cat');
      const claims = d.v.map((v: any) => {
        citations.push({
          key: String(citations.length + 1),
          source: v.s,
          quote: v.c,
          needs_verification: Boolean(v.q),
        });
        return {
          claim: v.c,
          source: v.s,
          needs_verification: Boolean(v.q),
        };
      });
      disputes.push({
        id: d.id,
        entry_slug: entrySlug,
        entry_title: entryTitle,
        topic: d.topic,
        claims,
      });
    }
  };

  // 4. Factions, Locations & Concepts (accurately separated!)
  for (const f of D.FAC) {
    const slug = facSlugOf(f.id);
    const isLocation = f.id === 'mars' || f.id === 'ousia';
    const isConcept = f.id === 'honkai' || f.id === 'cocoon';
    const entryType = isLocation ? 'location' : isConcept ? 'concept' : 'faction';
    const dirGroup = isLocation ? 'locations' : isConcept ? 'concepts' : 'factions';

    let primaryCat = 'factions-current';
    if (isLocation) primaryCat = 'locations';
    else if (isConcept) primaryCat = 'honkai-concepts';
    else if (f.g === '前文明') primaryCat = 'factions-pre';
    else if (f.g === '本世代') primaryCat = 'factions-current';
    else primaryCat = 'factions-other';

    const status = statusFromFlags(f);
    const cats = [primaryCat];
    if (f.q) cats.push('needs-citation');
    if (f.todo) cats.push('stubs');

    const members = Array.from(
      new Set([...(f.c || []), ...D.CH.filter((c: any) => c.f === f.id).map((c: any) => c.id)])
    ).filter((id) => chById.has(id));
    const relEvs = D.EV.filter((e: any) => (e.f || []).includes(f.id));

    const infobox: InfoboxRow[] = [
      { label: '条目性质', value: isLocation ? '世界 / 地点' : isConcept ? '崩坏设定概念' : `势力组织（${f.g}）` },
      { label: '英文名', value: f.en },
    ];
    if (members.length) {
      infobox.push({
        label: '主要人物',
        value: members.map((id: string) => `[[char-${id}|${chById.get(id).n}]]`).join('、'),
      });
    }

    const bodyParts: string[] = [f.p];

    // Special rich consolidation for 太虚剑派: incorporates 太虚七剑 and 太虚山年表 directly in its authoritative Faction article!
    if (f.id === 'taixu') {
      infobox.push(
        { label: '创派祖师', value: '[[char-fuhua|赤鸢仙人（符华）]]' },
        { label: '创派年份', value: '1458年' },
        { label: '驻地', value: '[[loc-taixu|神州太虚山]]' }
      );
      bodyParts.push(
        '## 太虚七剑',
        '赤鸢仙人自1458年开宗立派，至1467年共收七名弟子，江湖并称“太虚七剑”：',
        ...D.SEVEN.map((s: any) => {
          const nameLink = s.id ? `[[char-${s.id}|${s.name}]]` : s.name;
          return `- **第${s.n}徒 · ${nameLink}**：${s.p}${s.todo ? '（待补）' : ''}`;
        }),
        '## 太虚山年表',
        ...D.TX.map((tx: any) => `- **${tx.d} · ${tx.t}**：${tx.p}`)
      );
    }

    if (members.length) {
      bodyParts.push(
        '## 相关人物',
        ...members.map((id: string) => `- [[char-${id}|${chById.get(id).n}]]——${chById.get(id).role}`)
      );
    }
    if (relEvs.length) {
      bodyParts.push(
        '## 相关事件',
        ...relEvs.map((e: any) => `- [[event-${e.id}|${e.t}]]（${e.d}）`)
      );
    }

    const fm: EntryFrontmatter = {
      slug,
      title: f.name,
      title_en: f.en,
      aliases: f.id === 'taixu' ? [f.en, '太虚山', '太虚七剑一脉'] : [f.en],
      entry_type: entryType,
      categories: cats,
      verification_status: status,
      navbox_group: entryType === 'faction' ? 'factions-all' : undefined,
      is_featured: f.id === 'taixu',
      sort_key: `${entryType[0].toUpperCase()}-${slugifyEn(f.en)}`,
      infobox,
      senses: [{ number: 'I', label: isLocation ? '地理/世界泡释义' : isConcept ? '设定概念' : '组织定位', definition: f.p }],
      citations: [],
      meta: { group: f.g },
    };
    writeMarkdown(dirGroup, fm, bodyParts.join('\n\n'));
  }

  // Dedicated Location article for 太虚山 (separating the Mountain Location from the 太虚剑派 Faction cleanly!)
  writeMarkdown(
    'locations',
    {
      slug: 'loc-taixu',
      title: '太虚山',
      title_en: 'Mount Taixu',
      aliases: ['Mount Taixu', '神州太虚山'],
      entry_type: 'location',
      era: 'old',
      categories: ['locations'],
      verification_status: 'verified',
      navbox_group: 'taixu-sect',
      sort_key: 'L-mount-taixu',
      infobox: [
        { label: '所在地区', value: '神州' },
        { label: '关联门派', value: '[[faction-taixu|太虚剑派]]' },
        { label: '关联人物', value: '[[char-fuhua|符华（赤鸢）]]' },
      ],
      senses: [
        { number: 'I', era: '1458–1476', label: '太虚剑派驻地', definition: '赤鸢仙人开宗立派之山，1476年七徒弑师时山顶失火。' },
        { number: 'II', era: '第一部', label: '主线重返之地', definition: '主线中“华”与符华重返太虚山，琪亚娜与布洛妮娅在此见证“谁才是符华”。' },
      ],
      citations: [],
    },
    '太虚山是神州境内的名山，为 [[faction-taixu|太虚剑派]] 的创派驻地，也是外传小说《神州折剑录》及主线太虚篇的核心舞台。\n\n## 历史沿革\n\n1458年，[[char-fuhua|赤鸢仙人]] 在此开宗立派；1476年发生 [[event-taixu|太虚山事变]]，七名弟子合谋弑师后山顶失火。完整门派沿革与太虚七剑名录参见势力条目 [[faction-taixu|太虚剑派]]。'
  );

  // 5. Events (13)
  for (const e of D.EV) {
    const slug = `event-${e.id}`;
    const status = statusFromFlags(e);
    const cats = [`events-${e.era}`];
    if (e.q) cats.push('needs-citation');
    if (e.todo) cats.push('stubs');

    const citations: Citation[] = [];
    attachDisp(e.disp, slug, e.t, citations, cats);

    const relChars = (e.c || []).filter((id: string) => chById.has(id));
    const relFacs = (e.f || []).filter((id: string) => facById.has(id));

    const infobox: InfoboxRow[] = [
      { label: '时间', value: e.d },
      { label: '所属篇章', value: PT_LABELS[e.era] || e.era },
      { label: '英文名', value: e.en },
    ];
    if (relChars.length) {
      infobox.push({
        label: '核心人物',
        value: relChars.map((id: string) => `[[char-${id}|${chById.get(id).n}]]`).join('、'),
      });
    }
    if (relFacs.length) {
      infobox.push({
        label: '关联势力/地点',
        value: relFacs.map((id: string) => `[[${facSlugOf(id)}|${facById.get(id).name}]]`).join('、'),
      });
    }

    const senses: EntrySense[] = e.p.map((para: string, i: number) => ({
      number: i === 0 ? 'I' : `I.${String.fromCharCode(97 + i - 1)}`,
      era: e.d,
      label: i === 0 ? '事件概述' : '后续发展',
      definition: para,
    }));

    const bodyParts: string[] = [e.p[0]];
    if (e.p.length > 1) bodyParts.push('## 经过与影响', ...e.p.slice(1));
    if (e.id === 'taixu') {
      bodyParts.push('完整门派与七剑名录参见 [[faction-taixu|太虚剑派]] 与 [[loc-taixu|太虚山]]。');
    }
    if (relChars.length || relFacs.length) {
      bodyParts.push(
        '## 相关条目',
        ...relChars.map((id: string) => `- [[char-${id}|${chById.get(id).n}]]`),
        ...relFacs.map((id: string) => `- [[${facSlugOf(id)}|${facById.get(id).name}]]`)
      );
    }

    writeMarkdown(
      'events',
      {
        slug,
        title: e.t,
        title_en: e.en,
        aliases: [e.en],
        entry_type: 'event',
        era: e.era,
        categories: cats,
        verification_status: status,
        sort_key: `E-${slugifyEn(e.en)}`,
        infobox,
        senses,
        citations,
        meta: { date: e.d },
      },
      bodyParts.join('\n\n')
    );
  }

  // 6. Characters (33)
  const taixuIds = new Set(['fuhua', 'sushang', 'qinsuyi', 'lingshuang', 'linzhaoyu', 'sumei', 'jilin']);
  for (const c of D.CH) {
    const slug = `char-${c.id}`;
    const status = statusFromFlags(c);
    const cats = [`chars-${c.pt}`];
    if (c.q) cats.push('needs-citation');
    if (c.todo) cats.push('stubs');

    const facTarget = c.f && facById.has(c.f) ? `[[${facSlugOf(c.f)}|${facById.get(c.f).name}]]` : '—';
    const relEvs = D.EV.filter((e: any) => (e.c || []).includes(c.id));

    const infobox: InfoboxRow[] = [
      { label: '登场篇章', value: PT_LABELS[c.pt] || c.pt },
      { label: '所属', value: facTarget },
      { label: '定位', value: c.role },
    ];
    if (c.en && c.en !== '待核') infobox.push({ label: '英文名', value: c.en });

    const bodyParts: string[] = [
      `${c.n}${c.en && c.en !== '待核' ? `（${c.en}）` : ''}，${c.role}。`,
    ];
    if (c.todo) {
      bodyParts.push('## 生平简介', '*（生平正文待补，欢迎仓库维护者在本地编辑器中补充。）*');
    }
    if (relEvs.length) {
      bodyParts.push(
        '## 参与事件',
        ...relEvs.map((e: any) => `- [[event-${e.id}|${e.t}]]（${e.d}）`)
      );
    }

    writeMarkdown(
      'characters',
      {
        slug,
        title: c.n,
        title_en: c.en === '待核' ? undefined : c.en,
        aliases: c.en && c.en !== '待核' ? [c.en] : [],
        entry_type: 'character',
        era: c.pt,
        categories: cats,
        verification_status: status,
        navbox_group: taixuIds.has(c.id) ? 'taixu-sect' : undefined,
        sort_key: `C-${slugifyEn(c.en !== '待核' ? c.en : c.id)}`,
        infobox,
        senses: [{ number: 'I', era: PT_LABELS[c.pt], label: '角色定位', definition: c.role }],
        citations: [],
        meta: { part: c.pt, part_label: PT_LABELS[c.pt] || c.pt, faction: c.f || '' },
      },
      bodyParts.join('\n\n')
    );
  }

  // 7. Sequential Herrschers (14) + Extra Herrschers (5)
  for (const h of D.H) {
    const slug = `herrscher-${String(h.n).padStart(2, '0')}`;
    const status = statusFromFlags(h);
    const cats = ['herrschers'];
    if (h.q) cats.push('needs-citation');

    const citations: Citation[] = [];
    attachDisp(h.disp, slug, `第${h.n}律者 · ${h.name}`, citations, cats);

    const keyObj = D.K.find((k: any) => k.n === h.k);
    const keyLink = keyObj ? `[[key-${String(keyObj.n).padStart(2, '0')}|第${keyObj.n}神之键 ${keyObj.name}]]` : '—';
    if (keyObj) addRel(slug, `key-${String(keyObj.n).padStart(2, '0')}`, '对应神之键');

    const infobox: InfoboxRow[] = [
      { label: '序列编号', value: `第 ${h.n} 律者` },
      { label: '英文名', value: h.en },
      { label: '权能', value: h.pow },
      { label: '上世代', value: h.pre },
      { label: '本世代', value: h.now },
      { label: '对应神之键', value: keyLink },
    ];
    if (h.core && h.core !== '—') infobox.push({ label: '核心/宝石', value: h.core });

    const senses: EntrySense[] = [
      { number: 'I', era: '上世代', label: '前文明记录', definition: `${h.pre}；权能：${h.pow}。` },
      { number: 'II', era: '本世代', label: '本世代显现', definition: `${h.now}${h.note ? `。${h.note}` : ''}` },
    ];

    const bodyParts: string[] = [
      `**${h.name}**（${h.en}）为律者序列第 ${h.n} 位，权能为“${h.pow}”。`,
      '## 上世代与本世代对比',
      `- **上世代**：${h.pre}`,
      `- **本世代**：${h.now}`,
      `- **对应神之键**：${keyLink}`,
    ];
    if (h.note) bodyParts.push('## 备注', h.note);

    writeMarkdown(
      'herrschers',
      {
        slug,
        title: `第${h.n}律者 · ${h.name}`,
        title_en: h.en,
        aliases: [h.name, h.en, ...(h.core && h.core !== '—' ? [h.core] : [])],
        entry_type: 'herrscher',
        categories: cats,
        verification_status: status,
        navbox_group: 'herrschers-seq',
        sort_key: `H-${String(h.n).padStart(2, '0')}`,
        infobox,
        senses,
        citations,
        meta: {
          seq: h.n,
          short_name: h.name,
          pow: h.pow,
          pre: h.pre,
          now: h.now,
          core: h.core || '—',
          key_num: h.k || 0,
          key_name: keyObj ? keyObj.name : '—',
          note: h.note || '',
        },
      },
      bodyParts.join('\n\n')
    );
  }

  D.HS.forEach((hs: any, idx: number) => {
    const slug = `herrscher-extra-${idx + 1}`;
    const status = statusFromFlags(hs);
    const cats = ['herrschers'];
    if (hs.q) cats.push('needs-citation');
    if (hs.c && chById.has(hs.c)) addRel(slug, `char-${hs.c}`, '律者宿主 / 形态');

    writeMarkdown(
      'herrschers',
      {
        slug,
        title: hs.name,
        aliases: [hs.who],
        entry_type: 'herrscher',
        categories: cats,
        verification_status: status,
        navbox_group: 'herrschers-extra',
        sort_key: `H-9${idx + 1}`,
        infobox: [
          { label: '归类', value: '序列之外的律者 / 形态' },
          { label: '宿主/对应人物', value: hs.c && chById.has(hs.c) ? `[[char-${hs.c}|${hs.who}]]` : hs.who },
        ],
        senses: [{ number: 'I', label: '形态释义', definition: hs.p }],
        citations: [],
        meta: { extra: true, who: hs.who },
      },
      `${hs.name}属于序列之外的律者形态，对应人物为 ${hs.c && chById.has(hs.c) ? `[[char-${hs.c}|${hs.who}]]` : hs.who}。\n\n${hs.p}`
    );
  });

  // 8. Divine Keys (13)
  for (const k of D.K) {
    const slug = `key-${String(k.n).padStart(2, '0')}`;
    const status = statusFromFlags(k);
    const cats = ['divine-keys'];
    if (k.q) cats.push('needs-citation');

    const citations: Citation[] = [];
    attachDisp(k.disp, slug, `第${k.n}神之键 · ${k.name}`, citations, cats);

    const hSlug = `herrscher-${String(k.n).padStart(2, '0')}`;
    const infobox: InfoboxRow[] = [
      { label: '序号', value: `第 ${k.n} 神之键` },
      { label: '代号', value: k.code },
      { label: '驱动核心', value: `[[${hSlug}|${k.core}]]` },
      { label: '主要持有者', value: k.hold },
    ];

    writeMarkdown(
      'divine-keys',
      {
        slug,
        title: `第${k.n}神之键 · ${k.name}`,
        title_en: `Divine Key No.${k.n}`,
        aliases: [k.name, k.code].filter((x) => x && x !== '—'),
        entry_type: 'divine_key',
        era: 'pre',
        categories: cats,
        verification_status: status,
        navbox_group: 'divine-keys',
        sort_key: `K-${String(k.n).padStart(2, '0')}`,
        infobox,
        senses: [
          { number: 'I', era: '前文明制作', label: '形态与能力', definition: k.form },
          { number: 'II', era: '流传', label: '持有者沿革', definition: k.hold },
        ],
        citations,
        meta: {
          num: k.n,
          short_name: k.name,
          code: k.code,
          core: k.core,
          form: k.form,
          hold: k.hold,
        },
      },
      `**${k.name}**（代号：${k.code}）是前文明以 [[${hSlug}|${k.core}]] 核心制作的第 ${k.n} 神之键。\n\n## 形态与能力\n\n${k.form}\n\n## 持有者\n\n${k.hold}`
    );
  }

  writeYaml('relations.yaml', relations);
  writeYaml('disputes.yaml', disputes);
  writeYaml('taixu-seven.yaml', D.SEVEN);

  console.log(
    `[honkai3-index] Migrated: ${categories.length} categories, ${eras.length} eras, ${timeline.length} timeline nodes (incl. Taixu), ${D.FAC.length + 1} factions/locations/concepts, ${D.EV.length} events, ${D.CH.length} characters, ${D.H.length + D.HS.length} herrschers, ${D.K.length} divine keys, ${disputes.length} disputes, ${relations.length} relations.`
  );
}

if (process.argv[1] && process.argv[1].includes('migrate-legacy')) {
  migrateHonkai3();
}
