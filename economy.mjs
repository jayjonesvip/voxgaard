// Jayvox collects the full round trip on the mainland.
export const paymentSeconds = 1.9, tipCost = 2, catchInterval = 30, maxCatch = 6;
export function fare(trust) {
  if (trust < 50) return null;
  return trust >= 100 ? 2 : trust >= 85 ? 4 : trust >= 70 ? 6 : 8;
}

// Fieldstone is building stone. "stone" and "silver" are saved relic IDs.
export const cargo = ["hacksilver", "timber", "fieldstone", "seeds", "leather"];
export const stores = ["iron", "bread", "tonic", "fish", ...cargo];
export const emptyCargo = () => Object.fromEntries(cargo.map((k) => [k, 0]));
export const validCargo = (c) =>
  c &&
  typeof c === "object" &&
  Object.keys(c).length === cargo.length &&
  cargo.every(
    (k) =>
      Object.hasOwn(c, k) &&
      Number.isInteger(c[k]) &&
      c[k] >= 0 &&
      c[k] <= 1e10,
  );
export const label = (k) =>
  k === "fieldstone" ? "stone" : k === "seeds" ? "seed pouch" : k;
export const plans = [
  { timber: 4, iron: 1 },
  { timber: 8, iron: 2, hacksilver: 10 },
  { fieldstone: 16, timber: 6, iron: 2 },
  { timber: 6, fieldstone: 4, seeds: 4 },
  { timber: 8, iron: 2, hacksilver: 20 },
  { timber: 10, iron: 4, leather: 2, hacksilver: 25 },
  { fieldstone: 14, timber: 6 },
  { timber: 16, fieldstone: 10, iron: 4, hacksilver: 40 },
  { timber: 8, iron: 1, hacksilver: 12 },
  { timber: 4, leather: 3, hacksilver: 10 },
  { leather: 2, hacksilver: 22 },
  { timber: 2, iron: 3, hacksilver: 10 },
  { fieldstone: 16, timber: 4, iron: 2 },
  { timber: 8, seeds: 2, iron: 1 },
  { timber: 4, hacksilver: 24 },
  { timber: 12, fieldstone: 6, iron: 3, hacksilver: 15 },
];
export const fullHome = (1 << plans.length) - 1;
const available = (h, i) =>
  Number.isInteger(i) &&
  i >= 0 &&
  i < plans.length &&
  !(h.built & (1 << i)) &&
  (i === 0 || !!(h.built & 1));
export const reserved = (h, i, k) => h.deposits?.[i]?.[k] ?? 0;
export const affordable = (h, i, bag) =>
  available(h, i) &&
  Object.entries(plans[i]).every(([k, n]) => bag[k] >= n - reserved(h, i, k));
// Materials remain separate from chest stock. A negative transfer returns them.
export function contribute(h, i, bag, k, amount) {
  if (
    !available(h, i) ||
    !Object.hasOwn(plans[i], k) ||
    !Number.isInteger(amount) ||
    !amount
  )
    return false;
  const next = reserved(h, i, k) + amount;
  if (
    next < 0 ||
    next > plans[i][k] ||
    !(bag[k] >= amount) ||
    bag[k] - amount > 1e10
  )
    return false;
  bag[k] -= amount;
  h.deposits ??= {};
  const row = (h.deposits[i] ??= {});
  if (next) row[k] = next;
  else delete row[k];
  if (!Object.keys(row).length) delete h.deposits[i];
  return true;
}
export function validDeposits(h) {
  const plain = (o) => o && typeof o === "object" && !Array.isArray(o);
  return (
    plain(h.deposits) &&
    Object.entries(h.deposits).every(
      ([id, row]) =>
        id === String(Number(id)) &&
        available(h, Number(id)) &&
        plain(row) &&
        Object.keys(row).length > 0 &&
        Object.entries(row).every(
          ([key, n]) =>
            Object.hasOwn(plans[id], key) &&
            Number.isInteger(n) &&
            n > 0 &&
            n <= plans[id][key],
        ),
    )
  );
}
export function construct(h, i, bag) {
  if (!affordable(h, i, bag)) return false;
  for (const [k, n] of Object.entries(plans[i]))
    bag[k] -= n - reserved(h, i, k);
  if (h.deposits) delete h.deposits[i];
  h.built |= 1 << i;
  if (i === 3) h.garden = Date.now();
  if (i === 4) h.trap = Date.now();
  return true;
}
// One weighed piece is the minimum unit. Keep every bid below the lowest ask.
const prices = {
  timber: 6,
  fieldstone: 6,
  seeds: 10,
  bread: 6,
  fish: 6,
  iron: 10,
  leather: 10,
  tonic: 15,
};
export const merchants = {
  1: ["fish"],
  2: ["bread", "seeds"],
  3: ["fieldstone", "timber"],
  4: ["tonic", "seeds", "fieldstone", "timber"],
  5: ["leather"],
  6: ["bread", "seeds"],
  7: ["iron"],
  8: ["leather"],
  9: ["timber"],
  14: ["bread"],
  15: ["timber"],
  16: ["leather"],
};
export const rate = (trust) =>
  trust <= 25 ? 0 : trust < 50 ? 125 : trust < 75 ? 100 : trust < 90 ? 90 : 80;
export function quote(key, trust, sell) {
  const percent = rate(trust);
  if (!percent || !Object.hasOwn(prices, key)) return 0;
  return sell
    ? Math.floor((prices[key] * (150 - percent)) / 100)
    : Math.round((prices[key] * percent) / 100);
}
export function exchange(bag, actor, trust, key, sell) {
  const stock = merchants[actor.id],
    cost = quote(key, trust, sell);
  if (
    !cost ||
    !stock ||
    actor.personalTrust !== 100 ||
    (!sell && !stock.includes(key))
  )
    return false;
  if (sell ? bag[key] < 1 : bag.hacksilver < cost) return false;
  bag[key] += sell ? -1 : 1;
  bag.hacksilver += sell ? cost : -cost;
  return true;
}
export const silverRange = (level, troll) =>
  troll ? [100, 150] : level < 3 ? [1, 3] : level < 8 ? [3, 6] : [5, 10];
export const rollSilver = ([a, b], random = Math.random) =>
  a + Math.floor(random() * (b - a + 1));
export const dropLimits = {
  hacksilver: 150,
  timber: 2,
  fieldstone: 2,
  seeds: 1,
  iron: 6,
  bread: 1,
  tonic: 1,
};
