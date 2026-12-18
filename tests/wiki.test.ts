import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildWiki } from '../scripts/build-wiki';
import { searchEntries, suggestEntries } from '../src/lib/search';
import type { CategoryNode, CompiledEntry, MainPageData, SearchIndexItem } from '../shared/types';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public', 'wiki-data');

describe('honkai3-index compiler, corrected taxonomy & bilingual search', () => {
  it('compiles all migrated entries losslessly', () => {
    const res = buildWiki(ROOT);
    expect(res.entriesCount).toBe(92); // 13+1 fac/loc/concept + 13 events + 33 chars + 19 herrschers + 13 divine keys
    expect(res.categoriesCount).toBe(25);
    expect(res.timelineCount).toBe(38); // 23 main + 15 Taixu
    expect(res.disputesCount).toBe(3);
    expect(res.tablesCount).toBe(3);
  });

  it('fixes directory taxonomy: 太虚剑派 under Factions, 太虚山 & 瓯夏市 under Locations, 终焉之茧 under Concepts', () => {
    const cats = JSON.parse(fs.readFileSync(path.join(OUT, 'categories.json'), 'utf8')) as {
      tree: CategoryNode[];
      by_slug: Record<string, CategoryNode>;
    };

    const taixu = JSON.parse(
      fs.readFileSync(path.join(OUT, 'entries', 'faction-taixu.json'), 'utf8')
    ) as CompiledEntry;
    expect(taixu.entry_type).toBe('faction');
    expect(taixu.breadcrumbs.map((b) => b.slug)).toEqual(['factions', 'factions-current']);
    expect(cats.by_slug['factions-current'].entries.some((e) => e.slug === 'faction-taixu')).toBe(true);

    // Locations cleanly separated from factions
    const locSlugs = cats.by_slug['locations'].entries.map((e) => e.slug);
    expect(locSlugs).toEqual(expect.arrayContaining(['loc-taixu', 'loc-ousia', 'loc-mars']));

    // Honkai concepts cleanly separated from factions
    const conceptSlugs = cats.by_slug['honkai-concepts'].entries.map((e) => e.slug);
    expect(conceptSlugs).toEqual(expect.arrayContaining(['concept-honkai', 'concept-cocoon']));

    // Herrschers & Divine Keys
    expect(cats.by_slug['herrschers'].entries.length).toBe(19);
    expect(cats.by_slug['divine-keys'].entries.length).toBe(13);
  });

  it('preserves disputes, relations, and stub/needs_citation maintenance counts', () => {
    const k1 = JSON.parse(
      fs.readFileSync(path.join(OUT, 'entries', 'key-01.json'), 'utf8')
    ) as CompiledEntry;
    expect(k1.disputes.length).toBe(1);
    expect(k1.disputes[0].topic).toContain('第一神之键');

    const fuhua = JSON.parse(
      fs.readFileSync(path.join(OUT, 'entries', 'char-fuhua.json'), 'utf8')
    ) as CompiledEntry;
    expect(fuhua.relations.length).toBeGreaterThanOrEqual(8);
  });

  it('supports bilingual CN/EN instant autocomplete and full-text search', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(OUT, 'search-index.json'), 'utf8')) as SearchIndexItem[];
    expect(suggestEntries(idx, 'Kevin').some((i) => i.slug === 'char-kevin')).toBe(true);
    expect(searchEntries(idx, '太虚剑派').some((h) => h.item.slug === 'faction-taixu')).toBe(true);
    expect(searchEntries(idx, '天火圣裁').some((h) => h.item.slug === 'key-07')).toBe(true);
    expect(searchEntries(idx, '琪亚娜').some((h) => h.item.slug === 'char-kiana')).toBe(true);
  });

  it('generates valid Main Page payload with maintenance counts', () => {
    const mp = JSON.parse(fs.readFileSync(path.join(OUT, 'mainpage.json'), 'utf8')) as MainPageData;
    expect(mp.stats.total_entries).toBe(92);
    expect(mp.stats.needs_citation_count).toBeGreaterThan(0);
    expect(mp.stats.stub_count).toBeGreaterThan(0);
    expect(mp.featured_article?.slug).toBe('faction-taixu');
  });
});
