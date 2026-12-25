/* Home page extras: citation card, "This week in the lab" ticker, typed vision line. */
(function () {
  "use strict";
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // ---------- citation card
  var cc = document.querySelector(".cc");
  if (cc) {
    fetch(cc.dataset.src)
      .then(function (r) {
        return r.json();
      })
      .then(function (d) {
        var ys = (d.by_year || []).filter(function (y) {
          return y.y >= 2016;
        });
        var max = Math.max.apply(
          null,
          ys
            .map(function (y) {
              return y.c;
            })
            .concat([1])
        );
        var cur = new Date().getFullYear();
        cc.innerHTML =
          '<div class="cc-stats">' +
          '<a class="cc-stat" href="' +
          esc(d.scholar) +
          '" target="_blank" rel="noopener"><b data-to="' +
          d.citations +
          '">' +
          Number(d.citations).toLocaleString("en-US") +
          "</b><span>citations</span></a>" +
          '<a class="cc-stat" href="' +
          esc(d.scholar) +
          '" target="_blank" rel="noopener"><b data-to="' +
          d.h_index +
          '">' +
          d.h_index +
          "</b><span>h-index</span></a>" +
          '<a class="cc-stat" href="' +
          esc(d.scholar) +
          '" target="_blank" rel="noopener"><b data-to="' +
          d.i10_index +
          '">' +
          d.i10_index +
          "</b><span>i10-index</span></a>" +
          "</div>" +
          '<div class="cc-chart" role="img" aria-label="Citations per year">' +
          ys
            .map(function (y, i) {
              return (
                '<span class="cc-col' +
                (y.y === cur ? " is-cur" : "") +
                '" tabindex="0" title="' +
                y.y +
                ": " +
                y.c +
                ' citations"><i style="height:' +
                Math.max(3, (y.c / max) * 100).toFixed(1) +
                "%;--d:" +
                i * 50 +
                'ms"></i><em>' +
                (y.y === ys[0].y || y.y % 2 === 0 ? "’" + String(y.y).slice(2) : "") +
                '</em><span class="cc-tip">' +
                y.y +
                "<b>" +
                y.c +
                "</b></span></span>"
              );
            })
            .join("") +
          "</div>" +
          '<p class="cc-src">Citations per year from <a href="' +
          esc(d.profile) +
          '" target="_blank" rel="noopener">' +
          esc(d.source) +
          "</a>, updated weekly" +
          (ys.some(function (y) {
            return y.y === cur;
          })
            ? "; " + cur + " so far"
            : "") +
          '. <a href="' +
          esc(d.scholar) +
          '" target="_blank" rel="noopener">Google Scholar profile</a></p>';
        cc.hidden = false;
        if (!RM && "IntersectionObserver" in window) {
          var nums = [].slice.call(cc.querySelectorAll("b[data-to]"));
          nums.forEach(function (n) {
            n.textContent = "0";
          });
          var io = new IntersectionObserver(
            function (es) {
              if (!es[0].isIntersecting) return;
              io.disconnect();
              cc.classList.add("is-in");
              var t0 = performance.now();
              (function tick(now) {
                var k = Math.min(1, (now - t0) / 1300),
                  e = 1 - Math.pow(1 - k, 3);
                nums.forEach(function (n) {
                  n.textContent = Math.round(+n.dataset.to * e).toLocaleString("en-US");
                });
                if (k < 1) requestAnimationFrame(tick);
              })(t0);
            },
            { threshold: 0.4 }
          );
          io.observe(cc);
        } else cc.classList.add("is-in");
      })
      .catch(function () {});
  }

  // ---------- ticker
  var tk = document.querySelector(".tk");
  if (tk) {
    var VENUES = [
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
      "KDD",
      "WACV",
      "IJCNN",
      "ICDCS",
      "COLING",
    ];
    var parts = [];
    // latest news headlines, as classified by the news timeline
    [].slice
      .call(document.querySelectorAll(".hm-ni"))
      .slice(0, 4)
      .forEach(function (n) {
        if (n.dataset.h) parts.push({ k: "news", ic: "fa-bolt", t: n.dataset.h, href: "#hm-news" });
      });
    [].slice.call(tk.querySelectorAll(".tk-talks li")).forEach(function (li) {
      parts.push({
        k: "talk",
        ic: "fa-microphone",
        t: li.textContent.trim() + (li.dataset.date ? " (" + li.dataset.date + ")" : ""),
        href: li.dataset.link || "/talks-service/",
      });
    });
    function render() {
      var item = function (p) {
        return (
          '<a class="tk-item tk-' +
          p.k +
          '" href="' +
          esc(p.href) +
          '"' +
          (/^https?:/.test(p.href) ? ' target="_blank" rel="noopener"' : "") +
          '><i class="fa-solid ' +
          p.ic +
          '" aria-hidden="true"></i>' +
          esc(p.t) +
          "</a>"
        );
      };
      var html = parts.map(item).join('<span class="tk-sep" aria-hidden="true">•</span>');
      var track = tk.querySelector(".tk-track");
      track.innerHTML =
        '<span class="tk-run">' +
        html +
        '<span class="tk-sep" aria-hidden="true">•</span></span><span class="tk-run" aria-hidden="true">' +
        html +
        '<span class="tk-sep">•</span></span>';
      [].slice.call(track.querySelectorAll(".tk-run[aria-hidden] a")).forEach(function (a) {
        a.tabIndex = -1;
      });
      var w = track.querySelector(".tk-run").offsetWidth;
      track.style.setProperty("--tk-dur", Math.max(30, Math.round(w / 45)) + "s");
      tk.hidden = !parts.length;
    }
    fetch(tk.dataset.conf)
      .then(function (r) {
        return r.json();
      })
      .then(function (d) {
        var now = Date.now(),
          up = [];
        d.venues.forEach(function (v) {
          if (VENUES.indexOf(v.t) < 0) return;
          (v.x || []).forEach(function (e) {
            (e.r || []).forEach(function (r) {
              if (r.p && Date.parse(r.p) > now) up.push({ v: v.t, y: e.y, t: Date.parse(r.p) });
            });
          });
        });
        up.sort(function (a, b) {
          return a.t - b.t;
        });
        up.slice(0, 3).forEach(function (u) {
          var days = Math.ceil((u.t - now) / 864e5);
          parts.push({
            k: "deadline",
            ic: "fa-hourglass-half",
            t: u.v + " " + u.y + " paper deadline in " + days + (days === 1 ? " day" : " days"),
            href: "/conferences/#s=" + encodeURIComponent(u.v),
          });
        });
      })
      .catch(function () {})
      .then(function () {
        // interleave so each kind appears early
        var by = { news: [], deadline: [], talk: [] };
        parts.forEach(function (p) {
          by[p.k].push(p);
        });
        parts = [];
        for (var i = 0; i < 4; i++)
          ["news", "deadline", "talk"].forEach(function (k) {
            if (by[k][i]) parts.push(by[k][i]);
          });
        render();
      });
  }

  // ---------- typed vision line
  var vz = document.querySelector(".vz");
  if (vz) {
    var lines = [].map.call(vz.querySelectorAll(".vz-src li"), function (li) {
      return li.textContent.trim();
    });
    var out = vz.querySelector(".vz-text"),
      li = 0;
    vz.setAttribute("aria-label", "SPEED Lab vision: " + lines.join(" "));
    if (RM || !lines.length) {
      out.textContent = lines[0] || "";
      vz.classList.add("is-static");
    } else {
      var started = false;
      var type = function () {
        var s = lines[li],
          i = 0;
        (function step() {
          if (document.hidden) return setTimeout(step, 400);
          out.textContent = s.slice(0, ++i);
          if (i < s.length) return setTimeout(step, 32 + Math.random() * 30);
          setTimeout(function erase() {
            if (out.textContent.length) {
              out.textContent = out.textContent.slice(0, -2);
              return setTimeout(erase, 14);
            }
            li = (li + 1) % lines.length;
            setTimeout(type, 350);
          }, 3200);
        })();
      };
      if ("IntersectionObserver" in window) {
        var vio = new IntersectionObserver(function (es) {
          if (es[0].isIntersecting && !started) {
            started = true;
            vio.disconnect();
            type();
          }
        });
        vio.observe(vz);
      } else type();
    }
  }
})();
