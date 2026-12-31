/* Exact checks for the matrix inverse calculator. */
"use strict";

var inv = require("../js/matrix-inverse.js");
var failed = 0;
var MINUS = inv.MINUS;

function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + msg);
  } else {
    console.log("ok " + msg);
  }
}

function stepsText(result) {
  if (!result || result.steps == null) return "";
  if (Array.isArray(result.steps)) return result.steps.join("\n");
  return String(result.steps);
}

function noDash(text, msg) {
  assert(
    text.indexOf("-") === -1 && text.indexOf("\u2013") === -1 && text.indexOf("\u2014") === -1,
    msg
  );
}

function sameMatrix(got, rows) {
  if (!got || got.length !== rows.length) return false;
  for (var i = 0; i < rows.length; i++) {
    if (!got[i] || got[i].length !== rows[i].length) return false;
    for (var j = 0; j < rows[i].length; j++) {
      if (!inv.eq(got[i][j], inv.parseEntry(rows[i][j]))) return false;
    }
  }
  return true;
}

function productIsIdentity(A, inverse) {
  var parsed = inv.parseMatrix(A);
  return inv.isIdentity(inv.matMul(parsed, inverse));
}

var classic = inv.inverse([[1, 2], [3, 4]]);
assert(classic.ok, "classic 2 by 2 succeeds");
assert(classic.size === 2, "classic size is 2");
assert(inv.eq(classic.det, inv.parseEntry("-2")), "classic det is " + MINUS + "2, got " + (classic.det ? inv.fmt(classic.det) : "null"));
assert(
  sameMatrix(classic.inverse, [["-2", "1"], ["3/2", "-1/2"]]),
  "classic inverse is [[" + MINUS + "2, 1], [3/2, " + MINUS + "1/2]], got " + (classic.inverse ? inv.formatMatrix(classic.inverse) : "null")
);
assert(classic.answer.indexOf(MINUS + "2") !== -1, "classic answer uses unicode minus, got " + classic.answer);
assert(classic.answer.indexOf("3/2") !== -1, "classic answer keeps the fraction 3/2");
assert(productIsIdentity([[1, 2], [3, 4]], classic.inverse), "classic A times inverse is I");
assert(stepsText(classic).indexOf("2 by 2") !== -1, "classic steps say 2 by 2");
assert(stepsText(classic).indexOf("The product is the identity") !== -1, "classic steps show the identity check");
assert(stepsText(classic).indexOf("ad minus bc") !== -1 || stepsText(classic).indexOf("ad") !== -1, "classic steps compute the determinant");
noDash(stepsText(classic), "classic steps have no hyphen, en dash, or em dash");
noDash(classic.answer, "classic answer has no hyphen, en dash, or em dash");
noDash(classic.error || "", "classic error has no hyphen, en dash, or em dash");

var fromStrings = inv.inverse([["1", "2"], ["3", "4"]]);
assert(fromStrings.ok && sameMatrix(fromStrings.inverse, [["-2", "1"], ["3/2", "-1/2"]]), "string entries invert the same 2 by 2");

var fromRats = inv.inverse([
  [inv.parseEntry("1"), inv.parseEntry("2")],
  [inv.parseEntry("3"), inv.parseEntry("4")]
]);
assert(fromRats.ok && inv.eq(fromRats.det, inv.parseEntry("-2")), "rat entries invert the same 2 by 2");

var id2 = inv.inverse([[1, 0], [0, 1]]);
assert(id2.ok, "2 by 2 identity succeeds");
assert(inv.eq(id2.det, inv.parseEntry("1")), "2 by 2 identity det is 1");
assert(sameMatrix(id2.inverse, [["1", "0"], ["0", "1"]]), "2 by 2 identity inverts to itself");
assert(productIsIdentity([[1, 0], [0, 1]], id2.inverse), "2 by 2 identity product is I");
noDash(stepsText(id2), "2 by 2 identity steps have no hyphen, en dash, or em dash");

