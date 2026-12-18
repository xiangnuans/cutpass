const fs = require("node:fs"),
  path = require("node:path"),
  { Wallet, HDNodeWallet } = require("ethers");
const vault = path.resolve(__dirname, "../../.cutpass-bsc-test-only");
function actors(create = false) {
  const file = path.join(vault, "test-seed");
  if (create && !fs.existsSync(file)) {
    fs.mkdirSync(vault, { mode: 0o700, recursive: true });
    fs.writeFileSync(file, require("node:crypto").randomBytes(32), { mode: 0o600, flag: "wx" });
  }
  const seed = fs.readFileSync(file);
  const master = HDNodeWallet.fromSeed(seed);
  return Array.from({ length: 5 }, (_, i) => new Wallet(master.deriveChild(i).privateKey));
}
module.exports = actors;
if (require.main === module)
  console.log("Dedicated BSC testnet deployer only:", actors(true)[0].address);
