/* Zellige School Finance Health Check: 15 questions, 5 areas, 0-3 scale. */
(function () {
  var quiz = document.getElementById('hcQuiz');
  if (!quiz) return;
  var AREAS = [
    { key: 'plan', name: 'Planning' }, { key: 'gov', name: 'Governance' },
    { key: 'ctl', name: 'Controls' }, { key: 'liq', name: 'Liquidity' }, { key: 'risk', name: 'Enrolment & risk' }];
  var TIE = { liq: 0, ctl: 1, risk: 2, gov: 3, plan: 4 };
  var BANDS = [
    [75, 'Well-established financial management', 'Your school’s financial management is well established. The natural next step is long-range scenario and capital planning.'],
    [50, 'Sound foundations, with areas to strengthen', 'Your school has sound financial foundations, with one or two areas that would benefit from strengthening. These are the areas your board or an accreditation team is most likely to examine first.'],
    [30, 'Several areas require attention', 'Several fundamentals at your school would benefit from attention. We suggest addressing them in order, starting with cash and controls.'],
    [0, 'Independent review recommended', 'Your board may be carrying financial risk it cannot fully see. An independent review would help set priorities quickly.']];
  var FLAGS = [
    [9, 'Cash at the low point covers less than one month of costs, or isn’t known.'],
    [7, 'Significant audit deficiencies are still open, or there is no external audit.'],
    [8, 'One person can set up a supplier or payroll change and also release the payment.']];
  var LEAD_TRIGGER = [1, 2, 3, 4]; // finance_lead options that mark a school in transition or without a CFO

  var qs = Array.prototype.slice.call(quiz.querySelectorAll('.hq')).map(function (fs) {
    return {
      el: fs, i: Number(fs.dataset.q), area: fs.dataset.area, step: fs.dataset.step,
      text: fs.querySelector('.qt').textContent,
      levels: Array.prototype.map.call(fs.querySelectorAll('input:not([value="dk"]) + .lv'), function (x) { return x.textContent; })
    };
  });
  var N = qs.length;
  function $(id) { return document.getElementById(id); }

  function state() {
    var ans = {};
    qs.forEach(function (q) {
      var c = q.el.querySelector('input:checked');
      if (c) ans[q.i] = c.value === 'dk' ? 'dk' : Number(c.value);
    });
    return ans;
  }
  function pts(v) { return v === 'dk' ? 0 : v; }
  function rag(avg) { return avg >= 2.5 ? 'green' : avg >= 1.5 ? 'amber' : 'red'; }
  function profile() {
    var out = {};
    quiz.querySelectorAll('[data-prof]').forEach(function (fs) {
      var key = fs.dataset.prof;
      var picked = Array.prototype.filter.call(fs.querySelectorAll('input'), function (x) { return x.checked; });
      out[key] = picked.map(function (x) { return { v: x.value, i: Number(x.dataset.i) }; });
    });
    return out;
  }

  function paint() {
    var ans = state();
    var answered = Object.keys(ans).length, done = answered === N;
    $('progress').textContent = done ? 'All 15 answered' : answered + ' of ' + N + ' answered';
    $('progressFill').style.width = (answered / N * 100) + '%';

    var areaScores = [], areaHtml = '';
    AREAS.forEach(function (a) {
      var mine = qs.filter(function (q) { return q.area === a.key; });
      var got = mine.filter(function (q) { return q.i in ans; });
      var prog = document.querySelector('[data-area-progress="' + a.key + '"]');
      if (prog) prog.textContent = got.length + ' of ' + mine.length;
      if (!got.length) {
        areaHtml += '<div class="hc-arow"><span>' + a.name + '</span><i class="hc-meter"><b style="width:0"></b></i><em>–</em></div>';
        return;
      }
      var sum = got.reduce(function (s, q) { return s + pts(ans[q.i]); }, 0);
      var score = Math.round(sum / (3 * got.length) * 100), col = rag(sum / got.length);
      areaScores.push({ key: a.key, name: a.name, score: score, rag: col, complete: got.length === mine.length });
      areaHtml += '<div class="hc-arow"><span>' + a.name + '</span><i class="hc-meter"><b class="' + col + '" style="width:' + Math.max(score, 3) + '%"></b></i><em>' + score + '</em></div>';
    });
    $('hcAreasView').innerHTML = '<span class="eyebrow">By area</span>' + areaHtml;

    var overall = areaScores.length ? Math.round(areaScores.reduce(function (s, a) { return s + a.score; }, 0) / areaScores.length) : null;
    $('scoreText').textContent = overall === null ? '…' : String(overall);
    var band = 'Answer the questions to see your score', advice = 'Your score builds as you answer.';
    if (overall !== null) {
      for (var b = 0; b < BANDS.length; b++) if (overall >= BANDS[b][0]) { band = BANDS[b][1]; advice = BANDS[b][2]; break; }
      if (!done) band += ' · so far';
    }
    $('band').textContent = band; $('advice').textContent = advice;

    var flags = FLAGS.filter(function (f) { return f[0] in ans && pts(ans[f[0]]) === 0; });
    $('hcFlags').hidden = !flags.length;
    $('hcFlags').innerHTML = flags.length ? '<span class="eyebrow">Red flags</span><ul>' + flags.map(function (f) { return '<li>' + f[1] + '</li>'; }).join('') + '</ul>' : '';

    var pri = qs.filter(function (q) { return q.i in ans && pts(ans[q.i]) < 3; }).sort(function (x, y) {
      return pts(ans[x.i]) - pts(ans[y.i]) || TIE[x.area] - TIE[y.area] || x.i - y.i;
    }).slice(0, 3);
    $('hcPri').hidden = !done || !pri.length;
    $('hcPri').innerHTML = pri.length ? '<span class="eyebrow">Your top three priorities</span><ol>' + pri.map(function (q) {
      return '<li><strong>' + q.text + '</strong><span><em>What strong looks like:</em> ' + q.levels[3] + '.</span><span><em>First step:</em> ' + q.step + '</span></li>';
    }).join('') + '</ol>' : '';

    var dk = qs.filter(function (q) { return ans[q.i] === 'dk'; });
    $('hcDk').hidden = !done || !dk.length;
    $('hcDk').textContent = dk.length ? 'You answered “Don’t know” to ' + dk.length + (dk.length === 1 ? ' question' : ' questions') + ' (' + dk.map(function (q) { return 'Q' + (q.i + 1); }).join(', ') + '). Those score zero: if the board can’t answer, that is itself worth fixing.' : '';

    $('hcForm').hidden = !done; $('hcPrint').hidden = !done;
    $('hcMini').hidden = answered === 0;
    $('hcMiniText').textContent = answered + ' of ' + N + ' answered';
    $('hcMiniScore').textContent = overall === null ? '\u2013' : String(overall);

    // hidden fields for Formspree
    var prof = profile();
    var fl = prof.finance_lead && prof.finance_lead[0];
    var trigger = !!fl && LEAD_TRIGGER.indexOf(fl.i) >= 0;
    var hot = trigger || (done && overall < 50) || flags.length > 0;
    var reasons = [];
    if (trigger) reasons.push('finance lead: ' + fl.v);
    if (done && overall < 50) reasons.push('score under 50');
    if (flags.length) reasons.push(flags.length + ' red flag(s)');
    function set(id, v) { var x = $(id); if (x) x.value = v; }
    set('hf_lead', hot ? 'HOT (' + reasons.join('; ') + ')' : 'Standard');
    set('hcSubject', (hot ? 'HOT ' : '') + 'Health Check lead: ' + (overall === null ? '' : overall + '/100'));
    set('hf_score', overall === null ? '' : String(overall));
    set('hf_band', band);
    set('hf_areas', areaScores.map(function (a) { return a.name + ' ' + a.score + ' (' + a.rag + ')'; }).join('; '));
    set('hf_flags', flags.map(function (f) { return f[1]; }).join(' | ') || 'None');
    set('hf_pri', pri.map(function (q) { return 'Q' + (q.i + 1) + ' ' + q.text; }).join(' | '));
    set('hf_profile', Object.keys(prof).map(function (k) { return k + ': ' + (prof[k].map(function (x) { return x.v; }).join(', ') || '-'); }).join('\n'));
    set('hf_answers', qs.map(function (q) {
      var v = ans[q.i];
      return 'Q' + (q.i + 1) + ' ' + q.text + ' → ' + (v === undefined ? '-' : v === 'dk' ? 'Don’t know (0)' : q.levels[v] + ' (' + v + ')');
    }).join('\n'));
    set('hf_dk', dk.map(function (q) { return 'Q' + (q.i + 1); }).join(', ') || 'None');
    var concerns = Array.prototype.filter.call(quiz.querySelectorAll('input[name="concern"]'), function (x) { return x.checked; }).map(function (x) { return x.value; });
    var note = ($('hcConcernNote').value || '').trim();
    set('hf_concerns', concerns.concat(note ? ['Note: ' + note] : []).join(' | ') || 'None');
  }

  quiz.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'p_coming_up') { // "None of these" is exclusive
      var boxes = quiz.querySelectorAll('input[name="p_coming_up"]'), none = boxes[boxes.length - 1];
      if (t === none && t.checked) boxes.forEach(function (b) { if (b !== none) b.checked = false; });
      else if (t !== none && t.checked) none.checked = false;
    }
    var q = t.closest && t.closest('.hq');
    if (q) q.classList.add('answered');
    paint();
  });
  quiz.addEventListener('input', function (e) { if (e.target.id === 'hcConcernNote') paint(); });
  $('hcPrint').addEventListener('click', function () { window.print(); });
  $('hcReset').addEventListener('click', function () {
    quiz.reset();
    quiz.querySelectorAll('.hq.answered').forEach(function (x) { x.classList.remove('answered'); });
    var f = document.querySelector('#hcForm form'); if (f) { f.classList.remove('done'); f.reset(); }
    var sent = document.querySelector('#hcForm .sent'); if (sent) sent.style.display = 'none';
    paint();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  paint();
})();