var id3 = inv.inverse([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
assert(id3.ok, "3 by 3 identity succeeds");
assert(id3.size === 3, "3 by 3 identity size is 3");
assert(inv.eq(id3.det, inv.parseEntry("1")), "3 by 3 identity det is 1");
assert(sameMatrix(id3.inverse, [["1", "0", "0"], ["0", "1", "0"], ["0", "0", "1"]]), "3 by 3 identity inverts to itself");
assert(productIsIdentity([[1, 0, 0], [0, 1, 0], [0, 0, 1]], id3.inverse), "3 by 3 identity product is I");
noDash(stepsText(id3), "3 by 3 identity steps have no hyphen, en dash, or em dash");

var singular = inv.inverse([[1, 2], [2, 4]]);
assert(!singular.ok, "singular 2 by 2 is not ok");
assert(singular.inverse == null, "singular 2 by 2 has no inverse matrix");
assert(singular.det && inv.eq(singular.det, inv.parseEntry("0")), "singular det is 0");
assert(
  /singular/i.test(singular.error || "") && /no inverse/i.test(singular.error || ""),
  "singular error is clear, got " + JSON.stringify(singular.error)
);
assert(stepsText(singular).indexOf("no inverse") !== -1, "singular steps say there is no inverse");
assert(stepsText(singular).indexOf("The product is the identity") === -1, "singular steps do not claim an identity product");
noDash(stepsText(singular), "singular steps have no hyphen, en dash, or em dash");
noDash(singular.error || "", "singular error has no hyphen, en dash, or em dash");

var fractions = inv.inverse([
  ["1/2", "1", "0"],
  ["0", "1/3", "1"],
  ["1", "0", "1/4"]
]);
assert(fractions.ok, "fraction 3 by 3 succeeds");
assert(inv.eq(fractions.det, inv.parseEntry("25/24")), "fraction det is 25/24, got " + (fractions.det ? inv.fmt(fractions.det) : "null"));
assert(sameMatrix(fractions.inverse, [
  ["2/25", "-6/25", "24/25"],
  ["24/25", "3/25", "-12/25"],
  ["-8/25", "24/25", "4/25"]
]), "fraction inverse matches the known matrix, got " + (fractions.inverse ? inv.formatMatrix(fractions.inverse) : "null"));
assert(productIsIdentity([
  ["1/2", "1", "0"],
  ["0", "1/3", "1"],
  ["1", "0", "1/4"]
], fractions.inverse), "fraction 3 by 3 A times inverse is I");
noDash(stepsText(fractions), "fraction 3 by 3 steps have no hyphen, en dash, or em dash");
noDash(fractions.answer, "fraction answer has no hyphen, en dash, or em dash");

var inline = inv.inverse3Inline(inv.parseMatrix([
  ["1/2", "1", "0"],
  ["0", "1/3", "1"],
  ["1", "0", "1/4"]
]));
assert(inline.ok && sameMatrix(inline.inverse, [
  ["2/25", "-6/25", "24/25"],
  ["24/25", "3/25", "-12/25"],
  ["-8/25", "24/25", "4/25"]
]), "inline 3 by 3 path matches the fraction inverse");
assert(stepsText(inline).indexOf("adjugate") !== -1, "inline 3 by 3 steps name the adjugate");
noDash(stepsText(inline), "inline 3 by 3 steps have no hyphen, en dash, or em dash");

var bad = inv.inverse([[1, 2, 3], [4, 5, 6]]);
assert(!bad.ok && bad.inverse == null, "nonsquare input fails clearly");
noDash(bad.error || "", "nonsquare error has no hyphen, en dash, or em dash");

var fs = require("fs");
var path = require("path");
var htmlPath = path.join(__dirname, "../calculators/matrix-inverse.html");
assert(fs.existsSync(htmlPath), "matrix inverse calculator page exists");
if (fs.existsSync(htmlPath)) {
  var html = fs.readFileSync(htmlPath, "utf8");
  assert(html.indexOf("https://highermathguide.com/calculators/matrix-inverse.html") !== -1, "canonical host");
  assert(html.indexOf("<link rel=\"canonical\" href=\"https://highermathguide.com/calculators/matrix-inverse.html\">") !== -1, "canonical link");
  assert(html.indexOf("cloudflareinsights.com/beacon.min.js") !== -1 && html.indexOf("2a796980ec83472687c1d36c60177e23") !== -1, "beacon");
  assert(html.indexOf("WebApplication") !== -1, "WebApplication structured data");
  assert(html.indexOf("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js") < 0, "no adsense");
  assert(html.toLowerCase().indexOf("matrix inverse calculator") !== -1, "phrase matrix inverse calculator");
  assert(html.indexOf("Joshua") < 0, "no personal name");
  var faqs = [];
  var faqRe = /<section class="faq-item"[^>]*>\s*<h2>([^<]*)<\/h2>\s*<p>([\s\S]*?)<\/p>/g;
  var faqMatch;
  while ((faqMatch = faqRe.exec(html))) faqs.push({ name: faqMatch[1], text: faqMatch[2].replace(/\s+/g, " ").trim() });
  var ldBlocks = [];
  var ldRe = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  var ldMatch;
  while ((ldMatch = ldRe.exec(html))) ldBlocks.push(JSON.parse(ldMatch[1]));
  var graph = ldBlocks[0] && ldBlocks[0]["@graph"] ? ldBlocks[0]["@graph"] : [];
  var faqPage = graph.filter(function (node) { return node["@type"] === "FAQPage"; })[0];
  assert(faqPage && faqs.length >= 5 && faqs.length <= 6, "FAQ count " + faqs.length);
  assert(faqPage && faqs.length === faqPage.mainEntity.length, "FAQ count matches schema");
  if (faqPage) {
    faqPage.mainEntity.forEach(function (q, i) {
      assert(faqs[i] && faqs[i].name === q.name, "FAQ name " + q.name);
      assert(faqs[i] && faqs[i].text === q.acceptedAnswer.text, "FAQ text matches schema: " + q.name);
    });
  }
}

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all matrix inverse checks passed");
console.log("sample inverse of [[1, 2], [3, 4]] is " + classic.answer);
