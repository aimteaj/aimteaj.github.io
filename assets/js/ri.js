/* Research interests orbit: places the nodes, cycles the highlighted domain,
   and links each domain to the matching topic in the Research explorer. */
(function () {
  "use strict";
  var box = document.querySelector(".ri");
  if (!box) return;
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var nodes = [].slice.call(box.querySelectorAll(".ri-node"));
  var core = box.querySelector(".ri-core"),
    R = 128,
    cur = -1,
    timer = null;

  nodes.forEach(function (n, i) {
    var a = (360 / nodes.length) * i - 90;
    n.style.transform = "rotate(" + a + "deg) translate(" + R + "px) rotate(" + -a + "deg)";
    n.setAttribute("aria-label", n.dataset.name + ": " + n.dataset.desc + " Select to see related papers.");
  });

  function show(i) {
    if (i === cur) return;
    cur = i;
    var n = nodes[i],
      st = getComputedStyle(n);
    nodes.forEach(function (x, j) {
      x.classList.toggle("is-on", j === i);
    });
    core.style.setProperty("--rc1", st.getPropertyValue("--c1").trim());
    core.style.setProperty("--rc2", st.getPropertyValue("--c2").trim());
    core.querySelector(".ri-core-ic").innerHTML = n.innerHTML;
    core.querySelector(".ri-core-name").textContent = n.dataset.name;
    core.querySelector(".ri-core-desc").textContent = n.dataset.desc;
    if (!RM) {
      core.classList.remove("is-swap");
      void core.offsetWidth;
      core.classList.add("is-swap");
    }
  }
  function cycle() {
    clearInterval(timer);
    if (RM) return;
    timer = setInterval(function () {
      if (!document.hidden) show((cur + 1) % nodes.length);
    }, 3200);
  }

  nodes.forEach(function (n, i) {
    n.addEventListener("mouseenter", function () {
      clearInterval(timer);
      show(i);
    });
    n.addEventListener("focus", function () {
      clearInterval(timer);
      show(i);
    });
    n.addEventListener("click", function () {
      show(i);
      var tab = document.querySelector('.hm-topic[data-t="' + n.dataset.t + '"]');
      var sec = document.getElementById("hm-research");
      if (tab) tab.click();
      if (sec) sec.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
    });
  });
  box.querySelector(".ri-orbit").addEventListener("mouseleave", cycle);
  box.addEventListener("focusout", function (e) {
    if (!box.contains(e.relatedTarget)) cycle();
  });

  show(0);
  cycle();
})();
