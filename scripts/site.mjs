import { build } from "esbuild";
import fs from "node:fs";
import { clip } from "./terms.cjs";
const out = process.env.CUTPASS_OUT || "build/site";
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync("node_modules/@zama-fhe/sdk/dist/esm/encrypt.worker.js", out + "/encrypt.worker.js");
fs.copyFileSync("node_modules/@zama-fhe/sdk/LICENSE", out + "/ZAMA-LICENSE.txt");
fs.copyFileSync("node_modules/@fhevm/sdk/LICENSE", out + "/FHEVM-LICENSE.txt");
for (const file of ["afterglow.mp4", "first.jpg", "strip.jpg", "mark.svg", "app.css"])
  fs.copyFileSync("web/" + file, out + "/" + file);
for (const file of ["index.html", "studio.css"]) fs.copyFileSync("studio/" + file, out + "/" + file);
const snapshot = fs.existsSync("evidence/bsc-97.json")
  ? JSON.parse(fs.readFileSync("evidence/bsc-97.json"))
  : null;
const publicOrder = snapshot?.verified ? snapshot.contract : "";
if (publicOrder) {
  if (snapshot.network !== 97 || !/^0x[0-9a-fA-F]{40}$/.test(publicOrder) || snapshot.pending)
    throw Error("Invalid sample");
  fs.copyFileSync("evidence/bsc-97.json", out + "/order.json");
}
if (fs.existsSync("docs/pitch.mp4")) {
  fs.mkdirSync(out + "/pitch", { recursive: true });
  for (const file of ["pitch.mp4", "pitch.vtt", "cutpass.jpg"]) fs.copyFileSync("docs/" + file, out + "/pitch/" + file);
  fs.copyFileSync("studio/pitch.html", out + "/pitch/index.html");
}
fs.writeFileSync(out + "/.nojekyll", "");
await build({
  entryPoints: ["studio/main.js"],
  outdir: out,
  bundle: true,
  minify: true,
  format: "esm",
  splitting: true,
  platform: "browser",
  target: "es2022",
  external: ["node:*"],
  define: { HAS_PITCH: JSON.stringify(fs.existsSync("docs/pitch.mp4")), MEDIA_HASH: JSON.stringify(clip), SAMPLE_ORDER: JSON.stringify(publicOrder) },
  logLevel: "info",
});
