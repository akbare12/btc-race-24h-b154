import { runBars } from './vendor/makefun-bars.ts';
/* Vol-Scaled True-Anchor Washout Sniper V136-24h: one washout, three staged chunks of $221, latch arming, client_id fill matching. */
const SYM = 'CBBTC';
const MIC = 1000000n;
const KVOL = 3.8, OFF = 79, CHUNK = 221n * MIC, MICRO = 1500000n;
const closes: number[] = [];
let open0 = 0, armed = false, trough = 0, troughBar = -1, trigBar = -1, stage = 0, entered = false, shots = 0, lastSell = -10000, pendStage = 0, peak = 0n, trades = 0, insDone = false;
const mean = (a: number[]): number => a.reduce((s, v) => s + v, 0) / a.length;
const maxOf = (a: number[]): number => a.reduce((m, v) => (v > m ? v : m), 0);
function vol60(): number { const rs: number[] = []; for (let k = Math.max(1, closes.length - 120); k < closes.length; k++) rs.push((closes[k] - closes[k - 1]) / closes[k - 1]); return Math.sqrt(mean(rs.map((r) => r * r))) * Math.sqrt(60) * 10000; }
function resetSetup(): void { armed = false; trough = 0; troughBar = -1; trigBar = -1; stage = 0; entered = false; pendStage = 0; }
await runBars({
  onBatch(state, batch) {
    const i = state.seq - state.warmupBars;
    for (const f of batch.fills) {
      if (f.status === 'filled') {
        trades++;
        if (f.side === 'sell' && f.client_id.startsWith('x')) { shots++; lastSell = i; peak = 0n; resetSetup(); }
        else if (f.side === 'buy') { const m = /^t(\d+)s(\d+)/.exec(f.client_id); if (m) { const s = Number(m[2]); if (s > stage) stage = s; if (s === pendStage) pendStage = 0; } }
      } else if (f.status === 'rejected' && f.client_id.startsWith('t')) { const m = /^t(\d+)s(\d+)/.exec(f.client_id); if (m && Number(m[2]) === pendStage) pendStage = 0; }
    }
    if (state.warmingUp) return [];
    const bc = batch.bars.find((b) => b.symbol === SYM);
    if (bc && open0 === 0) open0 = Number(bc.o);
    const cl = state.close(SYM);
    if (cl === null) return [];
    const c = Number(cl);
    closes.push(c);
    const n = closes.length;
    if (n < 50) return [];
    const max480 = maxOf(closes.slice(-480));
    const sma360 = mean(closes.slice(-360));
    const anchor = Math.min(open0, sma360);
    const dynDip = Math.max(130, KVOL * vol60());
    const dropHi = (1 - c / max480) * 10000;
    const r5 = ((c - closes[n - 6]) / closes[n - 6]) * 10000;
    const r30 = ((c - closes[n - 31]) / closes[n - 31]) * 10000;
    if (!armed && shots < 2 && i >= 60 && i <= 1350 && (shots === 0 || i - lastSell >= 120) && dropHi >= dynDip && c <= anchor * (1 - OFF / 10000)) { armed = true; trough = c; troughBar = i; }
    if (armed && c < trough) { trough = c; troughBar = i; }
    const held = state.positions.get(SYM);
    const val = held ? state.value(SYM, held.qty) : 0n;
    const holding = held !== undefined && held.qty > 0n && val >= 1000000n;
    const cost = held ? held.cost : 0n;
    const gain = holding && cost > 0n ? ((val - cost) * 10000n) / cost : 0n;
    if (holding) {
      if (gain > peak) peak = gain;
      if (gain <= -145n || gain >= 248n || (peak >= 130n && gain <= peak - 80n)) return [{ side: 'sell', symbol: SYM, qty: held.qty, max_slippage_bps: 100, client_id: `x${i}` }];
    } else peak = 0n;
    if (entered && trigBar >= 0 && i - trigBar > 10 && stage < 3) resetSetup();
    if (!holding && armed && stage === 0 && pendStage === 0 && i >= 60 && i <= 1350 && trough > 0 && i - troughBar >= 8 && ((c - trough) / trough) * 10000 >= 20 && r5 > 0 && r30 >= -40 && state.cash >= CHUNK) {
      const cid = trigBar < 0 ? `t${i}s1` : `t${trigBar}s1r${i}`;
      if (trigBar < 0) { entered = true; trigBar = i; }
      pendStage = 1;
      return [{ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: 30, client_id: cid }];
    }
    if (entered && stage > 0 && stage < 3 && pendStage === 0 && trigBar >= 0 && i - trigBar <= 10 && state.cash >= CHUNK) {
      pendStage = stage + 1;
      return [{ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: 30, client_id: `t${trigBar}s${stage + 1}r${i}` }];
    }
    if (i === 1436 && trades === 0 && !insDone && state.cash >= 2000000n) { insDone = true; return [{ side: 'buy', symbol: SYM, notional_quote_units: MICRO, max_slippage_bps: 30, client_id: `m${i}` }]; }
    return [];
  },
});
