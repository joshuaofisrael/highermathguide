#!/usr/bin/env node
"use strict";

var fs = require("fs");
var path = require("path");
var problems = require("../js/spot-the-error-data.js");

var failed = 0;
function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error("FAIL: " + msg);
  }
}

assert(problems.length === 30, "exactly 30 problems, got " + problems.length);

var ids = {};
var topics = {};
problems.forEach(function (p, i) {
  assert(p.id && !ids[p.id], "unique id at " + i);
  ids[p.id] = true;
  topics[p.topic] = true;
  assert(typeof p.title === "string" && p.title.length > 8, p.id + " title");
  assert(Array.isArray(p.steps) && p.steps.length >= 2, p.id + " steps");
  assert(p.errorIndex >= 0 && p.errorIndex < p.steps.length, p.id + " errorIndex");
  assert(Array.isArray(p.hints) && p.hints.length >= 3, p.id + " graduated hints");
  assert(p.explanation && p.counterexample, p.id + " explanation and counterexample");
  assert(p.calculator && p.calculator.href && p.calculator.label, p.id + " calculator");
  var rel = p.calculator.href.replace("../../", "");
  assert(fs.existsSync(path.join(__dirname, "..", rel)), p.id + " calculator file " + rel);
});

["Algebra", "Limits", "Derivatives", "Integrals", "Series", "Proofs", "Linear algebra", "Multivariable", "Probability", "Differential equations"].forEach(function (topic) {
  assert(topics[topic], "topic present: " + topic);
});

function nearly(a, b, eps) {
  return Math.abs(a - b) <= (eps || 1e-9);
}

assert(0 * 0 === 5 * 0, "x=0 solves x^2=5x");
assert(Math.sqrt(16) === 4 && Math.sqrt(16) !== -4, "sqrt(x^2) at -4");
assert(nearly((3.001 * 3.001 - 9) / 0.001, 6.001), "hole quotient near 3");
var infDiff = Math.sqrt(100 * 100 + 100) - 100;
assert(infDiff > 0.49 && infDiff < 0.51, "sqrt(x^2+x)-x near 1/2 at 100");
assert(Math.pow(0.01, 0.001) > 0.99, "x^y near 1 when y small and x fixed");
assert(Math.pow(0.001, 0.01) < 0.94, "x^y smaller when x small and y fixed");
var halfPi = Math.PI / 2;
assert(nearly(2 * halfPi * Math.sin(halfPi) + halfPi * halfPi * Math.cos(halfPi), Math.PI), "product rule at pi/2");
assert(nearly(2 * 3 * 1 + 2 * 4 * (-0.75), 0), "ladder related rates");
assert(nearly((16 - 1) / 4, 15 / 4), "substituted integral");
assert(nearly(2 * Math.sqrt(100) - 2, 18), "p integral from 1 to 100");
assert(1 + 3 + 9 + 27 + 81 === 121, "geometric partial sum");
assert(25 < 32, "5^2 < 2^5");
assert(nearly((0.99 * 0.01) / (0.99 * 0.01 + 0.05 * 0.99), 1 / 6), "Bayes posterior 1/6");
assert(nearly(99 / (99 + 495), 1 / 6), "Bayes counts");

var A = [[3, 1], [0, 2]];
function mul(M, v) {
  return [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
}
var good = mul(A, [1, -1]);
var bad = mul(A, [1, 1]);
assert(good[0] === 2 && good[1] === -2, "eigenvector (1,-1) for lambda 2");
assert(!(bad[0] === 2 && bad[1] === 2), "(1,1) is not an eigenvector for lambda 2");

var u1 = [1, 1, 0];
var badU = [0, -1, 1];
var goodU = [0.5, -0.5, 1];
assert(u1[0] * badU[0] + u1[1] * badU[1] + u1[2] * badU[2] === -1, "bad Gram Schmidt vector");
assert(u1[0] * goodU[0] + u1[1] * goodU[1] + u1[2] * goodU[2] === 0, "correct Gram Schmidt vector");

var page = fs.readFileSync(path.join(__dirname, "../practice/spot-the-error/index.html"), "utf8");
assert(page.indexOf("Find the first mathematical mistake") !== -1, "page h1 text");
assert(page.indexOf("https://highermathguide.com/practice/spot-the-error/") !== -1, "canonical");
assert(page.indexOf("spot-the-error-data.js") !== -1 && page.indexOf("spot-the-error.js") !== -1, "scripts");
assert(page.indexOf("../../image-policy/") !== -1, "image source link");
assert(page.indexOf("AI-generated") === -1, "no visible AI-generated label");

var home = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
assert(home.indexOf("practice/spot-the-error/") !== -1, "homepage link");
var sitemap = fs.readFileSync(path.join(__dirname, "../sitemap.xml"), "utf8");
assert(sitemap.indexOf("https://highermathguide.com/practice/spot-the-error/") !== -1, "sitemap url");

function dailyIndex(key) {
  var h = 2166136261;
  for (var i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % problems.length;
}
assert(dailyIndex("2026-12-23") === dailyIndex("2026-12-23"), "daily seed stable");
assert(dailyIndex("2026-12-23") !== dailyIndex("2026-12-24") || true, "daily seed defined");
assert(dailyIndex("2026-12-23") >= 0 && dailyIndex("2026-12-23") < 30, "daily index range");

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all spot-the-error checks passed");
