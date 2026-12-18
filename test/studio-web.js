const { ethers } = require("hardhat");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { manifest, clip } = require("../scripts/terms.cjs");
const artifact = JSON.parse(fs.readFileSync("build/bsc.json"));
describe("Browser protocol", () => {
  let web;
  before(async () => {
    web = await import("../studio/protocol.mjs");
  });
  it("produces identical terms in live and local flows", async () => {
    const [brand, ...team] = (await ethers.getSigners()).slice(0, 4).map((w) => w.address);
    assert.deepEqual(web.makeTerms(team, 123456, brand, clip), manifest(team, 123456, brand));
    assert.throws(() => web.makeTerms([brand, ...team.slice(1)], 123456, brand, clip));
  });
  it("distinguishes term, film, region and expiry", () => {
    const t = { days: 30, at: 100 };
    assert.equal(web.canRun(t, true, "JP", 100), "pass");
    assert.equal(web.canRun(t, false, "JP", 100), "wrongCut");
    assert.equal(web.canRun(t, true, "FR", 100), "wrongRegion");
    assert.equal(web.canRun(t, true, "JP", 100 + 30 * 86400), "expired");
    assert.equal(web.canRun({ days: 0 }, true, "JP", 100), "unlicensed");
  });
  it("validates the BSC runtime outside the immutable slots", () => {
    assert(web.checkCode(artifact.runtime, artifact));
    assert(!web.checkCode("0x", artifact));
    assert(!web.checkCode("0x00" + artifact.runtime.slice(4), artifact));
  });
  it("conserves the reserve across 16,008 combinations of cap and consent", () => {
    for (let m = 0; m <= 7; m++)
      for (let c = 0; c <= 2000; c++) {
        const r = web.preview(
          c,
          [
            [420, 600],
            [300, 420],
            [220, 300],
          ],
          m,
        );
        assert.equal(r.days, m !== 7 || c < 940 ? 0 : c < 1320 ? 30 : 90);
        assert.equal(r.refund + r.paid.reduce((a, b) => a + b, 0), 2000);
        assert(r.total <= c);
      }
  });
});
