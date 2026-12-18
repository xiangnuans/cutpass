import { preview, canRun } from "./protocol.mjs";
import * as chain from "./chain.js";
let en = new URLSearchParams(location.search).get("lang") !== "zh",
  tt;
const tr = (s) => s.split("|")[en ? 1 : 0] || s.split("|")[0];
const $ = (id) => document.getElementById(id),
  $$ = (q) => Array.from(document.querySelectorAll(q));
const icons = {
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6 6 18",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  check: "M4 12l5 5L20 6",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.8Q12 12 12 14m0 3v.1",
  play: "M6 3 21 12 6 21Z",
  pause: "M6 4h3v16H6ZM15 4h3v16h-3Z",
  volume: "M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6",
  full: "M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5",
  file: "M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h4",
  lock: "M6 10h12a2 2 0 0 1 2 2v8H4v-8a2 2 0 0 1 2-2M8 10V7a4 4 0 1 1 8 0v3M12 14v2",
  pic: "M3 5h18v14H3ZM3 9h18M3 15h18M8 5v4m8-4v4M8 15v4m8-4v4",
  wave: "M3 9v6m4-9v12m5-15v18m5-15v12m4-9v6",
  talent: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  shield: "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6ZM8 12l3 3 5-6",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  edit: "M3 21l5-1L21 7l-4-4L4 16ZM14 6l4 4",
  download: "M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5",
};
function icon(n) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="' +
    (["play", "pause"].includes(n) ? "currentColor" : "none") +
    '"><path d="' +
    icons[n] +
    '"/></svg>'
  );
}
const fact = (k, v) => '<div class="fact"><span>' + tr(k) + "</span><b>" + v + "</b></div>";
const btn = (id, s, cls = "primary", ic = "") =>
  '<button class="' + cls + '" id="' + id + '">' + tr(s) + (ic ? icon(ic) : "") + "</button>";
function note(s) {
  clearTimeout(tt);
  $("toast").textContent = s;
  tt = setTimeout(() => ($("toast").textContent = ""), 4200);
}
function dlg(title, html) {
  $("modalTitle").textContent = tr(title);
  $("detail").innerHTML = html;
  if (!$("modal").open) $("modal").showModal();
}
function closeDlg() {
  $("modal").close();
}
function details(html) {
  dlg("演示环境|Demo environment", html);
}
const film = $("film"),
  seek = $("seek");
function videoTime() {
  const t = film.currentTime;
  seek.value = t;
  seek.style.setProperty("--at", (t / 15) * 100 + "%");
  $("lanes").style.setProperty("--progress", (t / 15) * 100 + "%");
  $("clock").innerHTML = "00:" + String(Math.floor(t)).padStart(2, "0") + " <span>/ 00:15</span>";
}
function videoState() {
  const active = !film.paused;
  $("cinema").classList.toggle("playing", active);
  $("play").innerHTML = icon(active ? "pause" : "play");
  $("art").style.opacity = film.currentTime > 0.05 && !film.ended ? "0" : "";
}
function toggle() {
  film.paused ? film.play().catch(() => note(tr("视频尚未加载|Video unavailable"))) : film.pause();
}
film.onclick = $("play").onclick = $("bigPlay").onclick = toggle;
film.onplay = film.onpause = film.onended = videoState;
film.ontimeupdate = videoTime;
seek.oninput = () => {
  film.currentTime = Number(seek.value);
  videoTime();
  videoState();
};
$("sound").onclick = () => {
  film.muted = !film.muted;
  $("sound").innerHTML = icon(film.muted ? "mute" : "volume");
};
$("full").onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : $("cinema").requestFullscreen();
document.onkeydown = (e) => {
  if (e.code === "Space" && e.target === document.body && !$("modal").open) {
    e.preventDefault();
    toggle();
  }
};
$("close").onclick = closeDlg;
let wave = [
  8, 16, 23, 26, 27, 28, 27, 26, 28, 30, 28, 26, 25, 25, 23, 22, 20, 27, 26, 23, 21, 21, 20, 19, 18, 23,
  27, 25, 23, 22, 22, 19, 17, 15, 25, 24, 24, 23, 25, 26, 25, 26, 27, 29, 28, 27, 27, 27, 25, 24, 22, 24,
  24, 22, 21, 22, 21, 20, 19, 23, 26, 24, 23, 21, 21, 19, 18, 17, 25, 25, 25, 26, 26, 27, 27, 26, 27, 29,
  28, 26, 25, 26, 24, 22, 21, 28, 27, 25, 23, 23, 22, 20, 18, 22, 24, 22, 21, 19, 20, 19, 17, 16, 25, 25,
  25, 25, 26, 27, 27, 26, 28, 30, 28, 27, 26, 26, 25, 23, 21, 24, 23, 22, 21, 21, 21, 19, 18, 22, 25, 23,
  21, 19, 20, 18, 17, 16, 25, 24, 26, 27, 28, 28, 27, 27, 29, 30, 28, 26, 25, 23, 21, 19, 18, 17, 16, 14,
  13, 12, 11, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 2,
]
  .map((h, i) => {
    return '<path d="M' + (i * 3 + 1) + " " + (17 - h / 2) + "v" + h + '"/>';
  })
  .join("");
