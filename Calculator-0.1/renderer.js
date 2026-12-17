let exp = "";
let memory = 0;
let memoryStack = [];

const expression = document.getElementById("expression");
const result = document.getElementById("result");
const history = document.getElementById("history");

function update() {
  expression.textContent = pretty(exp) || "0";
}

// Show ×, ÷ and − on screen
function pretty(s) {
  return s.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−");
}

// ---------------- INPUT ----------------
function append(v) {
  exp += v;
  update();
}

function clearAll() {
  exp = "";
  result.textContent = "0";
  update();
}

function backspace() {
  exp = exp.slice(0, -1);
  update();
}

// ---------------- MEMORY (PRO STYLE) ----------------
function memoryAdd() {
  memory += Number(result.textContent) || 0;
}

function memorySubtract() {
  memory -= Number(result.textContent) || 0;
}

function memoryRecall() {
  // parentheses keep a negative number from merging with what is before it
  exp += memory < 0 ? `(${memory})` : String(memory);
  update();
}

function memoryClear() {
  memory = 0;
  memoryStack = [];
}

// ---------------- HISTORY ----------------
function save(e, r) {
  const item = document.createElement("div");
  item.className = "item";
  item.textContent = `${pretty(e)} = ${pretty(String(r))}`;
  history.prepend(item);
}

// ---------------- EVALUATION (no eval) ----------------
// % means "divide by 100", and 100(2) means 100 × 2
function safeEval(input) {
  const tokens = input.match(/(\d+\.?\d*|\.\d+)(e[+-]?\d+)?|\S/g) || [];
  let i = 0;

  // + and -
  function sum() {
    let v = product();
    while (tokens[i] === "+" || tokens[i] === "-") {
      v = tokens[i++] === "+" ? v + product() : v - product();
    }
    return v;
  }

  // × and ÷, including implied multiplication
  function product() {
    let v = signed();
    while (i < tokens.length) {
      const t = tokens[i];
      const prev = tokens[i - 1];
      if (t === "*") { i++; v *= signed(); }
      else if (t === "/") { i++; v /= signed(); }
      else if (t === "(" || ((prev === ")" || prev === "%") && /^[\d.]/.test(t))) v *= signed();
      else break;
    }
    return v;
  }

  function signed() {
    if (tokens[i] === "-") { i++; return -signed(); }
    if (tokens[i] === "+") { i++; return signed(); }
    return percent();
  }

  function percent() {
    let v = value();
    while (tokens[i] === "%") { i++; v /= 100; }
    return v;
  }

  // a number or a ( group )
  function value() {
    const t = tokens[i++];
    if (t === "(") {
      const v = sum();
      if (tokens[i++] !== ")") throw new Error("Missing )");
      return v;
    }
    const n = Number(t);
    if (Number.isNaN(n)) throw new Error("Bad input");
    return n;
  }

  try {
    const v = sum();
    if (i < tokens.length || !Number.isFinite(v)) return "Error";
    return Number(v.toPrecision(12)); // hides 0.1 + 0.2 = 0.30000000000000004
  } catch {
    return "Error";
  }
}

// ---------------- CALCULATE ----------------
function calculate() {
  if (!exp) return;
  const r = safeEval(exp);

  result.textContent = r;
  if (r === "Error") return; // keep the problem so it can be fixed

  save(exp, r);
  exp = String(r);
  update();
}

// ---------------- THEME ----------------
function toggleTheme() {
  document.body.classList.toggle("light");
}

// ---------------- KEYBOARD SUPPORT ----------------
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (/^[0-9+\-*/().%]$/.test(e.key)) append(e.key);
  else if (e.key === "Enter" || e.key === "=") calculate();
  else if (e.key === "Backspace") backspace();
  else if (e.key === "Escape") clearAll();
  else return;

  e.preventDefault(); // stops Enter from also clicking a focused button
});

// init
update();

// ---------------- APP ----------------
// Window size when opened as an installed app. Change these two numbers.
const APP_WIDTH = 360;
const APP_HEIGHT = 640;

if (window.matchMedia("(display-mode: standalone)").matches) {
  window.resizeTo(APP_WIDTH, APP_HEIGHT);
}

// saves the files so the app works offline
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
