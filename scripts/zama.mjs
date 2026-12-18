import { ZamaSDK } from "@zama-fhe/sdk";
import { createConfig } from "@zama-fhe/sdk/ethers";
import { bscTestnet, node } from "@zama-fhe/sdk/node";
export function makeSDK(signer, rpc) {
  const chain = { ...bscTestnet, network: rpc };
  return new ZamaSDK(createConfig({ chains: [chain], signer, relayers: { 97: node() } }));
}
export async function seal(sdk, contractAddress, userAddress, fees) {
  const { encryptedValues, inputProof } = await sdk.encrypt({
    contractAddress,
    userAddress,
    values: fees.map((v) => ({ value: BigInt(v), type: "euint32" })),
  });
  return [...encryptedValues, inputProof];
}
export async function readAs(sdk, contractAddress, handles) {
  const values = await sdk.decryption.decryptValues(
    handles.map((encryptedValue) => ({ encryptedValue, contractAddress })),
  );
  return handles.map((h) => {
    if (values[h] === undefined) throw Error("Missing decrypted output");
    return Number(values[h]);
  });
}
