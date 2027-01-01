/* Exact inverse of a 2 by 2 or 3 by 3 matrix, with steps. Rational arithmetic, no libraries. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.MatrixInverse = api;
  if (typeof document !== "undefined") api.boot();
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var MINUS = "\u2212";
  var SUB = ["\u2081", "\u2082", "\u2083"];
  var DIGIT_LIMIT = 80;

  function gcd(a, b) {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b !== 0n) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a === 0n ? 1n : a;
  }

  function rat(n, d) {
    if (typeof n !== "bigint" || typeof d !== "bigint") {
      throw new Error("Internal arithmetic expected integers.");
    }
    if (d === 0n) throw new Error("Division by zero.");
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }

  function add(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return rat(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return rat(a.n * b.n, a.d * b.d); }
  function div(a, b) {
    if (b.n === 0n) throw new Error("Division by zero.");
    return rat(a.n * b.d, a.d * b.n);
  }
  function neg(a) { return rat(-a.n, a.d); }
  function isZero(a) { return a.n === 0n; }
  function eq(a, b) { return a.n === b.n && a.d === b.d; }

  var ZERO = rat(0n, 1n);
  var ONE = rat(1n, 1n);

  function guard(a) {
    var n = a.n < 0n ? -a.n : a.n;
    if (n.toString().length > DIGIT_LIMIT || a.d.toString().length > DIGIT_LIMIT) {
      throw new Error("The fractions got too large for this page. Use smaller entries.");
    }
    return a;
  }

  function fmt(a) {
    var sign = a.n < 0n ? MINUS : "";
    var n = a.n < 0n ? -a.n : a.n;
    if (a.d === 1n) return sign + n.toString();
    return sign + n.toString() + "/" + a.d.toString();
  }

  function fmtSub(a, b) {
    if (b.n < 0n) return fmt(a) + " " + MINUS + " (" + fmt(b) + ")";
    return fmt(a) + " " + MINUS + " " + fmt(b);
  }

  function fmtSignedSum(terms) {
    var s = "";
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      if (i === 0) s += fmt(t);
      else if (t.n < 0n) s += " " + MINUS + " " + fmt(neg(t));
      else s += " + " + fmt(t);
    }
    return s;
  }

  function idx(letter, i, j) {
    return letter + SUB[i] + SUB[j];
  }

  function isRat(value) {
    return value && typeof value === "object" && typeof value.n === "bigint" && typeof value.d === "bigint";
  }

  function parseEntry(raw, label) {
    var where = label ? " for " + label : "";
    if (isRat(raw)) return guard(rat(raw.n, raw.d));
    if (typeof raw === "number") {
      if (!isFinite(raw)) throw new Error("Enter an integer, a decimal, or a fraction such as 3/4" + where + ".");
      if (Number.isInteger(raw)) return guard(rat(BigInt(raw), 1n));
      raw = String(raw);
    }
    var s = String(raw == null ? "" : raw).trim().replace(/\s+/g, "");
    s = s.replace(/[\u2212\u2013\u2014]/g, "-");
    if (!s) throw new Error("Enter an integer, a decimal, or a fraction such as 3/4" + where + ".");
    var frac = s.match(/^([+-]?)(\d+)\/([+-]?)(\d+)$/);
    if (frac) {
      if (frac[2].length > 40 || frac[4].length > 40) {
        throw new Error("Use 40 digits or fewer" + where + ".");
      }
      var n = BigInt(frac[1] + frac[2]);
      var d = BigInt(frac[3] + frac[4]);
      if (d === 0n) throw new Error("The denominator cannot be zero" + where + ".");
      return guard(rat(n, d));
    }
    var dec = s.match(/^([+-]?)(?:(\d+)\.(\d*)|\.(\d+)|(\d+))$/);
    if (!dec) {
      throw new Error("Enter an integer, a decimal, or a fraction such as 3/4" + where + ".");
    }
    var sign = dec[1] === "-" ? -1n : 1n;
    var digits;
    var places;
    if (dec[5] != null) {
      digits = dec[5];
      places = 0;
    } else if (dec[4] != null) {
      digits = dec[4];
      places = dec[4].length;
    } else {
      digits = dec[2] + (dec[3] || "");
      places = (dec[3] || "").length;
      if (digits.length === 0) digits = "0";
    }
    if (digits.length > 40) throw new Error("Use 40 digits or fewer" + where + ".");
    return guard(rat(sign * BigInt(digits), 10n ** BigInt(places)));
  }

  function sizeOf(matrix) {
    if (!matrix || !matrix.length) {
      throw new Error("Enter a 2 by 2 or a 3 by 3 matrix.");
    }
    var n = matrix.length;
    if (n !== 2 && n !== 3) {
      throw new Error("This page inverts a 2 by 2 matrix or a 3 by 3 matrix.");
    }
    for (var i = 0; i < n; i++) {
      if (!matrix[i] || matrix[i].length !== n) {
        throw new Error("A square matrix needs one entry in every row and column.");
      }
    }
    return n;
  }

  function parseMatrix(matrix) {
    var n = sizeOf(matrix);
    var A = [];
    for (var i = 0; i < n; i++) {
      var row = [];
      for (var j = 0; j < n; j++) {
        row.push(parseEntry(matrix[i][j], "row " + (i + 1) + ", column " + (j + 1)));
      }
      A.push(row);
    }
    return A;
  }

  function clone(A) {
    return A.map(function (row) {
      return row.map(function (x) { return rat(x.n, x.d); });
    });
  }

  function transpose(A) {
    var n = A.length;
    var T = [];
    for (var i = 0; i < n; i++) {
      var row = [];
      for (var j = 0; j < n; j++) row.push(A[j][i]);
      T.push(row);
    }
    return T;
  }

  function matMul(A, B) {
    var n = A.length;
    var C = [];
    for (var i = 0; i < n; i++) {
      var row = [];
      for (var j = 0; j < n; j++) {
        var s = ZERO;
        for (var k = 0; k < n; k++) s = guard(add(s, mul(A[i][k], B[k][j])));
        row.push(s);
      }
      C.push(row);
    }
    return C;
  }

  function isIdentity(P) {
    var n = P.length;
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) {
        var expect = i === j ? ONE : ZERO;
        if (!eq(P[i][j], expect)) return false;
      }
    }
    return true;
  }

  function formatRows(M) {
    var n = M.length;
    var lines = [];
    for (var i = 0; i < n; i++) {
      lines.push("Row " + (i + 1) + ": " + M[i].map(fmt).join(", "));
    }
    return lines;
  }

  function formatMatrix(M) {
    return "[" + M.map(function (row) {
      return "[" + row.map(fmt).join(", ") + "]";
    }).join(", ") + "]";
  }

  function fail(size, error, extra) {
    extra = extra || {};
    return {
      ok: false,
      answer: extra.answer || "",
      steps: extra.steps || [],
      error: error,
      det: extra.det == null ? null : extra.det,
      inverse: null,
      size: size || 0
    };
  }

  function okResult(size, det, inverse, steps) {
    return {
      ok: true,
      answer: formatMatrix(inverse),
      steps: steps,
      error: "",
      det: det,
      inverse: inverse,
      size: size
    };
  }

  function checkProduct(A, inverse, lines) {
    var n = A.length;
    var product = matMul(A, inverse);
    lines.push("Check: A times A inverse. Each entry is a row of A dotted with a column of A inverse.");
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        var parts = [];
        for (var k = 0; k < n; k++) {
          parts.push("(" + fmt(A[r][k]) + ")(" + fmt(inverse[k][c]) + ")");
        }
        lines.push(
          "Row " + (r + 1) + ", column " + (c + 1) + ": " + parts.join(" + ") + " = " + fmt(product[r][c]) + "."
        );
      }
    }
    lines.push("");
    lines = lines.concat(formatRows(product));
    if (isIdentity(product)) {
      lines.push("The product is the identity.");
    } else {
      lines.push("The product is not the identity. Do not trust this inverse.");
    }
    lines.push("");
    return { product: product, lines: lines };
  }

  function singularResult(size, det, lines) {
    lines.push(
      "The matrix is singular and has no inverse, because a determinant of zero means the columns are linearly dependent and the linear map collapses volume."
    );
    return fail(size, "The matrix is singular and has no inverse.", {
      steps: lines,
      det: det,
      answer: "det(A) = 0. Singular, no inverse."
    });
  }

  function inverse2(A) {
    var a = A[0][0];
    var b = A[0][1];
    var c = A[1][0];
    var d = A[1][1];
    var lines = [];
    lines.push("This is a 2 by 2 inverse.");
    lines.push("A is");
    lines = lines.concat(formatRows(A));
    lines.push("");
    lines.push(
      "Write A as [[" + idx("a", 0, 0) + ", " + idx("a", 0, 1) + "], [" +
      idx("a", 1, 0) + ", " + idx("a", 1, 1) + "]], so a = " + fmt(a) +
      ", b = " + fmt(b) + ", c = " + fmt(c) + ", d = " + fmt(d) + "."
    );
    lines.push("The determinant of a 2 by 2 matrix is ad minus bc.");
    var ad = guard(mul(a, d));
    var bc = guard(mul(b, c));
    var det = guard(sub(ad, bc));
    lines.push("ad = (" + fmt(a) + ")(" + fmt(d) + ") = " + fmt(ad) + ".");
    lines.push("bc = (" + fmt(b) + ")(" + fmt(c) + ") = " + fmt(bc) + ".");
    lines.push("det(A) = " + fmtSub(ad, bc) + " = " + fmt(det) + ".");
    lines.push("");
    if (isZero(det)) return singularResult(2, det, lines);

    lines.push("A inverse is (1/det(A)) times [[d, " + MINUS + "b], [" + MINUS + "c, a]].");
    var negB = neg(b);
    var negC = neg(c);
    lines.push("d = " + fmt(d) + ".");
    lines.push(MINUS + "b = " + fmt(negB) + ".");
    lines.push(MINUS + "c = " + fmt(negC) + ".");
    lines.push("a = " + fmt(a) + ".");
    lines.push(
      "The swapped and signed matrix is [[" + fmt(d) + ", " + fmt(negB) + "], [" +
      fmt(negC) + ", " + fmt(a) + "]]."
    );
    lines.push("Each of those four entries is divided by det(A) = " + fmt(det) + ".");
    var inverse = [
      [guard(div(d, det)), guard(div(negB, det))],
      [guard(div(negC, det)), guard(div(a, det))]
    ];
    lines.push(
      "A inverse row 1, column 1 = " + fmt(d) + " / " + fmt(det) + " = " + fmt(inverse[0][0]) + "."
    );
    lines.push(
      "A inverse row 1, column 2 = " + fmt(negB) + " / " + fmt(det) + " = " + fmt(inverse[0][1]) + "."
    );
    lines.push(
      "A inverse row 2, column 1 = " + fmt(negC) + " / " + fmt(det) + " = " + fmt(inverse[1][0]) + "."
    );
    lines.push(
      "A inverse row 2, column 2 = " + fmt(a) + " / " + fmt(det) + " = " + fmt(inverse[1][1]) + "."
    );
    lines.push("A inverse is");
    lines = lines.concat(formatRows(inverse));
    lines.push("");
    var checked = checkProduct(A, inverse, lines);
    lines = checked.lines;
    if (!isIdentity(checked.product)) {
      return fail(2, "The identity check failed. No inverse is shown.", {
        steps: lines,
        det: det
      });
    }
    return okResult(2, det, inverse, lines);
  }

  function minorEntries(A, i, j) {
    var m = [];
    for (var r = 0; r < 3; r++) {
      if (r === i) continue;
      var row = [];
      for (var c = 0; c < 3; c++) {
        if (c === j) continue;
        row.push(A[r][c]);
      }
      m.push(row);
    }
    return m;
  }

  function det2(m) {
    return sub(mul(m[0][0], m[1][1]), mul(m[0][1], m[1][0]));
  }

  function minorLines(A, i, j, minor, value) {
    var name = idx("M", i, j);
    var lines = [];
    lines.push(
      "Minor " + name + " deletes row " + (i + 1) + " and column " + (j + 1) +
      ", leaving the 2 by 2 entries " + fmt(minor[0][0]) + ", " + fmt(minor[0][1]) +
      "; " + fmt(minor[1][0]) + ", " + fmt(minor[1][1]) + "."
    );
    var ad = mul(minor[0][0], minor[1][1]);
    var bc = mul(minor[0][1], minor[1][0]);
    lines.push(
      name + " = (" + fmt(minor[0][0]) + ")(" + fmt(minor[1][1]) + ") " + MINUS + " (" +
      fmt(minor[0][1]) + ")(" + fmt(minor[1][0]) + ") = " + fmtSub(ad, bc) + " = " + fmt(value) + "."
    );
    return lines;
  }

  function inverse3Inline(A) {
    var minors = [];
    var cofactors = [];
    var lines = [];
    lines.push("This is a 3 by 3 inverse.");
    lines.push("A is");
    lines = lines.concat(formatRows(A));
    lines.push("");
    lines.push("Cofactor expansion of det(A) along row 1.");
    lines.push("");

    for (var i = 0; i < 3; i++) {
      minors.push([]);
      cofactors.push([]);
      for (var j = 0; j < 3; j++) {
        var minor = minorEntries(A, i, j);
        var value = det2(minor);
        var signPlus = (i + j) % 2 === 0;
        var cof = signPlus ? value : neg(value);
        minors[i].push(value);
        cofactors[i].push(cof);
        if (i === 0) {
          lines = lines.concat(minorLines(A, i, j, minor, value));
          if (signPlus) {
            lines.push(
              "The cofactor sign for row 1, column " + (j + 1) + " is +. So " +
              idx("C", i, j) + " = +(" + fmt(value) + ") = " + fmt(cof) + "."
            );
          } else {
            lines.push(
              "The cofactor sign for row 1, column " + (j + 1) + " is " + MINUS + ". So " +
              idx("C", i, j) + " = " + MINUS + "(" + fmt(value) + ") = " + fmt(cof) + "."
            );
          }
          lines.push("");
        }
      }
    }

    var terms = [0, 1, 2].map(function (j) { return mul(A[0][j], cofactors[0][j]); });
    var det = terms.reduce(function (s, t) { return add(s, t); }, ZERO);
    lines.push(
      "det(A) = " + idx("a", 0, 0) + " " + idx("C", 0, 0) + " + " +
      idx("a", 0, 1) + " " + idx("C", 0, 1) + " + " +
      idx("a", 0, 2) + " " + idx("C", 0, 2) + "."
    );
    for (var j = 0; j < 3; j++) {
      lines.push(
        idx("a", 0, j) + " " + idx("C", 0, j) + " = (" + fmt(A[0][j]) + ")(" + fmt(cofactors[0][j]) + ") = " + fmt(terms[j]) + "."
      );
    }
    lines.push("det(A) = " + fmtSignedSum(terms) + " = " + fmt(det) + ".");
    lines.push("");

    lines.push("The other six minors complete the matrix of minors.");
    lines.push("");
    for (var i2 = 1; i2 < 3; i2++) {
      for (var j2 = 0; j2 < 3; j2++) {
        var minor2 = minorEntries(A, i2, j2);
        lines = lines.concat(minorLines(A, i2, j2, minor2, minors[i2][j2]));
        var signPlus2 = (i2 + j2) % 2 === 0;
        if (signPlus2) {
          lines.push(
            "The cofactor sign for row " + (i2 + 1) + ", column " + (j2 + 1) + " is +. So " +
            idx("C", i2, j2) + " = +(" + fmt(minors[i2][j2]) + ") = " + fmt(cofactors[i2][j2]) + "."
          );
        } else {
          lines.push(
            "The cofactor sign for row " + (i2 + 1) + ", column " + (j2 + 1) + " is " + MINUS + ". So " +
            idx("C", i2, j2) + " = " + MINUS + "(" + fmt(minors[i2][j2]) + ") = " + fmt(cofactors[i2][j2]) + "."
          );
        }
        lines.push("");
      }
    }

    lines.push("Matrix of minors");
    lines = lines.concat(formatRows(minors));
    lines.push("");
    lines.push("Cofactor matrix");
    lines = lines.concat(formatRows(cofactors));
    lines.push("");

    var adjugate = transpose(cofactors);
    lines.push("Adjugate, the transpose of the cofactor matrix");
    lines = lines.concat(formatRows(adjugate));
    lines.push("");

    if (isZero(det)) return singularResult(3, det, lines);

    var inverse = adjugate.map(function (row) {
      return row.map(function (entry) { return guard(div(entry, det)); });
    });
    lines.push("A inverse = (1/det(A)) times the adjugate. Here det(A) = " + fmt(det) + ".");
    if (eq(det, ONE)) {
      lines.push("Dividing by 1 leaves the adjugate unchanged, so A inverse equals the adjugate.");
    } else {
      lines.push("Each adjugate entry is divided by " + fmt(det) + ".");
    }
    lines = lines.concat(formatRows(inverse));
    lines.push("");
    var checked = checkProduct(A, inverse, lines);
    lines = checked.lines;
    if (!isIdentity(checked.product)) {
      return fail(3, "The identity check failed. No inverse is shown.", {
        steps: lines,
        det: det
      });
    }
    return okResult(3, det, inverse, lines);
  }

  function loadMatrix3Exact() {
    if (root && root.Matrix3Exact && typeof root.Matrix3Exact.solve === "function") {
      return root.Matrix3Exact;
    }
    if (typeof require === "function") {
      try {
        var loaded = require("./matrix3-exact.js");
        if (loaded && typeof loaded.solve === "function") return loaded;
      } catch (err) {}
    }
    return null;
  }

  function inverse3FromExact(A, exact) {
    var solved = exact.solve(A);
    var lines = [];
    lines.push("This is a 3 by 3 inverse.");
    lines.push("A is");
    lines = lines.concat(formatRows(A));
    lines.push("");
    lines = lines.concat(solved.lines || []);
    if (solved.singular || !solved.inverse) {
      return singularResult(3, solved.det, lines);
    }
    var inverse = solved.inverse.map(function (row) {
      return row.map(function (entry) { return rat(entry.n, entry.d); });
    });
    var product = matMul(A, inverse);
    if (!isIdentity(product)) {
      lines.push("The product of A and A inverse is not the identity. Do not trust this inverse.");
      return fail(3, "The identity check failed. No inverse is shown.", {
        steps: lines,
        det: solved.det
      });
    }
    return okResult(3, solved.det, inverse, lines);
  }

  function inverse3(A) {
    var exact = loadMatrix3Exact();
    if (exact) return inverse3FromExact(A, exact);
    return inverse3Inline(A);
  }

  function inverse(matrix) {
    try {
      var A = parseMatrix(matrix);
      if (A.length === 2) return inverse2(A);
      return inverse3(A);
    } catch (err) {
      var size = 0;
      try { size = matrix && matrix.length ? matrix.length : 0; } catch (ignore) { size = 0; }
      return fail(size, (err && err.message) || "Could not complete the calculation.");
    }
  }

  var DEFAULTS = {
    size: 2,
    values2: ["1", "2", "3", "4"],
    values3: ["1", "2", "3", "0", "1", "4", "5", "6", "0"]
  };

  function boot() {
    if (typeof document === "undefined") return;
    var form = document.getElementById("inv-form");
    var sizeEl = document.getElementById("inv-size");
    var computeBtn = document.getElementById("inv-compute");
    var clearBtn = document.getElementById("inv-clear");
    var errorEl = document.getElementById("inv-error");
    var resultEl = document.getElementById("inv-result");
    var amountOut = document.getElementById("inv-amount");
    var detailOut = document.getElementById("inv-detail");
    var grid = document.getElementById("inv-grid");
    if (!sizeEl && !computeBtn && !document.getElementById("inv-00")) return;
    if (form && form.getAttribute("data-inv-ready") === "1") return;
    if (form) form.setAttribute("data-inv-ready", "1");

    function currentSize() {
      if (sizeEl) {
        var n = parseInt(sizeEl.value, 10);
        if (n === 3) return 3;
      }
      return 2;
    }

    function setVisible(n) {
      for (var i = 0; i < 3; i++) {
        for (var j = 0; j < 3; j++) {
          var el = document.getElementById("inv-" + i + j);
          if (!el) continue;
          var wrap = el.closest ? el.closest("label") : el.parentNode;
          var hide = n === 2 && (i === 2 || j === 2);
          if (wrap && wrap !== el) wrap.hidden = hide;
          else el.hidden = hide;
        }
      }
    }

    function renderGrid(n, values) {
      if (!grid) {
        setVisible(n);
        return;
      }
      grid.className = "calc-grid cols-" + n;
      grid.innerHTML = "";
      for (var i = 0; i < n; i++) {
        for (var j = 0; j < n; j++) {
          var id = "inv-" + i + j;
          var label = document.createElement("label");
          label.setAttribute("for", id);
          label.appendChild(document.createTextNode(idx("a", i, j) + " "));
          var input = document.createElement("input");
          input.id = id;
          input.type = "text";
          input.setAttribute("inputmode", "text");
          input.setAttribute("autocomplete", "off");
          input.setAttribute("spellcheck", "false");
          input.setAttribute("aria-label", "Row " + (i + 1) + ", column " + (j + 1));
          var pos = i * n + j;
          input.value = values && values[pos] != null ? values[pos] : "0";
          label.appendChild(input);
          grid.appendChild(label);
        }
      }
    }

    function defaultsFor(n) {
      return n === 3 ? DEFAULTS.values3.slice() : DEFAULTS.values2.slice();
    }

    function fillDefaults(n) {
      var values = defaultsFor(n);
      if (grid) {
        renderGrid(n, values);
        return;
      }
      var k = 0;
      for (var i = 0; i < n; i++) {
        for (var j = 0; j < n; j++) {
          var el = document.getElementById("inv-" + i + j);
          if (el) el.value = values[k];
          k += 1;
        }
      }
      setVisible(n);
    }

    function readMatrix() {
      var n = currentSize();
      var A = [];
      for (var i = 0; i < n; i++) {
        var row = [];
        for (var j = 0; j < n; j++) {
          var el = document.getElementById("inv-" + i + j);
          row.push(el ? el.value : "");
        }
        A.push(row);
      }
      return A;
    }

    function showError(msg) {
      if (errorEl) {
        errorEl.textContent = msg;
        errorEl.classList.add("visible");
      }
      if (resultEl) resultEl.classList.remove("visible");
    }

    function clearError() {
      if (!errorEl) return;
      errorEl.classList.remove("visible");
      errorEl.textContent = "";
    }

    function run() {
      clearError();
      var solved = inverse(readMatrix());
      if (!solved.ok) {
        showError(solved.error || "Could not complete the calculation.");
        if (solved.steps && solved.steps.length && detailOut && resultEl && amountOut) {
          amountOut.textContent = solved.answer || solved.error;
          detailOut.textContent = (Array.isArray(solved.steps) ? solved.steps.join("\n") : String(solved.steps)) +
            "\n\nEducational use only.";
          resultEl.classList.add("visible");
        }
        return;
      }
      if (amountOut) {
        amountOut.textContent = "A inverse = " + solved.answer + ". det(A) = " + fmt(solved.det) + ".";
      }
      if (detailOut) {
        detailOut.textContent = (Array.isArray(solved.steps) ? solved.steps.join("\n") : String(solved.steps)) +
          "\n\nEducational use only.";
      }
      if (resultEl) resultEl.classList.add("visible");
    }

    function loadDefaults() {
      if (sizeEl) sizeEl.value = String(DEFAULTS.size);
      fillDefaults(DEFAULTS.size);
      clearError();
      if (resultEl) resultEl.classList.remove("visible");
      if (amountOut) amountOut.textContent = "";
      if (detailOut) detailOut.textContent = "";
    }

    if (grid && !document.getElementById("inv-00")) {
      renderGrid(DEFAULTS.size, DEFAULTS.values2);
    } else if (!document.getElementById("inv-00") || !String(document.getElementById("inv-00").value || "").trim()) {
      fillDefaults(currentSize());
    } else {
      setVisible(currentSize());
    }

    if (sizeEl) {
      sizeEl.addEventListener("change", function () {
        var n = currentSize();
        if (grid) renderGrid(n, defaultsFor(n));
        else {
          fillDefaults(n);
        }
        run();
      });
    }
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        run();
      });
    }
    if (computeBtn) {
      computeBtn.addEventListener("click", function (e) {
        if (e && e.preventDefault) e.preventDefault();
        run();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        loadDefaults();
        run();
      });
    }
    run();
  }

  return {
    inverse: inverse,
    parseEntry: parseEntry,
    parseMatrix: parseMatrix,
    fmt: fmt,
    eq: eq,
    isIdentity: isIdentity,
    formatMatrix: formatMatrix,
    matMul: matMul,
    boot: boot,
    MINUS: MINUS,
    DEFAULTS: DEFAULTS,
    inverse3Inline: inverse3Inline
  };
});
