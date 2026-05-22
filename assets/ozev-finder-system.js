
(function () {
  'use strict';

  /* ─────────────────────────────────────────
     CONFIG — read from data-* attributes (set by Liquid)
  ───────────────────────────────────────── */
  var root           = document.getElementById('ozev-finder');
  if (!root) return;

  var API_URL        = (root.dataset.apiUrl       || 'https://techtron-ozev-api.onrender.com').replace(/\/$/, '');
  var NO_RESULTS     = root.dataset.noResultsText || 'No installers found for that location.';
  var LOADING_TEXT   = root.dataset.loadingText   || 'Searching installers...';
  var ERROR_TEXT     = root.dataset.errorText     || 'Failed to load installers. Please try again.';

  /* ─────────────────────────────────────────
     DOM REFS
  ───────────────────────────────────────── */
  var searchInput = document.getElementById('searchInput');
  var searchBtn   = document.getElementById('searchBtn');
  var resultsDiv  = document.getElementById('results');

  /* ─────────────────────────────────────────
     HELPERS
  ───────────────────────────────────────── */
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showMsg(text, type) {
    resultsDiv.innerHTML = '<div class="oz-msg ' + type + '">' + esc(text) + '</div>';
  }

  function showMsgRaw(html, type) {
    resultsDiv.innerHTML = '<div class="oz-msg ' + type + '">' + html + '</div>';
  }

  /* ─────────────────────────────────────────
     RENDER CARDS
  ───────────────────────────────────────── */
  function renderResults(data) {
    if (!Array.isArray(data) || data.length === 0) {
      showMsg(NO_RESULTS, 'empty');
      return;
    }

    var html = '<p class="oz-result-count">' + data.length + ' installer' + (data.length === 1 ? '' : 's') + ' found</p>';

    data.forEach(function (ins) {
      var isApproved = ins.status === 'approved';

      html += [
        '<div class="oz-card">',

          /* Left column */
          '<div>',
            '<p class="oz-card-name">'    + esc(ins.fullName    || 'Unknown')  + '</p>',
            '<p class="oz-card-company">' + esc(ins.companyName || '')         + '</p>',

            '<div class="oz-card-detail">',
              iconPin(),
              '<span>' + esc(ins.city || '') + (ins.postcode ? ', ' + esc(ins.postcode) : '') + '</span>',
            '</div>',

            '<div class="oz-card-detail" style="margin-top:8px;">',
              '<span class="oz-badge ' + (isApproved ? 'approved' : 'pending') + '">',
                isApproved ? '✓ OZEV Approved' : '⏳ Pending',
              '</span>',
            '</div>',
          '</div>',


        '</div>'
      ].join('');
    });

    resultsDiv.innerHTML = html;
  }

  /* ─────────────────────────────────────────
     SEARCH
  ───────────────────────────────────────── */
  async function doSearch() {
    var query = searchInput.value.trim();

    if (!query) {
      showMsg('Please enter a city or postcode.', 'error');
      return;
    }

    showMsg(LOADING_TEXT, 'loading');
    searchBtn.disabled = true;

    try {
      var response = await fetch(API_URL + '/api/installers/search?query=' + encodeURIComponent(query));

      if (!response.ok) {
        var errData = await response.json().catch(function () { return {}; });
        showMsg(errData.error || ERROR_TEXT, 'error');
        return;
      }

      var data = await response.json();
      renderResults(data);

    } catch (err) {
      console.error('[OZEV Finder]', err);
      showMsg(ERROR_TEXT, 'error');
    } finally {
      searchBtn.disabled = false;
    }
  }

  /* ─────────────────────────────────────────
     EVENTS
  ───────────────────────────────────────── */
  searchBtn.addEventListener('click', doSearch);

  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') doSearch();
  });

  /* ─────────────────────────────────────────
     SVG ICONS
  ───────────────────────────────────────── */
  function iconPin() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#505A5F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';
  }

})();