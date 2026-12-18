const { ethers, network } = require("hardhat");
const assert = require("node:assert/strict");
const { newOrder } = require("../scripts/local.cjs");
const terms = ethers.id("CUT-07:fixture:30/90");
const rates = [
  [420, 600],
  [300, 420],
  [220, 300],
];
async function signAll(budget, prices = rates) {
  const o = await newOrder(terms);
  await o.lock(budget);
  for (let i = 0; i < 3; i++) await o.quote(i, prices[i]);
  return o;
}
async function skip() {
  await network.provider.send("evm_increaseTime", [2000]);
  await network.provider.send("evm_mine");
}
describe("CutPass • encrypted orders on local FHEVM mock", function () {
  for (const [cap, tier, paid] of [
    [939, 0, [0, 0, 0]],
    [940, 30, [420, 300, 220]],
    [1000, 30, [420, 300, 220]],
    [1319, 30, [420, 300, 220]],
    [1320, 90, [600, 420, 300]],
    [1400, 90, [600, 420, 300]],
  ]) {
    it(
      "cap " + cap + " -> " + tier + " days, real ERC7984 balance changes and conservation",
      async () => {
        const { c, brand, crew, read, balance, settle } = await signAll(cap);
        assert.equal(await balance(brand), 0);
        const rx = await settle();
        assert.equal(rx.status, 1);
        const sum = paid.reduce((a, b) => a + b);
        assert.equal(await read(brand, c.durationDays(), 8), tier);
        assert.equal(await read(brand, c.total()), sum);
        for (let i = 0; i < 3; i++) {
          assert.equal(await balance(crew[i]), paid[i]);
          assert.equal(await read(crew[i], c.paid(i)), paid[i]);
        }
        assert.equal(await balance(brand), 2000 - sum);
        assert.equal(await read(brand, c.refund()), 2000 - sum);
        await assert.rejects(settle(), /Closed/);
      },
    );
  }
  it("binds creator, proof, asset/terms and slot; one quote only", async () => {
    const { c, crew, quote, encrypt, lock } = await newOrder(terms);
    await lock(1100);
    const args = await encrypt(crew[0], 420, 600);
    await assert.rejects(c.connect(crew[1]).sign(0, terms, ...args), /Unauthorized/);
    await assert.rejects(c.connect(crew[0]).sign(0, ethers.id("other"), ...args), /Unauthorized/);
    await assert.rejects(c.connect(crew[1]).sign(1, terms, ...args));
    await quote(0, rates[0]);
    await assert.rejects(quote(0, [1, 2]), /Closed/);
    await assert.rejects(lock(2000), /Closed/);
  });
  it("missing signatures, no premature withdrawal; expiry returns full reserve once", async () => {
    const { c, brand, crew, lock, quote, balance, settle } = await newOrder(terms);
    await lock(1400);
    await quote(0, rates[0]);
    await quote(2, rates[2]);
    await assert.rejects(settle(), /MissingSignatures/);
    await assert.rejects(c.expire(), /Closed/);
    await skip();
    await assert.rejects(quote(1, rates[1]), /Closed/);
    await (await c.connect(crew[2]).expire()).wait();
    assert.equal(await balance(brand), 2000);
    await assert.rejects(c.expire(), /Closed/);
  });
  it("blocks other-party reads and grants only the tier to the viewer", async () => {
    const { c, brand, crew, read, settle } = await signAll(1000);
    await settle();
    await assert.rejects(read(crew[0], c.total()));
    await assert.rejects(read(brand, c.paid(1)));
    await assert.rejects(read(crew[2], c.paid(1)));
    await assert.rejects(read(crew[3], c.durationDays(), 8));
    await assert.rejects(c.connect(crew[2]).sharePass(crew[3].address), /Unauthorized/);
    await (await c.sharePass(crew[3].address)).wait();
    assert.equal(await read(crew[3], c.durationDays(), 8), 30);
    await assert.rejects(read(crew[3], c.total()));
  });
  it("uint32 maximums cannot wrap a sum or exceed collateral", async () => {
    const { c, brand, read, balance, settle } = await signAll(4294967295, [
      [4294967295, 1500],
      [3, 500],
      [20, 1],
    ]);
    await settle();
    assert.equal(await read(brand, c.durationDays(), 8), 0);
    assert.equal(await balance(brand), 2000);
  });
  it("rejects duplicate participants", async () => {
    const [a, b] = await ethers.getSigners();
    await assert.rejects(
      (await ethers.getContractFactory("CutPass")).deploy(
        [b.address, b.address, a.address],
        terms,
        3000000000,
      ),
      /BadInput/,
    );
  });
});
