const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const { ethers } = require("hardhat");
const { newOrder } = require("./local.cjs");
const { manifest, clip } = require("./terms.cjs");
const port = Number(process.env.PORT || 4278),
  host = "127.0.0.1:" + port;
const orders = new Map();
const json = (res, s, p) => {
  res.writeHead(s, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(p));
};
const must = (ok, msg = "Invalid request") => {
  if (!ok) throw Error(msg);
};
let busy = false;
async function api(data) {
  const { action, order, cap, rates, missing } = data;
  if (action === "start") {
    must(Number.isInteger(cap) && cap >= 0 && cap <= 2000);
    must(
      Array.isArray(rates) &&
        rates.length === 3 &&
        rates.every(
          (x) =>
            Array.isArray(x) &&
            x.length === 2 &&
            x.every((v) => Number.isInteger(v) && v >= 0 && v <= 2000),
        ),
    );
    must(typeof missing === "boolean");
    const [brand, ...crew] = (await ethers.getSigners()).slice(0, 4);
    const ttl = missing ? 14 : 3600;
    const expiry =
      Math.max(Math.floor(Date.now() / 1000), (await ethers.provider.getBlock("latest")).timestamp) +
      ttl;
    const { hash, terms } = manifest(
      crew.map((w) => w.address),
      expiry,
      brand.address,
    );
    const o = await newOrder(hash, ttl, expiry);
    const rx = await o.lock(cap);
    const receipts = [
      ["deploy", o.c.deploymentTransaction().hash],
      ["lock", rx.hash],
    ];
    for (let i = 0; i < 3; i++) {
      if (i === 1 && missing) continue;
      const r = await o.quote(i, rates[i]);
      receipts.push(["sign " + i, r.hash]);
    }
    const info = {
      terms,
      hash,
      order: o.address,
      receipts,
      mask: Number(await o.c.signedMask()),
      chainId: 31337,
      network: "Local Hardhat • FHEVM mock",
    };
    orders.set(o.address, { o, info });
    if (orders.size > 64) orders.delete(orders.keys().next().value);
    return info;
  }
  const item = orders.get(order);
  must(item, "Order unavailable. Start a new order.");
  const { o, info } = item;
  const { c, read, brand, crew, balance } = o;
  if (action === "resolve") {
    const phase = Number(await c.phase());
    if (phase === 1) {
      const expired = Math.floor(Date.now() / 1000) >= info.terms.expiry;
      if (expired) await ethers.provider.send("evm_mine", []);
      const r = expired ? await (await c.expire()).wait() : await o.settle();
      info.receipts.push([expired ? "expiry" : "settle", r.hash]);
    }
    const refunded = Number(await c.phase()) === 3;
    info.at = Number(await c.resolvedAt());
    info.refunded = refunded;
    info.until = info.at;
    if (!refunded) {
      info.days = await read(brand, c.durationDays(), 8);
      info.until += info.days * 86400;
      if (!info.receipts.some(([k]) => k === "share")) {
        const shared = await (await c.sharePass(crew[3].address)).wait();
        info.receipts.push(["share", shared.hash]);
      }
    } else info.days = 0;
    return info;
  }
  must(info.at, "No confirmed settlement");
  if (action === "receipt") {
    const role = data.role;
    if (role === 0) {
      const refund = await read(brand, c.refund());
      const total = info.refunded ? 0 : await read(brand, c.total());
      const current = await balance(brand);
      must(current === refund && current + total === 2000, "Unbalanced reserve");
      return { refund, total, current, role };
    }
    if ([1, 2, 3].includes(role)) {
      const amount = info.refunded ? 0 : await read(crew[role - 1], c.paid(role - 1));
      if (!info.refunded) must(amount === (await balance(crew[role - 1])), "Balance mismatch");
      return { amount, role };
    }
    if (role === 4) return { role, days: !info.refunded ? await read(crew[3], c.durationDays(), 8) : 0 };
    if (role === 5) {
      if (info.refunded) return { role, denied: null };
      const stranger = (await ethers.getSigners())[7];
      try {
        await read(stranger, c.total());
      } catch (e) {
        if (!/allowed|authorized|permission|acl|access|authorised/i.test(e.message)) throw e;
        return { role, denied: true };
      }
      throw Error("Unexpected third party access");
    }
  }
  if (action === "verify") {
    const hashes = await Promise.all(
      info.receipts.map(([, h]) => ethers.provider.getTransactionReceipt(h)),
    );
    return {
      receipts: hashes.map((tx, i) => ({
        step: info.receipts[i][0],
        hash: tx.hash,
        block: tx.blockNumber,
        status: tx.status,
      })),
      valid:
        hashes.every((x) => x.status === 1) &&
        (await c.terms()) === info.hash &&
        ethers.sha256(fs.readFileSync(path.resolve(__dirname, "../web/afterglow.mp4"))) ===
          info.terms.sha256 &&
        ethers.id(JSON.stringify(info.terms)) === info.hash,
      order,
      at: info.at,
      mask: info.mask,
      hash: info.hash,
      chain: info.network,
    };
  }
  throw Error("Unknown operation");
}
const mime = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  jpg: "image/jpeg",
  mp4: "video/mp4",
  svg: "image/svg+xml",
};
function serve(req, res) {
  const url = new URL(req.url, "http://" + host);
  if (req.headers.host !== host) return json(res, 403, { error: "Only loopback allowed" });
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'",
  );
  if (url.pathname === "/api") {
    if (
      req.method !== "POST" ||
      req.headers.origin !== "http://" + host ||
      req.headers["content-type"] !== "application/json"
    )
      return json(res, 403, { error: "Local POST only" });
    let body = "";
    req.on("data", (d) => {
      body += d;
      if (body.length > 4096) req.destroy();
    });
    req.on("end", async () => {
      if (busy) return json(res, 409, { error: "A request is in progress. Retry shortly." });
      busy = true;
      try {
        json(res, 200, await api(JSON.parse(body)));
      } catch (e) {
        console.error(e.message.slice(0, 240));
        json(res, 400, { error: e.message.slice(0, 160) });
      } finally {
        busy = false;
      }
    });
    return;
  }
  const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  if (!/^[a-z0-9.-]+$/i.test(file) || !mime[file.split(".").pop()]) return json(res, 404, {});
  const p = path.resolve(__dirname, "../web", file);
  if (!fs.existsSync(p)) return json(res, 404, {});
  const n = fs.statSync(p).size;
  res.setHeader("Content-Type", mime[file.split(".").pop()]);
  res.setHeader("Accept-Ranges", "bytes");
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
  const start = range ? Number(range[1]) : 0,
    end = range && range[2] ? Math.min(n - 1, Number(range[2])) : n - 1;
  if (start > end) {
    res.writeHead(416);
    res.end();
    return;
  }
  if (range) {
    res.statusCode = 206;
    res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + n);
  }
  res.setHeader("Content-Length", end - start + 1);
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(p, { start, end }).pipe(res);
}
if (require.main === module)
  require("hardhat")
    .run("test", { testFiles: [path.resolve(__dirname, "boot.js")] })
    .then((failures) => {
      if (failures) throw Error("Local FHEVM initialization failed");
      return http
        .createServer(serve)
        .listen(port, "127.0.0.1", () => console.log("CutPass | http://" + host));
    })
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
module.exports = { api };
