/* Checks for the integration by parts calculator. */
"use strict";

var IBP = require("../js/integration-by-parts.js");
var fs = require("fs");
var path = require("path");
var failed = 0;
var passed = 0;

function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + msg);
  } else {
    passed += 1;
    console.log("ok " + msg);
  }
}

function dashFree(text) {
  text = String(text);
  return text.indexOf("-") === -1 && text.indexOf("\u2013") === -1 && text.indexOf("\u2014") === -1;
}

function checkClean(result, label) {
  var blob = [result.answer, result.u, result.dv, result.du, result.v].concat(result.steps || []).join("\n");
  assert(dashFree(blob), label + " has no ASCII hyphen, en dash, or em dash");
}

function integ(expr) {
  var r = IBP.integrate(expr);
  assert(r.ok, expr + " ok " + (r.ok ? "" : r.error));
  if (r.ok) checkClean(r, expr);
  return r;
}

function reject(expr) {
  var r = IBP.integrate(expr);
  assert(!r.ok && r.error, expr + " rejected: " + (r.error || "no error"));
  if (r.error) assert(dashFree(r.error), expr + " error has no dash: " + r.error);
  return r;
}

var M = IBP.MINUS;

assert(typeof IBP.integrate === "function", "integrate is exported");
assert(typeof IBP.boot === "function", "boot is exported");
assert(M === "\u2212", "MINUS is unicode minus");

var xe = integ("x*e^x");
assert(xe.answer.indexOf("e^x") >= 0, "x e^x answer mentions e^x: " + xe.answer);
assert(xe.answer.indexOf("x " + M + " 1") >= 0 || xe.answer.indexOf("x" + M + "1") >= 0 || xe.answer.indexOf("(x " + M + " 1)") >= 0, "x e^x has (x minus 1): " + xe.answer);
assert(xe.answer.indexOf("+ C") >= 0, "x e^x answer ends with + C");
assert(xe.u === "x", "x e^x chooses u = x, got " + xe.u);
assert(xe.steps.join("\n").indexOf("LIATE") >= 0, "x e^x mentions LIATE");
assert(xe.steps.join("\n").indexOf("uv " + M + " ∫ v du") >= 0, "x e^x writes uv minus integral v du");

var xe2 = integ("x e^x");
assert(xe2.ok && xe2.answer === xe.answer, "juxtaposition x e^x matches x*e^x");

var xe3 = integ("e^x*x");
assert(xe3.ok && xe3.answer === xe.answer, "factor order e^x*x matches");

var xeBare = integ("xe^x");
assert(xeBare.ok, "xe^x parses");

var ln = integ("ln(x)");
assert(ln.answer === "x ln(x) " + M + " x + C" || ln.answer.indexOf("x ln(x)") >= 0 && ln.answer.indexOf(M + " x") >= 0, "ln(x) answer: " + ln.answer);
assert(ln.u === "ln(x)", "ln(x) chooses u = ln(x)");
assert(ln.steps.join("\n").indexOf("LIATE") >= 0, "ln(x) mentions LIATE");
assert(ln.steps.join("\n").indexOf("+ C") >= 0, "ln steps include + C");

var lnBare = integ("ln x");
assert(lnBare.ok && lnBare.answer === ln.answer, "ln x matches ln(x)");

var logx = integ("log(x)");
assert(logx.ok && logx.answer === ln.answer, "log(x) treated as ln(x)");

var cyclic = integ("e^x*sin(x)");
assert(cyclic.answer.indexOf("sin(x)") >= 0 && cyclic.answer.indexOf("cos(x)") >= 0, "cyclic answer has sin and cos: " + cyclic.answer);
assert(cyclic.answer.indexOf("/2") >= 0 || cyclic.answer.indexOf("(1/2)") >= 0, "cyclic answer has a factor 1/2: " + cyclic.answer);
assert(cyclic.steps.join("\n").indexOf("second") >= 0, "cyclic steps mention a second application");
assert(cyclic.steps.join("\n").toLowerCase().indexOf("algebra") >= 0, "cyclic steps solve algebraically");
assert(cyclic.u.indexOf("sin") >= 0, "cyclic chooses sine as u: " + cyclic.u);

var cyclic2 = integ("e^x sin(x)");
assert(cyclic2.ok && cyclic2.answer === cyclic.answer, "juxtaposition e^x sin(x)");

var xsin = integ("x*sin(x)");
assert(xsin.answer.indexOf("cos(x)") >= 0 && xsin.answer.indexOf("sin(x)") >= 0, "x sin(x) answer: " + xsin.answer);
assert(xsin.u === "x", "x sin(x) chooses u = x");
assert(xsin.steps.join("\n").indexOf("LIATE") >= 0, "x sin(x) mentions LIATE");

