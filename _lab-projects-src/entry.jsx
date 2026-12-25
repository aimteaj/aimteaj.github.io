import React from "react";
import ReactDOM from "react-dom";
import ProjectsScreen from "../lab-website/src/screens/ProjectsScreen";
import projects from "../lab-website/src/data/projects";

// Pages hosted on the lab site are linked with root-relative paths there.
const LAB = "https://speedlab.network";
const abs = (u) => (typeof u === "string" && u.startsWith("/") ? LAB + u : u);
projects.forEach((p) => {
  p.sameTab = false;
  if (p.links) {
    ["project", "paper", "code"].forEach((k) => {
      if (p.links[k]) p.links[k] = abs(p.links[k]);
    });
    if (p.links.extra) p.links.extra.href = abs(p.links.extra.href);
  }
});

const root = document.getElementById("lab-projects-root");
if (root) ReactDOM.render(<ProjectsScreen />, root);
