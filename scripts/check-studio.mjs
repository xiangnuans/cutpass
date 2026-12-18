// Local API regression suite. No remote transactions.
import assert from "node:assert/strict";
import fs from "node:fs";
const origin = "http://127.0.0.1:" + Number(process.env.PORT || 4278);
async function send(action, args = {}) {
  const res = await fetch(origin + "/api", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...args }),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
const rates = [
  [420, 600],
  [300, 420],
  [220, 300],
];
const results = [];
for (const [cap, missing, days, payouts] of [
  [1000, false, 30, [420, 300, 220]],
  [1400, false, 90, [600, 420, 300]],
  [939, false, 0, [0, 0, 0]],
  [1400, true, 0, [0, 0, 0]],
]) {
  const t = await send("start", { cap, rates, missing });
  assert.equal(t.chainId, 31337);
  assert.equal(t.mask, missing ? 5 : 7);
  const order = t.order;
  if (missing) {
    await assert.rejects(send("resolve", { order }), /MissingSignatures/);
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, t.terms.expiry * 1000 - Date.now()) + 1100),
    );
  }
  const output = await send("resolve", { order });
  assert.equal(output.days, days);
  assert.equal(output.refunded, missing);
  const reads = [];
  for (let role = 0; role <= 5; role++) reads.push(await send("receipt", { order, role }));
  assert.deepEqual(
    reads.slice(1, 4).map((r) => r.amount),
    payouts,
  );
  assert.equal(
    reads[0].total,
    payouts.reduce((a, b) => a + b, 0),
  );
  assert.equal(reads[0].total + reads[0].refund, 2000);
  assert.equal(reads[4].days, days);
  assert.equal(reads[5].denied, missing ? null : true);
  const proof = await send("verify", { order });
  assert(proof.valid);
  assert.equal(proof.receipts.length, missing ? 5 : 7);
  assert.deepEqual(await send("resolve", { order }), output);
  results.push({ cap, missing, days, reads, terms: t.terms, proof });
  console.log("ok", cap, missing, days, proof.receipts.length);
}
fs.writeFileSync(
  "evidence/local.json",
  JSON.stringify({ network: "local-only FHEVM mock 31337", results }, null, 2),
);
