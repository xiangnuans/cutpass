// Independent read-only verification. No wallets, no SDK secrets.
import fs from "node:fs";
import { JsonRpcProvider } from "ethers";
import verifier from "./verify.cjs";
const expected = process.argv[2];
if (!expected) throw Error("Expected deployed CutPass address required");
const report = JSON.parse(fs.readFileSync(process.env.CUTPASS_RUN_FILE || "evidence/bsc-97.json"));
const { abi } = JSON.parse(fs.readFileSync("build/bsc.json"));
const provider = new JsonRpcProvider(
  process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com",
  97,
  { batchMaxCount: 1, staticNetwork: true },
);
try {
  const { checkCode } = await import("../studio/protocol.mjs");
  if (!checkCode(await provider.getCode(expected), JSON.parse(fs.readFileSync("build/bsc.json"))))
    throw Error("BSC runtime mismatch");
  console.log(await verifier.verify(provider, abi, { order: expected, chain: 97 }, report));
} finally {
  provider.destroy();
}
