// Ghost Teletext viewer.
// Pure logic (cellWidth, rowWidth, parsePage, plainText, entryReducer) and DOM
// rendering (layoutRow, renderPage, route) are added in later tasks. Kept minimal here
// so the shell stays small and the build can inline it.
'use strict';

// Minimal first-screen render. The build inlines page 100 into the
// <script type="text/plain" id="page-100"> element (token __PAGE_100__). Show its
// text in #grid with no extra request (Requirement 4.8). The GT1 parser, 40x24
// layout, three-digit navigation and settings replace this in later tasks.
(function showPage100() {
  const src = document.getElementById('page-100');
  const grid = document.getElementById('grid');
  if (!src || !grid) return;
  const lines = src.textContent.replace(/\s+$/, '').split('\n');
  // Drop the GT1 meta line; show the title, body and colour-key rows only.
  if (lines[0] && lines[0].indexOf('GT1 ') === 0) lines.shift();
  grid.textContent = lines.join('\n') + '\n';
})();
