import { ZamaSDK } from "@zama-fhe/sdk";
import { web } from "@zama-fhe/sdk/web";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { createConfig } from "@zama-fhe/sdk/ethers";
export function client(signer, network) {
  return new ZamaSDK(
    createConfig({
      chains: [{ ...bscTestnet, network }],
      signer,
      relayers: {
        97: web({
          offloadEncrypt: "auto",
          offloadWorker: () =>
            new Worker(new URL("./encrypt.worker.js", import.meta.url), { type: "module" }),
        }),
      },
    }),
  );
}
