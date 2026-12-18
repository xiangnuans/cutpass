const { api } = require("../scripts/server.cjs");
const assert = require("node:assert/strict");
describe("Studio receipt API", function () {
  it("settles a cut, checks four balances, agency tier and stranger denial", async () => {
    const ticket = await api({
      action: "start",
      cap: 1000,
      rates: [
        [420, 600],
        [300, 420],
        [220, 300],
      ],
      missing: false,
    });
    const order = ticket.order;
    const info = await api({ action: "resolve", order });
    assert.equal(info.days, 30);
    const result = [];
    for (let role = 0; role < 6; role++) result.push(await api({ action: "receipt", role, order }));
    assert.deepEqual(
      result.map((x) => x.amount ?? x.total ?? x.days ?? x.denied),
      [940, 420, 300, 220, 30, true],
    );
    const evidence = await api({ action: "verify", order });
    assert(evidence.valid);
    assert.equal(evidence.receipts.length, 7);
  });
});
