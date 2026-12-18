// End-to-end testnet runner. Public test fixtures only. Never reads user wallets.
import actors from "./actors.cjs";
import meta from "./terms.cjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import {
  JsonRpcProvider,
  ContractFactory,
  Contract,
  formatEther,
  parseUnits,
  getCreateAddress,
} from "ethers";
import { makeSDK, seal, readAs } from "./zama.mjs";
const rpc = process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com";
const provider = new JsonRpcProvider(rpc, 97, {
  batchMaxCount: 1,
  staticNetwork: true,
  cacheTimeout: -1,
});
const [brand, ...team] = actors().map((w) => w.connect(provider));
const app = JSON.parse(fs.readFileSync("build/bsc.json"));
const output = process.env.CUTPASS_RUN_FILE || "evidence/bsc-97.json";
const people = team.slice(0, 3).map((w) => w.address);
const sdks = new Map();
function sdk(w) {
  if (!sdks.has(w.address)) sdks.set(w.address, makeSDK(w, rpc));
  return sdks.get(w.address);
}
async function main() {
  assert.equal(BigInt(await provider.send("eth_chainId", [])), 97n);
  const bal = await provider.getBalance(brand.address);
  const gasPrice = (await provider.getFeeData()).gasPrice;
  const factory = new ContractFactory(app.abi, app.bytecode, brand);
  const cached = fs.existsSync(output) ? JSON.parse(fs.readFileSync(output)) : null;
  const expiry = cached?.terms?.expiry ?? (await provider.getBlock("latest")).timestamp + 86400;
  const { terms, hash } = meta.manifest(people, expiry, brand.address);
  const predicted = getCreateAddress({
    from: brand.address,
    nonce: await provider.getTransactionCount(brand.address),
  });
  const data = (await factory.getDeployTransaction(people, hash, expiry)).data;
  const deployGas = await provider
    .estimateGas({ from: brand.address, data, gasPrice: 0n })
    .catch((e) => {
      console.warn("Estimate:", e.shortMessage);
      return null;
    });
  console.log({
    chain: 97,
    brand: brand.address,
    tBNB: formatEther(bal),
    gasPrice: String(gasPrice),
    deployGas: String(deployGas),
    expected: cached?.contract || predicted,
  });
  if (!process.argv.includes("--run")) return;
  assert(gasPrice > 0n && gasPrice <= parseUnits("10", "gwei"), "Check gas before continuing");
  const record = cached || { network: 97, contract: predicted, terms, hash, receipts: [] };
  assert.equal(record.hash, hash, "Different test actors or media");
  if (record.verified) {
    console.log("Already verified", record.contract);
    return;
  }
  const save = () => {
    fs.writeFileSync(output + ".tmp", JSON.stringify(record, null, 2));
    fs.renameSync(output + ".tmp", output);
  };
  async function tx(step, pending) {
    const sent = await pending;
    record.pending = { step, hash: sent.hash };
    save();
    await confirm();
  }
  async function confirm() {
    const { step, hash } = record.pending;
    const r = await provider.waitForTransaction(hash, 1, 90000);
    if (!r || r.status !== 1) throw Error("Check receipt for " + hash);
    record.receipts.push({
      step,
      hash,
      block: r.blockNumber,
      gasUsed: String(r.gasUsed),
      url: "https://testnet.bscscan.com/tx/" + hash,
    });
    delete record.pending;
    save();
    console.log(step, hash);
  }
  if (record.pending) await confirm();
  if (!record.receipts.length) {
    assert(bal >= gasPrice * 12000000n, "Free tBNB required for this test");
    assert.equal(record.contract, predicted);
    await tx("deploy", brand.sendTransaction({ data, gasPrice, gasLimit: 4600000n }));
  }
  assert.notEqual(await provider.getCode(record.contract), "0x");
  const c = new Contract(record.contract, app.abi, brand);
  assert.equal(await c.terms(), hash);
  assert.equal(await c.brand(), brand.address);
  if ((await c.phase()) === 0n)
    await tx(
      "reserve",
      c.lock(hash, ...(await seal(sdk(brand), record.contract, brand.address, [1000])), { gasPrice }),
    );
  if ((await c.phase()) === 1n) {
    if ((await provider.getBlock("latest")).timestamp >= expiry) {
      await tx("expired", c.expire({ gasPrice }));
      return;
    }
    for (const [i, w] of team.slice(0, 3).entries()) {
      if (Number(await c.signedMask()) & (1 << i)) continue;
      const fees = [
        [420, 600],
        [300, 420],
        [220, 300],
      ][i];
      const args = await seal(sdk(w), record.contract, w.address, fees);
      const need = gasPrice * 1100000n;
      const existing = await provider.getBalance(w.address);
      if (existing < need)
        await tx(
          "test gas " + i,
          brand.sendTransaction({ to: w.address, value: need - existing, gasPrice }),
        );
      await tx("sign " + i, c.connect(w).sign(i, hash, ...args, { gasPrice }));
    }
    await tx("settle", c.settle({ gasPrice }));
  }
  assert.equal(await c.phase(), 2n);
  const view = (w, hs) => readAs(sdk(w), record.contract, hs);
  const [days, total, refund, balance] = await view(brand, [
    await c.durationDays(),
    await c.total(),
    await c.refund(),
    await c.confidentialBalanceOf(brand.address),
  ]);
  assert.deepEqual([days, total, refund, balance], [30, 940, 1060, 1060]);
  const payouts = [];
  for (const [i, w] of team.slice(0, 3).entries()) {
    const [amount, current] = await view(w, [await c.paid(i), await c.confidentialBalanceOf(w.address)]);
    assert.equal(current, amount);
    payouts.push(amount);
  }
  assert.deepEqual(payouts, [420, 300, 220]);
  assert.equal(payouts.reduce((a, b) => a + b) + refund, 2000);
  if (!record.receipts.some((r) => r.step === "share tier"))
    await tx("share tier", c.sharePass(team[3].address, { gasPrice }));
  assert.deepEqual(await view(team[3], [await c.durationDays()]), [30]);
  record.verified = {
    days,
    total,
    refund,
    payouts,
    fixture: "synthetic values released by test actors only",
  };
  save();
  console.log(record.verified);
}
try {
  await main();
} catch (e) {
  console.error((e.shortMessage || e.message).slice(0, 300));
  process.exitCode = 1;
} finally {
  for (const s of sdks.values()) s.terminate();
  provider.destroy();
  process.exit(process.exitCode || 0);
}
