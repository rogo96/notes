// 암호를 받아 데이터를 풀고 app.js 를 부른다. 암호는 이 탭이 열려 있는 동안만 기억한다.
(function () {
  "use strict";
  const E = window.ENC;
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function open(pw) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: bytes(E.salt), iterations: E.iter }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(E.iv) }, key, bytes(E.ct));
    window.DATA = JSON.parse(new TextDecoder().decode(plain));
    const s = document.createElement("script"); s.src = "app.js"; document.body.append(s);
  }
  const main = document.querySelector("main") || document.body;
  const hide = [...document.querySelectorAll("header, nav, #filters, section, footer")];
  hide.forEach((n) => (n.style.visibility = "hidden"));
  const form = document.createElement("form");
  form.className = "lock";
  const input = Object.assign(document.createElement("input"), { type: "password", placeholder: "암호", autocomplete: "current-password", className: "search" });
  input.setAttribute("aria-label", "암호");
  const msg = document.createElement("div"); msg.className = "count";
  const btn = Object.assign(document.createElement("button"), { type: "submit", textContent: "열기", className: "chipbtn" });
  form.append(input, btn, msg);
  document.body.prepend(form);
  async function attempt(pw, quiet) {
    msg.textContent = "푸는 중";
    try { await open(pw); sessionStorage.setItem("pw", pw); form.remove(); hide.forEach((n) => (n.style.visibility = "")); }
    catch (e) { sessionStorage.removeItem("pw"); msg.textContent = quiet ? "" : "암호가 맞지 않는다"; }
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); attempt(input.value, false); });
  const saved = sessionStorage.getItem("pw");
  if (saved) attempt(saved, true); else input.focus();
})();
