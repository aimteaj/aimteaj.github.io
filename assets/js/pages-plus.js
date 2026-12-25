/* Shared interactions for the Teaching, Mentorship and Talks & Service pages. */
(function () {
  "use strict";
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IO = "IntersectionObserver" in window;
  var root = document.querySelector(".tc, .mt, .ts");
  if (!root) return;
  root.classList.add("pp-js");

  function each(sel, fn, el) {
    [].forEach.call((el || root).querySelectorAll(sel), fn);
  }
  function icon(el, cls) {
    var i = document.createElement("span");
    i.className = "pp-tabic";
    i.setAttribute("aria-hidden", "true");
    i.innerHTML = '<i class="fa-solid ' + cls + '"></i>';
    el.insertBefore(i, el.firstChild);
  }

  // Count-up numbers
  each("[data-to]", function (el) {
    var to = +el.dataset.to;
    if (RM || !IO) {
      el.textContent = to;
      return;
    }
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

  // Page-specific touches
  if (root.classList.contains("mt")) {
    ["fa-layer-group", "fa-user-graduate", "fa-screwdriver-wrench", "fa-graduation-cap", "fa-flask", "fa-trophy", "fa-people-group"].forEach(
      function (c, i) {
        var t = root.querySelectorAll(".mt-tab")[i];
        if (t) icon(t, c);
      }
    );
  }
  if (root.classList.contains("mt")) flipCards();
  if (root.classList.contains("ts")) {
    ["fa-layer-group", "fa-crown", "fa-microphone", "fa-magnifying-glass", "fa-scale-balanced", "fa-newspaper"].forEach(function (c, i) {
      var t = root.querySelectorAll(".ts-tab")[i];
      if (t) icon(t, c);
    });
    var KIND = {
      "invited talk": ["fa-microphone-lines", "#be185d"],
      "presentation and demo": ["fa-display", "#0e7490"],
      panelist: ["fa-users", "#6d28d9"],
      "paper presentation": ["fa-file-lines", "#1d4ed8"],
    };
    each(".ts-kind", function (k) {
      var m = KIND[k.textContent.trim().toLowerCase()];
      if (!m) return;
      k.style.setProperty("--kc", m[1]);
      k.innerHTML = '<i class="fa-solid ' + m[0] + '" aria-hidden="true"></i>' + k.innerHTML;
    });
  }
  if (root.classList.contains("tc")) teaching();

  // Scroll reveal
  var rv = [].slice.call(
    root.querySelectorAll(".pp-stat, .pp-card, .mt-person, .mt-project, .ts-row, .ts-panel, .tc-term, .tc-award, .tc-map, .tc-dev li, .mt-honors")
  );
  var groups = new Map();
  rv.forEach(function (el) {
    var p = el.parentNode,
      n = groups.get(p) || 0;
    groups.set(p, n + 1);
    el.style.setProperty("--d", Math.min(n, 6) * 60 + "ms");
    el.classList.add("pp-rv");
  });
  if (RM || !IO) {
    rv.forEach(function (el) {
      el.classList.add("is-in");
    });
  } else {
    var io2 = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io2.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px" }
    );
    rv.forEach(function (el) {
      io2.observe(el);
    });
  }
  // Items that a filter reveals later should simply appear
  root.addEventListener("click", function (e) {
    if (e.target.closest(".mt-tab, .ts-tab, .tc-course, .tc-cell"))
      rv.forEach(function (el) {
        el.classList.add("is-in");
      });
  });

  function flipCards() {
    var cards = [].slice.call(root.querySelectorAll(".mt-flip"));
    if (!cards.length) return;
    cards.forEach(function (c) {
      function flip(on) {
        c.classList.toggle("is-flipped", on);
        c.setAttribute("aria-pressed", on);
        c.querySelector(".mt-back").setAttribute("aria-hidden", !on);
      }
      c.addEventListener("click", function (e) {
        if (e.target.closest("a")) return;
        flip(!c.classList.contains("is-flipped"));
      });
      c.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          flip(!c.classList.contains("is-flipped"));
        }
      });
    });
    // Paper counts and the two newest titles, read from the Publications page
    fetch("/publications/")
      .then(function (r) {
        return r.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var entries = [].slice.call(doc.querySelectorAll("ol.bibliography > li"));
        cards.forEach(function (c) {
          var key = (c.dataset.author || "").toLowerCase();
          if (!key) return;
          var mine = entries.filter(function (li) {
            var a = li.querySelector(".author");
            return a && a.textContent.toLowerCase().indexOf(key) > -1;
          });
          c.querySelector(".mt-bk-papers b").textContent = mine.length;
          c.querySelector(".mt-bk-papers").hidden = !mine.length;
          c.querySelector(".mt-bk-list").innerHTML = mine
            .slice(0, 2)
            .map(function (li) {
              var t = (li.querySelector(".title") || {}).textContent || "",
                ab = li.querySelector("abbr.badge");
              t = t.trim();
              if (t.length > 70) t = t.slice(0, 68).replace(/\s+\S*$/, "") + "…";
              return "<li>" + (ab ? "<em>" + ab.textContent.trim() + "</em> " : "") + t.replace(/[<>&]/g, "") + "</li>";
            })
            .join("");
        });
      })
      .catch(function () {});
  }

  function teaching() {
    var ICONS = ["fa-brain", "fa-chart-line", "fa-sitemap", "fa-wand-magic-sparkles", "fa-comments"];
    var courses = [].slice.call(root.querySelectorAll(".tc-course"));
    var color = {};
    courses.forEach(function (b, i) {
      icon(b, ICONS[i % ICONS.length]);
      color[b.dataset.c] = getComputedStyle(b).getPropertyValue("--cc").trim();
    });
    each(".tc-pill", function (p) {
      if (color[p.dataset.c]) p.style.setProperty("--hc", color[p.dataset.c]);
    });

    // Teaching map: one row per season, one column per year
    var terms = [].slice
      .call(root.querySelectorAll(".tc-term"))
      .map(function (li) {
        var t = li.querySelector(".tc-when").textContent.trim(),
          m = t.match(/(Spring|Summer|Fall)\s+(\d{4})/);
        return (
          m && {
            el: li,
            season: m[1],
            year: +m[2],
            label: t,
            courses: li.dataset.c.split(" "),
            up: li.classList.contains("is-up"),
            school: (li.closest(".tc-school").querySelector(".tc-h2").firstChild.textContent || "").trim(),
          }
        );
      })
      .filter(Boolean);
    if (!terms.length) return;
    var y0 = Math.min.apply(
        null,
        terms.map(function (t) {
          return t.year;
        })
      ),
      y1 = Math.max.apply(
        null,
        terms.map(function (t) {
          return t.year;
        })
      );
    var cols = y1 - y0 + 1,
      seasons = ["Spring", "Summer", "Fall"];
    var names = {};
    courses.forEach(function (b) {
      names[b.dataset.c] = b.querySelector(".tc-cname").textContent.trim();
    });
    var html = '<h3>Teaching map</h3><div class="tc-mapgrid" style="--cols:' + cols + '"><span></span>';
    for (var y = y0; y <= y1; y++) html += '<span class="tc-myear">' + y + "</span>";
    seasons.forEach(function (s) {
      html += '<span class="tc-mlabel">' + s + "</span>";
      for (var y = y0; y <= y1; y++) {
        var t = terms.filter(function (x) {
          return x.season === s && x.year === y;
        })[0];
        if (!t) {
          html += '<span class="tc-cell"></span>';
          continue;
        }
        html +=
          '<span class="tc-cell has' +
          (t.up ? " is-up" : "") +
          '" data-term="' +
          t.label +
          '" data-c="' +
          t.courses.join(" ") +
          '" tabindex="0" aria-label="' +
          t.label +
          ": " +
          t.courses
            .map(function (c) {
              return names[c];
            })
            .join(", ") +
          '">' +
          t.courses
            .map(function (c) {
              return '<i style="--cc:' + color[c] + '"></i>';
            })
            .join("") +
          "</span>";
      }
    });
    html +=
      '</div><div class="tc-legend">' +
      courses
        .map(function (b) {
          return '<span><i style="--cc:' + color[b.dataset.c] + '"></i>' + names[b.dataset.c] + "</span>";
        })
        .join("") +
      '<span><i style="--cc:transparent;outline:2px dashed #db2777"></i>Upcoming</span></div>';
    var map = document.createElement("section");
    map.className = "tc-map";
    map.innerHTML = html;
    var hint = root.querySelector(".tc-hint");
    hint.parentNode.insertBefore(map, hint.nextSibling);

    var tip = document.createElement("div");
    tip.className = "tc-tip";
    document.body.appendChild(tip);
    function show(cell, x, y) {
      var t = terms.filter(function (z) {
        return z.label === cell.dataset.term;
      })[0];
      tip.innerHTML =
        "<b>" +
        t.label +
        "</b>" +
        (t.up ? " · upcoming" : "") +
        "<br>" +
        t.courses
          .map(function (c) {
            return names[c];
          })
          .join("<br>") +
        '<br><span style="opacity:.7">' +
        t.school +
        "</span>";
      tip.style.left = Math.min(x + 14, window.innerWidth - 270) + "px";
      tip.style.top = y + 14 + "px";
      tip.classList.add("is-on");
    }
    each(
      ".tc-cell.has",
      function (cell) {
        cell.addEventListener("mousemove", function (e) {
          show(cell, e.clientX, e.clientY);
        });
        cell.addEventListener("mouseleave", function () {
          tip.classList.remove("is-on");
        });
        cell.addEventListener("focus", function () {
          var r = cell.getBoundingClientRect();
          show(cell, r.right, r.bottom);
        });
        cell.addEventListener("blur", function () {
          tip.classList.remove("is-on");
        });
        cell.addEventListener("click", function () {
          var t = terms.filter(function (z) {
            return z.label === cell.dataset.term;
          })[0];
          t.el.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
          t.el.animate &&
            !RM &&
            t.el.animate([{ background: "color-mix(in srgb, " + color[t.courses[0]] + " 22%, transparent)" }, { background: "transparent" }], {
              duration: 1400,
            });
        });
      },
      map
    );
    // Course buttons also dim the map
    courses.forEach(function (b) {
      b.addEventListener("click", function () {
        setTimeout(function () {
          var on = courses.filter(function (x) {
            return x.getAttribute("aria-pressed") === "true";
          })[0];
          each(
            ".tc-cell.has",
            function (c) {
              c.classList.toggle("is-dim", !!on && c.dataset.c.split(" ").indexOf(on.dataset.c) < 0);
            },
            map
          );
        }, 0);
      });
    });
  }
})();
