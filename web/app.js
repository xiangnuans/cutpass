(() => {
  "use strict";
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
  let en = false,
    cap = 1000,
    fees = [
      [420, 600],
      [300, 420],
      [220, 300],
    ],
    missing = false,
    stage = "draft",
    ticket,
    role = 0,
    reading = false,
    pending = false,
    timer,
    tt,
    receipts = [],
    snapshot;
  const tr = (s) => s.split("|")[en ? 1 : 0] || s.split("|")[0],
    names = () => ["画面版权|Footage", "音乐版权|Music", "出镜授权|Talent"].map(tr);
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
  const call = async (action, args = {}) => {
    const res = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: ticket?.order, action, ...args }),
    });
    const result = await res.json();
    if (!res.ok) throw Error(result.error);
    return result;
  };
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
    8, 16, 23, 26, 27, 28, 27, 26, 28, 30, 28, 26, 25, 25, 23, 22, 20, 27, 26, 23, 21, 21, 20, 19, 18,
    23, 27, 25, 23, 22, 22, 19, 17, 15, 25, 24, 24, 23, 25, 26, 25, 26, 27, 29, 28, 27, 27, 27, 25, 24,
    22, 24, 24, 22, 21, 22, 21, 20, 19, 23, 26, 24, 23, 21, 21, 19, 18, 17, 25, 25, 25, 26, 26, 27, 27,
    26, 27, 29, 28, 26, 25, 26, 24, 22, 21, 28, 27, 25, 23, 23, 22, 20, 18, 22, 24, 22, 21, 19, 20, 19,
    17, 16, 25, 25, 25, 25, 26, 27, 27, 26, 28, 30, 28, 27, 26, 26, 25, 23, 21, 24, 23, 22, 21, 21, 21,
    19, 18, 22, 25, 23, 21, 19, 20, 18, 17, 16, 25, 24, 26, 27, 28, 28, 27, 27, 29, 30, 28, 26, 25, 23,
    21, 19, 18, 17, 16, 14, 13, 12, 11, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 2,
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
  function lanes() {
    const done = stage === "done";
    const status = (i) =>
      i === 1 && missing
        ? "缺签|Missing"
        : done && role === 5
          ? "已处理|Processed"
          : done
            ? ticket.days
              ? "已结算|Paid"
              : "未扣款|Unpaid"
            : ticket
              ? "已签署|Signed"
              : "报价单|Quote";
    $("lanes").innerHTML = names()
      .map((n, i) => {
        const key = ["pic", "wave", "talent"][i];
        return (
          '<button class="lane" data-idx="' +
          i +
          '"><div class="party">' +
          icon(key) +
          n +
          '</div><div class="track ' +
          key +
          '">' +
          tracks[i] +
          '<span class="cursor"></span></div><div class="status ' +
          (i === 1 && missing ? "error" : done && role !== 5 && ticket.days ? "done" : "") +
          '">' +
          icon(
            i === 1 && missing
              ? "x"
              : done && role !== 5 && ticket.days
                ? "check"
                : ticket
                  ? "lock"
                  : "edit",
          ) +
          tr(status(i)) +
          "</div></button>"
        );
      })
      .join("");
    $$(".lane").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.idx;
          if (pending) return;
          if (done) {
            role = i + 1;
            showResult();
          } else if (!ticket) quote(i);
          else terms();
        }),
    );
    $("tip").innerHTML =
      icon("shield") +
      tr(
        done
          ? "点击各轨道，核对该权利方的结算回执。|Select a track to inspect its settlement receipt."
          : ticket
            ? "签署已锁定，无法修改本单报价。|Quotes are now locked for this order."
            : "点击轨道模拟独立报价。仅用虚构数据，本地演示可切换角色。|Edit each test quote by selecting a track. Synthetic data only.",
      );
    $("watermark").innerHTML =
      "<i></i>" +
      tr(done && role !== 5 && ticket.days ? "演示许可生效|TEST PASS ACTIVE" : "授权预览|PREVIEW");
  }
  const valid = (v) => /^\d{1,4}$/.test(v) && +v <= 2000;
  const num = (id, value, label) =>
    '<div class="money"><input inputmode="numeric" autocomplete="off" id="' +
    id +
    '" maxlength="4" aria-label="' +
    label +
    '" value="' +
    value +
    '"><span>cCUT</span></div>';
  function quote(i) {
    dlg(
      names()[i] + " · " + tr("模拟签署人|Test signer"),
      "<p>" +
        tr(
          "在本机扮演这位权利方。下方仅为虚构报价，确认清算前可调整。|Act as this rightsholder using fictional prices. Edit before locking.",
        ) +
        "</p>" +
        [30, 90]
          .map(
            (n, j) =>
              '<label for="p' +
              j +
              '">' +
              n +
              tr(" 天付费投放| days · paid social") +
              "</label>" +
              num("p" + j, fees[i][j], String(n)),
          )
          .join("") +
        (i === 1
          ? '<label><input type="checkbox" id="missing" ' +
            (missing ? "checked" : "") +
            "> " +
            tr("模拟音乐人未签署|Simulate missing music consent") +
            "</label>"
          : "") +
        '<p class="error" id="err"></p>' +
        btn("save", "保存模拟报价|Save test quote"),
    );
    $("save").onclick = () => {
      const nums = [$("p0").value, $("p1").value];
      if (!nums.every(valid))
        return ($("err").textContent = tr("请输入 0 至 2000 的整数|Use whole numbers from 0 to 2000"));
      fees[i] = nums.map(Number);
      if (i === 1) missing = $("missing").checked;
      closeDlg();
      draft();
    };
  }
  function terms() {
    dlg(
      "投放条款|Usage terms",
      "<p>AFTERGLOW / CUT 07 · 00:15</p>" +
        fact("投放范围|Territory", tr("日本 · Instagram Reels|Japan · Instagram Reels")) +
        fact("授权用途|Usage", tr("付费广告 · 非独家 · 禁止改编|Paid, non-exclusive, unedited")) +
        fact("期限|Duration", tr("自结算起 90 天或 30 天|90 or 30 days from settlement")) +
        fact("预存测试额度|Reserve", "2,000 cCUT") +
        "<p>" +
        tr(
          "优先选全体签署且总价不超预算的 90 天档，其次 30 天。两档均超预算则全额退回。缺签须等到期。|All three signatures are required. Choose 90 days first, then 30. Over budget means no sale. Missing signatures require expiry.",
        ) +
        "</p>" +
        (ticket
          ? "<b>SHA-256 · Afterglow</b><code>" +
            ticket.terms.sha256 +
            "</code><b>" +
            tr("条款摘要|Terms hash") +
            "</b><code>" +
            ticket.hash +
            "</code>"
          : "") +
        "<p>" +
        tr(
          "本演示不会产生真实素材许可或可兑现资产。|This demonstration creates no actual rights or redeemable assets.",
        ) +
        "</p>",
    );
  }
  $("terms").onclick = terms;
  const panel = $("panel");
  function panelHeading(title, tag, green = false) {
    return (
      '<div class="row"><h2 class="paneltitle">' +
      tr(title) +
      '</h2><span class="state ' +
      (green ? "done" : "") +
      '"><i></i>' +
      tr(tag) +
      '</span></div><div class="meta"><span>' +
      icon("globe") +
      tr("日本|Japan") +
      "</span><span>Instagram Reels</span><span>" +
      tr("付费广告|Paid social") +
      "</span></div>"
    );
  }
  function draft() {
    stage = "draft";
    ticket = null;
    role = 0;
    pending = false;
    lanes();
    panel.innerHTML =
      panelHeading("投放授权|Usage license", "待签署|Draft") +
      '<div class="block"><label for="cap" class="label">' +
      tr("最高预算|Maximum spend") +
      "</label>" +
      num("cap", cap, tr("最高预算|Maximum spend")) +
      '<p id="capHint" class="micro">' +
      tr(
        "预存 2,000 测试币，结算后退回全部余款。|A fixed 2,000 test credits are reserved. All change is returned.",
      ) +
      '</p></div><div class="block"><div class="label">' +
      tr("授权优先级|Term preference") +
      '</div><div class="options">' +
      [90, 30]
        .map(
          (d, i) =>
            '<div class="tier"><span class="micro">' +
            tr(i ? "备选|Fallback" : "首选|Preferred") +
            "</span><strong>" +
            d +
            tr(" 天| days") +
            "</strong></div>",
        )
        .join("") +
      '</div><p class="micro">' +
      tr(
        "三方分别签署，自动选择预算内最长档期。任一方缺签，整单不成交。|Three signatures. Longest eligible term. No partial payment if a signature is missing.",
      ) +
      "</p></div>" +
      btn("start", "锁定预算并签署|Lock & sign", "primary", "arrow") +
      '<div class="hint">' +
      icon("lock") +
      tr("本地 FHEVM 模拟 · 无真实资产|Local FHEVM mock · Test credits only") +
      "</div>" +
      btn("cases", "切换测试场景|Try other scenarios", "ghost");
    $("cap").oninput = () => {
      const ok = valid($("cap").value);
      $("capHint").classList.toggle("error", !ok);
      $("start").disabled = !ok;
      $("capHint").textContent = tr(
        ok
          ? "预存 2,000 测试币，结算后退回全部余款。|Reserve 2,000 test credits and return the change."
          : "请输入 0 至 2000 的整数|Enter an integer between 0 and 2000",
      );
      if (ok) cap = +$("cap").value;
    };
    $("start").onclick = start;
    $("cases").onclick = scenarios;
  }
  function scenarios() {
    const list = [
      "1,000 · 标准投放|1,000 · Standard",
      "1,400 · 长期投放|1,400 · Extended",
      "939 · 差一枚测试币|939 · One credit short",
      "1,400 · 音乐缺签|1,400 · Missing signature",
    ];
    dlg(
      "选择模拟订单|Test scenarios",
      "<p>" +
        tr(
          "每次新建一笔独立订单，重置为同一组虚构报价。|New orders start with the same fictional quotes.",
        ) +
        "</p>" +
        list.map((v, i) => btn("case" + i, v, "secondary")).join(""),
    );
    list.forEach(
      (_, i) =>
        ($("case" + i).onclick = () => {
          cap = [1000, 1400, 939, 1400][i];
          fees = [
            [420, 600],
            [300, 420],
            [220, 300],
          ];
          missing = i === 3;
          closeDlg();
          draft();
        }),
    );
  }
  function busy(text) {
    pending = true;
    $("reset").disabled = $("lang").disabled = true;
    panel.innerHTML =
      panelHeading("投放授权|Usage license", "处理中|Pending") +
      '<div class="order pending"><div class="spin"></div><p style="margin-top:18px">' +
      tr(text) +
      '</p></div><div class="micro">' +
      tr("等待本地链交易回执，尚未确认。|Waiting for local transaction receipts.") +
      "</div>";
  }
  function release() {
    pending = false;
    $("reset").disabled = $("lang").disabled = false;
  }
  function fail(e) {
    release();
    console.error(e);
    note(tr("操作未确认，请重试。|Unconfirmed. Try again."));
    if (!ticket) draft();
    else if (stage === "done") showResult();
    else locked();
  }
  async function start() {
    if (pending) return;
    busy("正在锁定预算并提交各方独立报价…|Locking reserve and submitting independent quotes…");
    try {
      ticket = await call("start", { cap, rates: fees, missing });
      release();
      locked();
    } catch (e) {
      fail(e);
    }
  }
  function locked() {
    stage = "locked";
    clearInterval(timer);
    lanes();
    const ok = ticket.mask === 7;
    panel.innerHTML =
      panelHeading("签署记录|Signatures", ok ? "可清算|Ready" : "等待到期|Incomplete", ok) +
      '<div class="order"><div class="metric">' +
      (ok ? "3" : "2") +
      " / 3</div>" +
      names()
        .map((n, i) => fact(n, tr(ticket.mask & (1 << i) ? "已签署|Signed" : "未签署|Missing")))
        .join("") +
      '</div><p class="sub" style="margin-bottom:18px">' +
      tr(
        ok
          ? "报价已锁定。现在可以比较两个档位并一次性分账。|Quotes locked. Compare both terms and settle in a single transaction."
          : "音乐人尚未签署。到期前不能分账，倒计时结束后可全额退款。|Missing music consent. Refund the entire reserve at expiry.",
      ) +
      "</p>" +
      btn(
        "resolve",
        ok ? "执行保密清算|Settle order" : "退回预存款|Refund reserve",
        "primary",
        "shield",
      ) +
      btn("inspect", "核对条款和成片摘要|Review terms and film hash", "ghost");
    $("inspect").onclick = terms;
    $("resolve").onclick = resolve;
    function tick() {
      const n = ticket.terms.expiry - Math.floor(Date.now() / 1000);
      $("resolve").disabled = n > 0;
      if (n > 0) $("resolve").textContent = tr("到期退款|Refund in") + " · " + n + "s";
      else {
        clearInterval(timer);
        $("resolve").textContent = tr("全额退款|Refund reserve");
      }
    }
    if (!ok) {
      tick();
      timer = setInterval(tick, 500);
    }
  }
  async function resolve() {
    clearInterval(timer);
    busy("正在核对密文预算、分账与退款回执…|Checking the encrypted cap, disbursements and refund…");
    try {
      ticket = await call("resolve");
      release();
      stage = "done";
      receipts.unshift(ticket);
      role = 0;
      showResult();
    } catch (e) {
      fail(e);
    }
  }
  function showResult() {
    lanes();
    const ok = ticket.days > 0;
    panel.innerHTML =
      (role === 5
        ? panelHeading("公开记录|Public record", "已处理|Processed") +
          '<div class="order"><div class="metric">•••</div><p class="micro">' +
          tr("授权期限和金额未公开|Term and amounts are private") +
          "</p></div>"
        : panelHeading(
            ok ? "投放凭证|License pass" : "退款回执|Refund",
            ok ? "已结算|Settled" : "已退回|Returned",
            ok,
          ) +
          '<div class="order"><div class="metric">' +
          (ok ? ticket.days + tr(" 天| days") : tr("未成交|No sale")) +
          '</div><p class="micro">' +
          (ok
            ? tr("有效至 |Valid until ") +
              new Date(ticket.until * 1000).toISOString().slice(0, 16).replace("T", " ") +
              " UTC"
            : tr(
                ticket.refunded
                  ? "授权缺失 · 到期退回|Incomplete · Expired"
                  : "两档均超预算 · 全额退回|Neither term fits · Full refund",
              )) +
          "</p></div>") +
      '<label class="label" for="role">' +
      tr("模拟角色 · 独立钱包读取|Test role · Separate wallets") +
      '</label><select class="roles" id="role">' +
      [
        "品牌方|Brand",
        "摄影师|Filmmaker",
        "音乐人|Composer",
        "出镜人|Talent",
        "投放团队|Media buyer",
        "无关第三方|Outside observer",
      ]
        .map((r, i) => '<option value="' + i + '">' + tr(r) + "</option>")
        .join("") +
      '</select><div id="values" style="min-height:94px"></div>' +
      btn("proof", "核验交易回执|Verify receipts", "primary", "file") +
      btn("again", "再试一笔|Try another order", "ghost");
    $("role").value = role;
    $("role").onchange = () => {
      role = +$("role").value;
      showResult();
      $("role").focus();
    };
    $("proof").onclick = proof;
    $("again").onclick = scenarios;
    loadRole();
  }
  async function loadRole() {
    const area = $("values"),
      control = $("role"),
      r = role;
    area.innerHTML = '<p class="sub">' + tr("按钱包权限读取中…|Checking wallet permissions…") + "</p>";
    control.disabled = true;
    $("proof").disabled = true;
    try {
      const b = await call("receipt", { role: r });
      area.innerHTML =
        r === 0
          ? fact("实际支出|Spent", b.total + " cCUT") + fact("退回余额|Returned", b.refund + " cCUT")
          : r <= 3
            ? fact("我的到账|My payout", b.amount + " cCUT") +
              '<p class="micro">' +
              tr("仅能读取本方金额。|Only your own amount is accessible.") +
              "</p>"
            : r === 4
              ? fact("可投放天数|Days granted", b.days) +
                '<p class="micro">' +
                tr("无权查看价格与收入。|No payment visibility.") +
                "</p>"
              : '<p class="sub">' +
                tr(
                  b.denied
                    ? "无关钱包无法解密成交总额。|Unauthorized wallet denied access to the total."
                    : "本单缺签，未创建成交总额。|Incomplete order. No settlement total.",
                ) +
                "</p>";
    } catch {
      area.textContent = tr("读取失败，请切换角色重试。|Read failed. Switch roles to retry.");
    } finally {
      control.disabled = false;
      if ($("proof")) $("proof").disabled = false;
    }
  }
  async function proof() {
    const id = ticket.order;
    try {
      const data = await call("verify");
      if (ticket?.order !== id) return;
      if (!data.valid) throw Error("Invalid receipts");
      dlg(
        "本地交易回执|Local receipts",
        "<p>" +
          tr(
            "已核对交易状态、成片和条款摘要。未在 BSC 公网结算，此文件不授予版权。|Transaction status, film and terms checked on local Hardhat only. No BSC settlement or actual license.",
          ) +
          '</p><div class="proof"><b>' +
          data.chain +
          "</b><code>" +
          data.order +
          "</code>" +
          data.receipts
            .map(
              (r) =>
                "<div>#" +
                r.block +
                "　" +
                r.step +
                "　" +
                (r.status ? "✓" : "×") +
                "</div><code>" +
                r.hash +
                "</code>",
            )
            .join("") +
          "</div>" +
          btn("match", "比对待投放视频|Check a media file", "primary", "shield") +
          '<input hidden type="file" id="localFile" accept="video/*"><p id="matchStatus" role="status" class="micro">' +
          tr("本机计算文件指纹，不上传视频。|Files are checked on this device only.") +
          "</p>" +
          btn("export", "导出 JSON|Export JSON", "secondary", "download"),
      );
      const inp = $("localFile"),
        status = $("matchStatus"),
        digest = ticket.terms.sha256;
      $("match").onclick = () => inp.click();
      inp.onchange = async () => {
        const file = inp.files[0];
        if (!file) return;
        try {
          const ref = await fetch("/afterglow.mp4", { method: "HEAD" });
          let ok = file.size === Number(ref.headers.get("content-length"));
          if (ok) {
            const bytes = new Uint8Array(
              await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
            );
            ok = "0x" + Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("") === digest;
          }
          status.textContent = tr(
            ok
              ? "与签署的成片一致。请另核验投放期限。|Exact cut. Check usage dates separately."
              : "版本不符。此文件未在本单签署。|Different cut. This order does not cover it.",
          );
          status.classList.toggle("error", !ok);
        } catch {
          status.textContent = tr("未完成比对，请重试。|Check failed. Retry.");
        }
      };
      $("export").onclick = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify({ ...data, terms: ticket.terms }, null, 2)], {
            type: "application/json",
          }),
        );
        a.download = "CutPass-" + id.slice(2, 10) + ".json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
    } catch {
      note(tr("回执核验未完成|Verification unavailable"));
    }
  }
  $("reset").onclick = () => {
    if (stage === "locked") return note(tr("请先结算或退款|Settle or refund this order first"));
    scenarios();
  };
  $("studio").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  $("history").onclick = () => {
    dlg(
      "本次会话 · 回执|Session receipts",
      "<p>" +
        tr("仅列出本页打开以来完成的模拟订单。|Local orders completed in this tab only.") +
        "</p>" +
        receipts
          .map((t, i) =>
            btn(
              "rx" + i,
              t.order.slice(0, 10) +
                "　·　" +
                (role === 5 ? tr("已处理|Processed") : (t.days || 0) + tr(" 天| days")),
              "secondary",
            ),
          )
          .join(""),
    );
    receipts.forEach(
      (t, i) =>
        ($("rx" + i).onclick = () => {
          if (stage === "locked" || pending)
            return note(tr("请先完成当前订单|Finish the current order first"));
          closeDlg();
          ticket = t;
          stage = "done";
          role = 0;
          missing = t.mask !== 7;
          showResult();
        }),
    );
  };
  $("network").onclick = $("help").onclick = () =>
    details(
      "<p>" +
        tr(
          "此工作台运行于本机 Hardhat 31337，使用 Zama 官方 FHEVM 模拟器和 OpenZeppelin ERC-7984 测试币。演示服务器代管虚构角色，接收明文测试值。请勿填写真实报价。|Local Hardhat 31337, Zama FHEVM mock and OpenZeppelin ERC-7984 test credits. The demo server controls every test role and receives plaintext inputs. Never enter real quotes.",
        ) +
        "</p><p>" +
        tr(
          "点击时间轴分别填写模拟费率。锁定预算、签署，再执行清算。切换角色核对分账及拒读结果。缺签场景约 14 秒后可退款。|Edit sample quotes in the tracks. Lock, sign and settle. Switch roles to inspect receipts. Incomplete orders can be refunded after about 14 seconds.",
        ) +
        "</p>",
    );
  $("source").onclick = () =>
    dlg(
      "制作说明|Credits",
      '<p>“Sunset Cycling” · Adili Family / <a href="https://www.pexels.com/video/sunset-cycling-19125564/" target="_blank" rel="noopener">Pexels</a></p><p>' +
        tr(
          "短片经剪辑、调色并配以程序合成音乐。示例中的三名签署人均为虚构角色，与素材原作者无关。试用不代表已取得任何真实广告投放许可。|Edited with a procedural score. All three roles are fictional and unrelated to the source filmmaker. No real ad license is issued.",
        ) +
        "</p>",
    );
  function render() {
    document.documentElement.lang = en ? "en" : "zh-CN";
    $$("[data-i]").forEach((x) => (x.textContent = tr(x.dataset.i)));
    $$("[data-icon]").forEach((b) => {
      if (!b.querySelector("svg")) b.insertAdjacentHTML("afterbegin", icon(b.dataset.icon));
    });
    $("lang").textContent = en ? "中" : "EN";
    if (stage === "draft") draft();
    else if (stage === "locked") locked();
    else showResult();
    videoState();
  }
  $("lang").onclick = () => {
    en = !en;
    render();
  };
  render();
})();
