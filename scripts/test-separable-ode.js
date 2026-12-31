/* Hand checks for separable first order equations y' = g(x) h(y).
 *
 * 1. y' = 2y. Separate: dy/y = 2 dx. ln|y| = 2x + C1. y = C e^(2x).
 *    y(0) = 3 gives C = 3, so y = 3 e^(2x). Constant solution y = 0.
 * 2. y' = x y. ln|y| = x^2/2 + C1. y = C e^(x^2/2).
 * 3. y' = x/y. y dy = x dx. y^2/2 = x^2/2 + C1. y^2 = x^2 + C.
 * 4. x + y is not a product g(x) h(y).
 * 5. Typed forms y' = 2*y and dy/dx = x*y.
 */
"use strict";

var m = require("../js/separable-ode.js");
var fs = require("fs");
var path = require("path");
var failed = 0;

function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + msg);
  } else {
    console.log("ok " + msg);
  }
}

function visible(solved) {
  return [solved.answer, solved.general, solved.particular, solved.error]
    .concat(solved.steps || [])
    .join("\n");
}

function noDash(solved, label) {
  var text = visible(solved);
  assert(text.indexOf("-") === -1 && text.indexOf("\u2013") === -1 && text.indexOf("\u2014") === -1, label + " has no hyphen, en dash, or em dash: " + JSON.stringify(text.slice(0, 180)));
}

var exp = m.solve("2*y");
assert(exp.ok, "y' = 2y ok " + (exp.error || ""));
assert(exp.general && exp.general.indexOf("C") >= 0, "y' = 2y general has C: " + exp.general);
assert(exp.general.indexOf("e^(2x)") >= 0, "y' = 2y general is C e^(2x): " + exp.general);
assert(exp.steps.join("\n").indexOf("y = 0") >= 0, "y' = 2y mentions constant solution y = 0");
noDash(exp, "y' = 2y");

var expObj = m.solve({ rhs: "2*y" });
assert(expObj.ok && expObj.general === exp.general, "object form matches y' = 2y");

var expIc = m.solve({ rhs: "2*y", x0: "0", y0: "3" });
assert(expIc.ok, "y' = 2y, y(0) = 3 ok " + (expIc.error || ""));
assert(expIc.particular && /3/.test(expIc.particular) && expIc.particular.indexOf("e^(2x)") >= 0, "particular is 3 e^(2x): " + expIc.particular);
assert(expIc.answer === expIc.particular, "answer is the particular solution when an IVP is given");
noDash(expIc, "y' = 2y IVP");

var typed = m.solve("y'=2*y");
assert(typed.ok && typed.general.indexOf("e^(2x)") >= 0, "typed y'=2*y: " + (typed.general || typed.error));

var xy = m.solve("x*y");
assert(xy.ok, "y' = x y ok " + (xy.error || ""));
assert(xy.general.indexOf("e^(x^2/2)") >= 0, "y' = x y general C e^(x^2/2): " + xy.general);
noDash(xy, "y' = x y");

var dydx = m.solve("dy/dx = x*y");
assert(dydx.ok && dydx.general.indexOf("e^(x^2/2)") >= 0, "typed dy/dx = x*y: " + (dydx.general || dydx.error));

var xyIc = m.solve("x*y", "0", "4");
assert(xyIc.ok, "y' = x y, y(0) = 4 ok " + (xyIc.error || ""));
assert(xyIc.particular.indexOf("4") >= 0 && xyIc.particular.indexOf("e^(x^2/2)") >= 0, "particular 4 e^(x^2/2): " + xyIc.particular);
noDash(xyIc, "y' = x y IVP");

var over = m.solve("x/y");
assert(over.ok, "y' = x/y ok " + (over.error || ""));
assert(over.general.indexOf("y^2") >= 0 && over.general.indexOf("x^2") >= 0, "y' = x/y has y^2 = x^2 + C: " + over.general);
assert(over.general.indexOf(m.SQRT) >= 0 || over.particular == null, "y' = x/y also offers the square root form: " + over.general);
noDash(over, "y' = x/y");

