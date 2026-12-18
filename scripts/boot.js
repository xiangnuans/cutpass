// The plugin sets up its local coprocessor as part of the Hardhat test task.
const { newOrder } = require("./local.cjs");
const { ethers } = require("hardhat");
const assert = require("node:assert/strict");
describe("Studio startup", function () {
  it("confirms the local coprocessor and reserve before accepting requests", async function () {
    const o = await newOrder(ethers.id("boot"));
    assert.equal(await o.balance(o.brand), 2000);
  });
});
