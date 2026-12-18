import fs from "node:fs";
import solc from "solc";
import { keccak256 } from "ethers";
const source = fs
  .readFileSync("contracts/CutPass.sol", "utf8")
  .replaceAll("ZamaEthereumConfig", "ZamaBscConfig");
const settings = {
  viaIR: true,
  optimizer: { enabled: true, runs: 160 },
  evmVersion: "cancun",
  outputSelection: {
    "*": {
      "*": [
        "abi",
        "evm.bytecode.object",
        "evm.deployedBytecode.object",
        "evm.deployedBytecode.immutableReferences",
      ],
    },
  },
};
const input = { language: "Solidity", sources: { "CutPass.sol": { content: source } }, settings };
const result = JSON.parse(
  solc.compile(JSON.stringify(input), {
    import: (p) => {
      const contents = fs.readFileSync(
        "node_modules/" + p.replace("@fhevm/solidity/", "bsc-fhe/"),
        "utf8",
      );
      input.sources[p] = { contents, content: contents };
      delete input.sources[p].contents;
      return { contents };
    },
  }),
);
for (const err of result.errors ?? []) if (err.severity === "error") console.error(err.formattedMessage);
if (!result.contracts) process.exit(1);
const { abi, evm } = result.contracts["CutPass.sol"].CutPass;
const bytecode = "0x" + evm.bytecode.object;
const runtime = "0x" + evm.deployedBytecode.object;
const slots = Object.values(evm.deployedBytecode.immutableReferences).flat();
const bytes = evm.deployedBytecode.object.length / 2;
if (bytes > 24576) throw Error("Contract exceeds EIP-170 size");
fs.mkdirSync("build", { recursive: true });
fs.writeFileSync(
  "build/bsc.json",
  JSON.stringify({ abi, bytecode, runtime, slots, version: solc.version() }),
);
fs.writeFileSync("build/standard-input.json", JSON.stringify(input));
console.log("BSC 97", solc.version(), bytes, "bytes", keccak256(bytecode));
