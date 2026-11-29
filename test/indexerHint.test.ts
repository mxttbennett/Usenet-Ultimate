import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { configData } from '../src/config/index.js';
import { buildStreams } from '../src/addon/streamBuilder.js';

const saved = { ...configData } as Record<string, unknown>;

afterEach(() => {
  for (const key of ['streamingMode', 'ultimateFallback', 'economyFallback']) {
    (configData as Record<string, unknown>)[key] = saved[key];
  }
});

const build = (indexerName: string | undefined) => buildStreams({
  allResults: [{ title: 'Movie.2020.1080p.WEB-DL', link: 'https://idx.invalid/a.nzb', size: 2e9, indexerName, age: 1, isSeasonPack: false }],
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

test('result streams omit the indexer hint when the indexer is unknown', () => {
  Object.assign(configData, { streamingMode: 'nzbdav', ultimateFallback: { enabled: false }, economyFallback: { enabled: false } });
  const [stream] = build(undefined);
  assert.equal(stream.behaviorHints && 'indexer' in stream.behaviorHints, false);
});