var overAlt = m.solve("x*y^(-1)");
assert(overAlt.ok && overAlt.general.indexOf("y^2") >= 0, "y' = x y^(-1): " + (overAlt.general || overAlt.error));

var overIc = m.solve({ rhs: "x/y", x0: "0", y0: "2" });
assert(overIc.ok, "y' = x/y, y(0) = 2 ok " + (overIc.error || ""));
assert(overIc.particular.indexOf(m.SQRT) >= 0, "IVP for x/y uses a square root: " + overIc.particular);
assert(overIc.steps.join("\n").indexOf("4") >= 0 || overIc.particular.indexOf("4") >= 0, "C = 4 for y(0) = 2: " + overIc.particular + " " + overIc.steps.join(" "));
noDash(overIc, "y' = x/y IVP");

var bad = m.solve("x+y");
assert(!bad.ok, "x+y is rejected");
assert(bad.error && /not separable/i.test(bad.error), "x+y error is clear: " + bad.error);
noDash(bad, "x+y error");

var recip = m.solve("2/y");
assert(recip.ok, "y' = 2/y ok " + (recip.error || ""));
assert(recip.general.indexOf("y^2") >= 0, "y' = 2/y integrates to y^2: " + recip.general);
noDash(recip, "y' = 2/y");

var logistic = m.solve("y*(2-y)");
assert(logistic.ok, "logistic ok " + (logistic.error || ""));
assert(logistic.steps.join("\n").indexOf("y = 0") >= 0, "logistic mentions y = 0");
assert(logistic.steps.join("\n").indexOf("y = 2") >= 0, "logistic mentions y = 2");
assert(logistic.general.indexOf("2") >= 0, "logistic general has carrying capacity 2: " + logistic.general);
noDash(logistic, "logistic");

var logisticIc = m.solve({ rhs: "y*(2-y)", x0: "0", y0: "1" });
assert(logisticIc.ok, "logistic IVP ok " + (logisticIc.error || ""));
assert(logisticIc.particular && logisticIc.particular.indexOf("2") >= 0, "logistic particular: " + logisticIc.particular);
noDash(logisticIc, "logistic IVP");

var cubic = m.solve("3*x^2*y");
assert(cubic.ok, "y' = 3 x^2 y ok " + (cubic.error || ""));
assert(cubic.general.indexOf("e^(x^3)") >= 0, "integral of 3x^2 is x^3: " + cubic.general);
noDash(cubic, "y' = 3 x^2 y");

var decay = m.solve("-2*y");
assert(decay.ok, "y' = -2y ok " + (decay.error || ""));
assert(decay.general.indexOf("e^(" + m.MINUS + "2x)") >= 0, "decay uses unicode minus: " + decay.general);
noDash(decay, "y' = -2y");

var implicit = m.solve("2y");
assert(implicit.ok && implicit.general.indexOf("e^(2x)") >= 0, "implicit multiply 2y: " + (implicit.general || implicit.error));

var halfIc = m.solve({ rhs: "2*y", x0: "0" });
assert(!halfIc.ok && halfIc.error && /both/i.test(halfIc.error), "half initial condition is rejected: " + halfIc.error);

var zeroSol = m.solve({ rhs: "2*y", x0: "0", y0: "0" });
assert(zeroSol.ok && zeroSol.particular === "y = 0", "IVP on the constant solution: " + (zeroSol.particular || zeroSol.error));
noDash(zeroSol, "constant IVP");

var undef = m.solve({ rhs: "x/y", x0: "1", y0: "0" });
assert(!undef.ok, "y' = x/y rejects y = 0");

var pure = m.solve("3*x");
assert(pure.ok, "y' = 3x ok " + (pure.error || ""));
assert(pure.general.indexOf("x^2") >= 0, "y' = 3x integrates to a quadratic: " + pure.general);
noDash(pure, "y' = 3x");

