# CutPass

**A clearance desk for a 15-second film.** Three people set private prices for the footage, score and on-camera appearance. A brand submits a private spending ceiling. The contract chooses the longest affordable license and allocates three payments plus change. The media buyer can check the exact film, market and date without receiving the quotes.

![Afterglow, a fictional Japanese campaign in the CutPass playground](docs/cutpass.jpg)

[Open the studio](https://xiangnuans.github.io/cutpass/) · [Three-minute pitch](https://xiangnuans.github.io/cutpass/pitch/) · [Read the testnet order](https://xiangnuans.github.io/cutpass/#0x373Dd6Ac6ee110394fD6D6C2f728B9465D348572) · [Settlement on BscScan](https://testnet.bscscan.com/tx/0xe83026ac140b61b9420149e29fe979f62cb97ee964046e0f0b0ebc96832d3d1b)

**Verified on BSC testnet, chain 97.** The [fixture](evidence/bsc-97.json) used five distinct disposable signers controlled by a single test runner. A cap of 1,000 cleared 30 days. The three test signers decrypted payouts of 420, 300 and 220. The buyer decrypted a total of 940 and change of 1,060. All four balances matched. The media signer read the 30-day term. A [read-only access check](evidence/permissions.json) verifies six outputs against six addresses. Public receipts attest to calls and signatures. The synthetic amounts are voluntarily disclosed by the participants.

The web lab generated encrypted input in Chrome. The end-to-end chain test used the Node SDK. An independent multi-person wallet session in the browser remains untested. No real funds, purchased rights or verified identities. cCUT is an order-specific ERC-7984 test credit with no redemption value.

## Try the cut

Use Node 22.12 and npm. Only publish the static site directory. The separate lab server controls all simulated actors.

```sh
npm ci
npm test
npm run site
python3 -m http.server 4277 --bind 127.0.0.1 --directory build/site
```

Open [CutPass](http://127.0.0.1:4277/) or [中文版](http://127.0.0.1:4277/?lang=zh). Use localhost or HTTPS for browser cryptography and workers.

1. In **Playground**, try 939 credits with all signatures and preview. Add one credit. Switch from brand to composer to media team.
2. Check the film for Japan within the window, then change only the market to France. A re-encoded file also fails the exact SHA-256 comparison.
3. Withdraw music consent before settlement. Even a 1,400 credit cap cannot replace a signature. Restore consent to unlock 90 days.
4. **FHE lab** requests a real input proof using an ephemeral address and the BSC testnet configuration. It sends no transaction. The playground uses clear arithmetic and role previews in one browser. Never put confidential data in the playground.
5. **BSC orders** is a separate multi-wallet workflow. See the [testnet runbook](docs/verification.md). Use disposable test addresses and free test gas only.

## Why encryption matters

Publishing a variable deposit would reveal the buyer's cap. Each order instead issues a fixed 2,000 cCUT reserve. The brand locks the reserve and submits one encrypted cap. Each creator signs two encrypted rates for one immutable slot. Every signature covers a digest of the film, use, market, parties, term options and signing deadline.

[CutPass.sol](contracts/CutPass.sol) widens inputs to 64 bits before summing. It compares both encrypted totals, prefers 90 days when affordable, then 30, then zero. All complete orders use the same three encrypted transfer calls and refund. A cleared phase alone says nothing about the selected term. When a signature is missing, someone must call expiry after the deadline.

| Scenario | Days | Picture | Score | Talent | Returned |
| --- | ---: | ---: | ---: | ---: | ---: |
| 939 | 0 | 0 | 0 | 0 | 2,000 |
| 940 or 1,000 | 30 | 420 | 300 | 220 | 1,060 |
| 1,320 or 1,400 | 90 | 600 | 420 | 300 | 680 |
| Missing score, expired | 0 | 0 | 0 | 0 | 2,000 |

The brand can decrypt total and change. Creators can decrypt their own payouts. All signers can read the term. The brand can grant the term alone to a media wallet. Addresses, order timing, fixed reserve, contract code and signature progress are public. Participants can infer bounds from outcomes, particularly with collusion or repeated offers. Sharing grants persistent access. The interface assumes a trusted RPC and correct wallet control. It cannot establish copyright ownership or revoke previously disclosed data. Unaudited research software.

## Evidence and media

- [18 automated tests](evidence/tests.txt) include a browser rule test over 16,008 cap and signature combinations.
- [Four local contract scenarios](evidence/local.json) include balances, role checks and transaction records on a temporary Hardhat network.
- [Zama input proofs](evidence/encryption.ndjson) and [local BSC fork](evidence/fork.json) document separate experiments. Fork block numbers are local.
- [Reproduction notes](docs/verification.md) and [pitch transcript](docs/pitch.vtt).

Afterglow is a fictional campaign. The film re-edits and grades [Sunset Cycling by Adili Family](https://www.pexels.com/video/sunset-cycling-19125564/) under the [Pexels License](https://www.pexels.com/license/). The synthesized score and edit are in scripts/score.py and scripts/cut.sh. No endorsement is implied. None of the fictional quotes or identities belong to the source artist or subjects.
