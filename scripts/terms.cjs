const fs = require("node:fs"),
  path = require("node:path"),
  { id, sha256 } = require("ethers");
const clip = sha256(fs.readFileSync(path.join(__dirname, "../web/afterglow.mp4")));
const { documentTerms } = require("../studio/terms.cjs");
function manifest(team, expiry, brand) {
  const terms = documentTerms(team, expiry, brand, clip);
  return { terms, hash: id(JSON.stringify(terms)) };
}
module.exports = { manifest, clip };
