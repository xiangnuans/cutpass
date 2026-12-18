# Independent reproduction

## Verify the published order without a wallet

After `npm ci` and `npm run build`, run the two read-only checks below. The first reconciles ten transactions, including the three gas transfers. The second reads the Zama ACL for six addresses and six output handles. The zero address is the negative control. It does not test every possible account.

```sh
node scripts/audit.mjs 0x373Dd6Ac6ee110394fD6D6C2f728B9465D348572
node scripts/permissions.mjs
```

## Local contract lab

Run `npm start` on loopback port 4278. In another terminal run `npm run check`. The suite rewrites evidence/local.json. It uses synthetic plaintext sent to a local Hardhat service that owns all test roles. It checks three complete orders and a missing-signature order including an attempted early resolution, expiry, final refund and idempotent refresh. The role picker is a test tool. Keep this server private.

## BSC build and rehearsal

The mock uses @fhevm/solidity 0.11.1 with the Hardhat plugin. For chain 97, scripts/compile.mjs substitutes ZamaBscConfig and the bsc-fhe alias for @fhevm/solidity 0.14.9. The same order logic compiles with Solidity 0.8.28 via IR for Cancun. The build writes the complete compiler input to build/standard-input.json and the ABI, bytecode and immutable offsets to build/bsc.json.

```sh
npm run build
anvil --host 127.0.0.1 --port 18597 --chain-id 97 --fork-url https://bsc-testnet-rpc.publicnode.com
# From a second terminal
node scripts/fork.mjs
```

Use a fresh Anvil fork with test accounts only. The script checks the client and chain before setting temporary balances. The Zama relay requires Internet access. The local host contracts can check inputs and produce handles. The public coprocessor cannot observe local transactions, so this run cannot verify final decryption.

## Public BSC testnet

For interactive testing, use four separate disposable EIP-1193 test wallets on chain 97. The brand creates an order with three contributor addresses and locks its cap. Share the resulting link with each signer, verify the terms and let each submit two prices. Refresh after each confirmation. Resolve within 24 hours. Each wallet can request decryption for its own view. The brand may share duration with a fifth, media-only test wallet. Never sign an unexpected wallet prompt.

For the reproducible synthetic fixture, run the following from a fresh checkout. The actor command generates a test seed in a sibling directory outside this repository. Never publish that directory or use these addresses on mainnet. Only the deployer needs free tBNB initially.

```sh
export CUTPASS_RUN_FILE=evidence/my-run.json
node scripts/actors.cjs
node scripts/preflight.mjs --seal
npm run bsc
```

The commands above only inspect public state and request input proofs. A prospective address is a prediction. After obtaining free test gas, the following commands broadcast public transactions and then check the resulting evidence. Replace the example variable with the actual address from deployment.

```sh
npm run bsc -- --run
node scripts/audit.mjs "$EXPECTED_CONTRACT"
npm run site
```

The first command records pending transactions and confirmations in the selected file (default evidence/bsc-97.json) and checks synthetic decrypted amounts and balances. Check any pending hash on the explorer before retrying. Keep the same seed for retries. Never replace a real pending record with a local fixture. The independent read-only audit checks the runtime outside compiler immutable offsets, terms, signers, transaction inputs, gas transfers and receipt blocks. It does not attest to private values. Review the synthetic fixture before publishing it. The site always uses evidence/bsc-97.json and only links an order with a populated verified field. Unset CUTPASS_RUN_FILE to audit the bundled sample again.
