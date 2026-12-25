---
layout: page
title: CS Conference Deadlines
nav_title: "Conferences"
permalink: /conferences/
description: ""
nav: true
nav_order: 8
---

<link rel="stylesheet" href="{{ '/assets/css/conf-explorer.css' | relative_url }}?v={{ site.time | date: '%s' }}">

<div id="cx" class="cx" data-src="{{ '/assets/json/conferences.json' | relative_url }}?v={{ site.time | date: '%s' }}">

  <p class="cx-lead">Deadlines, notification dates and conference dates for CORE- and CCF-ranked computer science venues this year and next. Pick a view, filter by area and rank, star the venues you follow, and export everything to your calendar.</p>

  <div class="cx-clocks" aria-label="Clocks; choose the time zone used on this page"></div>

  <section class="cx-nextwrap" aria-label="Next deadlines">
    <h2 class="cx-h">Next deadlines <span class="cx-live"><i></i>Live</span></h2>
    <div class="cx-next"></div>
  </section>

  <div class="cx-presets" aria-label="Quick picks">
    <span>Quick picks</span>
    <button type="button" class="cx-pre" data-preset="lab">SPEED Lab venues</button>
    <button type="button" class="cx-pre" data-preset="ai">Top AI and ML</button>
    <button type="button" class="cx-pre" data-preset="sec">Top security</button>
    <button type="button" class="cx-pre" data-preset="astar">All CORE A*</button>
    <button type="button" class="cx-pre" data-preset="soon">Due soonest</button>
    <button type="button" class="cx-pre cx-pre--ghost" data-act="reset">Reset</button>
  </div>

  <div class="cx-filters">
    <div class="cx-frow"><span class="cx-fl">Area</span><div class="cx-areas cx-chips"></div></div>
    <div class="cx-frow"><span class="cx-fl">CORE rank</span><div class="cx-ranks cx-chips"></div></div>
    <div class="cx-frow"><span class="cx-fl">Show</span><div class="cx-evs cx-chips"></div></div>
    <div class="cx-frow"><span class="cx-fl">Year</span><div class="cx-years cx-chips"></div>
      <div class="cx-chips cx-togs">
        <button type="button" class="cx-chip cx-tog" data-k="up" aria-pressed="false">Upcoming only</button>
        <button type="button" class="cx-chip cx-tog" data-k="star" aria-pressed="false">★ Starred</button>
        <button type="button" class="cx-chip cx-tog" data-k="est" aria-pressed="false" title="For venues that have not posted next year's dates, estimate them from last year">Estimate TBA dates</button>
      </div>
    </div>
  </div>

  <div class="cx-bar">
    <div class="cx-views" role="tablist" aria-label="View">
      <button type="button" class="cx-view" data-v="cal" role="tab">📅 Calendar</button>
      <button type="button" class="cx-view" data-v="list" role="tab">☰ List</button>
      <button type="button" class="cx-view" data-v="tl" role="tab">⟿ Timeline</button>
      <button type="button" class="cx-view" data-v="stats" role="tab">📊 Statistics</button>
    </div>
    <label class="cx-search"><span aria-hidden="true">⌕</span><input class="cx-q" type="search" placeholder="Search venues or cities  ( / )" aria-label="Search venues or cities"></label>
    <div class="cx-acts">
      <button type="button" class="cx-btn" data-act="ics">⤓ Export .ics</button>
      <button type="button" class="cx-btn" data-act="share">🔗 Copy link</button>
    </div>
  </div>
  <p class="cx-meta"><span class="cx-count"></span><span class="cx-sel" hidden></span></p>

  <div class="cx-body" aria-live="polite"><p class="cx-empty">Loading conferences…</p></div>

  <p class="cx-credit">
    Data from <a href="https://github.com/ccfddl/ccf-deadlines" target="_blank" rel="noopener">ccf-deadlines</a> (MIT License), refreshed weekly. Ranks are CORE and CCF. <span class="cx-updated"></span>.
    Layout inspired by the <a href="https://trustcps.eu/cs_conference_explorer.html" target="_blank" rel="noopener">TrustCPS CS Conference Explorer</a>.
    Dates can change, so always confirm on the official conference website.
  </p>

  <div class="cx-drawer" hidden><div class="cx-dpanel" role="dialog" aria-modal="true" aria-label="Venue details"><div class="cx-dinner"></div></div></div>
</div>

<script defer src="{{ '/assets/js/conf-explorer.js' | relative_url }}?v={{ site.time | date: '%s' }}"></script>
