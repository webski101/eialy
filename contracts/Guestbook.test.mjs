// Local test against an in-memory EVM:  npm i --no-save ganache@7 && node contracts/Guestbook.test.mjs
import ganache from 'ganache';
import { createWalletClient, createPublicClient, custom } from 'viem';
import { readFileSync } from 'fs';
const { abi, bytecode } = JSON.parse(readFileSync(new URL('./Guestbook.json', import.meta.url), 'utf8'));
const provider = ganache.provider({ logging: { quiet: true }, chain: { hardfork: 'shanghai' } });
const [a, b] = await provider.request({ method: 'eth_accounts' });
const chain = { id: 1337, name: 'g', nativeCurrency: { name: 'E', symbol: 'E', decimals: 18 }, rpcUrls: { default: { http: ['x'] } } };
const w = createWalletClient({ chain, transport: custom(provider) });
const p = createPublicClient({ chain, transport: custom(provider) });
const h = await w.deployContract({ abi, bytecode, account: a, gas: 3000000n });
const rc = await p.waitForTransactionReceipt({ hash: h }); const addr = rc.contractAddress;
const assert = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } else console.log('ok', m); };
assert(Number(await p.readContract({ address: addr, abi, functionName: 'count' })) === 0, 'count starts at 0');
assert((await p.readContract({ address: addr, abi, functionName: 'recent', args: [50n] })).length === 0, 'recent empty');
for (const [acct, msg] of [[a, 'first!'], [b, 'cool page'], [a, 'third']]) {
  await p.waitForTransactionReceipt({ hash: await w.writeContract({ address: addr, abi, functionName: 'sign', args: [msg], account: acct, gas: 500000n }) });
}
const r = await p.readContract({ address: addr, abi, functionName: 'recent', args: [2n] });
assert(r.length === 2 && r[0].message === 'third' && r[1].message === 'cool page' && r[1].signer.toLowerCase() === b, 'recent newest first');
assert(Number(await p.readContract({ address: addr, abi, functionName: 'count' })) === 3, 'count 3');
const logs = await p.getContractEvents({ address: addr, abi, eventName: 'Signed', fromBlock: 0n });
assert(logs.length === 3 && logs[0].args.message === 'first!', 'events emitted');
for (const bad of ['', 'x'.repeat(281)]) {
  let threw = false;
  try { await p.simulateContract({ address: addr, abi, functionName: 'sign', args: [bad], account: a }); } catch { threw = true; }
  assert(threw, `rejects length ${bad.length}`);
}
assert((await p.readContract({ address: addr, abi, functionName: 'recent', args: [99n] })).length === 3, 'recent clamps n');
process.exit(0);
