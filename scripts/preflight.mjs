import {
  JsonRpcProvider,
  formatEther,
  getCreateAddress,
  keccak256,
  dataLength,
} from "ethers";
import actors from "./actors.cjs";
import { bscTestnet } from "@zama-fhe/sdk/node";
import { makeSDK, seal } from "./zama.mjs";
const rpc = process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com";
const provider = new JsonRpcProvider(rpc, 97, {
  batchMaxCount: 1,
  staticNetwork: true,
});
const team = actors().map((w) => w.connect(provider));
const wallet = team[0];
try {
  if (BigInt(await provider.send("eth_chainId", [])) !== 97n)
    throw Error("Wrong network");
  const nonce = await provider.getTransactionCount(wallet.address);
  const dest = getCreateAddress({ from: wallet.address, nonce });
  const result = {
    chain: 97,
    block: await provider.getBlockNumber(),
    deployer: wallet.address,
    tBNB: formatEther(await provider.getBalance(wallet.address)),
    prospectiveContract: dest,
  };
  for (const k of [
    "aclContractAddress",
    "kmsContractAddress",
    "inputVerifierContractAddress",
  ])
    result[k] = (await provider.getCode(bscTestnet[k])).length > 2;
  console.log(JSON.stringify(result));
  if (process.argv.includes("--seal")) {
    const sets = [[1000], [420, 600], [300, 420], [220, 300]];
    for (const [i, rates] of sets.entries()) {
      const signer = team[i],
        sdk = makeSDK(signer, rpc);
      try {
        const encrypted = await seal(sdk, dest, signer.address, rates);
        const proof = encrypted.pop();
        if (
          !dataLength(proof) ||
          encrypted.length !== rates.length ||
          encrypted.some((h) => dataLength(h) !== 32)
        )
          throw Error("Unexpected envelope");
        console.log(
          JSON.stringify({
            mode: "input only - no broadcast",
            role: ["brand", "footage", "music", "talent"][i],
            handles: encrypted.length,
            proofBytes: dataLength(proof),
            proofDigest: keccak256(proof),
          }),
        );
      } finally {
        sdk.terminate();
      }
    }
  }
} catch (e) {
  console.error(e.message.slice(0, 520), e.cause?.message?.slice(0, 200));
  process.exitCode = 1;
} finally {
  provider.destroy();
}
process.exit(process.exitCode || 0);
