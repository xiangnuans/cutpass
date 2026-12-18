import {
  BrowserProvider,
  Contract,
  ContractFactory,
  JsonRpcProvider,
  Wallet,
  getAddress,
  getCreateAddress,
  keccak256,
  sha256,
} from "ethers";
import app from "../build/bsc.json";
import { makeTerms, checkCode } from "./protocol.mjs";
const RPC = "https://bsc-testnet-rpc.publicnode.com";
const rpc = new JsonRpcProvider(RPC, 97, { staticNetwork: true, batchMaxCount: 1, cacheTimeout: -1 });
let signer, sdk, account;
export const current = () => account;
async function guard() {
  if (!signer || BigInt(await window.ethereum.request({ method: "eth_chainId" })) !== 97n)
    throw Error("Switch to BNB Smart Chain Testnet (97).");
  const [a] = await window.ethereum.request({ method: "eth_accounts" });
  if (getAddress(a) !== account) throw Error("Reconnect your test wallet.");
}
export async function connect() {
  if (!window.ethereum) throw Error("Open this page in a browser with an EVM test wallet.");
  if (BigInt(await window.ethereum.request({ method: "eth_chainId" })) !== 97n)
    throw Error("Switch your test wallet to BNB Smart Chain Testnet (97).");
  const provider = new BrowserProvider(window.ethereum);
  signer = await provider.getSigner();
  account = await signer.getAddress();
  await guard();
  sdk?.terminate();
  sdk = null;
  for (const ev of ["chainChanged", "accountsChanged"])
    window.ethereum.once?.(ev, () => location.reload());
  return account;
}
async function encrypt(instance, address, who, nums) {
  const { encryptedValues, inputProof } = await instance.encrypt({
    contractAddress: address,
    userAddress: who,
    values: nums.map((v) => ({ type: "euint32", value: BigInt(v) })),
  });
  if (encryptedValues.length !== nums.length || !inputProof) throw Error("No input proof");
  return [...encryptedValues, inputProof];
}
export async function trial(v) {
  const w = Wallet.createRandom().connect(rpc),
    dest = getCreateAddress({ from: w.address, nonce: 0 });
  const s = (await import("./fhe.js")).client(w, RPC);
  try {
    const [handle, proof] = await encrypt(s, dest, w.address, [v]);
    return { handle, proof: keccak256(proof), size: (proof.length - 2) / 2 };
  } finally {
    s.terminate();
  }
}
async function own() {
  await guard();
  sdk ??= (await import("./fhe.js")).client(signer, RPC);
  return sdk;
}
export async function inspect(address) {
  const addr = getAddress(address);
  if (BigInt(await rpc.send("eth_chainId", [])) !== 97n || !checkCode(await rpc.getCode(addr), app))
    throw Error("No matching CutPass contract at this address on chain 97.");
  const c = new Contract(addr, app.abi, rpc);
  const [brand, a, b, d, deadline, hash, phase, mask, at] = await Promise.all([
    c.brand(),
    c.creators(0),
    c.creators(1),
    c.creators(2),
    c.deadline(),
    c.terms(),
    c.phase(),
    c.signedMask(),
    c.resolvedAt(),
  ]);
  const team = [a, b, d],
    expiry = Number(deadline);
  if (makeTerms(team, expiry, brand, MEDIA_HASH).hash !== hash)
    throw Error("Different media or terms. Do not sign.");
  return {
    address: addr,
    brand,
    team,
    expiry,
    hash,
    phase: Number(phase),
    mask: Number(mask),
    at: Number(at),
  };
}
async function confirm(tx, onHash) {
  const sent = await tx;
  onHash(sent.hash);
  const rx = await sent.wait(1, 100000);
  if (rx?.status !== 1) throw Error("Receipt not confirmed. Check the explorer before retrying.");
  return rx;
}
export async function deploy(team, onHash) {
  await guard();
  const expiry = (await rpc.getBlock("latest")).timestamp + 86400;
  const { terms, hash } = makeTerms(team, expiry, account, MEDIA_HASH);
  const f = new ContractFactory(app.abi, app.bytecode, signer);
  const tx = await f.getDeployTransaction(terms.team, hash, expiry);
  const receipt = await confirm(signer.sendTransaction({ ...tx, chainId: 97 }), onHash);
  return receipt.contractAddress;
}
export async function act(order, action, values, onHash) {
  const o = await inspect(order.address);
  await guard();
  const c = new Contract(o.address, app.abi, signer);
  const opts = { chainId: 97 };
  if (action === "lock" || action === "sign") {
    if (sha256(new Uint8Array(await (await fetch("./afterglow.mp4")).arrayBuffer())) !== MEDIA_HASH)
      throw Error("Film fingerprint changed");
    const slot = o.team.indexOf(account);
    if (
      action === "lock"
        ? o.phase !== 0 || o.brand !== account
        : o.phase !== 1 || slot < 0 || o.mask & (1 << slot)
    )
      throw Error("Not eligible for this step.");
    const args = await encrypt(await own(), o.address, account, values);
    await guard();
    await confirm(
      action === "lock" ? c.lock(o.hash, ...args, opts) : c.sign(slot, o.hash, ...args, opts),
      onHash,
    );
  } else if (action === "share") {
    if (account !== o.brand) throw Error("Only brand");
    await confirm(c.sharePass(getAddress(values[0]), opts), onHash);
  } else if (["settle", "expire"].includes(action)) await confirm(c[action](opts), onHash);
  else throw Error("Unknown action");
}
export async function readPass(o) {
  const c = new Contract(o.address, app.abi, rpc);
  const i = o.team.indexOf(account),
    isBuyer = account === o.brand;
  const keys = isBuyer
    ? ["durationDays", "total", "refund"]
    : i >= 0
      ? ["durationDays", "paid"]
      : ["durationDays"];
  const handles = await Promise.all(keys.map((k) => (k === "paid" ? c.paid(i) : c[k]())));
  const data = await (
    await own()
  ).decryption.decryptValues(
    handles.map((encryptedValue) => ({ encryptedValue, contractAddress: o.address })),
  );
  const v = handles.map((h) => Number(data[h]));
  if (
    ![0, 30, 90].includes(v[0]) ||
    v.some((x) => !Number.isSafeInteger(x)) ||
    (isBuyer && v[1] + v[2] !== 2000)
  )
    throw Error("Unverified amounts");
  return {
    days: v[0],
    total: isBuyer ? v[1] : null,
    refund: isBuyer ? v[2] : null,
    mine: i >= 0 ? v[1] : null,
    at: o.at,
  };
}
