const { Contract, id, getAddress } = require("ethers");
const assert = require("node:assert/strict");
const { clip } = require("./terms.cjs");
// Only public fields. The caller supplies the expected contract, chain and film.
async function verify(provider, abi, expected, report) {
  const { terms, receipts } = report;
  const order = getAddress(expected.order);
  assert.equal(getAddress(report.contract || report.order), order);
  assert.equal(BigInt(await provider.send("eth_chainId", [])), BigInt(expected.chain));
  assert.equal(terms.sha256, clip, "Wrong media");
  const c = new Contract(order, abi, provider);
  const digest = id(JSON.stringify(terms));
  assert.equal(digest, report.hash);
  assert.equal(digest, await c.terms());
  assert.equal(terms.brand, await c.brand());
  assert.equal(terms.expiry, Number(await c.deadline()));
  const mask = Number(await c.signedMask()),
    phase = Number(await c.phase());
  assert([2, 3].includes(phase), "Unresolved order");
  if (phase === 2) assert.equal(mask, 7);
  const steps = new Map();
  for (const r of receipts) {

    const step = { reserve: "lock", "share tier": "share", expired: "expiry" }[r.step] || r.step;
    assert(!steps.has(step), "Duplicate receipt");
    steps.set(step, r);
  }
  async function check(step, signer, method, args = []) {
    const entry = steps.get(step);
    assert(entry, "Missing receipt " + step);
    steps.delete(step);
    const tx = await provider.getTransaction(entry.hash);
    const rx = await provider.getTransactionReceipt(entry.hash);
    assert(tx && rx && rx.status === 1 && tx.blockHash === rx.blockHash);
    assert.equal(rx.blockNumber, entry.block);
    if (signer) assert.equal(tx.from, signer, "Signer mismatch");
    if (!method) {
      assert.equal(rx.contractAddress, order);
      return;
    }
    assert.equal(tx.to, order);
    const call = c.interface.parseTransaction({ data: tx.data });
    assert.equal(call.name, method);
    args.forEach((arg, i) => assert.equal(call.args[i], arg));
  }
  await check("deploy", terms.brand);
  await check("lock", terms.brand, "lock", [digest]);
  for (let i = 0; i < 3; i++) {
    assert.equal(terms.team[i], await c.creators(i));
    const gas = steps.get("test gas " + i);
    if (gas) {
      const tx = await provider.getTransaction(gas.hash);
      const rx = await provider.getTransactionReceipt(gas.hash);
      assert(tx && rx && rx.status === 1 && tx.blockHash === rx.blockHash, "Unconfirmed gas");
      assert.equal(rx.blockNumber, gas.block);
      assert.equal(tx.from, terms.brand);
      assert.equal(tx.to, terms.team[i]);
      assert(tx.value > 0n && tx.data === "0x", "Expected a simple gas transfer");
      steps.delete(gas.step);
    }
    if (mask & (1 << i)) await check("sign " + i, terms.team[i], "sign", [BigInt(i), digest]);
  }
  if (phase === 2) {
    await check("settle", null, "settle");
    if (steps.has("share")) await check("share", terms.brand, "sharePass");
  } else await check("expiry", null, "expire");
  assert.equal(steps.size, 0, "Unexpected step");
  return { order, mask, checked: true, phase: phase === 2 ? "cleared (tier private)" : "expired" };
}
module.exports = { verify };
