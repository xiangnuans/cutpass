import { getAddress, id, ZeroAddress } from "ethers";
import doc from "./terms.cjs";
export function makeTerms(team, expiry, brand, clip) {
  const participants = [brand, ...team].map((x) => getAddress(x));
  if (
    participants.length !== 4 ||
    participants.includes(ZeroAddress) ||
    new Set(participants).size !== 4
  )
    throw Error("Use four distinct nonzero addresses.");
  const terms = doc.documentTerms(participants.slice(1), expiry, participants[0], clip);
  return { terms, hash: id(JSON.stringify(terms)) };
}
export function checkCode(actual, app) {
  if (actual.length !== app.runtime.length) return false;
  const mask = (s) =>
    app.slots.reduce(
      (code, { start, length }) =>
        code.slice(0, 2 + 2 * start) + "0".repeat(length * 2) + code.slice(2 + 2 * (start + length)),
      s.toLowerCase(),
    );
  return mask(actual) === mask(app.runtime);
}
export function preview(budget, rates, mask) {
  if (
    !Number.isInteger(budget) ||
    budget < 0 ||
    budget > 2000 ||
    rates.length !== 3 ||
    rates.some((r) => r.length !== 2 || r.some((n) => !Number.isInteger(n) || n < 0 || n > 2000))
  )
    throw Error("Check input");
  const tier =
    mask === 7 ? [1, 0].find((i) => rates.reduce((sum, r) => sum + r[i], 0) <= budget) : undefined;
  const days = tier === 1 ? 90 : tier === 0 ? 30 : 0,
    paid = rates.map((r) => r[tier] ?? 0),
    total = paid.reduce((a, b) => a + b, 0);
  return { days, paid, total, refund: 2000 - total };
}
export function canRun({ days, at }, media, region, now) {
  if (!days) return "unlicensed";
  if (!media) return "wrongCut";
  if (region !== "JP") return "wrongRegion";
  if (now < at || now >= at + 86400 * days) return "expired";
  return "pass";
}
