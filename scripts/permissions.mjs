// Reconstruct the test fixture's read permissions without a signing key.
import assert from "node:assert/strict";
import fs from "node:fs";
import { Contract, JsonRpcProvider, ZeroAddress } from "ethers";
import { bscTestnet } from "@zama-fhe/sdk/node";
const report = JSON.parse(fs.readFileSync(process.env.CUTPASS_RUN_FILE || "evidence/bsc-97.json"));
const { abi } = JSON.parse(fs.readFileSync("build/bsc.json"));
const rpc = process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com";
const p = new JsonRpcProvider(rpc, 97, { batchMaxCount: 1, staticNetwork: true });
try {
  assert.equal(BigInt(await p.send("eth_chainId", [])), 97n);
  const c = new Contract(report.contract, abi, p);
  const acl = new Contract(bscTestnet.aclContractAddress,
    ["function persistAllowed(bytes32,address) view returns (bool)"], p);
  const share = report.receipts.find(t => t.step === "share tier");
  assert(share, "Share transaction not confirmed");
  const tx = await p.getTransaction(share.hash);
  assert.equal(tx.to, report.contract);
  assert.equal(tx.from, report.terms.brand);
  const [viewer] = c.interface.decodeFunctionData("sharePass", tx.data);
  const accounts = [report.terms.brand, ...report.terms.team, viewer, ZeroAddress];
  const handles = await Promise.all([c.durationDays(), c.total(), c.refund(), c.paid(0), c.paid(1), c.paid(2)]);
  const roles = ["brand", "footage", "score", "talent", "media", "zero address"];
  const matrix = {};
  for (const [i, who] of accounts.entries()) {
    const row = await Promise.all(handles.map(h => acl.persistAllowed(h, who)));
    const expected = [i < 5, i === 0, i === 0, i === 1, i === 2, i === 3];
    assert.deepEqual(row, expected, roles[i]);
    matrix[roles[i]] = row;
  }
  console.log(JSON.stringify({
    chain: 97, order: report.contract, acl: acl.target, block: await p.getBlockNumber(),
    columns: ["duration", "total", "refund", "footage", "score", "talent"], matrix
  }, null, 2));
} finally {
  p.destroy();
}
