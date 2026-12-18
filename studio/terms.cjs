function documentTerms(team, expiry, brand, clip) {
  const terms = {
    version: 1,
    film: "Afterglow • CUT 07",
    sha256: clip,
    territory: "Japan",
    platform: "Instagram Reels",
    usage: "Paid social, no edits, non-exclusive",
    tiersInDays: [90, 30],
    validFrom: "settlement timestamp UTC",
    asset: "cCUT TEST ONLY",
    roles: ["Picture", "Score", "Talent"],
    team,
    brand,
    expiry,
  };
  return terms;
}
module.exports = { documentTerms };
