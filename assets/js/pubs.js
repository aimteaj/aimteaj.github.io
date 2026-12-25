/* Interactive Publications page: stats, year chart, venue cloud, themes,
   filters, sort, list/grid views, cite and share buttons, URL state. */
(function () {
  "use strict";
  var root = document.querySelector(".pv");
  var list = root && root.querySelector(".publications");
  if (!list) return;
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IO = "IntersectionObserver" in window;

  var KINDS = [
    { k: "all", label: "All", icon: "fa-layer-group" },
    { k: "conference", label: "Conference", icon: "fa-users-rectangle" },
    { k: "journal", label: "Journal", icon: "fa-book-open" },
    { k: "workshop", label: "Workshop", icon: "fa-people-group" },
    { k: "other", label: "Preprint & chapter", icon: "fa-file-pen" },
  ];
  var KCOLOR = { conference: "#6d28d9", journal: "#15803d", workshop: "#0e7490", other: "#b45309" };
  var TOPICS = [
    { t: "vlm", label: "Vision-language models and LLMs", icon: "fa-eye", re: /vision-language|vlm|lvlm|multimodal|clip|language model|llm/i },
    { t: "robust", label: "Robustness and hallucination", icon: "fa-bolt", re: /robust|adversarial|hallucinat/i },
    {
      t: "trust",
      label: "Trustworthy AI and security",
      icon: "fa-shield-halved",
      re: /secur|privacy|trust|attack|poison|jailbreak|intrusion|exploit/i,
    },
    { t: "fl", label: "Federated learning", icon: "fa-circle-nodes", re: /federated/i },
    { t: "quantum", label: "Quantum AI", icon: "fa-atom", re: /quantum/i },
    { t: "cv", label: "Computer vision", icon: "fa-cube", re: /image|video|uav|drone|pose|skeleton|land cover|chart|scene/i },
    {
      t: "apps",
      label: "Health, mobility and infrastructure",
      icon: "fa-city",
      re: /vehicle|driver|road|traffic|medical|health|wearable|stress|crime|surveillance|power|disaster/i,
    },
  ];

  // ---------- read entries
  var items = [].slice.call(list.querySelectorAll("ol.bibliography > li")).map(function (li, i) {
    var e = li.querySelector(".pub-entry") || {},
      d = e.dataset || {};
    var kind = d.kind === "preprint" || d.kind === "chapter" ? "other" : d.kind || "conference";
    var abbrEl = li.querySelector("abbr.badge");
    var abbr = abbrEl ? abbrEl.textContent.trim() : "";
    var venue =
      abbr
        .replace(/[’']\s*\d{2,4}$/, "")
        .replace(/\s*\d{4}$/, "")
        .trim() || "Other";
    var title = (li.querySelector(".title") || {}).textContent || "";
    var notes = [].map.call(li.querySelectorAll(".pub-note"), function (n) {
      return n.textContent.trim();
    });
    var text = li.textContent.replace(/\s+/g, " ");
    var o = {
      li: li,
      i: i,
      kind: kind,
      year: d.year || "",
      venue: venue,
      title: title.trim(),
      notes: notes,
      text: text.toLowerCase(),
      astar: notes.some(function (n) {
        return /CORE A\*/.test(n);
      }),
      q1: notes.some(function (n) {
        return /Q1/.test(n);
      }),
      topics: TOPICS.filter(function (t) {
        return t.re.test(title);
      }).map(function (t) {
        return t.t;
      }),
      key: (li.querySelector("[id]") || {}).id,
    };
    li.dataset.kind = kind;
    return o;
  });
  if (!items.length) return;
  var groups = [].slice.call(list.querySelectorAll("h2.bibliography")).map(function (h) {
    return { h: h, ol: h.nextElementSibling };
  });

  var S = { kind: "all", year: "", venue: "", topic: "", astar: false, q: "", sort: "new", view: "list" };

  // ---------- helpers
  function $(s, el) {
    return (el || root).querySelector(s);
  }
  function $$(s, el) {
    return [].slice.call((el || root).querySelectorAll(s));
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function hue(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  }
  var VENUE_COLOR = {
    NeurIPS: "#6d28d9",
    EMNLP: "#b91c1c",
    CVPR: "#1d4ed8",
    CVPRW: "#2563eb",
    ACL: "#c2410c",
    IJCNN: "#0e7490",
    ICTAI: "#be185d",
    ICCV: "#4338ca",
    AAAI: "#0f766e",
    ICMLA: "#7c3aed",
    COMPSAC: "#a16207",
    "Sci. Rep.": "#15803d",
    "IEEE TSC": "#4338ca",
    "IEEE TAI": "#0369a1",
    arXiv: "#a16207",
    BigData: "#db2777",
    ICDCS: "#0891b2",
    INFOCOM: "#9333ea",
    SusTech: "#16a34a",
  };
  function vcolor(v) {
    return VENUE_COLOR[v] || "hsl(" + hue(v) + ", 55%, 42%)";
  }
  function toast(msg) {
    var t = $(".pv-toast");
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(t._t);
    t._t = setTimeout(function () {
      t.classList.remove("is-on");
    }, 1800);
  }
  function copy(text, done) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {}
      ta.remove();
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(function () {
        done(true);
      }, fallback);
    else fallback();
  }

  // ---------- decorate entries
  items.forEach(function (it) {
    var li = it.li,
      abbr = li.querySelector("abbr.badge");
    if (abbr) {
      abbr.style.setProperty("background", vcolor(it.venue), "important");
    }
    li.style.setProperty("--vc", vcolor(it.venue));
    li.querySelectorAll(".pub-note").forEach(function (n) {
      var t = n.textContent;
      n.classList.add(
        /CORE A\*/.test(t)
          ? "is-astar"
          : /CORE A\b|Ranked A/.test(t)
            ? "is-a"
            : /Q1|Nature/.test(t)
              ? "is-q1"
              : /Ranked #1/.test(t)
                ? "is-top"
                : /review|equally/i.test(t)
                  ? "is-soft"
                  : "is-plain"
      );
    });
    li.querySelectorAll(".links .btn").forEach(function (b) {
      var t = b.textContent.trim(),
        ic = {
          PDF: "fa-file-pdf",
          arXiv: "fa-file-lines",
          Website: "fa-globe",
          Code: "fa-code",
          DOI: "fa-link",
          Bib: "fa-quote-right",
          Abs: "fa-align-left",
          Video: "fa-video",
          Slides: "fa-person-chalkboard",
          Poster: "fa-image",
        }[t];
      if (ic) b.innerHTML = '<i class="fa-solid ' + ic + '" aria-hidden="true"></i> ' + esc(t);
    });
    var links = li.querySelector(".links");
    if (links) {
      var cite = document.createElement("button");
      cite.type = "button";
      cite.className = "btn btn-sm z-depth-0 pv-cite";
      cite.innerHTML = '<i class="fa-solid fa-quote-left" aria-hidden="true"></i> Cite';
      var share = document.createElement("button");
      share.type = "button";
      share.className = "btn btn-sm z-depth-0 pv-share";
      share.innerHTML = '<i class="fa-solid fa-link" aria-hidden="true"></i> Link';
      links.appendChild(cite);
      links.appendChild(share);
      cite.addEventListener("click", function () {
        var au = (li.querySelector(".author") || {}).textContent || "",
          pe = (li.querySelector(".periodical") || {}).textContent || "";
        var c = au.replace(/\s+/g, " ").trim() + ". “" + it.title + ".” " + pe.replace(/\s+/g, " ").trim().replace(/^In /, "In ") + ".";
        copy(c, function (ok) {
          toast(ok ? "Citation copied" : c);
        });
      });
      share.addEventListener("click", function () {
        var u = location.origin + location.pathname + "#" + it.key;
        copy(u, function (ok) {
          toast(ok ? "Link to this paper copied" : u);
        });
      });
    }
    var tg = document.createElement("div");
    tg.className = "pv-tags";
    tg.innerHTML = it.topics
      .map(function (t) {
        var o = TOPICS.filter(function (x) {
          return x.t === t;
        })[0];
        return (
          '<button type="button" class="pv-tag" data-topic="' +
          t +
          '"><i class="fa-solid ' +
          o.icon +
          '" aria-hidden="true"></i>' +
          esc(o.label) +
          "</button>"
        );
      })
      .join("");
    if (it.topics.length) {
      var anchor = li.querySelector(".links") || li.querySelector(".periodical");
      anchor.parentNode.insertBefore(tg, anchor);
    }
    li.querySelectorAll(".title, .author, .periodical").forEach(function (el) {
      el.dataset.orig = el.innerHTML;
    });
  });

  // ---------- stats
  var years = [];
  items.forEach(function (it) {
    if (it.year && years.indexOf(it.year) < 0) years.push(it.year);
  });
  years.sort();
  var venues = {};
  items.forEach(function (it) {
    venues[it.venue] = (venues[it.venue] || 0) + 1;
  });
  var nA = items.filter(function (it) {
      return it.astar;
    }).length,
    nQ = items.filter(function (it) {
      return it.q1;
    }).length;
  var latest = years[years.length - 1],
    nLatest = items.filter(function (it) {
      return it.year === latest;
    }).length;
  if ($(".pv-stats"))
    $(".pv-stats").innerHTML =
      [
        [items.length, "publications since " + years[0]],
        [nLatest, "papers in " + latest],
        [nA, "at CORE A* venues"],
        [Object.keys(venues).length, "distinct venues"],
      ]
        .map(function (s) {
          return '<div class="pv-stat"><b data-to="' + s[0] + '">' + s[0] + "</b><span>" + s[1] + "</span></div>";
        })
        .join("") + (nQ ? "" : "");

  // ---------- year chart
  function chart() {
    if (!$(".pv-chart")) return;
    var max = 0,
      rows = years.map(function (y) {
        var o = { y: y, n: 0 };
        ["conference", "journal", "workshop", "other"].forEach(function (k) {
          o[k] = items.filter(function (it) {
            return it.year === y && it.kind === k;
          }).length;
          o.n += o[k];
        });
        max = Math.max(max, o.n);
        return o;
      });
    $(".pv-legend").innerHTML = ["conference", "journal", "workshop", "other"]
      .map(function (k) {
        return (
          '<span><i style="background:' +
          KCOLOR[k] +
          '"></i>' +
          KINDS.filter(function (x) {
            return x.k === k;
          })[0].label +
          "</span>"
        );
      })
      .join("");
    $(".pv-chart").innerHTML = rows
      .map(function (r, i) {
        var segs = ["other", "workshop", "journal", "conference"]
          .map(function (k) {
            return r[k] ? '<i style="flex:' + r[k] + ";background:" + KCOLOR[k] + '"></i>' : "";
          })
          .join("");
        return (
          '<button type="button" class="pv-col' +
          (S.year === r.y ? " is-on" : "") +
          '" data-year="' +
          r.y +
          '" aria-pressed="' +
          (S.year === r.y) +
          '" title="' +
          r.y +
          ": " +
          r.n +
          " papers (" +
          r.conference +
          " conference, " +
          r.journal +
          " journal, " +
          r.workshop +
          " workshop, " +
          r.other +
          ' other)">' +
          "<b>" +
          r.n +
          '</b><span class="pv-bar-stack" style="height:' +
          ((r.n / max) * 100).toFixed(1) +
          "%;--d:" +
          i * 80 +
          'ms">' +
          segs +
          "</span><em>" +
          r.y +
          "</em></button>"
        );
      })
      .join("");
  }
  // ---------- venue cloud
  function cloud() {
    if (!$(".pv-venues")) return;
    var vs = Object.keys(venues).sort(function (a, b) {
      return venues[b] - venues[a] || a.localeCompare(b);
    });
    var max = venues[vs[0]];
    $(".pv-venues").innerHTML = vs
      .map(function (v) {
        var n = venues[v],
          sz = (0.8 + (n / max) * 0.55).toFixed(2);
        return (
          '<button type="button" class="pv-v' +
          (S.venue === v ? " is-on" : "") +
          '" data-venue="' +
          esc(v) +
          '" style="--vc:' +
          vcolor(v) +
          ";font-size:" +
          sz +
          'rem" aria-pressed="' +
          (S.venue === v) +
          '">' +
          esc(v) +
          "<sup>" +
          n +
          "</sup></button>"
        );
      })
      .join("");
  }
  // ---------- topics and kinds
  function topics() {
    $(".pv-topics").innerHTML = TOPICS.map(function (t) {
      var n = items.filter(function (it) {
        return it.topics.indexOf(t.t) > -1;
      }).length;
      if (!n) return "";
      return (
        '<button type="button" class="pv-topic' +
        (S.topic === t.t ? " is-on" : "") +
        '" data-topic="' +
        t.t +
        '" aria-pressed="' +
        (S.topic === t.t) +
        '"><i class="fa-solid ' +
        t.icon +
        '" aria-hidden="true"></i>' +
        esc(t.label) +
        "<span>" +
        n +
        "</span></button>"
      );
    }).join("");
  }
  function kinds() {
    var c = { all: items.length };
    items.forEach(function (it) {
      c[it.kind] = (c[it.kind] || 0) + 1;
    });
    $(".pv-kinds").innerHTML = KINDS.map(function (k) {
      if (!c[k.k]) return "";
      return (
        '<button type="button" class="pv-kind' +
        (S.kind === k.k ? " is-on" : "") +
        '" data-kind="' +
        k.k +
        '" aria-pressed="' +
        (S.kind === k.k) +
        '" style="--kc:' +
        (KCOLOR[k.k] || "var(--global-theme-color)") +
        '"><i class="fa-solid ' +
        k.icon +
        '" aria-hidden="true"></i>' +
        esc(k.label) +
        "<span>" +
        c[k.k] +
        "</span></button>"
      );
    }).join("");
  }

  // ---------- apply filters
  function rx(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function apply() {
    var shown = 0,
      q = S.q.toLowerCase();
    items.forEach(function (it) {
      it.li.querySelectorAll("[data-orig]").forEach(function (el) {
        el.innerHTML = el.dataset.orig;
      });
      var ok =
        (S.kind === "all" || it.kind === S.kind) &&
        (!S.year || it.year === S.year) &&
        (!S.venue || it.venue === S.venue) &&
        (!S.topic || it.topics.indexOf(S.topic) > -1) &&
        (!S.astar || it.astar) &&
        (!q || it.text.indexOf(q) > -1);
      it.li.hidden = !ok;
      if (ok) {
        shown++;
        if (q)
          it.li.querySelectorAll("[data-orig]").forEach(function (el) {
            el.innerHTML = el.innerHTML.replace(new RegExp("(" + rx(S.q) + ")(?![^<]*>)", "ig"), "<mark>$1</mark>");
          });
      }
    });
    groups.forEach(function (g) {
      var n = g.ol ? g.ol.querySelectorAll("li:not([hidden])").length : 0;
      g.h.hidden = !n;
      if (g.ol) g.ol.hidden = !n;
      var c = g.h.querySelector(".pv-ycount");
      if (!c) {
        c = document.createElement("span");
        c.className = "pv-ycount";
        g.h.appendChild(c);
      }
      c.textContent = n + (n === 1 ? " paper" : " papers");
    });
    // order: newest or oldest first
    var wanted = S.sort === "old" ? groups.slice().reverse() : groups;
    wanted.forEach(function (g) {
      list.appendChild(g.h);
      if (g.ol) {
        list.appendChild(g.ol);
        var lis = [].slice.call(g.ol.children);
        if ((g.ol.dataset.dir || "new") !== S.sort) {
          lis.reverse().forEach(function (l) {
            g.ol.appendChild(l);
          });
          g.ol.dataset.dir = S.sort;
        }
      }
    });
    list.classList.toggle("is-grid", S.view === "grid");
    $(".pv-empty").hidden = shown > 0;
    // active filter chips
    var act = [];
    if (S.kind !== "all")
      act.push([
        "kind",
        KINDS.filter(function (k) {
          return k.k === S.kind;
        })[0].label,
      ]);
    if (S.year) act.push(["year", S.year]);
    if (S.venue) act.push(["venue", S.venue]);
    if (S.topic)
      act.push([
        "topic",
        TOPICS.filter(function (t) {
          return t.t === S.topic;
        })[0].label,
      ]);
    if (S.astar) act.push(["astar", "CORE A* only"]);
    if (S.q) act.push(["q", "“" + S.q + "”"]);
    $(".pv-active").innerHTML = act.length
      ? '<span class="pv-count">' +
        shown +
        " of " +
        items.length +
        "</span>" +
        act
          .map(function (a) {
            return (
              '<button type="button" class="pv-chip" data-clear="' +
              a[0] +
              '">' +
              esc(a[1]) +
              ' <i class="fa-solid fa-xmark" aria-hidden="true"></i></button>'
            );
          })
          .join("") +
        '<button type="button" class="pv-link" data-act="clear">Clear all</button>'
      : "";
    kinds();
    chart();
    cloud();
    topics();
    $$(".pv-sort").forEach(function (b) {
      var on = b.dataset.s === S.sort;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on);
    });
    $$(".pv-view").forEach(function (b) {
      var on = b.dataset.v === S.view;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on);
    });
    var t = $(".pv-tog");
    t.classList.toggle("is-on", S.astar);
    t.setAttribute("aria-pressed", S.astar);
    $$(".pv-tag").forEach(function (b) {
      b.classList.toggle("is-on", b.dataset.topic === S.topic);
    });
    saveHash();
  }

  // ---------- URL state (paper anchors like #hossain2026hals still work)
  function saveHash() {
    var h = [];
    if (S.kind !== "all") h.push("type=" + S.kind);
    if (S.year) h.push("year=" + S.year);
    if (S.venue) h.push("venue=" + encodeURIComponent(S.venue));
    if (S.topic) h.push("topic=" + S.topic);
    if (S.astar) h.push("astar=1");
    if (S.q) h.push("q=" + encodeURIComponent(S.q));
    if (S.sort !== "new") h.push("sort=" + S.sort);
    if (S.view !== "list") h.push("view=" + S.view);
    try {
      history.replaceState(null, "", h.length ? "#" + h.join("&") : location.pathname);
    } catch (e) {}
  }
  function loadHash() {
    var h = location.hash.slice(1);
    if (!h || h.indexOf("=") < 0) return false;
    h.split("&").forEach(function (kv) {
      var p = kv.split("="),
        k = p[0],
        v = decodeURIComponent(p[1] || "");
      if (k === "type") S.kind = v;
      else if (k === "year") S.year = v;
      else if (k === "venue") S.venue = v;
      else if (k === "topic") S.topic = v;
      else if (k === "astar") S.astar = v === "1";
      else if (k === "q") S.q = v;
      else if (k === "sort") S.sort = v === "old" ? "old" : "new";
      else if (k === "view") S.view = v === "grid" ? "grid" : "list";
    });
    return true;
  }

  // ---------- events
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || !root.contains(b)) return;
    var d = b.dataset;
    if (d.kind) S.kind = d.kind;
    else if (d.year && b.classList.contains("pv-col")) S.year = S.year === d.year ? "" : d.year;
    else if (d.venue) S.venue = S.venue === d.venue ? "" : d.venue;
    else if (d.topic) {
      S.topic = S.topic === d.topic ? "" : d.topic;
      if (b.classList.contains("pv-tag")) $(".pv-bar").scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
    } else if (d.t === "astar") S.astar = !S.astar;
    else if (d.s) S.sort = d.s;
    else if (d.v) S.view = d.v;
    else if (d.clear) {
      if (d.clear === "kind") S.kind = "all";
      else if (d.clear === "astar") S.astar = false;
      else {
        S[d.clear] = "";
        if (d.clear === "q") $("#pv-q").value = "";
      }
    } else if (d.act === "clear") {
      S = { kind: "all", year: "", venue: "", topic: "", astar: false, q: "", sort: S.sort, view: S.view };
      $("#pv-q").value = "";
    } else return;
    apply();
  });
  var qT;
  $("#pv-q").addEventListener("input", function (e) {
    clearTimeout(qT);
    qT = setTimeout(function () {
      S.q = e.target.value.trim();
      apply();
    }, 120);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      e.preventDefault();
      $("#pv-q").focus();
    }
  });

  // ---------- count-up and reveal
  $$(".pv-stat b[data-to]").forEach(function (el) {
    var to = +el.dataset.to;
    if (RM || !IO) return;
    el.textContent = "0";
    var io = new IntersectionObserver(
      function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        var t0 = performance.now();
        (function tick(now) {
          var k = Math.min(1, (now - t0) / 1100);
          el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      },
      { threshold: 0.5 }
    );
    io.observe(el);
  });
  root.classList.add("pv-js");
  if (!RM && IO) {
    var io2 = new IntersectionObserver(
      function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io2.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px" }
    );
    items.forEach(function (it) {
      it.li.classList.add("pv-rv");
      io2.observe(it.li);
    });
    root.addEventListener("click", function () {
      items.forEach(function (it) {
        it.li.classList.add("is-in");
      });
    });
  }

  var fromUrl = loadHash();
  // a paper anchor in the URL (from "Link" or the home page) scrolls to and flashes that paper
  var key = !fromUrl && location.hash.slice(1);
  if (fromUrl) $("#pv-q").value = S.q;
  apply();
  if (key)
    try {
      history.replaceState(null, "", "#" + key);
    } catch (e) {}
  var target = key && document.getElementById(key);
  if (target) {
    var li = target.closest("li");
    if (li) {
      li.classList.add("is-in", "pv-flash");
      setTimeout(function () {
        li.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
      }, 150);
    }
  }
})();
