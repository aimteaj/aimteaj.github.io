/* Home page extras: "This month in the lab" ticker and typed vision line. */
(function () {
  "use strict";
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // ---------- ticker
  var tk = document.querySelector(".tk");
  if (tk) {
    var parts = [];
    // One news item: the story pinned with `ticker: true` (CoralLens grant), else the highlighted one, else the newest
    var lead = document.querySelector('.hm-ni[data-tick="1"]') || document.querySelector('.hm-ni[data-spot="1"]') || document.querySelector(".hm-ni");
    if (lead && lead.dataset.h) parts.push({ k: "news", ic: "fa-bolt", t: lead.dataset.h, href: "#hm-news" });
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
        var limit = now + 31 * 864e5;
        d.venues.forEach(function (v) {
          if (v.k !== "A*" || v.a !== "AI") return;
          (v.x || []).forEach(function (e) {
            (e.r || []).forEach(function (r) {
              var t = r.p && Date.parse(r.p);
              if (t && t > now && t <= limit) up.push({ v: v.t, y: e.y, t: t });
            });
          });
        });
        up.sort(function (a, b) {
          return a.t - b.t;
        });
        up.slice(0, 1).forEach(function (u) {
          var days = Math.ceil((u.t - now) / 864e5);
          parts.push({
            k: "deadline",
            ic: "fa-hourglass-half",
            t: u.v + " " + u.y + " (CORE A*) paper deadline in " + days + (days === 1 ? " day" : " days"),
            href: "/conferences/#s=" + encodeURIComponent(u.v),
          });
        });
      })
      .catch(function () {})
      .then(function () {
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
