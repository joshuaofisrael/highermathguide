(function () {
  "use strict";

  var PROBLEMS = window.HMG_SPOT_THE_ERROR || [];
  var STORE = "hmg-spot-the-error";
  var PAGE = "https://highermathguide.com/practice/spot-the-error/";

  function utcDateKey(date) {
    var d = date || new Date();
    var y = d.getUTCFullYear();
    var m = d.getUTCMonth() + 1;
    var day = d.getUTCDate();
    m = m < 10 ? "0" + m : String(m);
    day = day < 10 ? "0" + day : String(day);
    return y + "-" + m + "-" + day;
  }

  function dailyIndex(key) {
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % PROBLEMS.length;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return { solved: {}, daily: {} };
      var parsed = JSON.parse(raw);
      return {
        solved: parsed.solved && typeof parsed.solved === "object" ? parsed.solved : {},
        daily: parsed.daily && typeof parsed.daily === "object" ? parsed.daily : {}
      };
    } catch (err) {
      return { solved: {}, daily: {} };
    }
  }

  function saveState(state) {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (err) {}
  }

  function renderMath(el) {
    if (!el || typeof window.renderMathInElement !== "function") return;
    window.renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }

  function $(id) { return document.getElementById(id); }

  var state = loadState();
  var current = 0;
  var selected = null;
  var hintsUsed = 0;
  var revealed = false;
  var mode = "daily";

  function problem() { return PROBLEMS[current]; }

  function setStatus(text) {
    var el = $("spot-status");
    if (el) el.textContent = text;
  }

  function paintScore() {
    var solved = 0;
    var firstTry = 0;
    PROBLEMS.forEach(function (p) {
      var row = state.solved[p.id];
      if (row && row.correct) {
        solved += 1;
        if (row.firstTry) firstTry += 1;
      }
    });
    var el = $("spot-score");
    if (el) {
      el.textContent = "Checked " + solved + " of " + PROBLEMS.length +
        ". First try, with no hint: " + firstTry + ".";
    }
  }

  function paintPicker() {
    var sel = $("spot-picker");
    if (!sel) return;
    sel.innerHTML = "";
    PROBLEMS.forEach(function (p, i) {
      var opt = document.createElement("option");
      opt.value = String(i);
      var mark = state.solved[p.id] && state.solved[p.id].correct ? " · checked" : "";
      opt.textContent = (i + 1) + ". " + p.title + mark;
      sel.appendChild(opt);
    });
    sel.value = String(current);
  }

  function paintHints() {
    var box = $("spot-hints");
    if (!box) return;
    box.innerHTML = "";
    var p = problem();
    for (var i = 0; i < hintsUsed && i < p.hints.length; i++) {
      var item = document.createElement("p");
      item.className = "spot-hint";
      item.textContent = "Hint " + (i + 1) + ". " + p.hints[i];
      box.appendChild(item);
    }
    renderMath(box);
  }

  function paintResult(ok) {
    var box = $("spot-result");
    var p = problem();
    if (!box) return;
    box.hidden = false;
    box.className = "spot-result " + (ok ? "is-correct" : "is-wrong");
    var html = "";
    if (selected === null && revealed) {
      html += "<p><strong>The first false step is line " + (p.errorIndex + 1) + ".</strong></p>";
    } else if (ok) {
      html += "<p><strong>That is the first false step.</strong> Line " + (p.errorIndex + 1) + ".</p>";
    } else {
      html += "<p><strong>That line is not the first mistake.</strong> Earlier lines still hold, or this line is not the break. Try another line, or open a hint.</p>";
    }
    if (ok || revealed) {
      html += "<p>" + p.explanation + "</p>";
      html += "<p><strong>Counterexample.</strong> " + p.counterexample + "</p>";
      html += "<p>Check a related number on the <a href=\"" + p.calculator.href + "\">" + p.calculator.label + "</a>.</p>";
    }
    box.innerHTML = html;
    renderMath(box);
  }

  function paintProblem() {
    var p = problem();
    selected = null;
    hintsUsed = 0;
    revealed = false;
    $("spot-kicker").textContent = mode === "daily"
      ? "Daily puzzle · " + utcDateKey() + " UTC"
      : "Practice set · problem " + (current + 1) + " of " + PROBLEMS.length;
    $("spot-title").textContent = p.title;
    $("spot-topic").textContent = p.topic;
    $("spot-prompt").textContent = p.prompt;
    var list = $("spot-steps");
    list.innerHTML = "";
    p.steps.forEach(function (step, i) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "spot-step";
      btn.setAttribute("data-step", String(i));
      btn.innerHTML = "<span class=\"spot-step-n\">Line " + (i + 1) + "</span><span class=\"spot-step-text\">" + step + "</span>";
      btn.addEventListener("click", function () {
        selected = i;
        var buttons = list.querySelectorAll(".spot-step");
        for (var j = 0; j < buttons.length; j++) {
          buttons[j].classList.toggle("is-selected", Number(buttons[j].getAttribute("data-step")) === i);
          buttons[j].setAttribute("aria-pressed", Number(buttons[j].getAttribute("data-step")) === i ? "true" : "false");
        }
        setStatus("Line " + (i + 1) + " selected.");
      });
      btn.setAttribute("aria-pressed", "false");
      li.appendChild(btn);
      list.appendChild(li);
    });
    $("spot-hints").innerHTML = "";
    $("spot-result").hidden = true;
    $("spot-result").innerHTML = "";
    setStatus("Select the first line that is not justified.");
    paintPicker();
    paintScore();
    renderMath($("spot-board"));
  }

  function check() {
    if (selected === null) {
      setStatus("Select a line first.");
      return;
    }
    var p = problem();
    var ok = selected === p.errorIndex;
    var prev = state.solved[p.id] || {};
    if (ok) {
      state.solved[p.id] = {
        correct: true,
        firstTry: prev.correct ? prev.firstTry : hintsUsed === 0 && !prev.missed,
        missed: !!prev.missed,
        hints: hintsUsed
      };
      if (mode === "daily") {
        state.daily[utcDateKey()] = { id: p.id, hints: hintsUsed, firstTry: state.solved[p.id].firstTry };
      }
    } else {
      state.solved[p.id] = {
        correct: !!prev.correct,
        firstTry: false,
        missed: true,
        hints: Math.max(hintsUsed, prev.hints || 0)
      };
    }
    saveState(state);
    paintResult(ok);
    paintScore();
    paintPicker();
    setStatus(ok ? "Correct." : "Not the first mistake.");
  }

  function nextHint() {
    var p = problem();
    if (hintsUsed >= p.hints.length) {
      revealed = true;
      paintResult(selected === p.errorIndex);
      setStatus("The explanation is open.");
      return;
    }
    hintsUsed += 1;
    paintHints();
    if (hintsUsed >= p.hints.length) {
      revealed = true;
      paintResult(selected === p.errorIndex);
      setStatus("Last hint. The explanation is open.");
      return;
    }
    setStatus("Hint " + hintsUsed + " of " + p.hints.length + ".");
  }

  function shareCard() {
    var key = utcDateKey();
    var daily = state.daily[key];
    var solved = 0;
    var firstTry = 0;
    PROBLEMS.forEach(function (p) {
      var row = state.solved[p.id];
      if (row && row.correct) {
        solved += 1;
        if (row.firstTry) firstTry += 1;
      }
    });
    var lines = [
      "Find the first mistake · Higher Math Guide",
      "Daily " + key + " UTC"
    ];
    if (daily) {
      lines.push(daily.firstTry ? "Daily: first try, no hint" : "Daily: solved after " + daily.hints + " hint" + (daily.hints === 1 ? "" : "s"));
    } else {
      lines.push("Daily: not finished");
    }
    lines.push("Set: " + solved + "/" + PROBLEMS.length + " checked, " + firstTry + " on the first try");
    lines.push(PAGE);
    var text = lines.join("\n");
    var out = $("spot-share-text");
    var label = $("spot-share-label");
    if (out) {
      out.hidden = false;
      out.value = text;
    }
    if (label) label.hidden = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setStatus("Score card copied. It does not name the problem or the line.");
      }).catch(function () {
        setStatus("Copy the score card from the box.");
      });
    } else {
      setStatus("Copy the score card from the box.");
    }
  }

  function fillEducator() {
    var root = $("educator-set");
    if (!root) return;
    root.innerHTML = "";
    PROBLEMS.forEach(function (p, i) {
      var article = document.createElement("article");
      article.className = "educator-item";
      article.id = "educator-" + p.id;
      var steps = p.steps.map(function (step, n) {
        var cls = n === p.errorIndex ? " is-error" : "";
        return "<li class=\"educator-step" + cls + "\"><strong>Line " + (n + 1) + ".</strong> " + step + "</li>";
      }).join("");
      article.innerHTML =
        "<h3>" + (i + 1) + ". " + p.title + "</h3>" +
        "<p class=\"article-meta\">" + p.topic + "</p>" +
        "<p>" + p.prompt + "</p>" +
        "<ol class=\"educator-steps\">" + steps + "</ol>" +
        "<p><strong>First false line:</strong> " + (p.errorIndex + 1) + ".</p>" +
        "<p>" + p.explanation + "</p>" +
        "<p><strong>Counterexample.</strong> " + p.counterexample + "</p>" +
        "<p>Related tool: <a href=\"" + p.calculator.href + "\">" + p.calculator.label + "</a>.</p>";
      root.appendChild(article);
    });
    renderMath(root);
  }

  function fillTitleList() {
    var list = $("spot-title-list");
    if (!list) return;
    list.innerHTML = "";
    PROBLEMS.forEach(function (p, i) {
      var li = document.createElement("li");
      li.textContent = (i + 1) + ". " + p.title + " (" + p.topic + ")";
      list.appendChild(li);
    });
  }

  function startDaily() {
    mode = "daily";
    current = dailyIndex(utcDateKey());
    paintProblem();
  }

  function startPractice(index) {
    mode = "practice";
    current = index;
    paintProblem();
  }

  function boot() {
    if (!PROBLEMS.length || !$("spot-board")) return;
    fillTitleList();
    fillEducator();
    startDaily();

    $("spot-check").addEventListener("click", check);
    $("spot-hint").addEventListener("click", nextHint);
    $("spot-daily").addEventListener("click", startDaily);
    $("spot-share").addEventListener("click", shareCard);
    $("spot-print").addEventListener("click", function () {
      document.body.classList.add("print-educator");
      window.print();
    });
    window.addEventListener("afterprint", function () {
      document.body.classList.remove("print-educator");
    });
    $("spot-picker").addEventListener("change", function () {
      startPractice(Number($("spot-picker").value) || 0);
    });
    $("spot-next").addEventListener("click", function () {
      startPractice((current + 1) % PROBLEMS.length);
    });

    if (window.location.hash === "#educator") {
      var edu = $("educator");
      if (edu && edu.scrollIntoView) edu.scrollIntoView();
    }
    window.addEventListener("load", function () {
      renderMath(document.body);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.HMGSpotTheError = {
    utcDateKey: utcDateKey,
    dailyIndex: dailyIndex,
    problems: PROBLEMS
  };
})();
