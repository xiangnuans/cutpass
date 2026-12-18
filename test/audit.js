const { api } = require("../scripts/server.cjs");
const { verify } = require("../scripts/verify.cjs");
const { ethers, artifacts } = require("hardhat");
const assert = require("node:assert/strict");
describe("Public evidence checks", function () {
  for (const cap of [939, 1400]) {
    it("checks contract, signer and calldata without decrypting fees for cap " + cap, async () => {
      const { order, terms } = await api({
        action: "start",
        cap,
        rates: [
          [420, 600],
          [300, 420],
          [220, 300],
        ],
        missing: false,
      });
      await api({ action: "resolve", order });
      const report = { ...(await api({ action: "verify", order })), terms };
      const { abi } = await artifacts.readArtifact("CutPass");
      const check = (r) => verify(ethers.provider, abi, { chain: 31337, order }, r);
      assert.equal((await check(report)).mask, 7);
      await assert.rejects(check({ ...report, terms: { ...terms, territory: "France" } }));
      const fakeGas = { ...report.receipts[1], step: "test gas 0" };
      await assert.rejects(check({ ...report, receipts: [...report.receipts, fakeGas] }));
      const forged = structuredClone(report);
      forged.receipts[2].hash = report.receipts[3].hash;
      forged.receipts[2].block = report.receipts[3].block;
      await assert.rejects(check(forged), /Signer mismatch/);
      await assert.rejects(check({ ...report, receipts: report.receipts.slice(1) }), /Missing receipt/);
    });
  }
});
