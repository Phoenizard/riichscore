// Used once after deployment. Credentials arrive on stdin and are never saved.
import { readFileSync } from 'node:fs';
const seeds = JSON.parse(readFileSync(new URL('../data/initial-matches.json', import.meta.url), 'utf8'));
if (process.stdin.isTTY) process.stdin.setRawMode(true);
process.stdin.setEncoding('utf8');
console.log('Ready for private Site URL and credential JSON on stdin (input is hidden).');
let input = '';
process.stdin.on('data', async chunk => {
  input += chunk;
  if (!input.includes('\n')) return;
  process.stdin.pause();
  try {
    const { url, token } = JSON.parse(input.trim());
    if (!url.startsWith('https://riichscore.') || new URL(url).hostname.endsWith('.chatgpt.site') === false) throw Error('Unexpected Site URL');
    const headers = { 'Content-Type': 'application/json', 'OAI-Sites-Authorization': `Bearer ${token}` };
    const response = await fetch(`${url}/api/matches`, { method: 'POST', headers, body: JSON.stringify(seeds) });
    if (!response.ok) throw Error(`Import HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
    const verify = await fetch(`${url}/api/matches`, { headers });
    if (!verify.ok) throw Error(`Readback HTTP ${verify.status}`);
    const matches = await verify.json();
    for (const seed of seeds) {
      const stored = matches.find(m => m.id === seed.id);
      if (!stored || stored.date !== seed.date || stored.mode !== seed.mode || stored.seatsKnown !== seed.seatsKnown || JSON.stringify(stored.players) !== JSON.stringify(seed.players)) throw Error(`Readback mismatch: ${seed.id}`);
    }
    console.log(JSON.stringify({ imported: seeds.length, totalStored: matches.length, verified: true }));
    process.exit(0);
  } catch (error) { console.error(error.message); process.exit(1); }
});
