import type { WikiConfig } from './shared/types';

export const wikiConfig: WikiConfig = {
  id: 'honkai3-index',
  title: '崩坏3 中文维基词典',
  subtitle: 'Honkai Impact 3rd Encyclopedia & Lexicon',
  tagline: '按维基百科分类体系与牛津词典引证规范整理的《崩坏3》中文设定资料库',
  basePath: '/honkai3-index/',
  repoUrl: 'https://github.com/beichendu322-debug/honkai3-index',
  repoBranch: 'main',
  disclaimer:
    '非官方同人整理。《崩坏3》及相关名称归米哈游所有；文字为概述，不含官方原文与官方图片。标“待核”的说法还需对照游戏原文核对；标“待补”的条目正文待补全。',
  sisterWiki: {
    title: '战锤40k 中文维基词典',
    description: '同架构姊妹维基：从科技黑暗时代到 M42 的帝国编年、二十军团与装备索引。',
    url: 'https://beichendu322-debug.github.io/wh40k-wiki/',
    localUrl: 'http://localhost:5173/',
  },
  featuredSlug: 'faction-taixu',
  entryOfTheDaySlug: 'herrscher-13',
  latestSlugs: ['event-p2-end', 'event-p2-open', 'event-sa'],
  entryTypeLabels: {
    faction: '势力组织',
    character: '人物',
    event: '重大事件',
    location: '世界与地点',
    concept: '崩坏概念',
    herrscher: '律者',
    divine_key: '神之键',
    article: '条目',
  },
  navboxTitles: {
    'factions-all': '《崩坏3》主要势力与组织',
    'herrschers-seq': '十四位序列律者',
    'herrschers-extra': '序列之外的律者与形态',
    'divine-keys': '十三把神之键',
    'taixu-sect': '太虚剑派与太虚七剑',
  },
  defaultTableKey: 'herrschers',
  hasGallery: false,
  hasRelationGraph: true,
};
