---
layout: page
permalink: /publications/
title: Recent Publications
nav_title: "Publications"
description: ""
nav: true
nav_order: 3
---

<div class="pv">
  <section class="pv-stats" aria-label="At a glance"></section>

  <section class="pv-insights" aria-label="Explore">
    <div class="pv-card">
      <div class="pv-card-h"><h2>Papers per year</h2><span class="pv-legend"></span></div>
      <div class="pv-chart" role="group" aria-label="Papers per year; select a bar to filter"></div>
    </div>
    <div class="pv-card">
      <div class="pv-card-h"><h2>Where we publish</h2><span class="pv-hint">Select a venue to filter</span></div>
      <div class="pv-venues" role="group" aria-label="Venues"></div>
    </div>
  </section>

  <section class="pv-topics-wrap" aria-label="Research themes">
    <div class="pv-topics" role="group" aria-label="Filter by research theme"></div>
  </section>

  <div class="pv-bar">
    <div class="pv-kinds" role="group" aria-label="Filter by type"></div>
    <div class="pv-bar2">
      <label class="pv-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="pv-q" type="search" placeholder="Search titles, authors, venues  ( / )" aria-label="Search publications" autocomplete="off"></label>
      <button type="button" class="pv-tog" data-t="astar" aria-pressed="false"><i class="fa-solid fa-star" aria-hidden="true"></i>CORE A* only</button>
      <div class="pv-seg" role="group" aria-label="Sort">
        <button type="button" class="pv-sort is-on" data-s="new" aria-pressed="true">Newest</button>
        <button type="button" class="pv-sort" data-s="old" aria-pressed="false">Oldest</button>
      </div>
      <div class="pv-seg" role="group" aria-label="View">
        <button type="button" class="pv-view is-on" data-v="list" aria-pressed="true" title="List view"><i class="fa-solid fa-list" aria-hidden="true"></i><span class="pv-sr">List</span></button>
        <button type="button" class="pv-view" data-v="grid" aria-pressed="false" title="Grid view"><i class="fa-solid fa-table-cells-large" aria-hidden="true"></i><span class="pv-sr">Grid</span></button>
      </div>
    </div>
    <div class="pv-active" aria-live="polite"></div>
  </div>

  <div class="publications">

{% bibliography %}

  </div>

  <p class="pv-empty" hidden>No publications match these filters. <button type="button" class="pv-link" data-act="clear">Clear filters</button></p>
  <div class="pv-toast" role="status" aria-live="polite"></div>
</div>

<link rel="stylesheet" href="{{ '/assets/css/pubs.css' | relative_url }}?v={{ site.time | date: '%s' }}">
<script defer src="{{ '/assets/js/pubs.js' | relative_url }}?v={{ site.time | date: '%s' }}"></script>
