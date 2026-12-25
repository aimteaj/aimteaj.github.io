/* Lab family tree on the Mentorship page: a zoomable radial tree built with D3. */
(function () {
  "use strict";
  var box = document.querySelector(".lt");
  var dataEl = document.getElementById("lt-data");
  if (!box || !dataEl) return;
  function ready(fn) {
    if (window.d3) return fn();
    var n = 0,
      t = setInterval(function () {
        if (window.d3 || ++n > 100) {
          clearInterval(t);
          if (window.d3) fn();
        }
      }, 50);
  }
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DUR = RM ? 0 : 650;

  ready(function () {
    var d3 = window.d3,
      raw = JSON.parse(dataEl.textContent);
    var show = { current: true, alumni: true };

    // ---------- hierarchy
    function initials(n) {
      var p = n.replace(/\./g, "").split(/\s+/).filter(Boolean);
      return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
    }
    var tree = {
      name: raw.name,
      kind: "root",
      children: raw.groups.map(function (g) {
        var kids = (g.people || []).map(function (p) {
          return Object.assign({ kind: "person", group: g.key, color: g.color, gname: g.name }, p);
        });
        (g.teams || []).forEach(function (t) {
          kids.push({
            kind: "team",
            name: t.name,
            title: t.title,
            period: t.period,
            award: t.award,
            group: g.key,
            color: g.color,
            gname: g.name,
            children: t.people.map(function (p) {
              return Object.assign({ kind: "person", group: g.key, color: g.color, gname: g.name, team: t.name }, p);
            }),
          });
        });
        return { kind: "group", key: g.key, name: g.name, icon: g.icon, color: g.color, children: kids };
      }),
    };
    var root = d3.hierarchy(tree);
    root.descendants().forEach(function (d, i) {
      d.id = i;
      d._all = d.children;
    });
    root.each(function (d) {
      d._people = d
        .descendants()
        .filter(function (x) {
          return x.data.kind === "person";
        })
        .map(function (x) {
          return x.data;
        });
      d.count = d._people.length;
    });

    function visibleKids(d) {
      if (!d._all) return null;
      var k = d._all.filter(function (c) {
        if (c.data.kind === "person") return show[c.data.status];
        return c._people.some(function (p) {
          return show[p.status];
        });
      });
      return k.length ? k : null;
    }

    // ---------- svg
    var svg = d3.select(box.querySelector(".lt-svg"));
    var stage = box.querySelector(".lt-stage");
    var W = 1000,
      H = 1000;
    svg.attr("viewBox", [-W / 2, -H / 2, W, H].join(" ")).attr("preserveAspectRatio", "xMidYMid meet");
    var defs = svg.append("defs");
    var glow = defs.append("filter").attr("id", "lt-glow").attr("x", "-50%").attr("y", "-50%").attr("width", "200%").attr("height", "200%");
    glow.append("feGaussianBlur").attr("stdDeviation", 4).attr("result", "b");
    var fm = glow.append("feMerge");
    fm.append("feMergeNode").attr("in", "b");
    fm.append("feMergeNode").attr("in", "SourceGraphic");
    var rg = defs.append("radialGradient").attr("id", "lt-core");
    rg.append("stop").attr("offset", "0%").attr("stop-color", "#8b5cf6");
    rg.append("stop").attr("offset", "100%").attr("stop-color", "#4f46e5");
    var zoomLayer = svg.append("g");
    var rings = zoomLayer.append("g").attr("class", "lt-rings");
    [150, 250, 330].forEach(function (r) {
      rings.append("circle").attr("r", r);
    });
    var gLinks = zoomLayer.append("g").attr("class", "lt-links");
    var gNodes = zoomLayer.append("g").attr("class", "lt-nodes");
    var zoom = d3
      .zoom()
      .scaleExtent([0.5, 3.5])
      .on("zoom", function (e) {
        zoomLayer.attr("transform", e.transform);
      });
    svg.call(zoom).on("dblclick.zoom", null);

    var R = 330;
    var layout = d3
      .cluster()
      .size([2 * Math.PI, R])
      .separation(function (a, b) {
        return (a.parent === b.parent ? 1 : 1.6) / Math.max(1, a.depth);
      });
    function radial(x, y) {
      return [y * Math.cos(x - Math.PI / 2), y * Math.sin(x - Math.PI / 2)];
    }
    var link = d3
      .linkRadial()
      .angle(function (d) {
        return d.x;
      })
      .radius(function (d) {
        return d.y;
      });
    var selected = null,
      query = "";

    function update(src) {
      root.each(function (d) {
        d.children = d._open === false ? null : visibleKids(d);
      });
      layout(root);
      // pull groups and teams inward for a cleaner layout
      root.each(function (d) {
        if (d.depth === 1) d.y = 150;
        if (d.depth === 2 && d.data.kind === "team") d.y = 250;
        if (d.data.kind === "person") d.y = d.depth === 2 ? 300 : 340;
      });
      var nodes = root.descendants(),
        links = root.links();
      var s0 = src || root;
      var x0 = s0._x != null ? s0._x : 0,
        y0 = s0._y != null ? s0._y : 0;

      var l = gLinks.selectAll("path").data(links, function (d) {
        return d.target.id;
      });
      l.enter()
        .append("path")
        .attr("class", "lt-link")
        .attr("stroke", function (d) {
          return d.target.data.color || "#94a3b8";
        })
        .attr("d", function () {
          var o = { x: x0, y: y0 };
          return link({ source: o, target: o });
        })
        .merge(l)
        .transition()
        .duration(DUR)
        .attr("d", link)
        .attr("stroke-opacity", function (d) {
          return d.target.data.kind === "person" && d.target.data.status === "alumni" ? 0.35 : 0.6;
        });
      l.exit()
        .transition()
        .duration(DUR)
        .attr("d", function () {
          var o = { x: s0.x, y: s0.y };
          return link({ source: o, target: o });
        })
        .remove();

      var n = gNodes.selectAll("g.lt-node").data(nodes, function (d) {
        return d.id;
      });
      var en = n
        .enter()
        .append("g")
        .attr("class", function (d) {
          return "lt-node lt-" + d.data.kind + (d.data.status ? " is-" + d.data.status : "");
        })
        .attr("transform", function () {
          var p = radial(x0, y0);
          return "translate(" + p[0] + "," + p[1] + ")";
        })
        .attr("tabindex", 0)
        .attr("role", "button")
        .attr("aria-label", function (d) {
          return label(d);
        })
        .style("opacity", 0)
        .on("click", function (e, d) {
          e.stopPropagation();
          clickNode(d);
        })
        .on("keydown", function (e, d) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            clickNode(d);
          }
        })
        .on("mouseenter", function (e, d) {
          tip(d, e);
          hover(d, true);
        })
        .on("mousemove", function (e) {
          moveTip(e);
        })
        .on("mouseleave", function (e, d) {
          hideTip();
          hover(d, false);
        })
        .on("focus", function (e, d) {
          hover(d, true);
        })
        .on("blur", function (e, d) {
          hover(d, false);
        });

      en.each(function (d) {
        var g = d3.select(this),
          c = d.data.color;
        if (d.data.kind === "root") {
          g.append("circle").attr("r", 50).attr("class", "lt-halo");
          g.append("circle").attr("r", 42).attr("fill", "url(#lt-core)").attr("filter", "url(#lt-glow)");
          var photo = box.dataset.photo;
          if (photo) {
            defs.append("clipPath").attr("id", "lt-me").append("circle").attr("r", 38);
            var img = g
              .append("image")
              .attr("class", "lt-photo")
              .attr("href", photo)
              .attr("x", -38)
              .attr("y", -38)
              .attr("width", 76)
              .attr("height", 76)
              .attr("preserveAspectRatio", "xMidYMin slice")
              .attr("clip-path", "url(#lt-me)");
            img.on("error", function () {
              if (box.dataset.photoFallback && img.attr("href") !== box.dataset.photoFallback) img.attr("href", box.dataset.photoFallback);
            });
            g.append("circle").attr("r", 38).attr("class", "lt-photo-ring");
            g.append("title").text(raw.name);
          } else {
            g.append("text").attr("class", "lt-rootname").attr("dy", "-0.15em").text("Ahmed");
            g.append("text").attr("class", "lt-rootname").attr("dy", "1.05em").text("Imteaj");
          }
        } else if (d.data.kind === "group") {
          g.append("circle").attr("r", 27).attr("fill", c).attr("filter", "url(#lt-glow)");
          g.append("text").attr("class", "lt-gcount").attr("dy", "0.35em").text(d.count);
          g.append("text").attr("class", "lt-glabel").attr("dy", "2.9em").text(d.data.name);
        } else if (d.data.kind === "team") {
          g.append("circle").attr("r", 15).attr("fill", "var(--global-card-bg-color)").attr("stroke", c).attr("stroke-width", 2.5);
          g.append("text").attr("class", "lt-tcount").attr("dy", "0.35em").attr("fill", c).text(d.count);
          if (d.data.award) g.append("text").attr("class", "lt-star").attr("x", 11).attr("y", -10).text("★");
        } else {
          var cur = d.data.status === "current";
          g.append("circle")
            .attr("r", cur ? 13 : 11)
            .attr("fill", cur ? c : "var(--global-card-bg-color)")
            .attr("stroke", c)
            .attr("stroke-width", cur ? 0 : 2);
          g.append("text")
            .attr("class", "lt-ini")
            .attr("dy", "0.35em")
            .attr("fill", cur ? "#fff" : c)
            .text(initials(d.data.name));
          if (d.data.honors) g.append("text").attr("class", "lt-star").attr("x", 9).attr("y", -9).text("★");
          g.append("text").attr("class", "lt-plabel");
        }
      });

      var all = en.merge(n);
      all
        .transition()
        .duration(DUR)
        .style("opacity", 1)
        .attr("transform", function (d) {
          var p = radial(d.x, d.y);
          return "translate(" + p[0] + "," + p[1] + ")";
        });
      all
        .filter(function (d) {
          return d.data.kind === "person";
        })
        .select(".lt-plabel")
        .attr("transform", function (d) {
          var deg = (d.x * 180) / Math.PI - 90,
            flip = d.x > Math.PI;
          return "rotate(" + (flip ? deg + 180 : deg) + ")";
        })
        .attr("x", function (d) {
          return d.x > Math.PI ? -18 : 18;
        })
        .attr("text-anchor", function (d) {
          return d.x > Math.PI ? "end" : "start";
        })
        .attr("dy", "0.32em")
        .text(function (d) {
          return d.data.name;
        });
      all
        .filter(function (d) {
          return d.data.kind === "group" || d.data.kind === "team";
        })
        .classed("is-folded", function (d) {
          return d._open === false;
        });
      n.exit()
        .transition()
        .duration(DUR)
        .style("opacity", 0)
        .attr("transform", function () {
          var p = radial(s0.x, s0.y);
          return "translate(" + p[0] + "," + p[1] + ")";
        })
        .remove();
      nodes.forEach(function (d) {
        d._x = d.x;
        d._y = d.y;
      });
      applyQuery();
    }

    function label(d) {
      var x = d.data;
      if (x.kind === "root") return raw.name + ", advisor";
      if (x.kind === "group") return x.name + ": " + d.count + " students. Select to fold or unfold.";
      if (x.kind === "team") return x.name + " team: " + d.count + " students. Select to fold or unfold.";
      return x.name + ", " + (x.role || x.gname) + (x.status === "alumni" ? ", alumni" : ", current") + ". Select for details.";
    }

    // ---------- interactions
    function pathTo(d) {
      var s = new Set();
      for (var a = d; a; a = a.parent) s.add(a.id);
      return s;
    }
    function hover(d, on) {
      if (selected && !on) return mark(selected);
      if (!on) return mark(null);
      mark(d);
    }
    function mark(d) {
      var p = d ? pathTo(d) : null;
      gLinks
        .selectAll("path")
        .classed("is-hot", function (l) {
          return p && p.has(l.target.id);
        })
        .classed("is-dim", function (l) {
          return p && !p.has(l.target.id);
        });
      gNodes
        .selectAll("g.lt-node")
        .classed("is-hot", function (n) {
          return p && p.has(n.id);
        })
        .classed("is-dim", function (n) {
          if (!p) return false;
          if (p.has(n.id)) return false;
          return !(d.data.kind !== "person" && n.ancestors().indexOf(d) > -1);
        });
    }
    function clickNode(d) {
      var k = d.data.kind;
      if (k === "group" || k === "team") {
        d._open = d._open === false ? true : false;
        update(d);
        hideCard();
        return;
      }
      if (k === "person") {
        selected = d;
        mark(d);
        card(d);
        return;
      }
      selected = null;
      mark(null);
      hideCard();
    }
    svg.on("click", function () {
      selected = null;
      mark(null);
      hideCard();
    });

    var tipEl = box.querySelector(".lt-tip"),
      cardEl = box.querySelector(".lt-card");
    function esc(s) {
      return String(s || "").replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      });
    }
    function tip(d, e) {
      var x = d.data,
        h;
      if (x.kind === "root") h = "<b>" + esc(raw.name) + "</b>Advisor · " + root.count + " mentees shown";
      else if (x.kind === "group")
        h = "<b>" + esc(x.name) + "</b>" + d.count + " students" + (d._open === false ? " · select to unfold" : " · select to fold");
      else if (x.kind === "team")
        h = "<b>" + esc(x.title || x.name) + "</b>" + esc(x.period || "") + (x.award ? '<span class="lt-tip-aw">★ ' + esc(x.award) + "</span>" : "");
      else
        h =
          "<b>" +
          esc(x.name) +
          "</b>" +
          esc(x.role || x.gname) +
          (x.team ? " · " + esc(x.team) : "") +
          '<span class="lt-tip-st is-' +
          x.status +
          '">' +
          (x.status === "current" ? "Current" : "Alumni") +
          "</span>";
      tipEl.innerHTML = h;
      tipEl.hidden = false;
      moveTip(e);
    }
    function moveTip(e) {
      var r = stage.getBoundingClientRect(),
        x = e.clientX - r.left + 14,
        y = e.clientY - r.top + 14;
      tipEl.style.left = Math.min(x, r.width - 250) + "px";
      tipEl.style.top = y + "px";
    }
    function hideTip() {
      tipEl.hidden = true;
    }
    function card(d) {
      var x = d.data;
      cardEl.style.setProperty("--cc", x.color);
      cardEl.innerHTML =
        '<button type="button" class="lt-x" aria-label="Close">×</button>' +
        '<div class="lt-card-top"><span class="lt-av' +
        (x.status === "alumni" ? " is-alu" : "") +
        '">' +
        initials(x.name) +
        "</span><div><b>" +
        esc(x.name) +
        "</b><span>" +
        esc(x.role || x.gname) +
        "</span></div></div>" +
        '<div class="lt-tags"><span class="lt-tag">' +
        esc(x.gname) +
        "</span>" +
        (x.team ? '<span class="lt-tag">' + esc(x.team) + "</span>" : "") +
        '<span class="lt-tag is-' +
        x.status +
        '">' +
        (x.status === "current" ? "Current student" : "Alumni") +
        "</span></div>" +
        (x.focus ? '<p class="lt-focus">' + esc(x.focus) + "</p>" : "") +
        (x.place ? '<p class="lt-meta"><i class="fa-solid fa-building-columns" aria-hidden="true"></i>' + esc(x.place) + "</p>" : "") +
        (x.honors
          ? '<p class="lt-meta lt-hon"><i class="fa-solid fa-trophy" aria-hidden="true"></i>' +
            x.honors +
            " honors" +
            (x.top ? " · latest: " + esc(x.top) : "") +
            "</p>"
          : "");
      cardEl.hidden = false;
      cardEl.querySelector(".lt-x").addEventListener("click", function (e) {
        e.stopPropagation();
        selected = null;
        mark(null);
        hideCard();
      });
    }
    function hideCard() {
      cardEl.hidden = true;
    }

    // ---------- toolbar
    box.querySelectorAll(".lt-chip").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.show;
        show[k] = !show[k];
        if (!show.current && !show.alumni) {
          show[k === "current" ? "alumni" : "current"] = true;
        }
        box.querySelectorAll(".lt-chip").forEach(function (x) {
          var on = show[x.dataset.show];
          x.classList.toggle("is-on", on);
          x.setAttribute("aria-pressed", on);
        });
        selected = null;
        hideCard();
        update(root);
      });
    });
    box.querySelector('[data-act="expand"]').addEventListener("click", function () {
      root.each(function (d) {
        d._open = true;
      });
      update(root);
    });
    box.querySelector('[data-act="reset"]').addEventListener("click", function () {
      svg.transition().duration(DUR).call(zoom.transform, d3.zoomIdentity);
      selected = null;
      mark(null);
      hideCard();
    });
    var q = box.querySelector(".lt-search input");
    q.addEventListener("input", function () {
      query = q.value.trim().toLowerCase();
      if (query)
        root.each(function (d) {
          if (
            d.data.kind !== "person" &&
            d._people.some(function (p) {
              return p.name.toLowerCase().indexOf(query) > -1;
            })
          )
            d._open = true;
        });
      update(root);
    });
    function applyQuery() {
      gNodes.selectAll("g.lt-node").classed("is-match", function (d) {
        return query && d.data.kind === "person" && d.data.name.toLowerCase().indexOf(query) > -1;
      });
      var m = gNodes.selectAll("g.lt-node.is-match");
      if (query && m.size() === 1) {
        var d = m.datum();
        selected = d;
        mark(d);
        card(d);
      }
    }

    update(root);
    box.classList.add("is-ready");
  });
})();
