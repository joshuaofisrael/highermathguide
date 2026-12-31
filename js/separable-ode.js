/* Separable first order equations y' = g(x) h(y).
   Exact rational arithmetic. No libraries.
   Supported right hand sides expand into k x^n y^m with n = 0..3 and m = 0, 1, or -1,
   together with the logistic product k y (a - y). */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.SeparableOde = api;
  if (typeof document !== "undefined") api.boot();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MINUS = "\u2212";
  var PLUSMINUS = "\u00B1";
  var SQRT = "\u221A";
  var MAX_INPUT = 240;
  var MAX_X_POWER = 3;

  function userError(msg) {
    var err = new Error(msg);
    err.user = true;
    return err;
  }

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
  function absRat(a) { return a.n < 0n ? neg(a) : a; }
  function ratToNumber(a) { return Number(a.n) / Number(a.d); }
  function isOne(a) { return a.n === 1n && a.d === 1n; }
  function isNegOne(a) { return a.n === -1n && a.d === 1n; }

  var ZERO = rat(0n, 1n);
  var ONE = rat(1n, 1n);
  var NEG_ONE = rat(-1n, 1n);
  var TWO = rat(2n, 1n);

  function fmtAbsRat(a) {
    var n = a.n < 0n ? -a.n : a.n;
    if (a.d === 1n) return n.toString();
    return n.toString() + "/" + a.d.toString();
  }

  function fmtRat(a) {
    if (a.n < 0n) return MINUS + fmtAbsRat(a);
    return fmtAbsRat(a);
  }

  function parseEntry(raw, label) {
    var where = label ? " for " + label : "";
    var s = String(raw == null ? "" : raw).trim().replace(/\s+/g, "");
    s = s.replace(/[\u2212\u2013\u2014]/g, "-");
    if (!s) throw userError("Enter an integer, a decimal, or a fraction such as 3/4" + where + ".");
    var frac = s.match(/^([+-]?)(\d+)\/([+-]?)(\d+)$/);
    if (frac) {
      if (frac[2].length > 12 || frac[4].length > 12) throw userError("Use 12 digits or fewer" + where + ".");
      var n = BigInt(frac[1] + frac[2]);
      var d = BigInt(frac[3] + frac[4]);
      if (d === 0n) throw userError("The denominator cannot be zero" + where + ".");
      return rat(n, d);
    }
    var dec = s.match(/^([+-]?)(?:(\d+)\.(\d*)|\.(\d+)|(\d+))$/);
    if (!dec) throw userError("Enter an integer, a decimal, or a fraction such as 3/4" + where + ".");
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
    if (digits.length > 12) throw userError("Use 12 digits or fewer" + where + ".");
    var den = 10n ** BigInt(places);
    return rat(sign * BigInt(digits), den);
  }

  function keyOf(px, py) {
    return px + "," + py;
  }

  function emptyMap() {
    return {};
  }

  function mapGet(map, px, py) {
    return map[keyOf(px, py)] || ZERO;
  }

  function mapSet(map, px, py, c) {
    var k = keyOf(px, py);
    if (isZero(c)) delete map[k];
    else map[k] = c;
  }

  function mapAddTerm(map, px, py, c) {
    mapSet(map, px, py, add(mapGet(map, px, py), c));
  }

  function mapClone(map) {
    var out = emptyMap();
    Object.keys(map).forEach(function (k) { out[k] = map[k]; });
    return out;
  }

  function mapAdd(a, b) {
    var out = mapClone(a);
    Object.keys(b).forEach(function (k) {
      var parts = k.split(",");
      mapAddTerm(out, Number(parts[0]), Number(parts[1]), b[k]);
    });
    return out;
  }

  function mapNeg(a) {
    var out = emptyMap();
    Object.keys(a).forEach(function (k) { out[k] = neg(a[k]); });
    return out;
  }

  function mapScale(a, s) {
    if (isZero(s)) return emptyMap();
    var out = emptyMap();
    Object.keys(a).forEach(function (k) { out[k] = mul(a[k], s); });
    return out;
  }

  function mapMul(a, b) {
    var out = emptyMap();
    Object.keys(a).forEach(function (ka) {
      var pa = ka.split(",");
      var ax = Number(pa[0]);
      var ay = Number(pa[1]);
      Object.keys(b).forEach(function (kb) {
        var pb = kb.split(",");
        mapAddTerm(out, ax + Number(pb[0]), ay + Number(pb[1]), mul(a[ka], b[kb]));
      });
    });
    return out;
  }

  function mapIsZero(a) {
    return Object.keys(a).length === 0;
  }

  function mapPowers(a) {
    var xs = {};
    var ys = {};
    Object.keys(a).forEach(function (k) {
      var p = k.split(",");
      xs[p[0]] = true;
      ys[p[1]] = true;
    });
    return {
      xs: Object.keys(xs).map(Number).sort(function (u, v) { return u - v; }),
      ys: Object.keys(ys).map(Number).sort(function (u, v) { return u - v; })
    };
  }

  function constMap(c) {
    var out = emptyMap();
    if (!isZero(c)) out[keyOf(0, 0)] = c;
    return out;
  }

  function monoMap(c, px, py) {
    var out = emptyMap();
    if (!isZero(c)) out[keyOf(px, py)] = c;
    return out;
  }

  function isSingleMono(map) {
    var keys = Object.keys(map);
    if (keys.length !== 1) return null;
    var p = keys[0].split(",");
    return { c: map[keys[0]], px: Number(p[0]), py: Number(p[1]) };
  }

  function isConstantMap(map) {
    var keys = Object.keys(map);
    if (!keys.length) return ZERO;
    if (keys.length === 1 && keys[0] === keyOf(0, 0)) return map[keys[0]];
    return null;
  }

  function ratPow(a, k) {
    if (k === 0) return ONE;
    if (k < 0) {
      if (isZero(a)) throw userError("Division by zero.");
      return ratPow(div(ONE, a), -k);
    }
    var n = 1n;
    var d = 1n;
    var i;
    for (i = 0; i < k; i++) {
      n *= a.n;
      d *= a.d;
      if (n.toString().length > 40 || d.toString().length > 40) {
        throw userError("This power is too large for exact arithmetic on this page.");
      }
    }
    return rat(n, d);
  }

  function mapPow(map, exp) {
    if (exp === 0) return constMap(ONE);
    if (exp === 1) return mapClone(map);
    var c = isConstantMap(map);
    if (c !== null) return constMap(ratPow(c, exp));
    var mono = isSingleMono(map);
    if (exp < 0) {
      if (!mono) {
        throw userError("A negative power needs a single term such as y^(" + MINUS + "1) or 1/y.");
      }
      return monoMap(ratPow(mono.c, exp), mono.px * exp, mono.py * exp);
    }
    if (exp > 6) throw userError("Keep each power at 6 or smaller.");
    var acc = constMap(ONE);
    var i;
    for (i = 0; i < exp; i++) acc = mapMul(acc, map);
    return acc;
  }

  function tokenize(raw) {
    var s = String(raw == null ? "" : raw);
    s = s.replace(/[\u2212\u2013\u2014]/g, "-");
    s = s.replace(/\u00D7/g, "*");
    s = s.replace(/\u00F7/g, "/");
    var tokens = [];
    var i = 0;
    while (i < s.length) {
      var ch = s.charAt(i);
      if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
        i += 1;
        continue;
      }
      if ("+-*/^()".indexOf(ch) >= 0) {
        tokens.push({ t: ch });
        i += 1;
        continue;
      }
      if ((ch >= "0" && ch <= "9") || (ch === "." && s.charAt(i + 1) >= "0" && s.charAt(i + 1) <= "9")) {
        var start = i;
        while (i < s.length && s.charAt(i) >= "0" && s.charAt(i) <= "9") i += 1;
        if (s.charAt(i) === ".") {
          i += 1;
          var frac = i;
          while (i < s.length && s.charAt(i) >= "0" && s.charAt(i) <= "9") i += 1;
          if (i === frac) throw userError("A decimal point needs digits after it.");
        }
        tokens.push({ t: "num", text: s.slice(start, i) });
        continue;
      }
      if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z")) {
        tokens.push({ t: "id", text: ch.toLowerCase() });
        i += 1;
        continue;
      }
      throw userError("Remove the unsupported character and try again.");
    }
    tokens.push({ t: "end" });
    return tokens;
  }

  function parseNumber(text) {
    if (text.indexOf(".") >= 0) {
      var parts = text.split(".");
      var digits = (parts[0] || "0") + (parts[1] || "");
      if (digits.length > 12) throw userError("Use 12 digits or fewer in a coefficient.");
      return rat(BigInt(digits), 10n ** BigInt((parts[1] || "").length));
    }
    if (text.length > 12) throw userError("Use 12 digits or fewer in a coefficient.");
    return rat(BigInt(text), 1n);
  }

  function parseExpression(input) {
    var tokens = tokenize(input);
    var i = 0;
    function peek() { return tokens[i]; }
    function parseAdd() {
      var node = parseTerm();
      while (peek().t === "+" || peek().t === "-") {
        var op = peek().t;
        i += 1;
        var rhs = parseTerm();
        node = { t: "add", left: node, right: rhs, op: op };
      }
      return node;
    }
    function parseTerm() {
      var node = parseTight();
      while (peek().t === "*" || peek().t === "/") {
        var op = peek().t;
        i += 1;
        var rhs = parseTight();
        node = { t: op === "*" ? "mul" : "div", left: node, right: rhs };
      }
      return node;
    }
    function parseTight() {
      var node = parsePower();
      while (peek().t === "num" || peek().t === "id" || peek().t === "(") {
        node = { t: "mul", left: node, right: parsePower() };
      }
      return node;
    }
    function parsePower() {
      if (peek().t === "+" || peek().t === "-") {
        var op = peek().t;
        i += 1;
        var inner = parsePower();
        return op === "-" ? { t: "neg", arg: inner } : inner;
      }
      var base = parsePrimary();
      if (peek().t !== "^") return base;
      i += 1;
      var expNode = parsePower();
      return { t: "pow", base: base, exp: expNode };
    }
    function parsePrimary() {
      var tok = peek();
      if (tok.t === "num") {
        i += 1;
        return { t: "num", v: parseNumber(tok.text) };
      }
      if (tok.t === "id") {
        i += 1;
        if (tok.text !== "x" && tok.text !== "y") {
          throw userError("This page uses the variables x and y only.");
        }
        return { t: "sym", name: tok.text };
      }
      if (tok.t === "(") {
        i += 1;
        var inner = parseAdd();
        if (peek().t !== ")") throw userError("A parenthesis is missing.");
        i += 1;
        return inner;
      }
      throw userError("The expression is incomplete.");
    }
    function integerExponent(node) {
      var map = evalNode(node);
      var c = isConstantMap(map);
      if (c === null || c.d !== 1n) {
        throw userError("Use an integer power, such as x^2 or y^(" + MINUS + "1).");
      }
      var k = Number(c.n);
      if (k > 6 || k < -6) throw userError("Keep each power between " + MINUS + "6 and 6.");
      return k;
    }
    function evalNode(node) {
      if (node.t === "num") return constMap(node.v);
      if (node.t === "sym") return node.name === "x" ? monoMap(ONE, 1, 0) : monoMap(ONE, 0, 1);
      if (node.t === "neg") return mapNeg(evalNode(node.arg));
      if (node.t === "add") {
        var left = evalNode(node.left);
        var right = evalNode(node.right);
        return node.op === "-" ? mapAdd(left, mapNeg(right)) : mapAdd(left, right);
      }
      if (node.t === "mul") return mapMul(evalNode(node.left), evalNode(node.right));
      if (node.t === "div") {
        var den = evalNode(node.right);
        var cden = isConstantMap(den);
        if (cden !== null) {
          if (isZero(cden)) throw userError("Division by zero.");
          return mapScale(evalNode(node.left), div(ONE, cden));
        }
        return mapMul(evalNode(node.left), mapPow(den, -1));
      }
      if (node.t === "pow") return mapPow(evalNode(node.base), integerExponent(node.exp));
      throw userError("This expression uses a form the page cannot simplify.");
    }
    if (!String(input == null ? "" : input).trim()) throw userError("Enter the right hand side of y' = f(x, y).");
    var tree = parseAdd();
    if (peek().t !== "end") throw userError("The expression has an extra symbol at the end.");
    return evalNode(tree);
  }

  function stripTypedEquation(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (s.length > MAX_INPUT) throw userError("Use " + MAX_INPUT + " characters or fewer.");
    var ic = null;
    var icMatch = s.match(/[,;]?\s*y\s*\(\s*([^)]+?)\s*\)\s*=\s*([^\s,;]+)\s*$/i);
    if (icMatch) {
      ic = { x0: icMatch[1], y0: icMatch[2] };
      s = s.slice(0, icMatch.index).trim();
      s = s.replace(/[,;]\s*$/, "");
    }
    s = s.replace(/^\s*(?:dy\s*\/\s*dx|y\s*['\u2032\u02B9])\s*=\s*/i, "");
    s = s.replace(/^\s*f\s*\(\s*x\s*,\s*y\s*\)\s*=\s*/i, "");
    return { rhs: s.trim(), ic: ic };
  }

  function normalizeCall(a, b, c) {
    var input = {};
    if (a && typeof a === "object" && !Array.isArray(a)) {
      input.rhs = a.rhs != null ? a.rhs : a.equation;
      input.x0 = a.x0;
      input.y0 = a.y0;
    } else {
      input.rhs = a;
      input.x0 = b;
      input.y0 = c;
    }
    var parsed = stripTypedEquation(input.rhs);
    var xRaw = String(input.x0 == null ? "" : input.x0).trim();
    var yRaw = String(input.y0 == null ? "" : input.y0).trim();
    if (!xRaw && !yRaw && parsed.ic) {
      xRaw = String(parsed.ic.x0).trim();
      yRaw = String(parsed.ic.y0).trim();
    }
    if ((xRaw === "") !== (yRaw === "")) {
      throw userError("Enter both x\u2080 and y(x\u2080), or leave both blank.");
    }
    return {
      rhs: parsed.rhs,
      hasIC: xRaw !== "",
      x0: xRaw !== "" ? parseEntry(xRaw, "x\u2080") : null,
      y0: yRaw !== "" ? parseEntry(yRaw, "y(x\u2080)") : null
    };
  }

  function fail(message) {
    return {
      ok: false,
      answer: null,
      steps: [],
      error: message,
      general: null,
      particular: null,
      amount: null,
      text: message
    };
  }

  function assertSupportedPowers(map) {
    var powers = mapPowers(map);
    var i;
    for (i = 0; i < powers.xs.length; i++) {
      if (powers.xs[i] < 0 || powers.xs[i] > MAX_X_POWER) {
        throw userError("This page keeps powers of x between 0 and " + MAX_X_POWER + ".");
      }
    }
    for (i = 0; i < powers.ys.length; i++) {
      if (powers.ys[i] < -1 || powers.ys[i] > 2) {
        throw userError("This page keeps powers of y at 0, 1, 2, or " + MINUS + "1.");
      }
    }
  }

  function rankOneFactors(map) {
    if (mapIsZero(map)) {
      return { g: {}, h: constMap(ONE), zero: true };
    }
    var powers = mapPowers(map);
    var xs = powers.xs;
    var ys = powers.ys;
    var i;
    var j;
    var i0 = -1;
    var j0 = -1;
    for (i = 0; i < xs.length && i0 < 0; i++) {
      for (j = 0; j < ys.length; j++) {
        if (!isZero(mapGet(map, xs[i], ys[j]))) {
          i0 = i;
          j0 = j;
          break;
        }
      }
    }
    var h = emptyMap();
    for (j = 0; j < ys.length; j++) {
      var hc = mapGet(map, xs[i0], ys[j]);
      if (!isZero(hc)) h[keyOf(0, ys[j])] = hc;
    }
    var pivotH = mapGet(h, 0, ys[j0]);
    var g = emptyMap();
    for (i = 0; i < xs.length; i++) {
      var gc = div(mapGet(map, xs[i], ys[j0]), pivotH);
      if (!isZero(gc)) g[keyOf(xs[i], 0)] = gc;
    }
    var rebuilt = mapMul(g, h);
    var keys = {};
    Object.keys(map).forEach(function (k) { keys[k] = true; });
    Object.keys(rebuilt).forEach(function (k) { keys[k] = true; });
    var ok = true;
    Object.keys(keys).forEach(function (k) {
      var p = k.split(",");
      if (!eq(mapGet(map, Number(p[0]), Number(p[1])), mapGet(rebuilt, Number(p[0]), Number(p[1])))) ok = false;
    });
    if (!ok) return null;
    return { g: g, h: h, zero: false };
  }

  function asXPoly(g) {
    var coeffs = [ZERO, ZERO, ZERO, ZERO];
    var keys = Object.keys(g);
    var i;
    for (i = 0; i < keys.length; i++) {
      var p = keys[i].split(",");
      var px = Number(p[0]);
      var py = Number(p[1]);
      if (py !== 0) throw new Error("Internal g depended on y.");
      if (px < 0 || px > MAX_X_POWER) {
        throw userError("This page keeps powers of x between 0 and " + MAX_X_POWER + ".");
      }
      coeffs[px] = g[keys[i]];
    }
    return coeffs;
  }

  function asYMap(h) {
    var out = { m1: ZERO, c0: ZERO, c1: ZERO, c2: ZERO };
    Object.keys(h).forEach(function (k) {
      var p = k.split(",");
      var py = Number(p[1]);
      if (py === -1) out.m1 = h[k];
      else if (py === 0) out.c0 = h[k];
      else if (py === 1) out.c1 = h[k];
      else if (py === 2) out.c2 = h[k];
      else throw userError("This page keeps powers of y at 0, 1, 2, or " + MINUS + "1.");
    });
    return out;
  }

  function classifyH(h) {
    if (!isZero(h.m1) && (!isZero(h.c0) || !isZero(h.c1) || !isZero(h.c2))) return null;
    if (!isZero(h.c0) && (!isZero(h.c1) || !isZero(h.c2))) return null;
    if (!isZero(h.m1)) return { kind: "recip", k: h.m1 };
    if (!isZero(h.c2) && !isZero(h.c1) && isZero(h.c0) && isZero(h.m1)) {
      var kLog = neg(h.c2);
      var a = div(h.c1, kLog);
      return { kind: "logistic", k: kLog, a: a, A: h.c1, B: h.c2 };
    }
    if (!isZero(h.c2)) return null;
    if (!isZero(h.c1) && isZero(h.c0) && isZero(h.m1)) return { kind: "linear", k: h.c1 };
    if (!isZero(h.c0) && isZero(h.c1) && isZero(h.m1) && isZero(h.c2)) return { kind: "const", k: h.c0 };
    if (isZero(h.m1) && isZero(h.c0) && isZero(h.c1) && isZero(h.c2)) return { kind: "zero" };
    return null;
  }

  function polyTrim(c) {
    var a = c.slice();
    while (a.length > 1 && isZero(a[a.length - 1])) a.pop();
    if (!a.length) return [ZERO];
    return a;
  }

  function polyDeg(c) {
    var a = polyTrim(c);
    if (a.length === 1 && isZero(a[0])) return -1;
    return a.length - 1;
  }

  function polyEval(c, x) {
    var y = ZERO;
    var xp = ONE;
    var i;
    for (i = 0; i < c.length; i++) {
      y = add(y, mul(c[i], xp));
      xp = mul(xp, x);
    }
    return y;
  }

  function antiderivative(p) {
    var a = polyTrim(p);
    if (polyDeg(a) < 0) return [ZERO];
    var f = [ZERO];
    var i;
    for (i = 0; i < a.length; i++) f.push(div(a[i], rat(BigInt(i + 1), 1n)));
    return polyTrim(f);
  }

  function fmtPower(i) {
    if (i === 0) return "";
    if (i === 1) return "x";
    return "x^" + i;
  }

  function fmtPoly(coeffs) {
    var c = polyTrim(coeffs);
    if (polyDeg(c) < 0) return "0";
    var terms = [];
    var i;
    for (i = c.length - 1; i >= 0; i--) {
      if (isZero(c[i])) continue;
      var first = terms.length === 0;
      var abs = absRat(c[i]);
      var negc = c[i].n < 0n;
      var pow = fmtPower(i);
      var mag;
      if (i === 0) mag = fmtRat(abs);
      else if (eq(abs, ONE)) mag = pow;
      else if (abs.d === 1n) mag = fmtRat(abs) + pow;
      else if (abs.n === 1n) mag = pow + "/" + abs.d.toString();
      else mag = abs.n.toString() + pow + "/" + abs.d.toString();
      if (first) terms.push((negc ? MINUS : "") + mag);
      else terms.push((negc ? MINUS + " " : "+ ") + mag);
    }
    return terms.join(" ");
  }

  function parenIfSum(text) {
    if (!text) return text;
    if (text.indexOf(" ") >= 0) return "(" + text + ")";
    return text;
  }

  function fmtYFactor(kind) {
    if (kind.kind === "const") return fmtRat(kind.k);
    if (kind.kind === "linear") {
      if (eq(kind.k, ONE)) return "y";
      if (eq(kind.k, NEG_ONE)) return MINUS + "y";
      return fmtRat(kind.k) + "y";
    }
    if (kind.kind === "recip") {
      if (eq(kind.k, ONE)) return "1/y";
      if (eq(kind.k, NEG_ONE)) return MINUS + "1/y";
      return fmtRat(kind.k) + "/y";
    }
    if (kind.kind === "logistic") {
      var ky;
      if (eq(kind.k, ONE)) ky = "y";
      else if (eq(kind.k, NEG_ONE)) ky = MINUS + "y";
      else ky = fmtRat(kind.k) + "y";
      var inside;
      if (kind.a.n < 0n) inside = MINUS + fmtAbsRat(kind.a) + " " + MINUS + " y";
      else inside = fmtRat(kind.a) + " " + MINUS + " y";
      return ky + "(" + inside + ")";
    }
    return "0";
  }

  function fmtExpInside(poly) {
    return fmtPoly(poly);
  }

  function fmtE(poly) {
    var inside = fmtExpInside(poly);
    if (inside === "0") return "1";
    if (inside === "x") return "e^x";
    if (inside === MINUS + "x") return "e^(" + MINUS + "x)";
    return "e^(" + inside + ")";
  }

  function polySubConst(p, value) {
    var out = polyTrim(p).slice();
    out[0] = sub(out[0] || ZERO, value);
    return polyTrim(out);
  }

  function joinPlus(parts) {
    var kept = [];
    var i;
    for (i = 0; i < parts.length; i++) {
      if (!parts[i] || parts[i] === "0") continue;
      kept.push(parts[i]);
    }
    if (!kept.length) return "0";
    var text = kept[0];
    for (i = 1; i < kept.length; i++) {
      if (kept[i].charAt(0) === MINUS) text += " " + kept[i];
      else text += " + " + kept[i];
    }
    return text;
  }

  function scalePoly(p, s) {
    return polyTrim(p.map(function (c) { return mul(c, s); }));
  }

  function fmtCTimes(expr) {
    if (expr === "1") return "C";
    return "C " + expr;
  }

  function evalF(map, x, y) {
    var total = 0;
    Object.keys(map).forEach(function (k) {
      var p = k.split(",");
      var px = Number(p[0]);
      var py = Number(p[1]);
      var term = ratToNumber(map[k]) * Math.pow(x, px) * Math.pow(y, py);
      total += term;
    });
    return total;
  }

  function push(steps, line) {
    steps.push(line);
  }

  function constantSolutions(kind, gPoly) {
    var list = [];
    if (kind.kind === "zero" || polyDeg(gPoly) < 0) {
      return { all: true, values: [] };
    }
    if (kind.kind === "linear" || kind.kind === "logistic") list.push(ZERO);
    if (kind.kind === "logistic") list.push(kind.a);
    return { all: false, values: list };
  }

  function mentionConstants(steps, kind, gPoly) {
    var info = constantSolutions(kind, gPoly);
    push(steps, "");
    push(steps, "Constant solutions");
    if (info.all) {
      push(steps, "The right hand side is 0, so every constant function y = C is a solution.");
      return info;
    }
    if (kind.kind === "recip") {
      push(steps, "h(y) = " + fmtYFactor(kind) + " is never 0, and it is undefined at y = 0. There is no constant solution.");
      return info;
    }
    if (kind.kind === "const") {
      if (polyDeg(gPoly) < 0) {
        push(steps, "The right hand side is 0, so every constant is a solution.");
      } else {
        push(steps, "h(y) is the nonzero constant " + fmtRat(kind.k) + ", so h(y) = 0 has no root. There is no constant solution from a vanishing y factor.");
      }
      return info;
    }
    if (!info.values.length) {
      push(steps, "h(y) = 0 has no root in this family.");
      return info;
    }
    var names = info.values.map(function (v) { return "y = " + fmtRat(v); });
    if (names.length === 1) {
      push(steps, "h(y) = 0 at " + names[0] + ". That constant function satisfies the original equation, even after a later division by h(y) would hide it.");
    } else {
      push(steps, "h(y) = 0 at " + names.join(" and ") + ". Each of those constant functions satisfies the original equation, even after a later division by h(y) would hide it.");
    }
    return info;
  }

  function integrateBothSidesNote(steps, left, right) {
    push(steps, "Integrate both sides.");
    push(steps, left + " = " + right + " + C.");
  }

  function solveConstH(parsed, gPoly, kind, map, steps) {
    var rhsPoly = scalePoly(gPoly, kind.k);
    push(steps, "The right hand side does not depend on y. This is an ordinary antiderivative.");
    push(steps, "y' = " + fmtPoly(rhsPoly) + ".");
    mentionConstants(steps, kind, gPoly);
    push(steps, "");
    push(steps, "Separate and integrate");
    push(steps, "dy = " + parenIfSum(fmtPoly(rhsPoly)) + " dx.");
    var anti = antiderivative(rhsPoly);
    integrateBothSidesNote(steps, "y", fmtPoly(anti));
    var general = "y = " + joinPlus([fmtPoly(anti), "C"]);
    push(steps, "");
    push(steps, "General solution");
    push(steps, general + ".");
    var particular = null;
    if (parsed.hasIC) {
      var gx0 = polyEval(anti, parsed.x0);
      var C = sub(parsed.y0, gx0);
      particular = "y = " + joinPlus([fmtPoly(anti), fmtRat(C)]);
      if (fmtPoly(anti) === "0") particular = "y = " + fmtRat(C);
      push(steps, "");
      push(steps, "Initial condition");
      push(steps, "y(" + fmtRat(parsed.x0) + ") = " + fmtRat(parsed.y0) + ".");
      push(steps, "C = " + fmtRat(parsed.y0) + " " + MINUS + " (" + fmtPoly(anti).replace(/^0$/, "0") + " at x\u2080) = " + fmtRat(C) + ".");
      push(steps, "");
      push(steps, "Particular solution");
      push(steps, particular + ".");
    } else {
      push(steps, "No initial condition was entered, so C stays arbitrary.");
    }
    return { general: general, particular: particular, anti: anti, kind: kind, gPoly: gPoly };
  }

  function gIntegral(gPoly, kindK) {
    return scalePoly(antiderivative(gPoly), kindK);
  }

  function solveLinearH(parsed, gPoly, kind, map, steps) {
    var G = gIntegral(gPoly, kind.k);
    push(steps, "Write the equation as y' = g(x) h(y) with g(x) = " + fmtPoly(gPoly) + " and h(y) = " + fmtYFactor(kind) + ".");
    var consts = mentionConstants(steps, kind, gPoly);
    push(steps, "");
    push(steps, "Separate variables");
    push(steps, "For y \u2260 0, divide by y.");
    var gText = fmtPoly(scalePoly(gPoly, kind.k));
    push(steps, "(1/y) dy = " + parenIfSum(gText) + " dx.");
    push(steps, "Integrate both sides.");
    push(steps, "ln|y| = " + fmtPoly(G) + " + C\u2081.");
    push(steps, "Exponentiate. The absolute value is absorbed into a nonzero constant, and y = 0 is the constant solution already listed.");
    var expText = fmtE(G);
    var general = "y = " + fmtCTimes(expText);
    push(steps, "");
    push(steps, "General solution");
    push(steps, general + ", together with the constant solution y = 0.");
    var particular = null;
    if (parsed.hasIC) {
      push(steps, "");
      push(steps, "Initial condition");
      push(steps, "y(" + fmtRat(parsed.x0) + ") = " + fmtRat(parsed.y0) + ".");
      if (isZero(parsed.y0)) {
        particular = "y = 0";
        push(steps, "The initial value is the constant solution, so the particular solution is y = 0.");
      } else {
        var G0 = polyEval(G, parsed.x0);
        var shifted = polySubConst(G, G0);
        if (isZero(G0)) {
          particular = "y = " + (eq(parsed.y0, ONE) ? "" : eq(parsed.y0, NEG_ONE) ? MINUS : fmtRat(parsed.y0) + " ") + fmtE(G);
          if (eq(parsed.y0, ONE)) particular = "y = " + fmtE(G);
          if (eq(parsed.y0, NEG_ONE)) particular = "y = " + MINUS + fmtE(G);
          push(steps, "At x\u2080 the exponent is 0, so C = " + fmtRat(parsed.y0) + ".");
        } else {
          var pref = eq(parsed.y0, ONE) ? "" : eq(parsed.y0, NEG_ONE) ? MINUS : fmtRat(parsed.y0) + " ";
          particular = "y = " + pref + fmtE(shifted);
          if (eq(parsed.y0, ONE)) particular = "y = " + fmtE(shifted);
          push(steps, "C = y\u2080 exp(" + MINUS + " G(x\u2080)). The equivalent shifted form uses G(x) " + MINUS + " G(x\u2080).");
        }
        push(steps, "");
        push(steps, "Particular solution");
        push(steps, particular + ".");
      }
    } else {
      push(steps, "No initial condition was entered, so C stays arbitrary.");
    }
    return { general: general, particular: particular, G: G, kind: kind, gPoly: gPoly, consts: consts };
  }

  function solveRecipH(parsed, gPoly, kind, map, steps) {
    var G = gIntegral(gPoly, kind.k);
    var twoG = scalePoly(G, TWO);
    push(steps, "Write the equation as y' = g(x) h(y) with g(x) = " + fmtPoly(gPoly) + " and h(y) = " + fmtYFactor(kind) + ".");
    mentionConstants(steps, kind, gPoly);
    push(steps, "");
    push(steps, "Separate variables");
    push(steps, "Multiply both sides by y. The formula is undefined at y = 0.");
    var gText = fmtPoly(scalePoly(gPoly, kind.k));
    push(steps, "y dy = " + parenIfSum(gText) + " dx.");
    push(steps, "Integrate both sides.");
    push(steps, "y^2/2 = " + fmtPoly(G) + " + C\u2081.");
    var implicit = "y^2 = " + joinPlus([fmtPoly(twoG), "C"]);
    push(steps, "Multiply by 2.");
    push(steps, implicit + ".");
    var general = implicit + ", or y = " + PLUSMINUS + SQRT + "(" + joinPlus([fmtPoly(twoG), "C"]) + ")";
    push(steps, "");
    push(steps, "General solution");
    push(steps, general + ".");
    var particular = null;
    if (parsed.hasIC) {
      if (isZero(parsed.y0)) {
        throw userError("The equation is undefined at y = 0, so y(x\u2080) cannot be 0.");
      }
      var twoG0 = polyEval(twoG, parsed.x0);
      var C = sub(mul(parsed.y0, parsed.y0), twoG0);
      var inside = joinPlus([fmtPoly(twoG), fmtRat(C)]);
      if (fmtPoly(twoG) === "0") inside = fmtRat(C);
      var sign = parsed.y0.n < 0n ? MINUS : "";
      particular = "y = " + sign + SQRT + "(" + inside + ")";
      push(steps, "");
      push(steps, "Initial condition");
      push(steps, "y(" + fmtRat(parsed.x0) + ") = " + fmtRat(parsed.y0) + ".");
      push(steps, "C = y\u2080^2 " + MINUS + " (" + fmtPoly(twoG) + " at x\u2080) = " + fmtRat(C) + ".");
      push(steps, "The sign matches y\u2080.");
      push(steps, "");
      push(steps, "Particular solution");
      push(steps, "y^2 = " + inside + ".");
      push(steps, particular + ".");
    } else {
      push(steps, "No initial condition was entered, so C stays arbitrary.");
    }
    return { general: general, particular: particular, twoG: twoG, kind: kind, gPoly: gPoly };
  }

  function solveLogistic(parsed, gPoly, kind, map, steps) {
    if (isZero(kind.a)) {
      throw userError("The logistic factor needs a nonzero equilibrium a.");
    }
    var G = gIntegral(gPoly, kind.k);
    var aG = scalePoly(G, kind.a);
    push(steps, "Write the equation as y' = g(x) h(y) with g(x) = " + fmtPoly(gPoly) + " and h(y) = " + fmtYFactor(kind) + ".");
    mentionConstants(steps, kind, gPoly);
    push(steps, "");
    push(steps, "Separate variables");
    push(steps, "For y not equal to 0 or " + fmtRat(kind.a) + ", divide by y(" + fmtRat(kind.a) + " " + MINUS + " y).");
    var gText = fmtPoly(scalePoly(gPoly, kind.k));
    push(steps, "dy / (y(" + fmtRat(kind.a) + " " + MINUS + " y)) = " + parenIfSum(gText) + " dx.");
    push(steps, "Partial fractions give 1/(y(" + fmtRat(kind.a) + " " + MINUS + " y)) = (1/" + fmtAbsRat(kind.a) + ") (1/y + 1/(" + fmtRat(kind.a) + " " + MINUS + " y))" + (kind.a.n < 0n ? ", with the sign of a kept in the coefficient" : "") + ".");
    push(steps, "Integrate both sides.");
    push(steps, "(1/" + fmtRat(kind.a) + ") ln|y/(" + fmtRat(kind.a) + " " + MINUS + " y)| = " + fmtPoly(G) + " + C\u2081.");
    push(steps, "Multiply by " + fmtRat(kind.a) + " and exponentiate.");
    push(steps, "y / (" + fmtRat(kind.a) + " " + MINUS + " y) = A " + fmtE(aG) + ".");
    var general = "y = " + fmtRat(kind.a) + " / (1 + C " + fmtE(scalePoly(aG, NEG_ONE)) + ")";
    push(steps, "Solve for y. An equivalent form uses C = 1/A.");
    push(steps, "");
    push(steps, "General solution");
    push(steps, general + ", together with y = 0 and y = " + fmtRat(kind.a) + ".");
    var particular = null;
    if (parsed.hasIC) {
      push(steps, "");
      push(steps, "Initial condition");
      push(steps, "y(" + fmtRat(parsed.x0) + ") = " + fmtRat(parsed.y0) + ".");
      if (isZero(parsed.y0)) {
        particular = "y = 0";
        push(steps, "The initial value is an equilibrium, so the particular solution is y = 0.");
      } else if (eq(parsed.y0, kind.a)) {
        particular = "y = " + fmtRat(kind.a);
        push(steps, "The initial value is an equilibrium, so the particular solution is y = " + fmtRat(kind.a) + ".");
      } else {
        var ratio = div(sub(kind.a, parsed.y0), parsed.y0);
        var aG0 = polyEval(aG, parsed.x0);
        var shifted = polySubConst(scalePoly(aG, NEG_ONE), neg(aG0));
        var cText;
        if (isZero(aG0) && eq(ratio, ONE)) cText = "1";
        else if (isZero(aG0)) cText = fmtRat(ratio);
        else if (eq(ratio, ONE)) cText = fmtE([aG0]);
        else cText = fmtRat(ratio) + " " + fmtE([aG0]);
        if (isZero(aG0)) {
          if (eq(ratio, ONE)) particular = "y = " + fmtRat(kind.a) + " / (1 + " + fmtE(scalePoly(aG, NEG_ONE)) + ")";
          else particular = "y = " + fmtRat(kind.a) + " / (1 + " + fmtRat(ratio) + " " + fmtE(scalePoly(aG, NEG_ONE)) + ")";
        } else {
          particular = "y = " + fmtRat(kind.a) + " / (1 + " + (eq(ratio, ONE) ? "" : fmtRat(ratio) + " ") + fmtE(shifted) + ")";
        }
        push(steps, "C = (a " + MINUS + " y\u2080) / y\u2080 times exp(a G(x\u2080)) = " + cText + ".");
        push(steps, "");
        push(steps, "Particular solution");
        push(steps, particular + ".");
      }
    } else {
      push(steps, "No initial condition was entered, so C stays arbitrary.");
    }
    return { general: general, particular: particular, kind: kind, gPoly: gPoly };
  }

  function fmtMap(map) {
    var powers = mapPowers(map);
    var terms = [];
    var ix;
    var iy;
    for (iy = powers.ys.length - 1; iy >= 0; iy--) {
      for (ix = powers.xs.length - 1; ix >= 0; ix--) {
        var px = powers.xs[ix];
        var py = powers.ys[iy];
        var c = mapGet(map, px, py);
        if (isZero(c)) continue;
        var mag = absRat(c);
        var body = "";
        if (px === 0 && py === 0) body = fmtRat(mag);
        else {
          var bits = [];
          if (!eq(mag, ONE) || (px === 0 && py === 0)) bits.push(fmtRat(mag));
          if (px > 0) bits.push(fmtPower(px) || "x");
          if (py === 1) bits.push("y");
          else if (py === 2) bits.push("y^2");
          else if (py === -1) bits.push("y^(" + MINUS + "1)");
          else if (py !== 0) bits.push("y^" + py);
          if (eq(mag, ONE) && bits.length) body = bits.join("");
          else if (!eq(mag, ONE)) body = bits.join("");
          else body = fmtRat(mag);
        }
        var first = terms.length === 0;
        if (first) terms.push((c.n < 0n ? MINUS : "") + body);
        else terms.push((c.n < 0n ? MINUS + " " : "+ ") + body);
      }
    }
    return terms.length ? terms.join(" ") : "0";
  }

  function buildSolution(parsed, map) {
    var steps = [];
    push(steps, "Equation");
    push(steps, "y' = " + fmtMap(map) + ".");
    if (mapIsZero(map)) {
      push(steps, "The right hand side is 0.");
      mentionConstants(steps, { kind: "zero" }, [ZERO]);
      var general0 = "y = C";
      push(steps, "");
      push(steps, "General solution");
      push(steps, general0 + ".");
      var particular0 = null;
      if (parsed.hasIC) {
        particular0 = "y = " + fmtRat(parsed.y0);
        push(steps, "");
        push(steps, "Initial condition");
        push(steps, "y(" + fmtRat(parsed.x0) + ") = " + fmtRat(parsed.y0) + ".");
        push(steps, particular0 + ".");
      }
      return {
        general: general0,
        particular: particular0,
        steps: steps,
        map: map,
        kind: { kind: "zero" }
      };
    }
    assertSupportedPowers(map);
    var factors = rankOneFactors(map);
    if (!factors) {
      throw userError("This equation is not separable. The right hand side does not factor as g(x) h(y). A sum such as x + y is the usual example.");
    }
    var gPoly = asXPoly(factors.g);
    var hMap = asYMap(factors.h);
    var kind = classifyH(hMap);
    if (!kind) {
      throw userError("The right hand side is separable, but h(y) is outside the supported table. Use a constant, a multiple of y, a multiple of 1/y, or a logistic factor y(a " + MINUS + " y).");
    }
    push(steps, "The right hand side factors as g(x) h(y), so the equation is separable.");
    if (kind.kind === "const" || kind.kind === "linear" || kind.kind === "recip" || kind.kind === "logistic") {
      gPoly = scalePoly(gPoly, kind.k);
      if (kind.kind === "const") kind = { kind: "const", k: ONE };
      else if (kind.kind === "linear") kind = { kind: "linear", k: ONE };
      else if (kind.kind === "recip") kind = { kind: "recip", k: ONE };
      else kind = { kind: "logistic", k: ONE, a: kind.a, A: kind.a, B: NEG_ONE };
    }
    var solved;
    if (kind.kind === "const") solved = solveConstH(parsed, gPoly, kind, map, steps);
    else if (kind.kind === "linear") solved = solveLinearH(parsed, gPoly, kind, map, steps);
    else if (kind.kind === "recip") solved = solveRecipH(parsed, gPoly, kind, map, steps);
    else if (kind.kind === "logistic") solved = solveLogistic(parsed, gPoly, kind, map, steps);
    else throw userError("The equation could not be classified.");
    solved.steps = steps;
    solved.map = map;
    return solved;
  }

  function assertNoDash(solved) {
    var blob = [solved.answer, solved.general, solved.particular, solved.error]
      .concat(solved.steps || [])
      .join("\n");
    if (/[-\u2013\u2014]/.test(blob)) {
      throw new Error("Internal formatting left an ASCII hyphen or a dash in the visible math.");
    }
  }

  function solve(a, b, c) {
    try {
      var parsed = normalizeCall(a, b, c);
      if (!parsed.rhs) throw userError("Enter the right hand side of y' = f(x, y).");
      var map = parseExpression(parsed.rhs);
      var built = buildSolution(parsed, map);
      var answer = built.particular || built.general;
      var result = {
        ok: true,
        answer: answer,
        steps: built.steps,
        error: null,
        general: built.general,
        particular: built.particular,
        amount: answer,
        text: built.steps.join("\n"),
        kind: built.kind.kind,
        map: built.map,
        hasIC: parsed.hasIC,
        x0: parsed.x0,
        y0: parsed.y0
      };
      assertNoDash(result);
      return result;
    } catch (err) {
      var message = err && err.message ? err.message : "The equation could not be solved.";
      if (/[-\u2013\u2014]/.test(message.replace(/\u2212/g, ""))) {
        message = message.replace(/-/g, MINUS).replace(/\u2013/g, MINUS).replace(/\u2014/g, MINUS);
      }
      return fail(message);
    }
  }

  function showError(message) {
    var error = document.getElementById("sep-error");
    var result = document.getElementById("sep-result");
    if (error) {
      error.textContent = message;
      error.classList.add("visible");
    }
    if (result) result.classList.remove("visible");
  }

  function render(solved) {
    var error = document.getElementById("sep-error");
    var result = document.getElementById("sep-result");
    var amount = document.getElementById("sep-amount");
    var detail = document.getElementById("sep-detail");
    if (!solved.ok) {
      showError(solved.error || "The equation could not be solved.");
      return;
    }
    if (error) {
      error.textContent = "";
      error.classList.remove("visible");
    }
    if (amount) amount.textContent = solved.amount || solved.answer || "";
    if (detail) detail.textContent = solved.text || (solved.steps || []).join("\n");
    if (result) result.classList.add("visible");
  }

  function field(id) {
    var node = document.getElementById(id);
    return node ? node.value : "";
  }

  function setVal(id, value) {
    var node = document.getElementById(id);
    if (node) node.value = value;
  }

  function readForm() {
    return {
      rhs: field("sep-rhs"),
      x0: field("sep-x0"),
      y0: field("sep-y0")
    };
  }

  function compute() {
    render(solve(readForm()));
  }

  function clearForm() {
    setVal("sep-rhs", "x*y");
    setVal("sep-x0", "");
    setVal("sep-y0", "");
    var error = document.getElementById("sep-error");
    var result = document.getElementById("sep-result");
    if (error) {
      error.textContent = "";
      error.classList.remove("visible");
    }
    if (result) result.classList.remove("visible");
  }

  function boot() {
    var rhs = document.getElementById("sep-rhs");
    if (!rhs) return;
    if (!String(rhs.value || "").trim()) rhs.value = "x*y";
    var computeBtn = document.getElementById("sep-compute");
    var clearBtn = document.getElementById("sep-clear");
    if (computeBtn) computeBtn.addEventListener("click", compute);
    if (clearBtn) clearBtn.addEventListener("click", clearForm);
    rhs.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        compute();
      }
    });
  }

  return {
    solve: solve,
    parseEntry: parseEntry,
    fmtRat: fmtRat,
    boot: boot,
    MINUS: MINUS,
    PLUSMINUS: PLUSMINUS,
    SQRT: SQRT,
    evalF: evalF
  };
});
