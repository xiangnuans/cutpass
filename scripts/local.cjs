const { ethers, fhevm } = require("hardhat");
const { FhevmType } = require("@fhevm/hardhat-plugin");
async function newOrder(hash, ttl = 1800, expiry) {
  const [brand, ...crew] = (await ethers.getSigners()).slice(0, 5);
  const now = (await ethers.provider.getBlock("latest")).timestamp;
  const factory = await ethers.getContractFactory("CutPass");
  const c = await factory.deploy(
    crew.slice(0, 3).map((w) => w.address),
    hash,
    expiry ?? now + ttl,
  );
  await c.waitForDeployment();
  const address = await c.getAddress();
  await fhevm.assertCoprocessorInitialized(c, "CutPass");
  async function encrypt(w, ...values) {
    const input = fhevm.createEncryptedInput(address, w.address);
    for (const v of values) input.add32(v);
    const { handles, inputProof } = await input.encrypt();
    return [...handles, inputProof];
  }
  async function read(w, h, bits = 64) {
    return Number(await fhevm.userDecryptEuint(FhevmType["euint" + bits], await h, address, w));
  }
  return {
    brand,
    crew,
    c,
    hash,
    address,
    encrypt,
    read,
    async lock(budget) {
      return (await c.lock(hash, ...(await encrypt(brand, budget)))).wait();
    },
    async quote(i, fees) {
      return (await c.connect(crew[i]).sign(i, hash, ...(await encrypt(crew[i], ...fees)))).wait();
    },
    async balance(w) {
      return read(w, c.confidentialBalanceOf(w.address));
    },
    async settle() {
      return (await c.settle()).wait();
    },
  };
}
module.exports = { newOrder };