var scaledLog = m.solve("2*y*(3-y)");
assert(scaledLog.ok, "y' = 2y(3-y) ok " + (scaledLog.error || ""));
assert(scaledLog.general.indexOf("3") >= 0, "scaled logistic keeps a = 3: " + scaledLog.general);
assert(scaledLog.steps.join("\n").indexOf("y = 3") >= 0, "scaled logistic mentions y = 3");
noDash(scaledLog, "scaled logistic");

var square = m.solve("y^2");
assert(!square.ok, "y' = y^2 is outside the supported table");
assert(square.error && square.error.length > 10, "y^2 error: " + square.error);

var typedIc = m.solve("y'=2*y, y(0)=3");
assert(typedIc.ok && typedIc.particular && typedIc.particular.indexOf("3") >= 0 && typedIc.particular.indexOf("e^(2x)") >= 0, "typed IVP: " + (typedIc.particular || typedIc.error));
noDash(typedIc, "typed IVP");

var html = fs.readFileSync(path.join(__dirname, "../calculators/separable-ode.html"), "utf8");
assert(html.indexOf("<h1>") === html.lastIndexOf("<h1>"), "one H1");
assert(html.indexOf("https://highermathguide.com/calculators/separable-ode.html") >= 0, "canonical host");
assert(html.indexOf("cloudflareinsights.com/beacon.min.js") >= 0, "beacon");
assert(html.indexOf("Joshua") < 0, "no personal name");
assert(html.indexOf("Last reviewed: 31 December 2026") >= 0, "review date");
assert(html.indexOf("separable differential equation calculator with steps") >= 0 || html.indexOf("Separable differential equation calculator with steps") >= 0 || html.indexOf("Separable Differential Equation Calculator with Steps") >= 0, "target phrase");
assert(html.indexOf("FAQPage") >= 0 && html.indexOf("BreadcrumbList") >= 0 && html.indexOf("WebApplication") >= 0, "json-ld types");
assert(html.indexOf("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js") < 0, "adsense must stay off until approval");
assert(html.indexOf('id="sep-rhs"') >= 0 && html.indexOf('value="x*y"') >= 0, "rhs default");
assert(html.indexOf('id="sep-x0"') >= 0 && html.indexOf('id="sep-y0"') >= 0, "initial condition ids");
assert(html.indexOf('id="sep-compute"') >= 0 && html.indexOf('id="sep-clear"') >= 0, "compute and clear");
assert(html.indexOf('id="sep-error"') >= 0 && html.indexOf('id="sep-result"') >= 0 && html.indexOf('id="sep-amount"') >= 0 && html.indexOf('id="sep-detail"') >= 0, "result ids");
assert(html.indexOf("../js/main.js") >= 0 && html.indexOf("../js/separable-ode.js") >= 0, "page scripts");
assert(html.indexOf("separable-differential-equations.html") >= 0 && html.indexOf("first-order-linear-ode.html") >= 0 && html.indexOf("second-order-ode.html") >= 0 && html.indexOf("differential-equations.html") >= 0, "related ODE links");
var faqs = [];
var faqRe = /<section class="faq-item"[^>]*>\s*<h2>([^<]*)<\/h2>\s*<p>([\s\S]*?)<\/p>/g;
var faqMatch;
while ((faqMatch = faqRe.exec(html))) faqs.push({ name: faqMatch[1], text: faqMatch[2].replace(/\s+/g, " ").trim() });
var ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
var graph = JSON.parse(ld[1]);
var faqPage = graph["@graph"].filter(function (node) { return node["@type"] === "FAQPage"; })[0];
assert(faqs.length >= 5 && faqs.length <= 6, "five or six visible FAQs");
assert(faqs.length === faqPage.mainEntity.length, "FAQ count " + faqs.length);
faqPage.mainEntity.forEach(function (q, i) {
  assert(faqs[i] && faqs[i].name === q.name, "FAQ name " + q.name);
  assert(faqs[i] && faqs[i].text === q.acceptedAnswer.text, "FAQ text matches schema: " + q.name);
});

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all separable ODE checks passed");
