import fs from "fs";
import { createRequire } from "module";
const require = createRequire("../lab-website/package.json");
const postcss = require("postcss");
const src = fs.readFileSync("../lab-website/src/index.css", "utf8");
const root = postcss.parse(src);
const OK =
  /^(project|projects|accent-|container-wide|visually-hidden|token-demo|parrot-demo|simclip-demo|chart-demo|pose-demo|sensor-demo|med-demo|style-demo|av-demo|slade-demo)/;
const usedAnims = new Set();
const keep = (sel) => {
  const cls = sel.match(/\.[A-Za-z][\w-]*/g) || [];
  return cls.some((c) => OK.test(c.slice(1)));
};
const out = postcss.root();
const walk = (container, target) => {
  container.each((node) => {
    if (node.type === "rule") {
      if (node.parent.type === "atrule" && /keyframes/.test(node.parent.name)) return;
      const sels = node.selectors.filter(keep);
      if (!sels.length) return;
      const r = node.clone();
      r.selectors = sels.map((s) => ".lp " + s.replace(/^(html|body)\s*/, ""));
      r.walkDecls((d) => {
        if (/^animation(-name)?$/.test(d.prop)) d.value.split(/[\s,]+/).forEach((w) => usedAnims.add(w));
      });
      target.append(r);
    } else if (node.type === "atrule" && (node.name === "media" || node.name === "supports")) {
      const a = node.clone({ nodes: [] });
      walk(node, a);
      if (a.nodes.length) target.append(a);
    }
  });
};
walk(root, out);
root.walkAtRules(/keyframes$/, (k) => {
  if (usedAnims.has(k.params)) out.append(k.clone());
});
// The lab's design tokens, scoped to this section and themed for dark mode.
const vars = root.nodes.find((n) => n.type === "rule" && n.selector === ":root").clone();
vars.selector = ".lp";
out.prepend(vars);
fs.writeFileSync("out/lab-projects.css", out.toString());
console.log(
  "rules",
  out.nodes.length,
  "anims",
  [...usedAnims].filter((a) => !/^\d|ms$|s$|infinite|ease|linear|both|forwards|alternate|none|var/.test(a)).length
);
