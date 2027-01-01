/* Integration by parts for a short list of indefinite integrals.
   Exact rational arithmetic. No libraries.
   Supported products: x^n e^(ax), x^n sin(ax), x^n cos(ax), x^n ln(x),
   e^(ax) sin(bx), and e^(ax) cos(bx), each with an optional constant factor. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.IntegrationByParts = api;
  if (typeof document !== "undefined") api.boot();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MINUS = "\u2212";
  var MAX_INPUT = 400;
  var DEFAULT_EXPR = "x*e^x";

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
    if (d === 0n) throw userError("Division by zero.");
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }

  var ZERO = rat(0n, 1n);
  var ONE = rat(1n, 1n);
  var NEG_ONE = rat(-1n, 1n);

  function addR(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
  function subR(a, b) { return rat(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mulR(a, b) { return rat(a.n * b.n, a.d * b.d); }
  function divR(a, b) {
    if (b.n === 0n) throw userError("Division by zero.");
    return rat(a.n * b.d, a.d * b.n);
  }
  function negR(a) { return rat(-a.n, a.d); }
  function absR(a) { return a.n < 0n ? negR(a) : a; }
  function isZero(a) { return a.n === 0n; }
  function eq(a, b) { return a.n === b.n && a.d === b.d; }
  function isOne(a) { return a.n === a.d; }
  function intR(n) { return rat(BigInt(n), 1n); }

  function fmtAbsRat(a) {
    var n = a.n < 0n ? -a.n : a.n;
    if (a.d === 1n) return n.toString();
    return n.toString() + "/" + a.d.toString();
  }
  function fmtRat(a) {
    if (a.n < 0n) return MINUS + fmtAbsRat(a);
    return fmtAbsRat(a);
  }

  function hasDash(text) {
    return /[\u002D\u2013\u2014]/.test(String(text));
  }

  function assertClean(text, label) {
    if (hasDash(text)) {
      throw new Error("Internal formatting produced a dash in " + label + ".");
    }
    return text;
  }

  function fmtXPow(n) {
    if (n <= 0) return "";
    if (n === 1) return "x";
    return "x^" + n;
  }

  function fmtAx(a) {
    if (eq(a, ONE)) return "x";
    if (eq(a, NEG_ONE)) return MINUS + "x";
    if (a.d === 1n) return fmtRat(a) + "x";
    return "(" + fmtRat(a) + ")x";
  }

  function fmtExp(a) {
    var inside = fmtAx(a);
    if (inside === "x") return "e^x";
    return "e^(" + inside + ")";
  }

  function fmtTrig(name, a) {
    return name + "(" + fmtAx(a) + ")";
  }

  function fmtLn() {
    return "ln(x)";
  }

  function joinFactors(parts) {
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      if (parts[i]) out.push(parts[i]);
    }
    return out.join(" ");
  }

  function fmtCoefBody(coef, body) {
    if (isZero(coef)) return "0";
    var neg = coef.n < 0n;
    var abs = absR(coef);
    var text;
    if (!body) text = fmtAbsRat(abs);
    else if (isOne(abs)) text = body;
    else if (abs.d === 1n) text = fmtAbsRat(abs) + " " + body;
    else text = "(" + fmtAbsRat(abs) + ") " + body;
    return (neg ? MINUS : "") + text;
  }

  function fmtTerm(term) {
    var body = joinFactors([
      fmtXPow(term.p || 0),
      term.exp ? fmtExp(term.exp) : "",
      term.trig ? fmtTrig(term.trig, term.trigA) : "",
      term.ln ? fmtLn() : ""
    ]);
    return fmtCoefBody(term.c, body);
  }

  function termKey(term) {
    return [
      term.p || 0,
      term.exp ? term.exp.n + "/" + term.exp.d : "",
      term.trig || "",
      term.trigA ? term.trigA.n + "/" + term.trigA.d : "",
      term.ln ? "1" : "0"
    ].join("|");
  }

  function collectTerms(terms) {
    var map = {};
    var order = [];
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      if (!term || isZero(term.c)) continue;
      var key = termKey(term);
      if (!map[key]) {
        map[key] = {
          c: term.c,
          p: term.p || 0,
          exp: term.exp || null,
          trig: term.trig || null,
          trigA: term.trigA || null,
          ln: !!term.ln
        };
        order.push(key);
      } else {
        map[key].c = addR(map[key].c, term.c);
      }
    }
    var out = [];
    for (var j = 0; j < order.length; j++) {
      if (!isZero(map[order[j]].c)) out.push(map[order[j]]);
    }
    out.sort(function (a, b) {
      if ((b.p || 0) !== (a.p || 0)) return (b.p || 0) - (a.p || 0);
      if ((a.trig || "") !== (b.trig || "")) return (a.trig || "") < (b.trig || "") ? -1 : 1;
      if ((a.ln ? 1 : 0) !== (b.ln ? 1 : 0)) return a.ln ? -1 : 1;
      return 0;
    });
    return out;
  }

  function scaleTerms(terms, k) {
    return collectTerms(terms.map(function (term) {
      return {
        c: mulR(term.c, k),
        p: term.p,
        exp: term.exp,
        trig: term.trig,
        trigA: term.trigA,
        ln: term.ln
      };
    }));
  }

  function appendSigned(text, coef, body) {
    if (isZero(coef)) return text;
    var piece = fmtCoefBody(absR(coef), body);
    if (!text) return fmtCoefBody(coef, body);
    if (coef.n < 0n) return text + " " + MINUS + " " + piece;
    return text + " + " + piece;
  }

  function fmtSum(terms) {
    terms = collectTerms(terms);
    if (!terms.length) return "0";
    var text = "";
    for (var i = 0; i < terms.length; i++) {
      var piece = fmtTerm(terms[i]);
      if (i === 0) text = piece;
      else if (piece.charAt(0) === MINUS) text += " " + MINUS + " " + piece.slice(1);
      else text += " + " + piece;
    }
    return text;
  }

  function fmtPoly(coeffs) {
    var parts = [];
    for (var p = coeffs.length - 1; p >= 0; p--) {
      if (!coeffs[p] || isZero(coeffs[p])) continue;
      var abs = absR(coeffs[p]);
      var chunk;
      if (p === 0) chunk = fmtAbsRat(abs);
      else if (isOne(abs)) chunk = fmtXPow(p);
      else if (abs.d === 1n) chunk = fmtAbsRat(abs) + fmtXPow(p);
      else chunk = "(" + fmtAbsRat(abs) + ")" + fmtXPow(p);
      parts.push({ neg: coeffs[p].n < 0n, chunk: chunk });
    }
    if (!parts.length) return "0";
    var text = (parts[0].neg ? MINUS : "") + parts[0].chunk;
    for (var i = 1; i < parts.length; i++) {
      text += parts[i].neg ? " " + MINUS + " " + parts[i].chunk : " + " + parts[i].chunk;
    }
    return text;
  }

  function fmtExpAnswer(terms, a) {
    terms = collectTerms(terms);
    var maxP = 0;
    var coeffs = [];
    for (var i = 0; i < terms.length; i++) {
      var p = terms[i].p || 0;
      if (p > maxP) maxP = p;
      coeffs[p] = coeffs[p] ? addR(coeffs[p], terms[i].c) : terms[i].c;
    }
    for (var q = 0; q <= maxP; q++) if (!coeffs[q]) coeffs[q] = ZERO;
    var nonzero = 0;
    for (var r = 0; r <= maxP; r++) if (!isZero(coeffs[r])) nonzero += 1;
    if (nonzero <= 1 && maxP === 0) return fmtCoefBody(coeffs[0] || ZERO, fmtExp(a));
    if (nonzero === 1 && isOne(absR(coeffs[maxP])) && maxP > 0) {
      return fmtCoefBody(coeffs[maxP], joinFactors([fmtXPow(maxP), fmtExp(a)]));
    }
    var poly = fmtPoly(coeffs);
    if (poly.indexOf(" ") >= 0 || (poly.charAt(0) === MINUS)) {
      return fmtExp(a) + " (" + poly + ")";
    }
    return joinFactors([fmtExp(a), poly === "1" ? "" : poly]) || fmtExp(a);
  }

  function withConstant(answer, k) {
    if (isOne(k)) return answer;
    if (eq(k, NEG_ONE)) return MINUS + "(" + answer + ")";
    if (k.d === 1n && k.n > 0n) return fmtAbsRat(k) + " (" + answer + ")";
    if (k.d === 1n && k.n < 0n) return MINUS + fmtAbsRat(k) + " (" + answer + ")";
    return "(" + fmtRat(k) + ") (" + answer + ")";
  }

  function normalize(src) {
    return String(src)
      .replace(/\u00b2/g, "^2")
      .replace(/\u00b3/g, "^3")
      .replace(/\u2070/g, "^0")
      .replace(/\u00b9/g, "^1")
      .replace(/\u2074/g, "^4")
      .replace(/\u2075/g, "^5")
      .replace(/\u2076/g, "^6")
      .replace(/\u2077/g, "^7")
      .replace(/\u2078/g, "^8")
      .replace(/\u2079/g, "^9")
      .replace(/[\u2212\u2013\u2014]/g, "-")
      .replace(/[\u00d7\u22c5\u00b7]/g, "*")
      .replace(/[{]/g, "(")
      .replace(/[}]/g, ")")
      .replace(/\*\*/g, "^")
      .replace(/∫/g, " ")
      .replace(/\bint\b/gi, " ");
  }

  function stripDx(src) {
    return src.replace(/\s*d\s*x\s*$/i, "");
  }

  var NAME_LIST = ["exp", "sin", "cos", "log", "ln", "e", "x"];

  function matchName(src, i) {
    var rest = src.slice(i).toLowerCase();
    for (var n = 0; n < NAME_LIST.length; n++) {
      var name = NAME_LIST[n];
      if (rest.indexOf(name) === 0) return { name: name, next: i + name.length };
    }
    var start = i;
    i += 1;
    while (i < src.length && /[A-Za-z]/.test(src.charAt(i))) i += 1;
    return { name: src.slice(start, i).toLowerCase(), next: i };
  }

  function tokenize(raw) {
    var src = stripDx(normalize(raw));
    if (src.length > MAX_INPUT) throw userError("That input is too long for this page.");
    var tokens = [];
    var i = 0;
    while (i < src.length) {
      var ch = src.charAt(i);
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }
      if ("+-*/^()".indexOf(ch) >= 0) {
        tokens.push({ k: "op", v: ch });
        i += 1;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        var start = i;
        i += 1;
        while (i < src.length && /[0-9.]/.test(src.charAt(i))) i += 1;
        var text = src.slice(start, i);
        if (text.indexOf(".") !== text.lastIndexOf(".")) throw userError("Could not read the number " + text + ".");
        if (text.charAt(0) === ".") text = "0" + text;
        if (text.charAt(text.length - 1) === ".") text = text.slice(0, -1);
        var dot = text.indexOf(".");
        if (dot < 0) tokens.push({ k: "n", v: rat(BigInt(text), 1n) });
        else {
          var digits = text.replace(".", "");
          var den = 10n ** BigInt(text.length - dot - 1);
          tokens.push({ k: "n", v: rat(BigInt(digits), den) });
        }
        continue;
      }
      if (/[A-Za-z]/.test(ch)) {
        var matched = matchName(src, i);
        tokens.push({ k: "id", v: matched.name });
        i = matched.next;
        continue;
      }
      throw userError("This page cannot read the character \"" + ch + "\".");
    }
    return tokens;
  }

  function parse(input) {
    var tokens = tokenize(input);
    if (!tokens.length) throw userError("Enter an integrand such as x*e^x or ln(x).");
    var i = 0;
    function peek() { return tokens[i]; }
    function next() { return tokens[i++]; }
    function expect(op) {
      var tok = next();
      if (!tok || tok.k !== "op" || tok.v !== op) {
        throw userError(op === ")" ? "Missing a closing parenthesis." : "Missing a \"" + op + "\".");
      }
    }
    function parseExpr() {
      var node = parseTerm();
      while (peek() && peek().k === "op" && (peek().v === "+" || peek().v === "-")) {
        var op = next().v;
        node = { t: "bin", op: op, l: node, r: parseTerm() };
      }
      return node;
    }
    function parseTerm() {
      var node = parseUnary();
      while (peek()) {
        var p = peek();
        if (p.k === "op" && (p.v === "*" || p.v === "/")) {
          var op = next().v;
          node = { t: "bin", op: op, l: node, r: parseUnary() };
          continue;
        }
        if (p.k === "n" || p.k === "id" || (p.k === "op" && p.v === "(")) {
          node = { t: "bin", op: "*", l: node, r: parseUnary() };
          continue;
        }
        break;
      }
      return node;
    }
    function parseUnary() {
      if (peek() && peek().k === "op" && peek().v === "+") {
        next();
        return parseUnary();
      }
      if (peek() && peek().k === "op" && peek().v === "-") {
        next();
        return { t: "bin", op: "*", l: { t: "num", v: NEG_ONE }, r: parseUnary() };
      }
      return parsePow();
    }
    function parsePow() {
      var base = parsePrimary();
      if (peek() && peek().k === "op" && peek().v === "^") {
        next();
        return { t: "bin", op: "^", l: base, r: parseUnary() };
      }
      return base;
    }
    function parseExpArg() {
      if (peek() && peek().k === "op" && peek().v === "(") {
        next();
        var inside = parseExpr();
        expect(")");
        return inside;
      }
      var sign = 1n;
      if (peek() && peek().k === "op" && peek().v === "-") {
        next();
        sign = -1n;
      }
      var coef = ONE;
      if (peek() && peek().k === "n") coef = mulR(next().v, rat(sign, 1n));
      else coef = rat(sign, 1n);
      if (peek() && peek().k === "id" && peek().v === "x") {
        next();
        return { t: "bin", op: "*", l: { t: "num", v: coef }, r: { t: "var", name: "x" } };
      }
      if (sign === 1n && eq(coef, ONE) && !(peek() && peek().k === "id" && peek().v === "x")) {
        throw userError("Write the exponential as e^(ax) or exp(ax). e^2x means e^(2x).");
      }
      throw userError("e raised to a bare constant is not used here. Write e^(ax), with a linear exponent.");
    }
    function parseLooseArg() {
      var sign = ONE;
      if (peek() && peek().k === "op" && peek().v === "-") {
        next();
        sign = NEG_ONE;
      }
      var coef = null;
      if (peek() && peek().k === "n") coef = next().v;
      var variable = null;
      if (peek() && peek().k === "id" && peek().v === "x") {
        variable = { t: "var", name: "x" };
        next();
        if (peek() && peek().k === "op" && peek().v === "^") {
          next();
          if (!peek() || peek().k !== "n" || peek().v.d !== 1n) {
            throw userError("Put parentheses around that power.");
          }
          var exp = Number(next().v.n);
          variable = { t: "bin", op: "^", l: variable, r: { t: "num", v: intR(exp) } };
        }
      }
      if (!coef && !variable) throw userError("Put parentheses around the function argument.");
      var node = variable || { t: "num", v: coef };
      if (coef && variable) node = { t: "bin", op: "*", l: { t: "num", v: coef }, r: variable };
      if (!eq(sign, ONE)) node = { t: "bin", op: "*", l: { t: "num", v: sign }, r: node };
      return node;
    }
    function parsePrimary() {
      var p = peek();
      if (!p) throw userError("The expression ended early.");
      if (p.k === "op" && p.v === "(") {
        next();
        var inner = parseExpr();
        expect(")");
        return inner;
      }
      if (p.k === "n") {
        next();
        return { t: "num", v: p.v };
      }
      if (p.k === "id") {
        next();
        var name = p.v;
        if (name === "e") {
          if (!(peek() && peek().k === "op" && peek().v === "^")) {
            throw userError("Write the exponential as e^(ax) or exp(ax).");
          }
          next();
          return { t: "call", name: "exp", arg: parseExpArg() };
        }
        if (name === "exp" || name === "sin" || name === "cos" || name === "ln" || name === "log") {
          var arg;
          if (peek() && peek().k === "op" && peek().v === "(") {
            next();
            arg = parseExpr();
            expect(")");
          } else arg = parseLooseArg();
          return { t: "call", name: name === "log" ? "ln" : name, arg: arg };
        }
        if (name === "x") return { t: "var", name: "x" };
        if (name === "t" || name === "y" || name === "s") {
          throw userError("The integration variable on this page is x. Replace " + name + " with x.");
        }
        throw userError("This page does not know the name " + name + ". Supported pieces are powers of x, e^(ax), sin, cos, and ln.");
      }
      throw userError("Could not read the expression near \"" + (p.v || "") + "\".");
    }
    var tree = parseExpr();
    if (i < tokens.length) throw userError("Could not read the rest of the expression.");
    return tree;
  }

  function asConstant(node) {
    if (node.t === "num") return node.v;
    if (node.t === "var" || node.t === "call") return null;
    if (node.op === "+" || node.op === "-") {
      var L = asConstant(node.l);
      var R = asConstant(node.r);
      if (L == null || R == null) return null;
      return node.op === "+" ? addR(L, R) : subR(L, R);
    }
    if (node.op === "*") {
      var a = asConstant(node.l);
      var b = asConstant(node.r);
      if (a == null || b == null) return null;
      return mulR(a, b);
    }
    if (node.op === "/") {
      var n = asConstant(node.l);
      var d = asConstant(node.r);
      if (n == null || d == null) return null;
      if (isZero(d)) throw userError("Division by zero.");
      return divR(n, d);
    }
    if (node.op === "^") {
      var base = asConstant(node.l);
      var exp = asConstant(node.r);
      if (base == null || exp == null || exp.d !== 1n) return null;
      var e = Number(exp.n);
      if (!Number.isSafeInteger(e) || Math.abs(e) > 12) return null;
      if (e === 0) return isZero(base) ? null : ONE;
      var acc = ONE;
      var times = e < 0 ? -e : e;
      for (var i = 0; i < times; i++) acc = mulR(acc, base);
      return e < 0 ? divR(ONE, acc) : acc;
    }
    return null;
  }

  function asLinearX(node) {
    var c = asConstant(node);
    if (c != null) return { a: ZERO, b: c };
    if (node.t === "var") {
      if (node.name !== "x") throw userError("The integration variable on this page is x.");
      return { a: ONE, b: ZERO };
    }
    if (node.t === "call") return null;
    if (node.op === "+" || node.op === "-") {
      var left = asLinearX(node.l);
      var right = asLinearX(node.r);
      if (!left || !right) return null;
      return {
        a: node.op === "+" ? addR(left.a, right.a) : subR(left.a, right.a),
        b: node.op === "+" ? addR(left.b, right.b) : subR(left.b, right.b)
      };
    }
    if (node.op === "*") {
      var lc = asConstant(node.l);
      var rc = asConstant(node.r);
      if (lc != null) {
        var rf = asLinearX(node.r);
        if (!rf) return null;
        return { a: mulR(lc, rf.a), b: mulR(lc, rf.b) };
      }
      if (rc != null) {
        var lf = asLinearX(node.l);
        if (!lf) return null;
        return { a: mulR(rc, lf.a), b: mulR(rc, lf.b) };
      }
      return null;
    }
    if (node.op === "/") {
      var den = asConstant(node.r);
      if (den == null) return null;
      if (isZero(den)) throw userError("Division by zero.");
      var num = asLinearX(node.l);
      if (!num) return null;
      return { a: divR(num.a, den), b: divR(num.b, den) };
    }
    if (node.op === "^") {
      var exp = asConstant(node.r);
      if (!exp || exp.d !== 1n) return null;
      var n = Number(exp.n);
      if (n === 1) return asLinearX(node.l);
      if (n === 0) {
        var baseC = asConstant(node.l);
        if (baseC == null || isZero(baseC)) return null;
        return { a: ZERO, b: ONE };
      }
      return null;
    }
    return null;
  }

  function emptyProd() {
    return { k: ONE, pow: 0, exp: null, sin: null, cos: null, ln: false };
  }

  function addPow(prod, n) {
    if (!Number.isInteger(n)) throw userError("Powers of x must be integers on this page.");
    prod.pow += n;
  }

  function setExp(prod, a) {
    if (isZero(a)) {
      prod.k = mulR(prod.k, ONE);
      return;
    }
    prod.exp = prod.exp ? addR(prod.exp, a) : a;
  }

  function flatten(node, prod) {
    var constant = asConstant(node);
    if (constant != null && node.t !== "num") {
      prod.k = mulR(prod.k, constant);
      return;
    }
    if (node.t === "num") {
      prod.k = mulR(prod.k, node.v);
      return;
    }
    if (node.t === "var") {
      if (node.name !== "x") throw userError("The integration variable on this page is x.");
      addPow(prod, 1);
      return;
    }
    if (node.t === "call") {
      if (node.name === "ln") {
        var lnArg = asLinearX(node.arg);
        if (!lnArg || !isZero(lnArg.b) || !eq(lnArg.a, ONE)) {
          throw userError("The argument of ln must be x, as in ln(x) or x^n ln(x).");
        }
        if (prod.ln) throw userError("Only one logarithm factor is supported.");
        prod.ln = true;
        return;
      }
      var lin = asLinearX(node.arg);
      if (!lin || !isZero(lin.b) || isZero(lin.a)) {
        throw userError("Function arguments must be a nonzero multiple of x, such as 3x or (2/5)x.");
      }
      if (node.name === "exp") {
        setExp(prod, lin.a);
        return;
      }
      if (node.name === "sin") {
        if (prod.sin) {
          throw userError("A product of two sine factors is not on the supported list.");
        }
        prod.sin = lin.a;
        return;
      }
      if (node.name === "cos") {
        if (prod.cos) {
          throw userError("A product of two cosine factors is not on the supported list.");
        }
        prod.cos = lin.a;
        return;
      }
      throw userError("This page does not support the function " + node.name + ".");
    }
    if (node.op === "*") {
      flatten(node.l, prod);
      flatten(node.r, prod);
      return;
    }
    if (node.op === "/") {
      var denC = asConstant(node.r);
      if (denC != null) {
        if (isZero(denC)) throw userError("Division by zero.");
        flatten(node.l, prod);
        prod.k = divR(prod.k, denC);
        return;
      }
      var denLin = asLinearX(node.r);
      if (denLin && isZero(denLin.b) && eq(denLin.a, ONE)) {
        throw userError("Division by x is outside the supported list on this page.");
      }
      throw userError("Only division by a rational constant is supported. Rewrite other quotients before you enter them.");
    }
    if (node.op === "^") {
      var expC = asConstant(node.r);
      if (expC == null || expC.d !== 1n) throw userError("Exponents must be integers on this page.");
      var expN = Number(expC.n);
      if (!Number.isSafeInteger(expN) || Math.abs(expN) > 12) {
        throw userError("That exponent is too large for this page.");
      }
      if (node.l.t === "var" && node.l.name === "x") {
        addPow(prod, expN);
        return;
      }
      if (node.l.t === "call" && node.l.name === "exp") {
        var eLin = asLinearX(node.l.arg);
        if (!eLin || !isZero(eLin.b)) throw userError("Function arguments must be a nonzero multiple of x, such as 3x.");
        setExp(prod, mulR(eLin.a, intR(expN)));
        return;
      }
      var baseC = asConstant(node.l);
      if (baseC != null) {
        if (expN < 0 && isZero(baseC)) throw userError("Division by zero.");
        var powered = asConstant(node);
        if (powered == null) throw userError("Could not read that constant power.");
        prod.k = mulR(prod.k, powered);
        return;
      }
      throw userError("This page supports powers of x and constant powers, not that base.");
    }
    if (node.op === "+" || node.op === "-") {
      throw userError("This page integrates one product at a time. Sums such as x + e^x are outside the supported list.");
    }
    throw userError("Could not classify that integrand.");
  }

  function describeIntegrand(prod) {
    var bits = [];
    if (!eq(prod.k, ONE) && !eq(prod.k, NEG_ONE)) bits.push(fmtRat(prod.k));
    if (eq(prod.k, NEG_ONE)) bits.push(MINUS + "1");
    if (prod.pow) bits.push(fmtXPow(prod.pow));
    if (prod.exp) bits.push(fmtExp(prod.exp));
    if (prod.sin) bits.push(fmtTrig("sin", prod.sin));
    if (prod.cos) bits.push(fmtTrig("cos", prod.cos));
    if (prod.ln) bits.push(fmtLn());
    if (!bits.length) bits.push("1");
    var text = bits.join(" ");
    if (eq(prod.k, NEG_ONE) && bits.length > 1) text = MINUS + bits.slice(1).join(" ");
    return text;
  }

  function requirePowRange(n, lo, hi, what) {
    if (n < 0) {
      throw userError("Powers of x must be nonnegative on this page. The case n = " + MINUS + "1 is excluded.");
    }
    if (n < lo || n > hi) {
      throw userError("Use an integer power of x from " + lo + " through " + hi + " with " + what + ".");
    }
  }

  function classify(prod) {
    if (isZero(prod.k)) throw userError("The integrand is the zero function. Its antiderivative is a constant.");
    if (prod.sin && prod.cos) {
      throw userError("A product of sine and cosine is not on the supported list.");
    }
    if (prod.ln && (prod.exp || prod.sin || prod.cos)) {
      throw userError("A logarithm together with an exponential or a trigonometric factor is not on the supported list.");
    }
    if (prod.exp && (prod.sin || prod.cos) && prod.pow) {
      throw userError("A power of x together with e^(ax) times sine or cosine is not on the supported list.");
    }
    if (prod.ln) {
      requirePowRange(prod.pow, 0, 3, "a logarithm");
      return { kind: "ln", n: prod.pow, k: prod.k };
    }
    if (prod.exp && prod.sin) {
      if (prod.pow) throw userError("A power of x together with e^(ax) times sine or cosine is not on the supported list.");
      return { kind: "expsin", a: prod.exp, b: prod.sin, k: prod.k };
    }
    if (prod.exp && prod.cos) {
      if (prod.pow) throw userError("A power of x together with e^(ax) times sine or cosine is not on the supported list.");
      return { kind: "expcos", a: prod.exp, b: prod.cos, k: prod.k };
    }
    if (prod.exp) {
      requirePowRange(prod.pow, 0, 4, "an exponential");
      if (isZero(prod.exp)) throw userError("The coefficient a in e^(ax) must be a nonzero rational number.");
      return { kind: "exp", n: prod.pow, a: prod.exp, k: prod.k };
    }
    if (prod.sin) {
      requirePowRange(prod.pow, 0, 3, "a sine");
      return { kind: "sin", n: prod.pow, a: prod.sin, k: prod.k };
    }
    if (prod.cos) {
      requirePowRange(prod.pow, 0, 3, "a cosine");
      return { kind: "cos", n: prod.pow, a: prod.cos, k: prod.k };
    }
    throw userError("Supported products are x^n e^(ax), x^n sin(ax), x^n cos(ax), x^n ln(x), e^(ax) sin(bx), and e^(ax) cos(bx), with an optional constant factor.");
  }

  function fmtUxn(n) {
    return n === 0 ? "1" : fmtXPow(n);
  }
  function fmtPowFactor(n, body) {
    if (!n) return body;
    return joinFactors([fmtXPow(n), body]);
  }
  function fmtDuXn(n) {
    if (n === 0) return "0";
    if (n === 1) return "dx";
    if (n === 2) return "2x dx";
    return String(n) + " " + fmtXPow(n - 1) + " dx";
  }

  function termsXnExp(n, a) {
    var terms = [];
    var falling = 1;
    for (var k = 0; k <= n; k++) {
      var sign = k % 2 === 0 ? ONE : NEG_ONE;
      var denomPow = ONE;
      for (var t = 0; t < k + 1; t++) denomPow = mulR(denomPow, a);
      var coef = mulR(sign, divR(intR(falling), denomPow));
      terms.push({ c: coef, p: n - k, exp: a });
      falling *= n - k;
    }
    return collectTerms(terms);
  }

  function vExp(a) {
    return fmtCoefBody(divR(ONE, a), fmtExp(a));
  }

  function integrateExp(spec, steps) {
    var n = spec.n;
    var a = spec.a;
    var u = fmtUxn(n);
    var dv = fmtExp(a) + " dx";
    var du = fmtDuXn(n);
    var v = vExp(a);
    if (n === 0) {
      steps.push("The integrand is " + fmtExp(a) + ", with power 0 on x.");
      steps.push("Choose u = 1 and dv = " + dv + ".");
      steps.push("Then du = 0 and v = " + v + ".");
      steps.push("Integration by parts says ∫ u dv = uv " + MINUS + " ∫ v du.");
      steps.push("The remaining integral vanishes because du = 0, so the antiderivative is " + v + ".");
    } else {
      steps.push("The integrand is " + joinFactors([fmtXPow(n), fmtExp(a)]) + ".");
      steps.push("LIATE ranks algebraic factors before exponential factors, so choose u = " + u + " and dv = " + dv + ".");
      steps.push("Differentiate u and integrate dv: du = " + du + " and v = " + v + ".");
      steps.push("Integration by parts says ∫ u dv = uv " + MINUS + " ∫ v du.");
      var uv = fmtCoefBody(divR(ONE, a), joinFactors([fmtXPow(n), fmtExp(a)]));
      var remainCoef = divR(intR(n), a);
      steps.push("Substitute: " + appendSigned(uv, negR(remainCoef), "∫ " + fmtPowFactor(n - 1, fmtExp(a)) + " dx") + ".");
      var remainN = n - 1;
      while (remainN >= 0) {
        if (remainN === 0) {
          steps.push("The remaining integral is ∫ " + fmtExp(a) + " dx = " + vExp(a) + ".");
          break;
        }
        steps.push("The remaining integral still has a power of x, so apply integration by parts again.");
        steps.push("For ∫ " + joinFactors([fmtXPow(remainN), fmtExp(a)]) + " dx, choose u = " + fmtXPow(remainN) + " and dv = " + fmtExp(a) + " dx.");
        steps.push("Then du = " + fmtDuXn(remainN) + " and v = " + vExp(a) + ".");
        remainN -= 1;
      }
    }
    var terms = termsXnExp(n, a);
    var simplified = fmtExpAnswer(terms, a);
    steps.push("Simplify the collected terms: " + simplified + ".");
    return { terms: terms, answerCore: simplified, u: u, dv: dv, du: du, v: v };
  }

  function integSinCosBase(kind, a) {
    if (kind === "sin") return [{ c: negR(divR(ONE, a)), p: 0, trig: "cos", trigA: a }];
    return [{ c: divR(ONE, a), p: 0, trig: "sin", trigA: a }];
  }

  function vForTrig(kind, a) {
    if (kind === "sin") return fmtCoefBody(negR(divR(ONE, a)), fmtTrig("cos", a));
    return fmtCoefBody(divR(ONE, a), fmtTrig("sin", a));
  }

  function termsXnTrig(n, a, kind) {
    if (n === 0) return collectTerms(integSinCosBase(kind, a));
    var vTerms = kind === "sin"
      ? [{ c: negR(divR(ONE, a)), p: n, trig: "cos", trigA: a }]
      : [{ c: divR(ONE, a), p: n, trig: "sin", trigA: a }];
    var other = kind === "sin" ? "cos" : "sin";
    var rest = scaleTerms(termsXnTrig(n - 1, a, other), kind === "sin" ? divR(intR(n), a) : negR(divR(intR(n), a)));
    return collectTerms(vTerms.concat(rest));
  }

  function integrateTrig(spec, steps) {
    var n = spec.n;
    var a = spec.a;
    var kind = spec.kind;
    var trigName = kind;
    var u = fmtUxn(n);
    var dv = fmtTrig(trigName, a) + " dx";
    var du = fmtDuXn(n);
    var v = vForTrig(kind, a);
    steps.push("The integrand is " + joinFactors([n ? fmtXPow(n) : "", fmtTrig(trigName, a)]) + ".");
    if (n === 0) {
      steps.push("Choose u = 1 and dv = " + dv + ".");
      steps.push("Then du = 0 and v = " + v + ".");
      steps.push("Integration by parts says ∫ u dv = uv " + MINUS + " ∫ v du.");
      steps.push("The remaining integral vanishes because du = 0, so the antiderivative is " + v + ".");
    } else {
      steps.push("LIATE ranks algebraic factors before trigonometric factors, so choose u = " + u + " and dv = " + dv + ".");
      steps.push("Differentiate u and integrate dv: du = " + du + " and v = " + v + ".");
      steps.push("Integration by parts says ∫ u dv = uv " + MINUS + " ∫ v du.");
      var uv = fmtCoefBody(kind === "sin" ? negR(divR(ONE, a)) : divR(ONE, a), joinFactors([fmtXPow(n), fmtTrig(kind === "sin" ? "cos" : "sin", a)]));
      var other = kind === "sin" ? "cos" : "sin";
      var remainCoef = kind === "sin" ? divR(intR(n), a) : negR(divR(intR(n), a));
      steps.push("Substitute: " + appendSigned(uv, remainCoef, "∫ " + fmtPowFactor(n - 1, fmtTrig(other, a)) + " dx") + ".");
      var remainN = n - 1;
      var remainKind = other;
      while (remainN >= 0) {
        if (remainN === 0) {
          steps.push("The remaining integral is ∫ " + fmtTrig(remainKind, a) + " dx = " + vForTrig(remainKind, a) + ".");
          break;
        }
        steps.push("The remaining integral still has a power of x, so apply integration by parts again.");
        steps.push("For ∫ " + joinFactors([fmtXPow(remainN), fmtTrig(remainKind, a)]) + " dx, choose u = " + fmtXPow(remainN) + " and dv = " + fmtTrig(remainKind, a) + " dx.");
        steps.push("Then du = " + fmtDuXn(remainN) + " and v = " + vForTrig(remainKind, a) + ".");
        remainN -= 1;
        remainKind = remainKind === "sin" ? "cos" : "sin";
      }
    }
    var terms = termsXnTrig(n, a, kind);
    var simplified = fmtSum(terms);
    steps.push("Simplify the collected terms: " + simplified + ".");
    return { terms: terms, answerCore: simplified, u: u, dv: dv, du: du, v: v };
  }

  function integrateLn(spec, steps) {
    var n = spec.n;
    var u = fmtLn();
    var dv = (n === 0 ? "1" : fmtXPow(n)) + " dx";
    if (n === 0) dv = "dx";
    var du = "dx/x";
    var vCoef = divR(ONE, intR(n + 1));
    var v = fmtCoefBody(vCoef, fmtXPow(n + 1));
    steps.push("The integrand is " + joinFactors([n ? fmtXPow(n) : "", fmtLn()]) + ".");
    steps.push("LIATE ranks logarithmic factors first, so choose u = ln(x) and dv = " + dv + ".");
    steps.push("Differentiate u and integrate dv: du = dx/x and v = " + v + ".");
    steps.push("Integration by parts says ∫ u dv = uv " + MINUS + " ∫ v du.");
    steps.push("Substitute: " + fmtCoefBody(vCoef, joinFactors([fmtXPow(n + 1), fmtLn()])) + " " + MINUS + " ∫ " + fmtCoefBody(vCoef, fmtXPow(n + 1)) + " (1/x) dx.");
    steps.push("The product " + fmtXPow(n + 1) + " (1/x) simplifies to " + (n === 0 ? "1" : fmtXPow(n)) + ".");
    var rest = fmtCoefBody(vCoef, "∫ " + (n === 0 ? "1" : fmtXPow(n)) + " dx");
    steps.push("The remaining integral is " + rest + " = " + fmtCoefBody(divR(vCoef, intR(n + 1)), fmtXPow(n + 1)) + ".");
    var terms = collectTerms([
      { c: vCoef, p: n + 1, ln: true },
      { c: negR(divR(ONE, intR((n + 1) * (n + 1)))), p: n + 1 }
    ]);
    var simplified = fmtSum(terms);
    steps.push("Simplify: " + simplified + ".");
    return { terms: terms, answerCore: simplified, u: u, dv: dv, du: du, v: v };
  }

  function cyclicDenom(a, b) {
    return addR(mulR(a, a), mulR(b, b));
  }

  function integrateCyclic(spec, steps) {
    var a = spec.a;
    var b = spec.b;
    var sine = spec.kind === "expsin";
    var u = sine ? fmtTrig("sin", b) : fmtTrig("cos", b);
    var dv = fmtExp(a) + " dx";
    var du = sine ? fmtCoefBody(b, fmtTrig("cos", b)) + " dx" : fmtCoefBody(negR(b), fmtTrig("sin", b)) + " dx";
    var v = vExp(a);
    var IName = "I";
    var JName = sine ? "J" : "I";
    steps.push("The integrand is " + joinFactors([fmtExp(a), sine ? fmtTrig("sin", b) : fmtTrig("cos", b)]) + ".");
    steps.push("LIATE ranks trigonometric factors before exponential factors, so choose u = " + u + " and dv = " + dv + ".");
    steps.push("Differentiate u and integrate dv: du = " + du + " and v = " + v + ".");
    steps.push("Integration by parts says ∫ u dv = uv " + MINUS + " ∫ v du.");
    if (sine) {
      steps.push("Write I for the original integral. Then I = " + fmtCoefBody(divR(ONE, a), joinFactors([fmtExp(a), fmtTrig("sin", b)])) + " " + MINUS + " " + fmtCoefBody(divR(b, a), "J") + ", where J = ∫ " + joinFactors([fmtExp(a), fmtTrig("cos", b)]) + " dx.");
      steps.push("Apply integration by parts a second time to the cosine integral J.");
      steps.push("For J, choose u = " + fmtTrig("cos", b) + " and dv = " + fmtExp(a) + " dx. Then du = " + fmtCoefBody(negR(b), fmtTrig("sin", b)) + " dx and v = " + vExp(a) + ".");
      steps.push("So J = " + fmtCoefBody(divR(ONE, a), joinFactors([fmtExp(a), fmtTrig("cos", b)])) + " + " + fmtCoefBody(divR(b, a), "I") + ".");
      steps.push("Substitute J back into the equation for I. The original integral reappears, so solve the equation algebraically.");
    } else {
      steps.push("Write I for the original integral. Then I = " + fmtCoefBody(divR(ONE, a), joinFactors([fmtExp(a), fmtTrig("cos", b)])) + " + " + fmtCoefBody(divR(b, a), "J") + ", where J = ∫ " + joinFactors([fmtExp(a), fmtTrig("sin", b)]) + " dx.");
      steps.push("Apply integration by parts a second time to the sine integral J.");
      steps.push("For J, choose u = " + fmtTrig("sin", b) + " and dv = " + fmtExp(a) + " dx. Then du = " + fmtCoefBody(b, fmtTrig("cos", b)) + " dx and v = " + vExp(a) + ".");
      steps.push("So J = " + fmtCoefBody(divR(ONE, a), joinFactors([fmtExp(a), fmtTrig("sin", b)])) + " " + MINUS + " " + fmtCoefBody(divR(b, a), "I") + ".");
      steps.push("Substitute J back into the equation for I. The original integral reappears, so solve the equation algebraically.");
    }
    var den = cyclicDenom(a, b);
    var terms;
    if (sine) {
      terms = collectTerms([
        { c: divR(a, den), p: 0, exp: a, trig: "sin", trigA: b },
        { c: negR(divR(b, den)), p: 0, exp: a, trig: "cos", trigA: b }
      ]);
    } else {
      terms = collectTerms([
        { c: divR(a, den), p: 0, exp: a, trig: "cos", trigA: b },
        { c: divR(b, den), p: 0, exp: a, trig: "sin", trigA: b }
      ]);
    }
    var simplified = fmtCyclicAnswer(terms, a, b, sine);
    steps.push("Collect like terms and isolate I. The solved antiderivative is " + simplified + ".");
    return { terms: terms, answerCore: simplified, u: u, dv: dv, du: du, v: v };
  }

  function fmtCyclicAnswer(terms, a, b, sine) {
    var den = cyclicDenom(a, b);
    if (eq(a, ONE) && eq(b, ONE)) {
      if (sine) return fmtExp(a) + " (sin(x) " + MINUS + " cos(x))/2";
      return fmtExp(a) + " (sin(x) + cos(x))/2";
    }
    if (eq(a, ONE) && eq(b, NEG_ONE)) {
      if (sine) return fmtExp(a) + " (sin(" + MINUS + "x) + cos(" + MINUS + "x))/2";
      return fmtExp(a) + " (cos(" + MINUS + "x) " + MINUS + " sin(" + MINUS + "x))/2";
    }
    var inner;
    if (sine) {
      inner = fmtPolyLike(a, fmtTrig("sin", b), negR(b), fmtTrig("cos", b));
    } else {
      inner = fmtPolyLike(a, fmtTrig("cos", b), b, fmtTrig("sin", b));
    }
    var body = fmtExp(a) + " (" + inner + ")";
    if (isOne(den)) return body;
    if (den.d === 1n && den.n > 0n) return body + "/" + den.n.toString();
    return "(" + body + ")/(" + fmtRat(den) + ")";
  }

  function fmtPolyLike(c1, b1, c2, b2) {
    var left = fmtCoefBody(c1, b1);
    var rightAbs = fmtCoefBody(absR(c2), b2);
    if (c2.n < 0n) return left + " " + MINUS + " " + rightAbs;
    return left + " + " + rightAbs;
  }

  function finishAnswer(core, k) {
    var scaled = withConstant(core, k);
    return scaled + " + C";
  }

  function integrate(expr) {
    try {
      var tree = parse(expr);
      var prod = emptyProd();
      flatten(tree, prod);
      var spec = classify(prod);
      var steps = [];
      if (!isOne(spec.k)) {
        steps.push("Pull the constant factor " + fmtRat(spec.k) + " outside the integral.");
      }
      steps.push("Apply integration by parts to ∫ " + describeIntegrand({
        k: ONE,
        pow: spec.n || 0,
        exp: spec.kind === "exp" || spec.kind === "expsin" || spec.kind === "expcos" ? spec.a : null,
        sin: spec.kind === "sin" ? spec.a : (spec.kind === "expsin" ? spec.b : null),
        cos: spec.kind === "cos" ? spec.a : (spec.kind === "expcos" ? spec.b : null),
        ln: spec.kind === "ln"
      }) + " dx.");
      var solved;
      if (spec.kind === "exp") solved = integrateExp(spec, steps);
      else if (spec.kind === "sin" || spec.kind === "cos") solved = integrateTrig(spec, steps);
      else if (spec.kind === "ln") solved = integrateLn(spec, steps);
      else solved = integrateCyclic(spec, steps);
      var core = solved.answerCore;
      if (!isOne(spec.k)) {
        core = fmtSum(scaleTerms(solved.terms, spec.k));
        if (spec.kind === "exp") core = fmtExpAnswer(scaleTerms(solved.terms, spec.k), spec.a);
        if (spec.kind === "expsin" || spec.kind === "expcos") {
          core = fmtSum(scaleTerms(solved.terms, spec.k));
        }
        steps.push("Multiply the simplified antiderivative by " + fmtRat(spec.k) + ": " + core + ".");
      }
      var answer = core + " + C";
      steps.push("Add the constant of integration: " + answer + ".");
      var result = {
        ok: true,
        answer: assertClean(answer, "answer"),
        steps: steps.map(function (line, idx) { return assertClean(line, "step " + idx); }),
        error: "",
        u: assertClean(solved.u, "u"),
        dv: assertClean(solved.dv, "dv"),
        du: assertClean(solved.du, "du"),
        v: assertClean(solved.v, "v")
      };
      return result;
    } catch (err) {
      var message = err && err.user ? err.message : "This page stopped because an internal check failed. No answer is shown.";
      if (hasDash(message)) message = "This page stopped because an internal check failed. No answer is shown.";
      return {
        ok: false,
        answer: "",
        steps: [],
        error: message,
        u: "",
        dv: "",
        du: "",
        v: ""
      };
    }
  }

  function boot() {
    if (typeof document === "undefined") return;
    var form = document.getElementById("ibp-form");
    var computeBtn = document.getElementById("ibp-compute");
    var inputEl = document.getElementById("ibp-expr");
    var clearBtn = document.getElementById("ibp-clear");
    var errorEl = document.getElementById("ibp-error");
    var resultEl = document.getElementById("ibp-result");
    var amountEl = document.getElementById("ibp-amount");
    var detailEl = document.getElementById("ibp-detail");
    if (!inputEl) return;
    if (!form && !computeBtn) return;
    if (!String(inputEl.value || "").trim()) inputEl.value = DEFAULT_EXPR;

    function setText(el, value) {
      if (el) el.textContent = value;
    }
    function addClass(el, name) {
      if (el && el.classList) el.classList.add(name);
    }
    function removeClass(el, name) {
      if (el && el.classList) el.classList.remove(name);
    }
    function clearError() {
      setText(errorEl, "");
      removeClass(errorEl, "visible");
    }
    function showError(msg) {
      removeClass(resultEl, "visible");
      setText(amountEl, "");
      setText(detailEl, "");
      setText(errorEl, msg);
      addClass(errorEl, "visible");
    }
    function run() {
      clearError();
      var result = integrate(inputEl.value);
      if (!result.ok) {
        showError(result.error);
        return;
      }
      setText(amountEl, result.answer);
      setText(detailEl, result.steps.join("\n"));
      addClass(resultEl, "visible");
    }
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        run();
      });
    }
    if (computeBtn) {
      computeBtn.addEventListener("click", function (event) {
        if (event && event.preventDefault) event.preventDefault();
        run();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        inputEl.value = "";
        clearError();
        removeClass(resultEl, "visible");
        setText(amountEl, "");
        setText(detailEl, "");
        if (inputEl.focus) inputEl.focus();
      });
    }
    if (String(inputEl.value).trim()) run();
  }

  return {
    integrate: integrate,
    boot: boot,
    MINUS: MINUS,
    DEFAULT_EXPR: DEFAULT_EXPR
  };
});