var xsin2 = integ("x sin(x)");
assert(xsin2.ok, "x sin(x) juxtaposition");

var xcos = integ("x*cos(x)");
assert(xcos.ok && xcos.answer.indexOf("sin(x)") >= 0, "x cos(x): " + xcos.answer);

var x2e = integ("x^2*e^x");
assert(x2e.answer === "e^x (x^2 " + M + " 2x + 2) + C", "x^2 e^x closed form: " + x2e.answer);
assert(x2e.steps.length >= 6, "x^2 e^x shows repeated parts");

var x3e = integ("x^3*e^(2x)");
assert(x3e.ok && x3e.answer.indexOf("e^(2x)") >= 0, "x^3 e^(2x): " + x3e.answer);
assert(x3e.answer.indexOf("x^3") >= 0 && x3e.answer.indexOf("(1/2)") >= 0, "x^3 e^(2x) leading coefficient 1/2: " + x3e.answer);

var x4e = integ("x^4*e^x");
assert(x4e.ok, "x^4 e^x is supported");
assert(x4e.answer === "e^x (x^4 " + M + " 4x^3 + 12x^2 " + M + " 24x + 24) + C", "x^4 e^x closed form: " + x4e.answer);

var exp0 = integ("e^x");
assert(exp0.ok && exp0.answer.indexOf("e^x") >= 0, "n = 0 exponential: " + exp0.answer);

var expA = integ("e^(2x)");
assert(expA.ok && (expA.answer.indexOf("/2") >= 0 || expA.answer.indexOf("(1/2)") >= 0), "e^(2x): " + expA.answer);

var expNeg = integ("e^(-x)");
assert(expNeg.ok && expNeg.answer.indexOf(M) >= 0, "e^(-x) uses unicode minus: " + expNeg.answer);

var expUni = integ("e^(" + M + "x)");
assert(expUni.ok, "unicode minus in input is accepted");

var sin0 = integ("sin(x)");
assert(sin0.ok && sin0.answer.indexOf("cos(x)") >= 0, "sin(x): " + sin0.answer);

var cos0 = integ("cos(3x)");
assert(cos0.ok && cos0.answer.indexOf("sin(3x)") >= 0, "cos(3x): " + cos0.answer);

var x2sin = integ("x^2*sin(x)");
assert(x2sin.ok, "x^2 sin(x): " + x2sin.answer);

var x3cos = integ("x^3*cos(2x)");
assert(x3cos.ok, "x^3 cos(2x): " + x3cos.answer);

var xln = integ("x*ln(x)");
assert(xln.ok && xln.answer.indexOf("ln(x)") >= 0, "x ln(x): " + xln.answer);
assert(xln.u === "ln(x)", "x ln(x) chooses logarithm as u");

var x2ln = integ("x^2*ln(x)");
assert(x2ln.ok, "x^2 ln(x): " + x2ln.answer);

var x3ln = integ("x^3*ln(x)");
assert(x3ln.ok, "x^3 ln(x): " + x3ln.answer);

var scaled = integ("3*x*e^x");
assert(scaled.ok && scaled.answer.indexOf("3") >= 0, "constant factor 3: " + scaled.answer);

var scaledHalf = integ("(1/2)*ln(x)");
assert(scaledHalf.ok, "half ln(x): " + scaledHalf.answer);

var neg = integ("-x*e^x");
assert(neg.ok, "leading minus: " + neg.answer);

var fracA = integ("x*e^((1/2)x)");
assert(fracA.ok, "rational a = 1/2: " + (fracA.ok ? fracA.answer : fracA.error));

var exp2x = integ("e^2x");
assert(exp2x.ok, "e^2x means e^(2x)");

var cycNeg = integ("e^(-2x)*sin(3x)");
assert(cycNeg.ok, "e^(-2x) sin(3x): " + (cycNeg.ok ? cycNeg.answer : cycNeg.error));

var cycCos = integ("e^(2x)*cos(3x)");
assert(cycCos.ok && cycCos.answer.indexOf("cos(3x)") >= 0, "e^(2x) cos(3x): " + cycCos.answer);

var dxTail = integ("x*e^x dx");
assert(dxTail.ok, "trailing dx is ignored");

var super2 = integ("x\u00b2 e^x");
assert(super2.ok, "unicode superscript 2");

