import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { settle, standings, validateMatch, handPoints, type Match } from './scoring.ts';

const seeds = JSON.parse(readFileSync(new URL('../data/initial-matches.json', import.meta.url), 'utf8')).map(validateMatch) as Match[];
const game = (scores: number[], mode: 3 | 4 = 4): Match => ({ id: 'test', date: '2026-10-10', mode, seatsKnown: true, players: scores.map((score, i) => ({ name: 'ABCD'[i], score })) });

test('five photographed games retain raw scores, negative scores, and expected totals', () => {
  assert.equal(seeds.length, 5);
  for (const m of seeds) assert.equal(settle(m).reduce((n, p) => n + p.points, 0), 0);
  assert.deepEqual(standings(seeds, 4).map(p => [p.name, p.points, p.games]), [
    ['kirin', 1447, 5], ['Ferrocene', 104, 1], ['dd', -189, 5], ['凤凰', -354, 4], ['托托', -1008, 5],
  ]);
  assert.equal(seeds[2].players[3].score, -1000);
  assert.equal(seeds[4].players[1].score, -2400);
});

test('M league two-way and three-way ties share bonuses exactly; seat order gets remainder', () => {
  assert.deepEqual(settle(game([30000, 30000, 20000, 20000])).map(p => p.points), [300, 300, -300, -300]);
  assert.deepEqual(settle(game([30000, 30000, 30000, 10000])).map(p => p.points), [167, 167, 166, -500]);
  assert.deepEqual(settle(game([25000, 25000, 25000, 25000])).map(p => p.points), [0, 0, 0, 0]);
});

test('sanma base is 35000; same raw scores break by starting seats', () => {
  assert.deepEqual(settle(game([45000, 35000, 25000], 3)).map(p => p.points), [250, 0, -250]);
  assert.deepEqual(settle(game([35000, 35000, 35000], 3)).map(p => p.points), [150, 0, -150]);
  assert.deepEqual(standings(seeds, 3), []);
});

test('standings change after edit/delete without mixing modes', () => {
  const three = game([45000, 35000, 25000], 3);
  assert.deepEqual(standings([...seeds, three], 4), standings(seeds, 4));
  assert.equal(standings([...seeds, three], 3)[0].points, 250);
  assert.equal(standings(seeds.slice(0, 4), 4).find(p => p.name === 'dd')!.points, 435);
});

test('entry validation allows zero and negative scores, rejects duplicate names, bad sums and dates', () => {
  validateMatch(game([50000, 30000, 21000, -1000]));
  validateMatch(game([50000, 30000, 20000, 0]));
  assert.throws(() => validateMatch(game([50000, 30000, 20000, 100])));
  const repeated = game([25000, 25000, 25000, 25000]); repeated.players[1].name = 'A';
  assert.throws(() => validateMatch(repeated));
  assert.throws(() => validateMatch({ ...game([25000, 25000, 25000, 25000]), date: '2026-02-30' }));
  assert.throws(() => validateMatch({ ...game([25000, 25000, 25000, 25000]), seatsKnown: false }));
});

test('fu/han lookup distinguishes kiriage, dealer, mangan and counted yakuman', () => {
  assert.deepEqual(handPoints(30, 1, 4, false), { ron: 1000, child: 300, dealer: 500 });
  assert.deepEqual(handPoints(30, 4, 4, false), { ron: 8000, child: 2000, dealer: 4000 });
  assert.equal(handPoints(60, 3, 4, true).ron, 12000);
  assert.equal(handPoints(30, 4, 3, false).ron, 7700);
  assert.equal(handPoints(60, 3, 3, true).ron, 11600);
  assert.equal(handPoints(30, 13, 4, false).ron, 24000);
  assert.equal(handPoints(30, 13, 3, false).ron, 32000);
});

test('player history uses existing settlements, inclusive dates, stable same-day order, and separate modes', async () => {
  const { playerResults } = await import('./scoring.ts');
  const rows = playerResults(seeds, 'kirin', 4, '2026-10-09', '2026-10-09');
  assert.equal(rows.length, 5);
  assert.equal(rows.at(-1)!.cumulative, 1447);
  assert.deepEqual(rows.map(r => r.match.id), seeds.map(m => m.id));
  assert.equal(rows.reduce((sum, r) => sum + r.player.averageRank, 0) / rows.length, 1.8);
  assert.deepEqual(playerResults(seeds, 'kirin', 3), []);
  assert.deepEqual(playerResults(seeds, 'kirin', 4, '2026-10-10'), []);
  assert.deepEqual(playerResults(seeds, 'missing', 4), []);
  const tie = playerResults([game([30000, 30000, 20000, 20000])], 'B', 4)[0];
  assert.equal(tie.tied, true);
  assert.equal(tie.player.rank, 1);
  assert.equal(tie.player.averageRank, 1.5);
  assert.equal(playerResults(seeds.slice(0, 4), 'kirin', 4).at(-1)!.cumulative, 1367);
});

test('opponent stats count only shared games and reverse wins/losses and score gaps', async () => {
  const { playerResults, opponentResults } = await import('./scoring.ts');
  const rivals = opponentResults(playerResults(seeds, 'kirin', 4));
  assert.equal(rivals.length, 4);
  const dd = rivals.find(p => p.name === 'dd')!;
  assert.deepEqual(dd, { name: 'dd', games: 5, wins: 4, draws: 0, losses: 1, grudge: -1636 });
  assert.deepEqual(rivals.find(p => p.name === 'Ferrocene'), { name: 'Ferrocene', games: 1, wins: 0, draws: 0, losses: 1, grudge: 597 });
  assert.equal(rivals[0].name, 'Ferrocene');
  const reverse = opponentResults(playerResults(seeds, 'dd', 4)).find(p => p.name === 'kirin')!;
  assert.equal(reverse.grudge, -dd.grudge);
  assert.equal(reverse.wins, dd.losses);
  assert.equal(reverse.losses, dd.wins);
  for (const p of rivals) assert.equal(p.wins + p.draws + p.losses, p.games);
  assert.equal(opponentResults(playerResults(seeds.slice(0, 4), 'kirin', 4)).find(p => p.name === 'dd')!.grudge, -932);
});

test('opponent stats honor date/mode selection and each modes tie rules', async () => {
  const { playerResults, opponentResults } = await import('./scoring.ts');
  const four = game([30000, 30000, 30000, 10000]);
  const three = { ...game([35000, 35000, 35000], 3), date: '2026-10-11' };
  const all = [...seeds, four, three];
  assert.deepEqual(opponentResults(playerResults(all, 'A', 4, '2026-10-10', '2026-10-10')).find(p => p.name === 'C'),
    { name: 'C', games: 1, wins: 0, draws: 1, losses: 0, grudge: -1 });
  assert.deepEqual(opponentResults(playerResults(all, 'B', 3)).find(p => p.name === 'A'),
    { name: 'A', games: 1, wins: 0, draws: 0, losses: 1, grudge: 150 });
  assert.deepEqual(opponentResults(playerResults(all, 'A', 3, '', '2026-10-10')), []);
  assert.deepEqual(opponentResults(playerResults(all, 'missing', 4)), []);
});
