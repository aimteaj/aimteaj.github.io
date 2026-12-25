import * as esbuild from "../lab-website/node_modules/esbuild/lib/main.js";
const stub = {
  name: "stub-hero",
  setup(b) {
    b.onResolve({ filter: /utils\/PageHero$/ }, () => ({ path: "./stub-hero.jsx" }));
  },
};
await esbuild.build({
  entryPoints: ["entry.jsx"],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2017"],
  outfile: "out/lab-projects.js",
  loader: { ".js": "jsx", ".webp": "file", ".png": "file", ".jpg": "file", ".mp4": "file", ".svg": "file" },
  assetNames: "media/[name]-[hash]",
  publicPath: "/assets/lab-projects",
  define: { "process.env.NODE_ENV": '"production"' },
  nodePaths: ["../lab-website/node_modules"],
  jsx: "transform",
  jsxFactory: "React.createElement",
  jsxFragment: "React.Fragment",
  inject: ["./react-shim.js"],
  plugins: [stub],
  logLevel: "warning",
});