const tracks = [
  "",
  '<svg viewBox="0 0 510 34" preserveAspectRatio="none" stroke="#68bcb1" stroke-width="1.45">' +
    wave +
    "</svg>",
  '<svg viewBox="0 0 510 34" preserveAspectRatio="none"><defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 8L8 0M7 9L9 7" stroke="#75698c"/></pattern></defs><rect width="510" height="34" fill="url(#hatch)"/><path d="M6 6V28M504 6V28M6 17H504" stroke="#c2acd9" stroke-width="1.4"/></svg>',
];
$("source").onclick = () =>
  dlg(
    "制作说明|Credits",
    '<p>“Sunset Cycling” · Adili Family / <a href="https://www.pexels.com/video/sunset-cycling-19125564/" target="_blank" rel="noopener">Pexels</a></p><p>' +
      tr(
        "短片经剪辑、调色并配以程序合成音乐。示例中的三名签署人均为虚构角色，与素材原作者无关。试用不代表已取得任何真实广告投放许可。|Edited with a procedural score. All three roles are fictional and unrelated to the source filmmaker. No real ad license is issued.",
      ) +
      "</p>",
  );
const names = () => ["画面版权|Footage", "原创配乐|Score", "出镜授权|Talent"].map(tr);
const short = (a) => a.slice(0, 6) + "…" + a.slice(-4),
  time = (t) => new Date(t * 1000).toISOString().slice(0, 16).replace("T", " ") + " UTC";
const panel = $("panel"),
  capInput = (key, value, label) =>
    '<label class="label" for="' +
    key +
    '">' +
    tr(label) +
    '</label><div class="money"><input autocomplete="off" id="' +
    key +
    '" inputmode="numeric" maxlength="4" value="' +
    value +
    '"><span>cCUT</span></div>';
const addrInput = (id, label) =>
  '<label class="label" for="' +
  id +
  '">' +
  tr(label) +
  '</label><input id="' +
  id +
  '" class="address" autocomplete="off" spellcheck="false" placeholder="0x…">';
const number = (k) => {
  const v = $(k).value;
  if (!/^\d{1,4}$/.test(v) || Number(v) > 2000)
    throw Error(tr("请输入 0 至 2000 的整数|Enter a whole number from 0 to 2,000."));
  return Number(v);
};
let cap = 1000,
  mask = 7,
  fees = [
    [420, 600],
    [300, 420],
    [220, 300],
  ],
  role = 0,
  result = null,
  live = false,
  order = null,
  privateResult = null,
  busy = false;
const modes = [
  "品牌方|Brand",
  "摄影师|Filmmaker",
  "音乐人|Composer",
  "出镜人|Talent",
  "投放团队|Media team",
  "外部观察者|Public observer",
];
const explorer = "https://testnet.bscscan.com/";
const tag = (s) => '<div class="eyebrow accent">' + tr(s) + "</div>";
const para = (s) => '<p class="sub">' + tr(s) + "</p>";
const row = (s, r) =>
  '<div class="row"><h2 class="paneltitle">' +
  tr(s) +
  '</h2><span class="state"><i></i>' +
  tr(r) +
  "</span></div>";
const meta = () =>
  '<div class="meta"><span>' +
  icon("globe") +
  tr("日本|Japan") +
  "</span><span>Instagram Reels</span><span>" +
  tr("付费广告|Paid social") +
  "</span></div>";
