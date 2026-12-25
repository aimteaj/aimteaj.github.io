/* CS conference deadline explorer.
   Data: assets/json/conferences.json, built by bin/update_conferences.py from
   ccf-deadlines (https://github.com/ccfddl/ccf-deadlines, MIT License). */
(function () {
  "use strict";
  var root = document.getElementById("cx");
  if (!root) return;

  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NOW = function () {
    return Date.now();
  };
  var TYPES = [
    { k: "a", label: "Abstract due", short: "Abstract" },
    { k: "p", label: "Paper due", short: "Paper" },
    { k: "rb", label: "Rebuttal", short: "Rebuttal" },
    { k: "n", label: "Notification", short: "Notification" },
    { k: "cs", label: "Conference starts", short: "Conference" },
  ];
  var TYPE = {};
  TYPES.forEach(function (t) {
    TYPE[t.k] = t;
  });
  var RANKS = ["A*", "A", "B", "C", "U"];
  var RANK_LABEL = { "A*": "A*", A: "A", B: "B", C: "C", U: "Unranked" };
  var TZS = {
    local: { label: "Your time", zone: undefined },
    aoe: { label: "AoE (UTC−12)", zone: "Etc/GMT+12" },
    utc: { label: "UTC", zone: "UTC" },
    et: { label: "Eastern (Boca Raton)", zone: "America/New_York" },
  };
  var LAB = [
    "NeurIPS",
    "ICML",
    "ICLR",
    "CVPR",
    "ICCV",
    "ECCV",
    "ACL",
    "EMNLP",
    "NAACL",
    "AAAI",
    "IJCAI",
    "WACV",
    "IJCNN",
    "ICTAI",
    "KDD",
    "ICDCS",
    "BigData",
    "COLING",
    "MM",
    "ICMLA",
    "AISTATS",
    "UAI",
    "COLM",
    "S&P",
    "CCS",
    "USENIX Security",
    "NDSS",
  ];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  var data = null,
    venues = [],
    areas = {};
  var drawer = root.querySelector(".cx-drawer");
  document.body.appendChild(drawer);
  var stars = loadStars();
  var S = defaults();

  function defaults() {
    var y = new Date().getFullYear();
    return {
      q: "",
      areas: [],
      ranks: ["A*", "A", "B"],
      ev: ["a", "p", "n", "cs"],
      years: [String(y), String(y + 1)],
      view: "cal",
      up: false,
      star: false,
      est: false,
      tz: "local",
      month: null,
      sort: "next",
      dir: 1,
      sel: [],
    };
  }

  // ---------- helpers
  function $(s, el) {
    return (el || root).querySelector(s);
  }
  function $$(s, el) {
    return [].slice.call((el || root).querySelectorAll(s));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function zone() {
    return TZS[S.tz].zone;
  }
  function parts(d) {
    var f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone(),
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: false,
    });
    var o = {};
    f.formatToParts(d).forEach(function (p) {
      o[p.type] = p.value;
    });
    return { y: +o.year, m: +o.month, d: +o.day, hh: o.hour === "24" ? "00" : o.hour, mm: o.minute };
  }
  function dayKey(d) {
    var p = parts(d);
    return p.y + "-" + pad(p.m) + "-" + pad(p.d);
  }
  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }
  function fmtDate(d, withTime) {
    var o = { timeZone: zone(), month: "short", day: "numeric", year: "numeric" };
    if (withTime) {
      o.hour = "numeric";
      o.minute = "2-digit";
    }
    return new Intl.DateTimeFormat("en-US", o).format(d);
  }
  function fmtTime(d) {
    return new Intl.DateTimeFormat("en-US", { timeZone: zone(), hour: "numeric", minute: "2-digit" }).format(d);
  }
  function countdown(ms) {
    if (ms <= 0) return "passed";
    var s = Math.floor(ms / 1000),
      d = Math.floor(s / 86400),
      h = Math.floor((s % 86400) / 3600),
      m = Math.floor((s % 3600) / 60),
      sec = s % 60;
    if (d > 0) return d + "d " + h + "h " + pad(m) + "m";
    return h + "h " + pad(m) + "m " + pad(sec) + "s";
  }
  function urgency(ms) {
    return ms <= 0 ? "past" : ms < 7 * 864e5 ? "hot" : ms < 30 * 864e5 ? "warm" : "cool";
  }
  function loadStars() {
    try {
      return JSON.parse(localStorage.getItem("cx-stars") || "[]");
    } catch (e) {
      return [];
    }
  }
  function saveStars() {
    try {
      localStorage.setItem("cx-stars", JSON.stringify(stars));
    } catch (e) {}
  }
  function isStar(t) {
    return stars.indexOf(t) > -1;
  }
  function shiftYear(iso) {
    if (!iso) return iso;
    return String(+iso.slice(0, 4) + 1) + iso.slice(4);
  }

  // ---------- state <-> URL hash
  function toHash() {
    var d = defaults(),
      h = [];
    function put(k, v, dv) {
      if (v !== dv) h.push(k + "=" + encodeURIComponent(v));
    }
    put("q", S.q, d.q);
    put("s", S.sel.join(","), "");
    put("a", S.areas.join(","), "");
    put("r", S.ranks.join(","), d.ranks.join(","));
    put("e", S.ev.join(","), d.ev.join(","));
    put("y", S.years.join(","), d.years.join(","));
    put("v", S.view, d.view);
    put("tz", S.tz, d.tz);
    if (S.up) h.push("up=1");
    if (S.star) h.push("star=1");
    if (S.est) h.push("est=1");
    var str = h.join("&");
    history.replaceState(null, "", str ? "#" + str : location.pathname + location.search);
  }
  function fromHash() {
    var h = location.hash.replace(/^#/, "");
    if (!h) return;
    h.split("&").forEach(function (kv) {
      var i = kv.indexOf("="),
        k = kv.slice(0, i),
        v = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " "));
      var list = v ? v.split(",") : [];
      if (k === "q") S.q = v;
      else if (k === "s") S.sel = list;
      else if (k === "a") S.areas = list;
      else if (k === "r") S.ranks = list;
      else if (k === "e")
        S.ev = list
          .filter(function (x) {
            return TYPE[x] || x === "abstract_due" || x === "paper_due" || x === "notification" || x === "conf_start";
          })
          .map(function (x) {
            return { abstract_due: "a", paper_due: "p", notification: "n", conf_start: "cs" }[x] || x;
          });
      else if (k === "y") S.years = list;
      else if (k === "v") S.view = { cal: "cal", list: "list", table: "list", timeline: "tl", tl: "tl", stats: "stats" }[v] || "cal";
      else if (k === "tz" && TZS[v]) S.tz = v;
      else if (k === "up") S.up = v === "1";
      else if (k === "star") S.star = v === "1";
      else if (k === "est") S.est = v === "1";
    });
  }

  // ---------- data -> events
  function editionsFor(v) {
    var eds = v.x.slice();
    if (S.est) {
      var maxSel = Math.max.apply(null, S.years.map(Number));
      var last = eds[eds.length - 1];
      var guard = 0;
      while (last && last.y < maxSel && guard++ < 3) {
        var e = {
          y: last.y + 1,
          l: last.l,
          tz: last.tz,
          d: null,
          pl: null,
          s: shiftYear(last.s),
          e: shiftYear(last.e),
          est: true,
          r: (last.r || []).map(function (r) {
            var o = {};
            ["a", "p", "rb", "n"].forEach(function (k) {
              if (r[k]) o[k] = shiftYear(r[k]);
            });
            return o;
          }),
        };
        eds.push(e);
        last = e;
      }
    }
    return eds;
  }
  function venueMatch(v) {
    if (S.sel.length && S.sel.indexOf(v.t) < 0) return false;
    if (S.areas.length && S.areas.indexOf(v.a) < 0) return false;
    if (S.ranks.length && S.ranks.indexOf(v.k) < 0) return false;
    if (S.star && !isStar(v.t)) return false;
    if (S.q) {
      var q = S.q.toLowerCase(),
        hay = (
          v.t +
          " " +
          (v.f || "") +
          " " +
          v.x
            .map(function (e) {
              return e.pl || "";
            })
            .join(" ")
        ).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }
  function events() {
    var out = [],
      now = NOW();
    venues.forEach(function (v) {
      if (!venueMatch(v)) return;
      editionsFor(v).forEach(function (ed) {
        if (S.years.indexOf(String(ed.y)) < 0) return;
        (ed.r || []).forEach(function (r, ri) {
          ["a", "p", "rb", "n"].forEach(function (k) {
            if (!r[k] || S.ev.indexOf(k) < 0) return;
            out.push({ v: v, ed: ed, k: k, t: new Date(r[k]), c: r.c, round: ed.r.length > 1 ? ri + 1 : 0, est: !!ed.est });
          });
        });
        if (ed.s && S.ev.indexOf("cs") > -1) out.push({ v: v, ed: ed, k: "cs", t: new Date(ed.s + "T12:00:00Z"), allDay: true, est: !!ed.est });
      });
    });
    if (S.up)
      out = out.filter(function (e) {
        return e.t.getTime() >= now;
      });
    out.sort(function (a, b) {
      return a.t - b.t;
    });
    return out;
  }

  // ---------- render: header bits
  function renderClocks() {
    var el = $(".cx-clocks"),
      d = new Date();
    el.innerHTML = Object.keys(TZS)
      .map(function (k) {
        var z = TZS[k].zone;
        var t = new Intl.DateTimeFormat("en-US", { timeZone: z, hour: "numeric", minute: "2-digit", second: "2-digit" }).format(d);
        var day = new Intl.DateTimeFormat("en-US", { timeZone: z, weekday: "short", month: "short", day: "numeric" }).format(d);
        return (
          '<button type="button" class="cx-clock' +
          (S.tz === k ? " is-on" : "") +
          '" data-tz="' +
          k +
          '" title="Show times in ' +
          esc(TZS[k].label) +
          '"><span>' +
          esc(TZS[k].label) +
          "</span><b>" +
          t +
          "</b><em>" +
          day +
          "</em></button>"
        );
      })
      .join("");
  }
  function renderNext(evs) {
    var now = NOW();
    var up = evs
      .filter(function (e) {
        return (e.k === "p" || e.k === "a") && e.t.getTime() > now;
      })
      .slice(0, 6);
    var el = $(".cx-next");
    if (!up.length) {
      el.innerHTML = '<p class="cx-muted">No upcoming deadlines match these filters.</p>';
      return;
    }
    el.innerHTML = up
      .map(function (e) {
        return (
          '<button type="button" class="cx-nc r-' +
          rk(e.v.k) +
          " u-" +
          urgency(e.t - now) +
          '" data-open="' +
          esc(e.v.t) +
          '">' +
          '<span class="cx-nc-top"><b>' +
          esc(e.v.t) +
          " " +
          e.ed.y +
          '</b><i class="cx-rank r-' +
          rk(e.v.k) +
          '">' +
          RANK_LABEL[e.v.k] +
          "</i></span>" +
          '<span class="cx-nc-type">' +
          TYPE[e.k].label +
          (e.est ? " · est." : "") +
          "</span>" +
          '<span class="cx-cd" data-t="' +
          e.t.getTime() +
          '">' +
          countdown(e.t - now) +
          "</span>" +
          '<span class="cx-nc-when">' +
          fmtDate(e.t, true) +
          "</span></button>"
        );
      })
      .join("");
  }
  function rk(k) {
    return k === "A*" ? "as" : k.toLowerCase();
  }

  function renderFilters() {
    var counts = {},
      rcounts = {};
    venues.forEach(function (v) {
      counts[v.a] = (counts[v.a] || 0) + 1;
      rcounts[v.k] = (rcounts[v.k] || 0) + 1;
    });
    $(".cx-areas").innerHTML = Object.keys(areas)
      .map(function (a) {
        var on = S.areas.indexOf(a) > -1;
        return (
          '<button type="button" class="cx-chip' +
          (on ? " is-on" : "") +
          '" data-area="' +
          a +
          '" aria-pressed="' +
          on +
          '">' +
          esc(areas[a]) +
          " <span>" +
          (counts[a] || 0) +
          "</span></button>"
        );
      })
      .join("");
    $(".cx-ranks").innerHTML = RANKS.map(function (r) {
      var on = S.ranks.indexOf(r) > -1;
      return (
        '<button type="button" class="cx-chip cx-rchip r-' +
        rk(r) +
        (on ? " is-on" : "") +
        '" data-rank="' +
        r +
        '" aria-pressed="' +
        on +
        '">' +
        RANK_LABEL[r] +
        " <span>" +
        (rcounts[r] || 0) +
        "</span></button>"
      );
    }).join("");
    $(".cx-evs").innerHTML = TYPES.map(function (t) {
      var on = S.ev.indexOf(t.k) > -1;
      return (
        '<button type="button" class="cx-chip cx-echip e-' +
        t.k +
        (on ? " is-on" : "") +
        '" data-ev="' +
        t.k +
        '" aria-pressed="' +
        on +
        '"><i></i>' +
        t.short +
        "</button>"
      );
    }).join("");
    var ys = {};
    venues.forEach(function (v) {
      v.x.forEach(function (e) {
        ys[e.y] = 1;
      });
    });
    var cy = new Date().getFullYear();
    ys[cy] = 1;
    ys[cy + 1] = 1;
    $(".cx-years").innerHTML = Object.keys(ys)
      .sort()
      .filter(function (y) {
        return +y >= cy - 1 && +y <= cy + 2;
      })
      .map(function (y) {
        var on = S.years.indexOf(y) > -1;
        return '<button type="button" class="cx-chip' + (on ? " is-on" : "") + '" data-year="' + y + '" aria-pressed="' + on + '">' + y + "</button>";
      })
      .join("");
    $$(".cx-tog").forEach(function (b) {
      var on = !!S[b.dataset.k];
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on);
    });
    $$(".cx-view").forEach(function (b) {
      var on = b.dataset.v === S.view;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on);
    });
    var q = $(".cx-q");
    if (document.activeElement !== q) q.value = S.q;
    var sel = $(".cx-sel");
    sel.hidden = !S.sel.length;
    sel.innerHTML = S.sel.length
      ? "Showing " +
        S.sel.length +
        " selected venue" +
        (S.sel.length === 1 ? "" : "s") +
        ' <button type="button" class="cx-link" data-act="clear-sel">Show all venues</button>'
      : "";
  }

  // ---------- views
  function renderCal(evs) {
    var host = $(".cx-body");
    if (!S.month) {
      var now = new Date(),
        p = parts(now);
      var minY = Math.min.apply(null, S.years.map(Number)),
        maxY = Math.max.apply(null, S.years.map(Number));
      var y = Math.min(Math.max(p.y, minY), maxY);
      S.month = y + "-" + pad(y === p.y ? p.m : 1);
    }
    var Y = +S.month.slice(0, 4),
      M = +S.month.slice(5, 7);
    var byDay = {};
    evs.forEach(function (e) {
      var k = e.allDay ? e.ed.s : dayKey(e.t);
      (byDay[k] = byDay[k] || []).push(e);
    });
    // month strip with counts
    var strip = "";
    S.years
      .slice()
      .sort()
      .forEach(function (yy) {
        for (var m = 1; m <= 12; m++) {
          var key = yy + "-" + pad(m),
            n = 0;
          Object.keys(byDay).forEach(function (d) {
            if (d.slice(0, 7) === key)
              n += byDay[d].filter(function (e) {
                return e.k === "p" || e.k === "a";
              }).length;
          });
          strip +=
            '<button type="button" class="cx-ms' +
            (key === S.month ? " is-on" : "") +
            '" data-month="' +
            key +
            '" style="--n:' +
            Math.min(n, 12) +
            '" title="' +
            n +
            " deadlines" +
            '"><span>' +
            MONTHS[m - 1] +
            (m === 1 ? " <em>" + yy + "</em>" : "") +
            "</span><i>" +
            (n || "") +
            "</i></button>";
        }
      });
    var first = new Date(Date.UTC(Y, M - 1, 1)),
      lead = (first.getUTCDay() + 6) % 7,
      days = new Date(Date.UTC(Y, M, 0)).getUTCDate();
    var todayK = dayKey(new Date());
    var cells = "";
    for (var i = 0; i < 42; i++) {
      var dn = i - lead + 1;
      if (i >= 35 && dn > days) break;
      if (dn < 1 || dn > days) {
        cells += '<div class="cx-day is-out"></div>';
        continue;
      }
      var k = Y + "-" + pad(M) + "-" + pad(dn),
        list = byDay[k] || [];
      var chips = list
        .slice(0, 3)
        .map(function (e) {
          return chip(e);
        })
        .join("");
      if (list.length > 3) chips += '<button type="button" class="cx-more" data-day="' + k + '">+' + (list.length - 3) + " more</button>";
      cells +=
        '<div class="cx-day' +
        (k === todayK ? " is-today" : "") +
        (list.length ? " has-ev" : "") +
        '" data-dk="' +
        k +
        '"><span class="cx-dn">' +
        dn +
        "</span>" +
        chips +
        "</div>";
    }
    host.innerHTML =
      '<div class="cx-strip" role="tablist" aria-label="Months">' +
      strip +
      "</div>" +
      '<div class="cx-calhead"><button type="button" class="cx-nav" data-step="-1" aria-label="Previous month">‹</button><h3>' +
      MONTHS[M - 1] +
      " " +
      Y +
      '</h3><button type="button" class="cx-nav" data-step="1" aria-label="Next month">›</button><button type="button" class="cx-btn" data-act="today">Today</button></div>' +
      '<div class="cx-grid">' +
      DAYS.map(function (d) {
        return '<div class="cx-dow">' + d + "</div>";
      }).join("") +
      cells +
      "</div>";
    host._byDay = byDay;
  }
  function chip(e) {
    return (
      '<button type="button" class="cx-ev e-' +
      e.k +
      (e.est ? " is-est" : "") +
      (e.t < NOW() ? " is-past" : "") +
      '" data-open="' +
      esc(e.v.t) +
      '" title="' +
      esc(e.v.t + " " + e.ed.y + " · " + TYPE[e.k].label + (e.allDay ? "" : " · " + fmtTime(e.t)) + (e.est ? " (estimated)" : "")) +
      '">' +
      '<i class="cx-dot"></i><b>' +
      esc(e.v.t) +
      '</b><span class="cx-rank r-' +
      rk(e.v.k) +
      '">' +
      RANK_LABEL[e.v.k].replace("Unranked", "–") +
      "</span></button>"
    );
  }

  function nextFor(v) {
    var now = NOW(),
      best = null;
    editionsFor(v).forEach(function (ed) {
      if (S.years.indexOf(String(ed.y)) < 0) return;
      (ed.r || []).forEach(function (r) {
        var t = r.p ? new Date(r.p) : null;
        if (t && (!best || (t >= now && (best.t < now || t < best.t)) || (best.t < now && t > best.t))) best = { t: t, ed: ed, r: r };
      });
    });
    return best;
  }
  function renderList() {
    var now = NOW();
    var rows = venues
      .filter(venueMatch)
      .map(function (v) {
        return { v: v, n: nextFor(v) };
      })
      .filter(function (o) {
        return o.n && (!S.up || o.n.t >= now);
      });
    var key = S.sort,
      dir = S.dir;
    rows.sort(function (a, b) {
      var x, y;
      if (key === "name") {
        x = a.v.t.toLowerCase();
        y = b.v.t.toLowerCase();
      } else if (key === "rank") {
        x = RANKS.indexOf(a.v.k);
        y = RANKS.indexOf(b.v.k);
      } else if (key === "area") {
        x = a.v.a;
        y = b.v.a;
      } else if (key === "conf") {
        x = a.n.ed.s || "9";
        y = b.n.ed.s || "9";
      } else {
        var ap = a.n.t < now,
          bp = b.n.t < now;
        if (ap !== bp) return ap ? 1 : -1;
        x = a.n.t.getTime();
        y = b.n.t.getTime();
        if (ap) {
          x = -x;
          y = -y;
        }
      }
      return (x < y ? -1 : x > y ? 1 : 0) * dir;
    });
    function th(k, label) {
      return (
        '<th><button type="button" class="cx-sort' +
        (S.sort === k ? " is-on" : "") +
        '" data-sort="' +
        k +
        '">' +
        label +
        (S.sort === k ? (S.dir > 0 ? " ↑" : " ↓") : "") +
        "</button></th>"
      );
    }
    $(".cx-body").innerHTML = rows.length
      ? '<div class="cx-tablewrap"><table class="cx-table"><thead><tr><th class="cx-th-star"></th>' +
        th("name", "Venue") +
        th("rank", "CORE") +
        th("area", "Area") +
        th("next", "Paper deadline") +
        "<th>Countdown</th>" +
        th("conf", "Conference") +
        "</tr></thead><tbody>" +
        rows
          .map(function (o) {
            var v = o.v,
              n = o.n,
              ed = n.ed,
              ms = n.t - now;
            return (
              '<tr class="u-' +
              urgency(ms) +
              '"><td><button type="button" class="cx-star' +
              (isStar(v.t) ? " is-on" : "") +
              '" data-star="' +
              esc(v.t) +
              '" aria-label="Star ' +
              esc(v.t) +
              '">★</button></td>' +
              '<td><button type="button" class="cx-vname" data-open="' +
              esc(v.t) +
              '"><b>' +
              esc(v.t) +
              " " +
              ed.y +
              "</b>" +
              (ed.est ? ' <em class="cx-est">est.</em>' : "") +
              "<span>" +
              esc(v.f || "") +
              "</span></button></td>" +
              '<td><span class="cx-rank r-' +
              rk(v.k) +
              '">' +
              RANK_LABEL[v.k] +
              "</span>" +
              (v.ccf ? '<span class="cx-ccf">CCF ' + v.ccf + "</span>" : "") +
              "</td>" +
              '<td class="cx-area">' +
              esc(areas[v.a] || v.a) +
              "</td>" +
              "<td>" +
              fmtDate(n.t, true) +
              (n.r.a ? '<span class="cx-sub">Abstract ' + fmtDate(new Date(n.r.a)) + "</span>" : "") +
              "</td>" +
              '<td><span class="cx-cd u-' +
              urgency(ms) +
              '" data-t="' +
              n.t.getTime() +
              '">' +
              countdown(ms) +
              "</span></td>" +
              "<td>" +
              esc(ed.d || (ed.s ? fmtConf(ed) : "TBA")) +
              '<span class="cx-sub">' +
              esc(ed.pl || "") +
              "</span></td></tr>"
            );
          })
          .join("") +
        "</tbody></table></div>"
      : '<p class="cx-empty">No venues match these filters.</p>';
  }
  function fmtConf(ed) {
    var s = new Date(ed.s + "T12:00:00Z"),
      e = ed.e ? new Date(ed.e + "T12:00:00Z") : s;
    var f = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
    return f.format(s) + (ed.e && ed.e !== ed.s ? "–" + f.format(e) : "") + ", " + s.getUTCFullYear();
  }

  function renderTimeline(evs) {
    var ys = S.years.map(Number).sort(),
      y0 = ys[0],
      y1 = ys[ys.length - 1];
    var t0 = Date.UTC(y0, 0, 1),
      t1 = Date.UTC(y1 + 1, 0, 1),
      span = t1 - t0;
    var by = {};
    evs.forEach(function (e) {
      var k = e.v.t;
      (by[k] = by[k] || { v: e.v, list: [] }).list.push(e);
    });
    var rows = Object.keys(by).map(function (k) {
      return by[k];
    });
    rows.sort(function (a, b) {
      var ap = firstDue(a),
        bp = firstDue(b);
      return ap - bp;
    });
    function firstDue(r) {
      var now = NOW(),
        f =
          r.list.filter(function (e) {
            return e.k === "p" && e.t >= now;
          })[0] || r.list[0];
      return f.t.getTime();
    }
    function pos(t) {
      return Math.max(0, Math.min(100, ((t - t0) / span) * 100));
    }
    var ticks = "";
    for (var y = y0; y <= y1; y++)
      for (var m = 0; m < 12; m++) {
        var p = pos(Date.UTC(y, m, 1));
        ticks += '<span class="cx-tick' + (m === 0 ? " is-year" : "") + '" style="left:' + p + '%">' + (m === 0 ? y : MONTHS[m]) + "</span>";
      }
    var nowP = pos(NOW()),
      showNow = NOW() >= t0 && NOW() < t1;
    var nowLine = showNow ? '<span class="cx-nowl" style="left:' + nowP + '%"></span>' : "";
    var w = Math.max(900, (y1 - y0 + 1) * 1100);
    $(".cx-body").innerHTML = rows.length
      ? '<div class="cx-tlwrap"><div class="cx-tl" style="width:' +
        (w + 170) +
        'px">' +
        '<div class="cx-tlrow cx-tlhead"><span class="cx-tlname cx-tlcorner">Venue</span><div class="cx-tltrack cx-tlaxis">' +
        ticks +
        (showNow ? '<span class="cx-nowl" style="left:' + nowP + '%"><em>Today</em></span>' : "") +
        "</div></div>" +
        rows
          .map(function (r) {
            var v = r.v,
              marks = "",
              cbars = "";
            r.list.forEach(function (e) {
              if (e.k === "cs") {
                var s = Date.parse(e.ed.s + "T00:00:00Z"),
                  en = Date.parse((e.ed.e || e.ed.s) + "T23:59:59Z");
                cbars +=
                  '<span class="cx-cbar' +
                  (e.est ? " is-est" : "") +
                  '" style="left:' +
                  pos(s) +
                  "%;width:" +
                  Math.max(0.35, pos(en) - pos(s)) +
                  '%" title="' +
                  esc(v.t + " " + e.ed.y + ": " + (e.ed.d || fmtConf(e.ed)) + (e.ed.pl ? ", " + e.ed.pl : "")) +
                  '"></span>';
              } else {
                marks +=
                  '<span class="cx-mark e-' +
                  e.k +
                  (e.est ? " is-est" : "") +
                  '" style="left:' +
                  pos(e.t.getTime()) +
                  '%" title="' +
                  esc(v.t + " " + e.ed.y + " · " + TYPE[e.k].label + ": " + fmtDate(e.t, true)) +
                  '"></span>';
              }
            });
            return (
              '<div class="cx-tlrow"><button type="button" class="cx-tlname" data-open="' +
              esc(v.t) +
              '"><b>' +
              esc(v.t) +
              '</b><span class="cx-rank r-' +
              rk(v.k) +
              '">' +
              RANK_LABEL[v.k].replace("Unranked", "–") +
              '</span></button><div class="cx-tltrack">' +
              nowLine +
              cbars +
              marks +
              "</div></div>"
            );
          })
          .join("") +
        "</div></div>"
      : '<p class="cx-empty">No events match these filters.</p>';
    var wrap = $(".cx-tlwrap");
    if (wrap && showNow) wrap.scrollLeft = Math.max(0, (nowP / 100) * w - 240);
  }

  function bars(obj, order, labelFn, cls) {
    var keys =
      order ||
      Object.keys(obj).sort(function (a, b) {
        return obj[b] - obj[a];
      });
    var max = Math.max.apply(
      null,
      keys
        .map(function (k) {
          return obj[k] || 0;
        })
        .concat([1])
    );
    return (
      '<div class="cx-bars">' +
      keys
        .map(function (k, i) {
          var n = obj[k] || 0;
          return (
            '<div class="cx-brow"><span class="cx-blabel">' +
            esc(labelFn ? labelFn(k) : k) +
            '</span><span class="cx-btrack"><span class="cx-bfill ' +
            (cls ? cls(k) : "") +
            '" style="--w:' +
            ((n / max) * 100).toFixed(1) +
            "%;--d:" +
            i * 40 +
            'ms"></span></span><b>' +
            n +
            "</b></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function renderStats(evs) {
    var due = evs.filter(function (e) {
      return e.k === "p";
    });
    var byM = {},
      order = [];
    S.years
      .slice()
      .sort()
      .forEach(function (y) {
        for (var m = 1; m <= 12; m++) {
          var k = y + "-" + pad(m);
          order.push(k);
          byM[k] = 0;
        }
      });
    due.forEach(function (e) {
      var k = dayKey(e.t).slice(0, 7);
      if (k in byM) byM[k]++;
    });
    var byA = {},
      byR = {},
      byC = {},
      vs = {};
    due.forEach(function (e) {
      if (vs[e.v.t + e.ed.y]) return;
      vs[e.v.t + e.ed.y] = 1;
      byA[e.v.a] = (byA[e.v.a] || 0) + 1;
      byR[e.v.k] = (byR[e.v.k] || 0) + 1;
    });
    evs.forEach(function (e) {
      if (e.k !== "cs" || !e.ed.pl) return;
      var c = String(e.ed.pl)
        .split(/[,;]/)
        .pop()
        .trim()
        .replace(/\(.*\)/, "")
        .trim();
      c = { "United States": "USA", "U.S.A.": "USA", US: "USA", UK: "United Kingdom", "U.K.": "United Kingdom" }[c] || c;
      if (c && c.length < 30) byC[c] = (byC[c] || 0) + 1;
    });
    var topC = Object.keys(byC)
      .sort(function (a, b) {
        return byC[b] - byC[a];
      })
      .slice(0, 10);
    var now = NOW(),
      upcoming = due.filter(function (e) {
        return e.t >= now;
      }).length;
    $(".cx-body").innerHTML =
      '<div class="cx-kpis"><div><b data-count="' +
      Object.keys(vs).length +
      '">' +
      Object.keys(vs).length +
      "</b><span>venue editions with a paper deadline</span></div><div><b>" +
      upcoming +
      "</b><span>paper deadlines still ahead</span></div><div><b>" +
      (byR["A*"] || 0) +
      "</b><span>at CORE A* venues</span></div><div><b>" +
      Object.keys(byC).length +
      "</b><span>host countries</span></div></div>" +
      '<div class="cx-statgrid"><section class="cx-card cx-wide"><h4>Paper deadlines per month</h4>' +
      monthChart(byM, order) +
      "</section>" +
      '<section class="cx-card"><h4>By research area</h4>' +
      bars(byA, null, function (k) {
        return areas[k] || k;
      }) +
      "</section>" +
      '<section class="cx-card"><h4>By CORE rank</h4>' +
      bars(
        byR,
        RANKS.filter(function (r) {
          return byR[r];
        }),
        function (k) {
          return RANK_LABEL[k];
        },
        function (k) {
          return "r-" + rk(k);
        }
      ) +
      "</section>" +
      '<section class="cx-card"><h4>Top host countries</h4>' +
      bars(byC, topC) +
      "</section></div>";
  }
  function monthChart(byM, order) {
    var max = Math.max.apply(
      null,
      order
        .map(function (k) {
          return byM[k];
        })
        .concat([1])
    );
    return (
      '<div class="cx-mchart">' +
      order
        .map(function (k, i) {
          var n = byM[k],
            m = +k.slice(5);
          return (
            '<button type="button" class="cx-mcol" data-month="' +
            k +
            '" title="' +
            MONTHS[m - 1] +
            " " +
            k.slice(0, 4) +
            ": " +
            n +
            ' paper deadlines"><b>' +
            (n || "") +
            '</b><span class="cx-mbar" style="--h:' +
            ((n / max) * 100).toFixed(1) +
            "%;--d:" +
            i * 25 +
            'ms"></span><em>' +
            MONTHS[m - 1].charAt(0) +
            (m === 1 ? "<br>" + k.slice(2, 4) : "") +
            "</em></button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  // ---------- drawer
  function openVenue(title) {
    var v = venues.filter(function (x) {
      return x.t === title;
    })[0];
    if (!v) return;
    var now = NOW(),
      eds = editionsFor(v).filter(function (e) {
        return e.y >= new Date().getFullYear() - 1;
      });
    var html =
      '<div class="cx-dhead"><div><h3>' +
      esc(v.t) +
      "</h3><p>" +
      esc(v.f || "") +
      '</p><div class="cx-dtags"><span class="cx-rank r-' +
      rk(v.k) +
      '">CORE ' +
      RANK_LABEL[v.k] +
      "</span>" +
      (v.ccf ? '<span class="cx-ccf">CCF ' + v.ccf + "</span>" : "") +
      '<span class="cx-tag">' +
      esc(areas[v.a] || v.a) +
      '</span></div></div><button type="button" class="cx-x" data-act="close" aria-label="Close">×</button></div>' +
      '<div class="cx-dacts"><button type="button" class="cx-btn cx-star-btn' +
      (isStar(v.t) ? " is-on" : "") +
      '" data-star="' +
      esc(v.t) +
      '">' +
      (isStar(v.t) ? "★ Starred" : "☆ Star") +
      '</button><button type="button" class="cx-btn" data-ics-venue="' +
      esc(v.t) +
      '">Add to calendar (.ics)</button><button type="button" class="cx-btn" data-only="' +
      esc(v.t) +
      '">Show only this venue</button></div>' +
      eds
        .slice()
        .reverse()
        .map(function (ed) {
          var rows = [];
          (ed.r || []).forEach(function (r, i) {
            ["a", "p", "rb", "n"].forEach(function (k) {
              if (r[k]) rows.push({ k: k, t: new Date(r[k]), c: r.c, round: ed.r.length > 1 ? i + 1 : 0 });
            });
          });
          rows.sort(function (a, b) {
            return a.t - b.t;
          });
          return (
            '<section class="cx-ded' +
            (ed.est ? " is-est" : "") +
            '"><h4>' +
            esc(v.t) +
            " " +
            ed.y +
            (ed.est ? ' <em class="cx-est">estimated from last year</em>' : "") +
            "</h4>" +
            '<p class="cx-dmeta">' +
            (ed.d || ed.s ? "<span>📅 " + esc(ed.d || fmtConf(ed)) + "</span>" : "") +
            (ed.pl ? "<span>📍 " + esc(ed.pl) + "</span>" : "") +
            (ed.tz && !ed.est ? "<span>🕒 Deadlines in " + esc(ed.tz) + "</span>" : "") +
            "</p>" +
            (rows.length
              ? '<ul class="cx-dl">' +
                rows
                  .map(function (r) {
                    var ms = r.t - now;
                    return (
                      '<li class="e-' +
                      r.k +
                      " u-" +
                      urgency(ms) +
                      '"><i class="cx-dot"></i><span class="cx-dlab">' +
                      TYPE[r.k].label +
                      (r.round ? " (round " + r.round + ")" : "") +
                      (r.c ? "<em>" + esc(r.c) + "</em>" : "") +
                      '</span><span class="cx-dwhen">' +
                      fmtDate(r.t, true) +
                      '</span><span class="cx-cd u-' +
                      urgency(ms) +
                      '" data-t="' +
                      r.t.getTime() +
                      '">' +
                      countdown(ms) +
                      "</span></li>"
                    );
                  })
                  .join("") +
                "</ul>"
              : '<p class="cx-muted">Deadlines not announced yet.</p>') +
            (ed.l ? '<a class="cx-visit" href="' + esc(ed.l) + '" target="_blank" rel="noopener">Official website ↗</a>' : "") +
            "</section>"
          );
        })
        .join("") +
      '<p class="cx-fine">Times shown in ' +
      esc(TZS[S.tz].label) +
      ". Always confirm dates on the official website.</p>";
    var d = drawer;
    d.querySelector(".cx-dinner").innerHTML = html;
    d.hidden = false;
    requestAnimationFrame(function () {
      d.classList.add("is-open");
    });
    d.querySelector(".cx-x").focus();
  }
  function closeDrawer() {
    var d = drawer;
    d.classList.remove("is-open");
    setTimeout(
      function () {
        d.hidden = true;
      },
      RM ? 0 : 250
    );
  }
  function openDay(k) {
    var list = ($(".cx-body")._byDay || {})[k] || [];
    var d = new Date(k + "T12:00:00Z");
    var html =
      '<div class="cx-dhead"><div><h3>' +
      new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(d) +
      "</h3><p>" +
      list.length +
      ' events</p></div><button type="button" class="cx-x" data-act="close" aria-label="Close">×</button></div><div class="cx-daylist">' +
      list.map(chip).join("") +
      "</div>";
    var dr = drawer;
    dr.querySelector(".cx-dinner").innerHTML = html;
    dr.hidden = false;
    requestAnimationFrame(function () {
      dr.classList.add("is-open");
    });
  }

  // ---------- ics
  function icsStamp(d) {
    return d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  }
  function icsEsc(s) {
    return String(s || "")
      .replace(/\\/g, "\\\\")
      .replace(/[,;]/g, "\\$&")
      .replace(/\n/g, "\\n");
  }
  function download(evs, name) {
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Ahmed Imteaj//CS Conference Deadlines//EN",
      "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:CS conference deadlines",
    ];
    var stamp = icsStamp(new Date());
    evs.forEach(function (e, i) {
      var title = e.v.t + " " + e.ed.y + ": " + TYPE[e.k].label + (e.est ? " (estimated)" : "");
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + (e.v.t + "-" + e.ed.y + "-" + e.k + "-" + i).replace(/[^\w-]/g, "") + "@aimteaj.github.io",
        "DTSTAMP:" + stamp
      );
      if (e.allDay) {
        var s = e.ed.s.replace(/-/g, ""),
          en = new Date(Date.parse((e.ed.e || e.ed.s) + "T00:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
        lines.push("DTSTART;VALUE=DATE:" + s, "DTEND;VALUE=DATE:" + en);
      } else {
        lines.push("DTSTART:" + icsStamp(e.t), "DTEND:" + icsStamp(new Date(e.t.getTime() + 30 * 60000)));
        if (e.k === "p" || e.k === "a")
          lines.push("BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(title + " in one week"), "END:VALARM");
      }
      lines.push(
        "SUMMARY:" + icsEsc(title),
        "DESCRIPTION:" + icsEsc((e.v.f || "") + (e.ed.l ? "\n" + e.ed.l : "") + "\nVerify dates on the official website."),
        e.ed.pl && e.k === "cs" ? "LOCATION:" + icsEsc(e.ed.pl) : "",
        e.ed.l ? "URL:" + e.ed.l : "",
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");
    var blob = new Blob([lines.filter(Boolean).join("\r\n")], { type: "text/calendar" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }

  // ---------- main render
  var lastEvs = [];
  function render() {
    renderFilters();
    var evs = events();
    lastEvs = evs;
    renderNext(evs);
    var nv = venues.filter(venueMatch).length;
    $(".cx-count").textContent = nv + " venue" + (nv === 1 ? "" : "s") + " · " + evs.length + " date" + (evs.length === 1 ? "" : "s");
    if (S.view === "cal") renderCal(evs);
    else if (S.view === "list") renderList();
    else if (S.view === "tl") renderTimeline(evs);
    else renderStats(evs);
    var body = $(".cx-body");
    if (!RM) {
      body.classList.remove("is-in");
      void body.offsetWidth;
      body.classList.add("is-in");
    }
    toHash();
  }
  function tick() {
    renderClocks();
    var now = NOW();
    $$(".cx-cd[data-t]").forEach(function (el) {
      var ms = +el.dataset.t - now;
      el.textContent = countdown(ms);
    });
  }

  function toggle(list, v) {
    var i = list.indexOf(v);
    if (i > -1) list.splice(i, 1);
    else list.push(v);
  }

  root.addEventListener("click", handle);
  function handle(ev) {
    var cell = ev.target.closest(".cx-day.has-ev");
    if (cell && window.innerWidth <= 760 && root.contains(cell)) {
      openDay(cell.dataset.dk);
      return;
    }
    var t = ev.target.closest("button, a");
    if (!t || !(root.contains(t) || drawer.contains(t))) return;
    var d = t.dataset;
    if (d.area) {
      toggle(S.areas, d.area);
      S.sel = [];
      render();
    } else if (d.rank) {
      toggle(S.ranks, d.rank);
      render();
    } else if (d.ev) {
      toggle(S.ev, d.ev);
      render();
    } else if (d.year) {
      toggle(S.years, d.year);
      if (!S.years.length) S.years = [d.year];
      S.month = null;
      render();
    } else if (d.k && t.classList.contains("cx-tog")) {
      S[d.k] = !S[d.k];
      render();
    } else if (d.v && t.classList.contains("cx-view")) {
      S.view = d.v;
      render();
    } else if (d.tz) {
      S.tz = d.tz;
      render();
      tick();
    } else if (d.month) {
      S.month = d.month;
      S.view = "cal";
      render();
    } else if (d.step) {
      var Y = +S.month.slice(0, 4),
        M = +S.month.slice(5) + +d.step;
      if (M < 1) {
        M = 12;
        Y--;
      }
      if (M > 12) {
        M = 1;
        Y++;
      }
      S.month = Y + "-" + pad(M);
      if (S.years.indexOf(String(Y)) < 0) S.years.push(String(Y));
      render();
    } else if (d.sort) {
      if (S.sort === d.sort) S.dir = -S.dir;
      else {
        S.sort = d.sort;
        S.dir = 1;
      }
      render();
    } else if (d.star) {
      toggle(stars, d.star);
      saveStars();
      var open = !drawer.hidden && t.closest(".cx-drawer");
      render();
      if (open) openVenue(d.star);
    } else if (d.open) {
      openVenue(d.open);
    } else if (d.day) {
      openDay(d.day);
    } else if (d.only) {
      S.sel = [d.only];
      closeDrawer();
      render();
    } else if (d.icsVenue) {
      var v = d.icsVenue;
      download(
        lastEvs.filter(function (e) {
          return e.v.t === v;
        }).length
          ? lastEvs.filter(function (e) {
              return e.v.t === v;
            })
          : allFor(v),
        v.replace(/\W+/g, "-") + "-deadlines.ics"
      );
    } else if (d.preset) {
      preset(d.preset);
    } else if (d.act === "today") {
      var p = parts(new Date());
      S.month = p.y + "-" + pad(p.m);
      if (S.years.indexOf(String(p.y)) < 0) S.years.push(String(p.y));
      render();
    } else if (d.act === "close") closeDrawer();
    else if (d.act === "clear-sel") {
      S.sel = [];
      render();
    } else if (d.act === "ics") download(lastEvs, "cs-conference-deadlines.ics");
    else if (d.act === "share") {
      var u = location.href;
      try {
        navigator.clipboard.writeText(u);
      } catch (e) {}
      t.classList.add("is-done");
      var o = t.textContent;
      t.textContent = "Link copied";
      setTimeout(function () {
        t.textContent = o;
        t.classList.remove("is-done");
      }, 1800);
    } else if (d.act === "reset") {
      S = defaults();
      render();
    }
  }
  function allFor(title) {
    var keep = S;
    S = Object.assign({}, S, { sel: [title], areas: [], ranks: [], up: false, star: false, q: "", years: S.years });
    var e = events();
    S = keep;
    return e;
  }
  function preset(p) {
    var d = defaults();
    if (p === "lab") {
      S.sel = LAB.filter(function (t) {
        return venues.some(function (v) {
          return v.t === t;
        });
      });
      S.ranks = RANKS.slice();
      S.areas = [];
    } else if (p === "astar") {
      S.sel = [];
      S.ranks = ["A*"];
      S.areas = [];
    } else if (p === "ai") {
      S.sel = [];
      S.areas = ["AI"];
      S.ranks = ["A*", "A"];
    } else if (p === "sec") {
      S.sel = [];
      S.areas = ["SC"];
      S.ranks = ["A*", "A"];
    } else if (p === "soon") {
      S.up = true;
      S.view = "list";
      S.sort = "next";
      S.dir = 1;
    }
    S.month = null;
    render();
    void d;
  }
  var qT;
  $(".cx-q").addEventListener("input", function (e) {
    clearTimeout(qT);
    qT = setTimeout(function () {
      S.q = e.target.value.trim();
      render();
    }, 150);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !drawer.hidden) closeDrawer();
    if (e.key === "/" && document.activeElement.tagName !== "INPUT") {
      e.preventDefault();
      $(".cx-q").focus();
    }
  });
  drawer.addEventListener("click", function (e) {
    if (e.target.classList.contains("cx-drawer")) {
      closeDrawer();
      return;
    }
    handle(e);
  });

  fetch(root.dataset.src)
    .then(function (r) {
      return r.json();
    })
    .then(function (d) {
      data = d;
      venues = d.venues;
      areas = d.areas;
      fromHash();
      var g = new Date(d.generated);
      $(".cx-updated").textContent =
        "Data updated " + new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(g);
      root.classList.add("is-ready");
      render();
      tick();
      setInterval(tick, 1000);
    })
    .catch(function () {
      $(".cx-body").innerHTML = '<p class="cx-empty">Could not load conference data. Please refresh the page.</p>';
    });
})();
