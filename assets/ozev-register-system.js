
(function () {
  'use strict';

  /* ─────────────────────────────────────────
     CONFIG — from data-* attributes (set by Liquid)
  ───────────────────────────────────────── */
  var root = document.querySelector('.oz-wrap');
  if (!root) return;

  var API_URL        = (root.dataset.apiUrl       || 'https://techtron-ozev-api.onrender.com').replace(/\/$/, '');
  var SUCCESS_MSG    = root.dataset.successMsg    || 'Application submitted successfully!';
  var ERROR_MSG      = root.dataset.errorMsg      || 'Server error. Please try again.';
  var SUBMITTING_MSG = root.dataset.submittingMsg || 'Submitting application...';

  /* ─────────────────────────────────────────
     DOM REFS
  ───────────────────────────────────────── */
  var form       = document.getElementById('installerForm');
  var messageBox = document.getElementById('message');
  var submitBtn  = document.getElementById('submitBtn');

  if (!form) return;

  /* ─────────────────────────────────────────
     FILE CHOSEN — show filename under each upload box
  ───────────────────────────────────────── */
  var fileInputs = form.querySelectorAll('input[type="file"]');

  fileInputs.forEach(function (input) {
    input.addEventListener('change', function () {
      var label  = input.closest('.oz-upload');
      var chosen = label && label.querySelector('.oz-upload-chosen');
      if (chosen) {
        chosen.textContent = input.files.length
          ? '✓ ' + input.files[0].name
          : '';
      }
    });
  });

  /* ─────────────────────────────────────────
     MESSAGE HELPER
  ───────────────────────────────────────── */
  function showMsg(text, type) {
    messageBox.innerHTML = '<div class="oz-msg-' + type + '">' + text + '</div>';
  }

  /* ─────────────────────────────────────────
     FORM SUBMIT
  ───────────────────────────────────────── */
  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    var formData = new FormData(form);

    submitBtn.disabled = true;
    showMsg(SUBMITTING_MSG, 'info');

    try {
      var response = await fetch(API_URL + '/api/installers/register', {
        method: 'POST',
        body: formData
      });

      /* Guard: server returned HTML (CORS/404) instead of JSON */
      var rawText = await response.text();

      if (!rawText || rawText.trim().charAt(0) === '<') {
        showMsg(ERROR_MSG + ' (Status ' + response.status + ')', 'error');
        submitBtn.disabled = false;
        return;
      }

      var data;
      try {
        data = JSON.parse(rawText);
      } catch (parseErr) {
        showMsg(ERROR_MSG, 'error');
        submitBtn.disabled = false;
        return;
      }

      if (response.ok) {
        showMsg(SUCCESS_MSG, 'success');
        form.reset();

        /* Clear all chosen-file labels */
        form.querySelectorAll('.oz-upload-chosen').forEach(function (el) {
          el.textContent = '';
        });

        console.log('[OZEV Register] Success:', data);

      } else {
        showMsg(data.error || ERROR_MSG, 'error');
      }

    } catch (err) {
      console.error('[OZEV Register] Error:', err);
      showMsg(ERROR_MSG, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });

})();
