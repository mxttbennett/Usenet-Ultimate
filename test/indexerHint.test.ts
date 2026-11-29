import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { configData } from '../src/config/index.js';
import { buildStreams } from '../src/addon/streamBuilder.js';

const saved = { ...configData } as Record<string, unknown>;

afterEach(() => {
  for (const key of ['streamingMode', 'easynewsMode', 'ultimateFallback', 'economyFallback']) {
    (configData as Record<string, unknown>)[key] = saved[key];
  }
});

const easynewsMeta = { hash: 'h', filename: 'f', ext: '.mkv', dlFarm: 'farm', dlPort: '443', downURL: 'https://en.invalid' };

const build = (indexerName: string | undefined, extra: Record<string, unknown> = {}) => buildStreams({
  allResults: [{ title: 'Movie.2020.1080p.WEB-DL', link: 'https://idx.invalid/a.nzb', size: 2e9, indexerName, age: 1, isSeasonPack: false, ...extra }],
  healthResults: new Map(),
  type: 'movie',
  imdbId: 'tt0000001',
  now: Date.now(),
  runtime: 6000,
} as Parameters<typeof buildStreams>[0]).streams;

for (const mode of ['nzbdav', 'native']) {
  test(`result streams carry the indexer in behaviorHints in ${mode} mode`, () => {
    Object.assign(configData, { streamingMode: mode, ultimateFallback: { enabled: false }, economyFallback: { enabled: false } });
    const [stream] = build('NZBGeek');
    assert.equal(stream.behaviorHints?.indexer, 'NZBGeek');
  });
}

const variants: [string, Record<string, unknown>, Record<string, unknown>][] = [
  ['library result', { streamingMode: 'nzbdav' }, { origin: 'library', libraryVideoPath: '/content/movies/a.mkv' }],
  ['EasyNews NZB result via NZBDav', { streamingMode: 'nzbdav', easynewsMode: 'nzb' }, { easynewsMeta }],
  ['EasyNews NZB result in native mode', { streamingMode: 'native', easynewsMode: 'nzb' }, { easynewsMeta }],
  ['EasyNews DDL result', { streamingMode: 'nzbdav', easynewsMode: 'ddl' }, { easynewsMeta }],
];

for (const [label, config, extra] of variants) {
  test(`${label} carries the indexer in behaviorHints`, () => {
    Object.assign(configData, { ultimateFallback: { enabled: false }, economyFallback: { enabled: false }, ...config });
    const [stream] = build('EasyNews', extra);
    assert.equal(stream.behaviorHints?.indexer, 'EasyNews');
  });
}

test('result streams omit the indexer hint when the indexer is unknown', () => {
  Object.assign(configData, { streamingMode: 'nzbdav', ultimateFallback: { enabled: false }, economyFallback: { enabled: false } });
  const [stream] = build(undefined);
  assert.equal(stream.behaviorHints && 'indexer' in stream.behaviorHints, false);
});