reject("");
var tanReject = reject("x*tan(x)");
assert(tanReject.error.indexOf("tan") >= 0, "tan is named as unknown: " + tanReject.error);
reject("x^5*e^x");
reject("x^4*sin(x)");
reject("x^4*ln(x)");
reject("x^(-1)*ln(x)");
reject("ln(x)/x");
reject("x + e^x");
reject("sin(x)+cos(x)");
reject("sin(x^2)");
reject("ln(2x)");
reject("e^x*ln(x)");
reject("x*e^x*sin(x)");
reject("sin(x)*cos(x)");
reject("1/x");
reject("x");
reject("5");
reject("e^0");
reject("sin(0*x)");
reject("t*e^t");
reject("x*e^x + 1");

var unsupported = IBP.integrate("cosh(x)");
assert(!unsupported.ok, "cosh is rejected");

["x*e^x", "ln(x)", "e^x*sin(x)", "x*sin(x)", "x^2*e^x", "x*ln(x)", "e^(2x)*cos(3x)"].forEach(function (expr) {
  var r = IBP.integrate(expr);
  assert(r.ok && r.u && r.dv && r.du && r.v, expr + " returns u, dv, du, v");
  assert(r.steps.length >= 4, expr + " has several steps");
  assert(r.answer.indexOf("+ C") >= 0, expr + " answer includes + C");
});

var sampleXe = IBP.integrate("x*e^x");
var sampleLn = IBP.integrate("ln(x)");
var sampleCyc = IBP.integrate("e^x*sin(x)");
console.log("SAMPLE x*e^x -> " + sampleXe.answer);
console.log("SAMPLE ln(x) -> " + sampleLn.answer);
console.log("SAMPLE e^x*sin(x) -> " + sampleCyc.answer);

var html = fs.readFileSync(path.join(__dirname, "../calculators/integration-by-parts.html"), "utf8");
assert(html.indexOf("<h1>") === html.lastIndexOf("<h1>"), "one H1");
assert(html.indexOf("https://highermathguide.com/calculators/integration-by-parts.html") >= 0, "canonical host");
assert(html.indexOf("cloudflareinsights.com/beacon.min.js") >= 0, "beacon");
assert(html.indexOf("Joshua") < 0, "no personal name");
assert(html.indexOf("Last reviewed: 31 December 2026") >= 0, "review date");
assert(html.indexOf("integration by parts calculator with steps") >= 0 || html.indexOf("Integration by parts calculator with steps") >= 0 || html.indexOf("Integration by Parts Calculator with Steps") >= 0, "target phrase");
assert(html.indexOf("FAQPage") >= 0 && html.indexOf("BreadcrumbList") >= 0 && html.indexOf("WebApplication") >= 0, "json-ld types");
assert(html.indexOf("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js") < 0, "adsense must stay off until approval");
assert(html.indexOf('id="ibp-form"') >= 0 && html.indexOf('id="ibp-expr"') >= 0 && html.indexOf('value="x*e^x"') >= 0, "form ids and default");
assert(html.indexOf('id="ibp-hint"') >= 0 && html.indexOf('id="ibp-compute"') >= 0 && html.indexOf('id="ibp-clear"') >= 0, "hint and buttons");
assert(html.indexOf('id="ibp-error"') >= 0 && html.indexOf('id="ibp-result"') >= 0 && html.indexOf('id="ibp-amount"') >= 0 && html.indexOf('id="ibp-detail"') >= 0, "result ids");
assert(html.indexOf("../js/main.js") >= 0 && html.indexOf("../js/integration-by-parts.js") >= 0, "page scripts");
assert(html.indexOf("integration-by-parts-intuition.html") >= 0 && html.indexOf("calculus-foundations.html") >= 0, "explainer and foundations links");
var faqs = [];
var faqRe = /<section class="faq-item"[^>]*>\s*<h2>([^<]*)<\/h2>\s*<p>([\s\S]*?)<\/p>/g;
var faqMatch;
while ((faqMatch = faqRe.exec(html))) faqs.push({ name: faqMatch[1], text: faqMatch[2].replace(/\s+/g, " ").trim() });
var ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
var graph = JSON.parse(ld[1]);
var faqPage = graph["@graph"].filter(function (node) { return node["@type"] === "FAQPage"; })[0];
assert(faqs.length === 6, "six visible FAQs");
assert(faqs.length === faqPage.mainEntity.length, "FAQ count " + faqs.length);
faqPage.mainEntity.forEach(function (q, i) {
  assert(faqs[i] && faqs[i].name === q.name, "FAQ name " + q.name);
  assert(faqs[i] && faqs[i].text === q.acceptedAnswer.text, "FAQ text matches schema: " + q.name);
});

if (failed) {
  console.error(failed + " failed, " + passed + " passed");
  process.exit(1);
}
console.log("all integration by parts checks passed (" + passed + ")");
