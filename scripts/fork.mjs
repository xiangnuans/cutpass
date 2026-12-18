// Loopback-only rehearsal against host contracts on a local fork. Random throwaway wallets.
import { JsonRpcProvider, ContractFactory, Wallet, parseEther, keccak256 } from "ethers";
import fs from "node:fs";
import assert from "node:assert/strict";
import meta from "./terms.cjs";
import { makeSDK, seal } from "./zama.mjs";
const url = "http://127.0.0.1:18597";
const p = new JsonRpcProvider(url, 97, { staticNetwork: true, cacheTimeout: -1, batchMaxCount: 1 });
p.pollingInterval = 320;
const [buyer, ...crew] = Array.from({ length: 4 }, () => Wallet.createRandom().connect(p));
const record = {
  environment: "LOCAL Anvil BSC fork. No public transactions. No KMS decryption.",
  steps: [],
};
const app = JSON.parse(fs.readFileSync("build/bsc.json"));
async function main() {
  assert.match(await p.send("web3_clientVersion", []), /anvil/i);
  assert.equal(await p.send("eth_chainId", []), "0x61");
  const block = await p.getBlock("latest");
  record.block = block.number;
  for (const w of [buyer, ...crew])
    await p.send("anvil_setBalance", [w.address, "0x" + parseEther("1").toString(16)]);
  const team = crew.map((w) => w.address);
  const expiry = block.timestamp + 86400;
  const { hash } = meta.manifest(team, expiry, buyer.address);
  const factory = new ContractFactory(app.abi, app.bytecode, buyer);
  const c = await factory.deploy(team, hash, expiry, { gasLimit: 6500000n });
  async function run(name, tx) {
    const receipt = await (await tx).wait();
    assert.equal(receipt.status, 1);
    const step = {
      name,
      localBlock: receipt.blockNumber,
      gasUsed: String(receipt.gasUsed),
      logs: receipt.logs.length,
    };
    record.steps.push(step);
    console.log(JSON.stringify(step));
  }
  await run("deploy", c.deploymentTransaction());
  const address = await c.getAddress();
  record.code = keccak256(await p.getCode(address));
  async function input(w, values) {
    const sdk = makeSDK(w, url);
    try {
      return await seal(sdk, address, w.address, values);
    } finally {
      sdk.terminate();
    }
  }
  await run("reserve", c.lock(hash, ...(await input(buyer, [1000]))));
  for (const [i, w] of crew.entries())
    await run(
      "quote " + i,
      c.connect(w).sign(
        i,
        hash,
        ...(await input(
          w,
          [
            [420, 600],
            [300, 420],
            [220, 300],
          ][i],
        )),
      ),
    );
  assert.equal(await c.signedMask(), 7n);
  await run("settle", c.settle());
  assert.equal(await c.phase(), 2n);
  await run("share", c.sharePass(Wallet.createRandom().address));
  const handles = await Promise.all([
    c.total(),
    c.durationDays(),
    c.refund(),
    ...crew.map((_, i) => c.paid(i)),
  ]);
  assert(handles.every((h) => BigInt(h) > 0n));
  record.handles = handles.length;
  fs.writeFileSync("evidence/fork.json", JSON.stringify(record, null, 2));
}
try {
  await main();
} catch (e) {
  console.error([
    e.shortMessage,
    e.message?.slice(0, 360),
    e.info?.error?.message,
    e.data?.slice?.(0, 200),
  ]);
  process.exitCode = 1;
} finally {
  p.destroy();
  process.exit(process.exitCode || 0);
}