function wire(id, fn) {
  const el = $(id);
  if (el)
    el.onclick = () => {
      if (busy) return;
      try {
        fn();
      } catch (e) {
        warn(e);
      }
    };
}
function warn(e) {
  note(
    e?.code === "ACTION_REJECTED"
      ? tr("钱包取消了操作|Cancelled in wallet.")
      : String(e?.shortMessage || e?.message || e).slice(0, 160),
  );
}
function draw() {
  document.documentElement.lang = en ? "en" : "zh-CN";
  $$("[data-i]").forEach((x) => (x.textContent = tr(x.dataset.i)));
  $$("[data-icon]").forEach((x) => {
    if (!x.querySelector("svg")) x.insertAdjacentHTML("afterbegin", icon(x.dataset.icon));
  });
  $("lang").textContent = en ? "中" : "EN";
  $("reset").querySelector("svg").outerHTML = icon("file");
  $("studio").classList.toggle("active", !live);
  $("history").classList.toggle("active", live);
  $("network").querySelector("span").textContent = tr("加密实验|FHE lab");
  const signed = live ? order?.mask || 0 : mask;
  $("lanes").innerHTML = names()
    .map((name, i) => {
      const key = ["pic", "wave", "talent"][i],
        on = signed & (1 << i);
      return (
        '<button class="lane ' +
        (!on && !live ? "off" : "") +
        '" data-track="' +
        i +
        '"><div class="party">' +
        icon(key) +
        name +
        '</div><div class="track ' +
        key +
        '">' +
        tracks[i] +
        '<span class="cursor"></span></div><div class="status ' +
        (on ? "done" : "") +
        '">' +
        icon(on ? "check" : live ? "lock" : "x") +
        tr(on ? (live ? "已签署|Signed" : "已同意|Ready") : live ? "待签署|Pending" : "缺签|Missing") +
        "</div></button>"
      );
    })
    .join("");
  $$(".lane").forEach(
    (b, i) =>
      (b.onclick = () => {
        if (!busy) live ? terms() : edit(i);
      }),
  );
  $("tip").innerHTML =
    icon("shield") +
    tr(
      live
        ? "合约按连接钱包识别身份。签署后报价锁定。|Your wallet determines your role. Signed prices are final."
        : "点击轨道更改报价，或撤掉任一方的同意。|Select a track to edit its rates or withdraw consent.",
    );
  $("watermark").innerHTML =
    "<i></i>" + tr(live ? "测试网 · 样片|TESTNET • PREVIEW" : "试算 · 样片|PLAYGROUND");
  videoState();
  if (live) room();
  else if (result) show();
  else draft();
}
function edit(i) {
  dlg(
    names()[i] + " · " + tr("试算|Playground"),
    para("每位权利方有两档独立报价。|Each contributor sets two flat fees for this cut.") +
      capInput("p0", fees[i][0], "30 天|30 days") +
      capInput("p1", fees[i][1], "90 天|90 days") +
      '<label class="consent"><input type="checkbox" id="consent" ' +
      (mask & (1 << i) ? "checked" : "") +
      ">" +
      tr("同意本次使用|Consent to this use") +
      "</label>" +
      btn("save", "更新轨道|Update track"),
  );
  wire("save", () => {
    fees[i] = [number("p0"), number("p1")];
    mask = $("consent").checked ? mask | (1 << i) : mask & ~(1 << i);
    result = null;
    closeDlg();
    draw();
  });
}
function terms() {
  dlg(
    "投放条款|Usage terms",
    tag("AFTERGLOW　 /　CUT 07") +
      meta() +
      fact("用途|Use", tr("非独家 · 禁改编|Non-exclusive • No edits")) +
      fact("起算|Start", tr("自清算起|At settlement")) +
      fact("档期|Term", tr("优先 90 天，备选 30 天|90 days, then 30")) +
      fact("托管额|Reserve", "2,000 cCUT") +
      para(
        "三方同意后才可清算。超预算时全退，缺签时到期后可退。测试积分无价值，不产生真实许可。|All three must consent. Over budget returns the reserve. Missing signatures permit a refund after expiry. Test credits only. No commercial license.",
      ) +
      "<code>SHA-256 · " +
      MEDIA_HASH +
      "</code>" +
      (order && live ? "<code>" + order.hash + "</code>" : ""),
  );
}
function draft() {
  panel.innerHTML =
    row("投放试算|Clear this cut", "虚构数据|Simulation") +
    meta() +
    '<div class="block">' +
    capInput("cap", cap, "最高预算|Spending limit") +
    '<div class="presets">' +
    ["差一枚|One short", "30 天|30 days", "90 天|90 days", "缺签|Missing"]
      .map((s, i) => btn("c" + i, s, "chip"))
      .join("") +
    '</div></div><div class="block">' +
    tag("01　/　" + tr("你能投多久？|HOW LONG CAN IT RUN?")) +
    '<div class="priority"><b>90 ' +
    tr("天|days") +
    "</b>" +
    icon("arrow") +
    "30 " +
    tr("天|days") +
    icon("arrow") +
    tr("全退|Refund") +
    "</div>" +
    para(
      "先锁定 2,000 测试币。只有三方都同意，才会选择预算内最长档期。|A fixed 2,000 credits go into escrow. All three must agree to the longest term your budget covers.",
    ) +
    "</div>" +
    btn("run", "试算授权与分账|Preview clearance", "primary", "arrow") +
    btn("seal", "用 Zama 加密一笔预算|Try Zama encryption", "secondary", "lock") +
    para(
      "试算只在浏览器内运行。真实交易请切换至链上订单。|Local arithmetic only. Use BSC orders for testnet transactions.",
    );
  $("cap").oninput = () => {
    try {
      cap = number("cap");
      $("run").disabled = false;
      $("seal").disabled = false;
    } catch {
      $("run").disabled = $("seal").disabled = true;
    }
  };
  for (let i = 0; i < 4; i++)
    wire("c" + i, () => {
      cap = [939, 1000, 1400, 1400][i];
      mask = i === 3 ? 5 : 7;
      fees = [
        [420, 600],
        [300, 420],
        [220, 300],
      ];
      draw();
    });
  wire("run", () => {
    result = { ...preview(number("cap"), fees, mask), at: Math.floor(Date.now() / 1000) };
    role = 0;
    draw();
  });
  wire("seal", lab);
}
function show() {
  const { days, at, total, paid, refund } = result;
  const title =
    role === 5 ? "公开记录|Public record" : days ? "投放凭证|License pass" : "未获授权|No clearance";
  panel.innerHTML =
    row(title, "试算|Simulation") +
    meta() +
    '<div class="pass ' +
    (days && role !== 5 ? "ok" : "") +
    '">' +
    tag("CUT 07　/　" + (role === 5 ? "PUBLIC" : "JP • REELS")) +
    '<div class="big">' +
    (role === 5 ? "••••" : days ? days + tr(" 天| days") : tr("未成交|No sale")) +
    "</div><small>" +
    (role === 5
      ? tr("期限与金额未公开|Private term and amounts")
      : days
        ? tr("有效至 |Until ") + time(at + days * 86400)
        : tr(
            mask === 7
              ? "超出预算，全部退回|Over budget • Full refund"
              : "缺签，到期后全退|Missing consent • Refund at expiry",
          )) +
    '</small></div><label class="label" for="view">' +
    tr("模拟可见范围|Preview who sees what") +
    '</label><select id="view" class="roles">' +
    modes.map((s, i) => '<option value="' + i + '">' + tr(s) + "</option>").join("") +
    '</select><div class="outcome">' +
    (role === 0
      ? fact("实际支出|Spent", total + " cCUT") +
        fact(mask === 7 ? "退回|Returned" : "到期可退|After expiry", refund + " cCUT")
      : role <= 3
        ? fact("本方收入|My payout", paid[role - 1] + " cCUT")
        : para(
            role === 4
              ? "只显示档期，不显示费用。|You see the term without the fees."
              : "只能看签署进度和公开记录。|Only public progress is visible.",
          )) +
    "</div>" +
    (role !== 5 && days
      ? btn("inspect", "检查投放版本|Check campaign", "primary", "shield")
      : btn(
          "retry",
          role === 5
            ? "返回品牌视角|Back to brand"
            : mask === 7 && cap === 2000
              ? "调整报价|Edit rates"
              : mask === 7
                ? "增加一枚测试币|Add one credit"
                : "补齐签署|Restore consent",
        )) +
    btn("back", "调整预算|Adjust budget", "ghost");
  $("view").value = role;
  $("view").onchange = () => {
    role = Number($("view").value);
    show();
    $("view").focus();
  };
  wire("inspect", checkCut);
  wire("back", () => {
    result = null;
    draw();
  });
  wire("retry", () => {
    if (role === 5) {
      role = 0;
      draw();
      return;
    }
    if (mask === 7 && cap === 2000) {
      result = null;
      draw();
      return;
    }
    if (mask !== 7) mask = 7;
    else cap = Math.min(2000, cap + 1);
    result = { ...preview(cap, fees, mask), at: Math.floor(Date.now() / 1000) };
    draw();
  });
}
function checkCut() {
  const pass = live ? privateResult : role === 5 ? null : result;
  dlg(
    "投放核对|Campaign check",
    para(
      "本机核对文件指纹、投放地区和日期。文件不会上传。|Check the exact cut, market and date. Your file stays on this device.",
    ) +
      '<label class="label" for="market">' +
      tr("地区|Market") +
      '</label><select class="roles" id="market"><option value="JP">Japan</option><option value="FR">France</option></select><label class="label" for="air">' +
      tr("投放时间（UTC）|Air time (UTC)") +
      '</label><input class="address" type="datetime-local" id="air" step="1">' +
      btn("sample", "核对样片|Check sample cut", "primary", "pic") +
      btn("file", "选择本机文件|Choose local video", "secondary") +
      '<input type="file" id="pick" accept="video/*" hidden><p id="verdict" role="status"></p>',
  );
  $("air").value = new Date().toISOString().slice(0, 19);
  const verdict = $("verdict");
  async function validate(f) {
    try {
      const bytes = f ? await f.arrayBuffer() : await (await fetch("./afterglow.mp4")).arrayBuffer();
      const digest =
        "0x" +
        Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (x) =>
          x.toString(16).padStart(2, "0"),
        ).join("");
      const now = Date.parse($("air").value + "Z") / 1000;
      if (!Number.isFinite(now)) throw Error("Invalid date");
      const code = canRun(pass || {}, digest === MEDIA_HASH, $("market").value, now);
      verdict.className = code === "pass" ? "done" : "error";
      verdict.textContent = tr(
        {
          pass: "符合本单测试条款。|Matches the test terms.",
          unlicensed: "尚无可核验的授权。|No verified pass for this view.",
          wrongCut: "成片不同，暂停投放。|Wrong version. Hold the campaign.",
          wrongRegion: "本单仅限日本。|Hold. This cut is cleared for Japan only.",
          expired: "超出授权时间。|Hold. Outside the licensed period.",
        }[code],
      );
    } catch (e) {
      warn(e);
    }
  }
  wire("sample", () => validate());
  wire("file", () => $("pick").click());
  $("pick").onchange = () => {
    const f = $("pick").files[0];
    if (f && f.size < 32000000) validate(f);
    else verdict.textContent = tr("请选择小于 32 MB 的成片|Choose a cut under 32 MB");
  };
  $("air").oninput = $("market").onchange = () => (verdict.textContent = "");
}
let labState = null;
function lab() {
  dlg(
    "加密实验|Encryption lab",
    tag("ZAMA　/　BSC TESTNET") +
      para(
        "使用临时地址在浏览器中加密一个虚构数值，向 Zama 请求输入证明。无需钱包，不会提交交易。|Seal a fictional budget in your browser and request an input proof from Zama. A throwaway address is used. No wallet or transaction required.",
      ) +
      capInput("trial", cap, "测试预算|Test budget") +
      btn("encrypt", "生成输入证明|Generate input proof", "primary", "lock") +
      '<div id="envelope" role="status"></div>',
  );
  const target = $("envelope"),
    button = $("encrypt");
  if (labState) {
    target.innerHTML = labState.html;
    if (labState.busy && $("elapsed"))
      $("elapsed").textContent = Math.round((Date.now() - labState.start) / 1000) + "s";
    button.disabled = labState.busy;
    $("trial").value = labState.value;
    $("trial").disabled = labState.busy;
  }
  wire("encrypt", () => {
    const value = number("trial");
    button.disabled = true;
    $("trial").disabled = true;
    const start = Date.now();
    target.innerHTML =
      '<div class="waitline"></div>' +
      para(
        "正在加密并请求证明，你可以关闭此窗口继续试算。|Sealing your input. You can close this window to keep exploring.",
      ) +
      '<code id="elapsed">0s</code>';
    const tick = setInterval(() => {
      if ($("elapsed"))
        $("elapsed").textContent = Math.round((Date.now() - start) / 1000) + "s";
    }, 1000);
    labState = { value, start, busy: true, html: target.innerHTML };
    chain
      .trial(value)
      .then((r) => {
        target.innerHTML =
          '<p class="done">' +
          tr("已生成输入证明|Input proof generated") +
          " · " +
          r.size +
          " bytes</p>Handle<code>" +
          r.handle +
          "</code>Proof · Keccak-256<code>" +
          r.proof +
          "</code>" +
          para("这里只生成输入，尚未清算。|Input only. No settlement occurred.");
      })
      .catch((e) => {
        target.textContent = tr(
          "无法取得证明，请检查网络后重试。|Proof unavailable. Check your network and retry.",
        );
        console.warn("FHE lab", e.message?.slice(0, 160));
      })
      .finally(() => {
        clearInterval(tick);
        labState = { value, busy: false, html: target.innerHTML };
        button.disabled = false;
        if ($("envelope") && $("envelope") !== target) {
          $("envelope").innerHTML = labState.html;
          $("encrypt").disabled = false;
          $("trial").disabled = false;
        }
        if (!$("modal").open)
          note(
            tr(
              "加密实验已结束，点击加密实验查看结果|Encryption lab finished. Open FHE lab for results.",
            ),
          );
        if ($("envelope") === target) $("trial").disabled = false;
      });
  });
}
const txLink = (h) => {
  $("lasttx").innerHTML =
    '<a target="_blank" rel="noopener noreferrer" href="' +
    explorer +
    "tx/" +
    h +
    '">' +
    tr("查看最近一笔测试交易|Last test transaction") +
    " ↗ " +
    short(h) +
    "</a>";
};
async function perform(fn) {
  if (busy) return;
  busy = true;
  panel.innerHTML =
    '<div class="pending"><div class="spin"></div>' +
    para(
      "正在核对链上记录。如钱包提示，请核对链和操作。|Checking on-chain state. If prompted, verify the network and action in your wallet.",
    ) +
    "</div>";
  try {
    await fn();
  } catch (e) {
    warn(e);
  } finally {
    busy = false;
    draw();
  }
}
async function load(address) {
  const o = await chain.inspect(address);
  order = o;
  privateResult = null;
  location.hash = o.address;
  try {
    localStorage.setItem("cp-last", o.address);
  } catch {}
}
function room() {
  const me = chain.current(),
    who = !order
      ? ""
      : me === order.brand
        ? tr("品牌|Brand")
        : order.team.includes(me)
          ? names()[order.team.indexOf(me)]
          : tr("观察者|Observer");
  let body = row("链上订单|BSC orders", "测试网 97|Testnet 97") + meta();
  if (!me) body += btn("connect", "连接测试钱包|Connect test wallet", "secondary", "lock");
  else body += fact("已连接|Connected", who + " " + short(me));
  if (!order) {
    body +=
      '<div class="block">' +
      tag("01　/　" + tr("打开订单|OPEN AN ORDER")) +
      addrInput("ref", "合约地址|Contract address") +
      btn("open", "验证合约并打开|Verify & open", "primary", "shield") +
      (SAMPLE_ORDER ? btn("example", "查看实测订单|Inspect demo order", "secondary") : "") +
      '</div><div class="block">' +
      tag("02　/　" + tr("作为品牌方|FOR BRANDS")) +
      para(
        "部署独立订单，邀请三位权利人分别签署。报价在各自浏览器内加密。|Create an order for three rights holders. Each signs a quote encrypted in their own browser.",
      ) +
      btn("create", "创建测试订单|Create test order", "secondary", "plus") +
      "</div>";
  } else {
    const o = order,
      i = o.team.indexOf(me),
      owner = me === o.brand,
      expired = Date.now() / 1000 >= o.expiry;
    body +=
      '<div class="block"><a class="accent" href="' +
      explorer +
      "address/" +
      o.address +
      '" target="_blank" rel="noopener">' +
      short(o.address) +
      " ↗</a>" +
      btn("invite", "复制邀请链接|Copy invitation link", "secondary") +
      fact("签署截止|Sign by", time(o.expiry)) +
      names()
        .map((n, j) => fact(n, short(o.team[j]) + " " + (o.mask & (1 << j) ? "✓" : "·")))
        .join("") +
      "</div>";
    if (o.phase === 0)
      body += expired
        ? para("锁定窗口已结束。|The funding window closed.")
        : owner
          ? capInput("limit", 1000, "支出上限|Spending limit") +
            btn("lock", "加密上限并锁定 2,000|Seal cap & lock 2,000")
          : para("等待品牌锁定测试额度。|Waiting for the brand to lock the reserve.");
    else if (o.phase === 1) {
      if (expired) body += btn("expire", "到期退款|Refund expired order");
      else if (o.mask === 7) body += btn("settle", "三方清算|Settle all three");
      else if (i >= 0 && !(o.mask & (1 << i)))
        body +=
          capInput("short", "", "30 天报价|30-day fee") +
          capInput("long", "", "90 天报价|90-day fee") +
          para(
            "签署即同意本单条款。每人只能签一次。|Review usage terms. Your signature locks both fees.",
          ) +
          btn("sign", "加密并签署|Encrypt & sign");
      else body += para("等待其余权利人签署。|Waiting for remaining signatures.");
    } else if (o.phase === 3) body += para("已到期退款，无授权。|Expired and refunded. No license.");
    else {
      body += para("已清算。解密后核对授权是否成立。|Settled. Decrypt to check whether rights cleared.");
      if (me) body += btn("reveal", "读取我的结果|Decrypt my result");
      if (privateResult) {
        const r = privateResult;
        body += fact("授权天数|Days granted", r.days);
        if (r.days)
          body +=
            fact("截止|Ends", time(r.at + r.days * 86400)) +
            btn("verify", "核对投放|Check campaign", "secondary");
        if (r.total != null)
          body += fact("支出|Spent", r.total + " cCUT") + fact("退回|Returned", r.refund + " cCUT");
        if (r.mine != null) body += fact("我的收入|My payout", r.mine + " cCUT");
      }
      if (owner)
        body +=
          addrInput("viewer", "投放方地址（仅共享期限）|Media team address • term only") +
          btn("share", "永久分享该期限的读取权|Grant permanent read access to term", "secondary");
    }
    body +=
      btn("refresh", "刷新订单|Refresh", "secondary") +
      btn("leave", "返回订单入口|Other orders", "ghost");
  }
  panel.innerHTML =
    body +
    para(
      "仅用测试钱包和免费 tBNB。测试积分无价值。|Use test wallets and free tBNB only. Credits have no cash value.",
    );
  if (!order) {
    try {
      $("ref").value = localStorage.getItem("cp-last") || "";
    } catch {}
  }
  wire("connect", () => perform(chain.connect));
  wire("open", () => {
    const address = $("ref").value.trim();
    perform(() => load(address));
  });
  wire("example", () => perform(() => load(SAMPLE_ORDER)));
  wire("create", () => {
    if (!me) return note(tr("请先连接测试钱包|Connect a test wallet first."));
    dlg(
      "创建订单|New order",
      para(
        "需要四个不同的钱包。部署后 24 小时内签署和清算。此操作会在测试网上创建公开合约。|Four distinct wallets required. Sign and settle within 24 hours. This creates a public testnet contract.",
      ) +
        names()
          .map((n, i) => addrInput("addr" + i, n))
          .join("") +
        btn("deploy", "在测试网部署|Deploy on testnet"),
    );
    wire("deploy", () => {
      const team = [0, 1, 2].map((i) => $("addr" + i).value.trim());
      closeDlg();
      perform(async () => {
        const address = await chain.deploy(team, txLink);
        location.hash = address;
        await load(address);
      });
    });
  });
  wire("refresh", () => perform(() => load(order.address)));
  wire("leave", () => {
    order = null;
    privateResult = null;
    location.hash = "";
    draw();
  });
  wire("invite", () =>
    navigator.clipboard
      .writeText(location.href)
      .then(() => note(tr("链接已复制|Link copied")))
      .catch(warn),
  );
  wire("verify", checkCut);
  wire("reveal", () =>
    perform(async () => {
      privateResult = await chain.readPass(order);
    }),
  );
  for (const action of ["sign", "lock", "settle", "expire", "share"])
    wire(action, () => {
      if (!me) return note(tr("请先连接测试钱包|Connect a test wallet first."));
      const nums =
        action === "lock"
          ? [number("limit")]
          : action === "sign"
            ? [number("short"), number("long")]
            : action === "share"
              ? [$("viewer").value.trim()]
              : [];
      perform(async () => {
        await chain.act(order, action, nums, txLink);
        await load(order.address);
      });
    });
}
wire("studio", () => {
  live = false;
  privateResult = null;
  location.hash = "";
  draw();
});
wire("history", () => {
  live = true;
  if (order) location.hash = order.address;
  draw();
});
if (SAMPLE_ORDER) {
  $("trail").hidden = false;
  $("pitch").hidden = !HAS_PITCH;
  wire("proofDesk", () => {
    dlg("公开实测回执|Testnet receipts", tag("BSC TESTNET   /   97") +
      para("虚构的三方订单。链上可核实交易，金额由测试签署人解密后自愿披露。|Fictional order. Transactions are public. Test signers voluntarily disclosed the decrypted results.") +
      '<div id="receipts" role="status"></div>' +
      btn("inspectDemo","从链上读取订单|Read order from chain","secondary"));
    const list = $("receipts");
    wire("inspectDemo", () => {
      closeDlg();
      live = true;
      order = null;
      privateResult = null;
      perform(() => load(SAMPLE_ORDER));
    });
    fetch("./order.json").then(r => r.json()).then(r => {
      if (r.contract !== SAMPLE_ORDER || r.network !== 97) throw Error("Different sample");
      const v = r.verified;
      if (![v.days, v.total, ...v.payouts, v.refund].every(Number.isSafeInteger)) throw Error("Invalid values");
      const labels = {deploy:"部署|Deploy", reserve:"锁定|Reserve", "sign 0":"画面|Footage", "sign 1":"音乐|Score", "sign 2":"出镜|Talent", settle:"清算|Settle", "share tier":"共享期限|Share term"};
      list.innerHTML = fact("授权天数|Term in days",v.days) +
        fact("三方分账|Creator payouts", v.payouts.join(" + ")) +
        fact("总额与退款|Spent + refund", v.total + " + " + v.refund + " cCUT") +
        '<div class="ledger">' + r.receipts.filter(t => Object.hasOwn(labels,t.step)).map(t=>{
          if (!/^0x[0-9a-fA-F]{64}$/.test(t.hash) || !Number.isSafeInteger(t.block)) throw Error("Invalid receipt");
          return '<a target="_blank" rel="noopener" href="' + explorer + 'tx/' + t.hash + '">' +
            tr(labels[t.step]) + '<span>#' + t.block + ' ↗</span></a>';
        }).join("") + '</div><a download href="./order.json">' + tr("下载实测记录|Download JSON") + '</a>';
    }).catch(() => {list.textContent = tr("暂时无法读取回执|Receipt file unavailable");});
  });
}
wire("network", lab);
wire("terms", checkCut);
wire("reset", terms);
wire("lang", () => {
  en = !en;
  draw();
});
wire("help", () =>
  dlg(
    "使用说明|How it works",
    tag("01  /  PLAYGROUND") +
      para(
        "点击轨道更改报价或撤掉同意。试算结果不会上链。|Change each fee or remove a signature. Preview the effect without a wallet. This is a simulation.",
      ) +
      tag("02  /  BSC ORDERS") +
      para(
        "品牌部署并托管测试币。三位权利人通过链接用各自钱包加密签署。核验期限后再投放。|The brand deploys and funds one order. Three contributors open its link, encrypt and sign separately. Settle once, then check the exact file and license window.",
      ) +
      tag("03  /  VISIBILITY") +
      para(
        "地址和签署状态公开。买方看总额，每人看自己的收入。投放方可获授权查看期限。|Addresses and signatures are public. The buyer sees the total, contributors see their payouts. An invited media buyer may read only the term.",
      ) +
      btn("trylab", "试用加密|Try encryption", "secondary"),
  ),
);
$("detail").addEventListener("click", (e) => {
  if (e.target.closest("#trylab")) lab();
});
const requested = location.hash.slice(1);
live = !!requested;
draw();
if (/^0x[0-9a-fA-F]{40}$/.test(requested)) perform(() => load(requested));
