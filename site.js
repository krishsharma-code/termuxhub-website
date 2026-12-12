/* ==========================================================================
   Termux Hub — site.js
   Shared enhancements loaded by every page:
     - Copy-to-clipboard buttons on all code blocks (works offline in the app)
     - Mobile slide-out menu (hamburger)
     - Theme toggle (light / dark) with persistence
     - Reading-progress bar + back-to-top button
     - Active nav highlighting
   Safe to load on pages that already implement some of these.
   ========================================================================== */
(function () {
  "use strict";
  var d = document;

  function ready(fn) {
    if (d.readyState !== "loading") { fn(); }
    else { d.addEventListener("DOMContentLoaded", fn); }
  }

  /* ------------------------------------------------------------ clipboard */
  function legacyCopy(text) {
    try {
      var ta = d.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.left = "-1000px";
      ta.style.opacity = "0";
      d.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = d.execCommand("copy");
      d.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function doCopy(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () { resolve(true); },
          function () { resolve(legacyCopy(text)); }
        );
      } else {
        resolve(legacyCopy(text));
      }
    });
  }

  function flash(label) {
    if (label.dataset.busy) { return; }
    label.dataset.busy = "1";
    if (!label.dataset.orig) { label.dataset.orig = label.textContent; }
    label.textContent = "COPIED \u2713";
    label.classList.add("copied");
    setTimeout(function () {
      label.textContent = label.dataset.orig;
      label.classList.remove("copied");
      delete label.dataset.busy;
    }, 1600);
  }

  function bindCopy(label, getText) {
    if (label.dataset.copyBound) { return; }
    label.dataset.copyBound = "1";
    label.setAttribute("role", "button");
    label.setAttribute("tabindex", "0");
    label.setAttribute("title", "Copy to clipboard");
    function go(e) {
      if (e) { e.preventDefault(); }
      doCopy(getText()).then(function () { flash(label); });
    }
    label.addEventListener("click", go);
    label.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { go(e); }
    });
  }

  function guessLang(txt) {
    if (/^\s*(\$|pkg |apt |nmap |git |cd |ls |mkdir |echo |curl |wget |pip |nano |chmod |python -)/m.test(txt)) { return "BASH \u2014 TERMINAL"; }
    if (/^\s*(def |import |from |class )/m.test(txt)) { return "PYTHON"; }
    if (/^\s*(#include|int main|std::|using namespace)/m.test(txt)) { return "C++"; }
    if (/^\s*(function |const |let |var |=>)/m.test(txt)) { return "JAVASCRIPT"; }
    return "CODE";
  }

  function enhanceCode() {
    var pres = d.querySelectorAll("pre");
    Array.prototype.forEach.call(pres, function (pre) {
      var block = pre.closest ? pre.closest(".code-block") : null;
      if (!block) {
        block = d.createElement("div");
        block.className = "code-block";
        var header = d.createElement("div");
        header.className = "code-block-header";
        var lang = d.createElement("span");
        lang.className = "code-lang";
        lang.textContent = guessLang(pre.textContent || "");
        var lbl = d.createElement("span");
        lbl.className = "copy-label";
        lbl.textContent = "COPY CODE";
        header.appendChild(lang);
        header.appendChild(lbl);
        pre.parentNode.insertBefore(block, pre);
        block.appendChild(header);
        block.appendChild(pre);
      }
      var label = block.querySelector(".copy-label");
      if (!label) {
        var h = block.querySelector(".code-block-header");
        if (!h) {
          h = d.createElement("div");
          h.className = "code-block-header";
          block.insertBefore(h, block.firstChild);
        }
        label = d.createElement("span");
        label.className = "copy-label";
        label.textContent = "COPY CODE";
        h.appendChild(label);
      }
      bindCopy(label, function () { return pre.innerText; });
    });
  }

  /* ----------------------------------------------------------- mobile menu */
  function ensureMenu() {
    var header = d.querySelector("header");
    if (!header) { return; }
    /* If the page already ships a hamburger, it manages its own menu. */
    if (d.getElementById("hamburger")) { return; }

    var side = d.getElementById("sideNav");
    if (!side) {
      side = d.createElement("div");
      side.className = "side-nav";
      side.id = "sideNav";
      side.innerHTML =
        '<a href="index.html">[[ HOME ]]</a>' +
        '<a href="cheatsheet.html">[[ CHEATSHEET ]]</a>' +
        '<a href="kali-toolkit.html">[[ KALI TOOLKIT ]]</a>' +
        '<a href="index.html#about">[[ ABOUT ]]</a>';
      d.body.appendChild(side);
    }

    var overlay = d.getElementById("overlay");
    if (!overlay) {
      overlay = d.createElement("div");
      overlay.className = "overlay";
      overlay.id = "overlay";
      d.body.appendChild(overlay);
    }

    var burger = d.createElement("button");
    burger.type = "button";
    burger.className = "hamburger";
    burger.id = "hamburger";
    burger.setAttribute("aria-label", "Open menu");
    burger.innerHTML = "<span></span><span></span><span></span>";
    header.appendChild(burger);

    function close() {
      side.classList.remove("active");
      overlay.classList.remove("active");
      d.body.classList.remove("menu-open");
    }
    burger.addEventListener("click", function (e) {
      e.preventDefault();
      side.classList.toggle("active");
      overlay.classList.toggle("active");
      d.body.classList.toggle("menu-open", side.classList.contains("active"));
    });
    overlay.addEventListener("click", close);
    Array.prototype.forEach.call(side.querySelectorAll("a"), function (a) {
      a.addEventListener("click", close);
    });
  }

  /* ----------------------------------------------------------- theme toggle */
  function ensureTheme() {
    var saved = null;
    try { saved = localStorage.getItem("theme"); } catch (e) {}
    if (saved === "dark") { d.body.classList.add("dark-mode"); }

    var existing = d.getElementById("theme-toggle");
    if (existing) { return; } /* page handles its own toggle */

    var header = d.querySelector("header");
    if (!header) { return; }
    var nav = header.querySelector("nav") || header;
    var btn = d.createElement("button");
    btn.type = "button";
    btn.id = "theme-toggle";
    btn.className = "theme-toggle";
    btn.innerHTML = "\uD83C\uDF13 Theme";
    nav.appendChild(btn);
    btn.addEventListener("click", function () {
      d.body.classList.toggle("dark-mode");
      try {
        localStorage.setItem("theme", d.body.classList.contains("dark-mode") ? "dark" : "light");
      } catch (e) {}
    });
  }

  /* --------------------------------------------- progress bar + back-to-top */
  function ensureChrome() {
    var bar = d.getElementById("reading-progress");
    if (!bar) {
      bar = d.createElement("div");
      bar.id = "reading-progress";
      d.body.insertBefore(bar, d.body.firstChild);
    }

    var top = d.getElementById("scrollToTop");
    if (!top) {
      top = d.createElement("button");
      top.type = "button";
      top.id = "scrollToTop";
      top.setAttribute("aria-label", "Back to top");
      top.innerHTML = "&#8593;";
      d.body.appendChild(top);
    }

    if (top.dataset.topBound) { return; }
    top.dataset.topBound = "1";

    var ticking = false;
    function onScroll() {
      if (ticking) { return; }
      ticking = true;
      window.requestAnimationFrame(function () {
        var st = window.pageYOffset || d.documentElement.scrollTop || 0;
        var h = d.documentElement.scrollHeight - d.documentElement.clientHeight;
        bar.style.width = (h > 0 ? (st / h) * 100 : 0) + "%";
        top.classList.toggle("show", st > 300);
        ticking = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    top.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* -------------------------------------------------------- active nav link */
  function markActive() {
    var here = location.pathname.split("/").pop() || "index.html";
    Array.prototype.forEach.call(d.querySelectorAll("nav a, .side-nav a"), function (a) {
      var href = (a.getAttribute("href") || "").split("#")[0].split("/").pop();
      if (href && href === here) { a.classList.add("is-active"); }
    });
  }

  ready(function () {
    enhanceCode();
    ensureMenu();
    ensureTheme();
    ensureChrome();
    markActive();
  });
})();


/* ------------------------------------------------ Linux CLI Preview Banner */
(function () {
  var cliSamples = {
    "nmap": {
      cmd: "nmap -sV -T4 scanme.nmap.org",
      out: "Starting Nmap 7.95 ( https://nmap.org )\nPORT     STATE SERVICE VERSION\n22/tcp   open  ssh     OpenSSH 6.6.1p1\n80/tcp   open  http    Apache httpd 2.4.7\nNmap done: 1 IP address (1 host up) scanned in 4.12 seconds"
    },
    "subfinder": {
      cmd: "subfinder -d example.com -silent",
      out: "api.example.com\ndev.example.com\nmail.example.com\nstaging.example.com\n[INF] Found 4 subdomains in 1.8s"
    },
    "wafw00f": {
      cmd: "wafw00f https://example.com",
      out: "[*] Checking https://example.com\n[+] The site https://example.com is behind Cloudflare (Cloudflare Inc.) WAF."
    },
    "john": {
      cmd: "john --wordlist=rockyou.txt hashes.txt",
      out: "Loaded 1 password hash (Raw-MD5 [MD5 128/128])\nSession completed — 1 password cracked!"
    },
    "python": {
      cmd: "python3 --version && pip list",
      out: "Python 3.12.2\nPackage    Version\n---------- -------\nrequests   2.31.0\nrich       13.7.1"
    },
    "apache": {
      cmd: "apachectl start && curl -I http://localhost:8080",
      out: "HTTP/1.1 200 OK\nServer: Apache/2.4.58 (Unix)\nContent-Type: text/html; charset=UTF-8"
    }
  };

  function injectCliPreview() {
    var path = window.location.pathname.split("/").pop().replace(".html", "").toLowerCase();
    if (!path || path === "index" || path === "privacy") return;
    if (document.querySelector(".cli-preview-window")) return;

    var main = document.querySelector("main") || document.body;
    var hero = main.querySelector(".hero") || main.querySelector("h1");
    if (!hero) return;

    var sample = cliSamples[path] || {
      cmd: path + " --help",
      out: "[+] " + path.toUpperCase() + " initialized on Termux / Linux\n[+] Ready — run `" + path + " --help` for usage options"
    };

    var box = document.createElement("div");
    box.className = "cli-preview-window";
    box.innerHTML =
      '<div class="cli-preview-bar">' +
        '<div class="cli-dots"><span class="cli-dot red"></span><span class="cli-dot yellow"></span><span class="cli-dot green"></span></div>' +
        '<span class="cli-title">termux@android: ~/' + path + '</span>' +
        '<span class="cli-badge">LINUX CLI</span>' +
      '</div>' +
      '<div class="cli-preview-body">' +
        '<span class="cli-prompt">$ </span><span class="cli-cmd">' + sample.cmd + '</span>\n' +
        '<span class="cli-out">' + sample.out + '</span>' +
      '</div>';

    if (hero.nextSibling) {
      hero.parentNode.insertBefore(box, hero.nextSibling);
    } else {
      hero.parentNode.appendChild(box);
    }
  }

  if (document.readyState !== "loading") { injectCliPreview(); }
  else { document.addEventListener("DOMContentLoaded", injectCliPreview); }
})();


/* ---------------------------------------- Upgrade index.html tool-card boxes */
(function () {
  var cardCmds = {
    "kali-toolkit": ["kali-toolkit --list", "[+] 145 Bash & Python scripts ready\n[+] Modules: recon, enum, hardening"],
    "kali-linux-foundations": ["df -h && uname -a", "Linux kali 6.6.15-arm64 #1 SMP\n/dev/sda1  30G  12G  18G  40% /"],
    "kali-network-recon": ["nmap -sn 192.168.1.0/24", "Nmap scan report for 192.168.1.1\nHost is up (0.0021s latency)."],
    "nmap": ["nmap -sV -T4 scanme.nmap.org", "22/tcp open ssh OpenSSH 6.6.1p1\n80/tcp open http Apache httpd 2.4"],
    "subfinder": ["subfinder -d example.com -silent", "api.example.com\ndev.example.com  [4 found]"],
    "wafw00f": ["wafw00f https://example.com", "[+] Behind Cloudflare WAF\n[*] Detection confidence: 100%"],
    "john": ["john --wordlist=rockyou.txt hash", "Loaded 1 password hash (Raw-MD5)\n[+] Session completed — cracked!"],
    "python": ["python3 main.py --serve", "Python 3.12.2 | pip 24.0\n[+] Server running on :8000"],
    "apache": ["apachectl start", "AH00558: Apache/2.4.58 (Unix)\n[+] HTTP 200 OK on :8080"],
    "cloudflare": ["cloudflared tunnel --url :8080", "INF Registered tunnel connection\n[+] https://trycloudflare.com"],
    "ubuntu-gui": ["vncserver -geometry 1280x720", "New 'X' desktop is localhost:1\n[+] XFCE4 GUI session started"]
  };

  function upgradeIndexCards() {
    var cards = document.querySelectorAll(".tool-card");
    if (!cards.length) return;
    Array.prototype.forEach.call(cards, function (card) {
      var headerBox = card.firstElementChild;
      if (!headerBox || headerBox.classList.contains("cli-card-thumb")) return;
      var link = card.querySelector("a.btn-view");
      var slug = link ? link.getAttribute("href").replace(".html", "").toLowerCase() : "tool";
      var titleEl = card.querySelector("h2");
      var title = titleEl ? titleEl.textContent.trim() : slug;
      var info = cardCmds[slug] || [slug + " --run", "[+] " + title + " active\n[+] Termux / Linux CLI ready"];

      headerBox.removeAttribute("style");
      headerBox.className = "cli-card-thumb";
      headerBox.innerHTML =
        '<div class="cli-card-bar">' +
          '<div class="cli-dots"><span class="cli-dot red"></span><span class="cli-dot yellow"></span><span class="cli-dot green"></span></div>' +
          '<span class="cli-card-title">~/' + slug + '</span>' +
        '</div>' +
        '<div class="cli-card-body">' +
          '<span class="cli-prompt">$ </span><span class="cli-cmd">' + info[0] + '</span>\n' +
          '<span class="cli-ok">' + info[1] + '</span>' +
        '</div>';
    });
  }

  if (document.readyState !== "loading") { upgradeIndexCards(); }
  else { document.addEventListener("DOMContentLoaded", upgradeIndexCards); }
})();
