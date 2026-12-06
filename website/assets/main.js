/* Mail Engine — site interactions (dependency-free) */
(function () {
  "use strict";

  var GITHUB_REPO = "Nirmal-works01/open-mail";

  /* ---------- Header scroll state ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById("nav-toggle");
  var menu = document.getElementById("mobile-menu");

  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.hidden = !open;
    document.body.classList.toggle("is-menu-open", open);
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setMenu(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) setMenu(false);
    });
  }

  /* ---------- Code tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".code-tab"));
  var panes = Array.prototype.slice.call(document.querySelectorAll(".code-pane"));

  function activateTab(tab) {
    tabs.forEach(function (item) {
      var active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
    });
    panes.forEach(function (pane) {
      var active = pane.id === tab.getAttribute("aria-controls");
      pane.classList.toggle("is-active", active);
      pane.hidden = !active;
    });
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      activateTab(tab);
    });
    tab.addEventListener("keydown", function (event) {
      var next = null;
      if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
      if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === "Home") next = tabs[0];
      if (event.key === "End") next = tabs[tabs.length - 1];
      if (next) {
        event.preventDefault();
        activateTab(next);
        next.focus();
      }
    });
  });

  /* ---------- Copy buttons ---------- */
  document.querySelectorAll(".copy-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      var id = button.getAttribute("data-copy-target");
      var target = document.getElementById(id);
      if (!target) return;
      var source = target.querySelector(".code-pane:not([hidden])") || target;
      var text = source.textContent.replace(/^\n+|\n+$/g, "");
      if (!text) return;

      var done = function () {
        var original = button.textContent;
        button.textContent = "Copied!";
        button.classList.add("is-copied");
        window.setTimeout(function () {
          button.textContent = original;
          button.classList.remove("is-copied");
        }, 1600);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
      } else {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try { document.execCommand("copy"); done(); } catch (error) { /* noop */ }
        document.body.removeChild(area);
      }
    });
  });

  /* ---------- Scroll reveal (progressive enhancement) ---------- */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    var targets = document.querySelectorAll(
      ".section-head, .feature-card, .step, .flow-panel, .qs-step, .terminal, .env-card, " +
      ".repo-card, .template-card, .code-panel, .response-panel, .security-copy, " +
      ".security-card, .doc-card, .docs-foot, .faq-item, .cta-panel"
    );

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });

    targets.forEach(function (element, index) {
      element.classList.add("reveal");
      element.style.transitionDelay = (index % 3) * 55 + "ms";
      observer.observe(element);
    });
  }

  /* ---------- Active section in nav ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));
  var sections = navLinks
    .map(function (link) { return document.querySelector(link.getAttribute("href")); })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle(
            "is-active",
            link.getAttribute("href") === "#" + entry.target.id
          );
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    sections.forEach(function (section) { spy.observe(section); });
  }

  /* ---------- Launch notice popup ---------- */
  var popup = document.getElementById("popup-overlay");
  if (popup) {
    var popupPanel = popup.querySelector(".popup-content");
    var popupClose = popup.querySelector(".popup-close");
    var popupDismiss = popup.querySelector(".popup-dismiss");
    var popupClosing = false;
    var popupPreviousFocus = document.activeElement;
    var popupBackground = Array.prototype.slice.call(
      document.querySelectorAll("main, .site-header, .site-footer, .skip-link")
    );
    var popupSupportsInert = "inert" in document.documentElement;

    function popupFocusable() {
      return Array.prototype.filter.call(
        popup.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        function (element) { return element.offsetParent !== null; }
      );
    }

    function setPopupBackground(inert) {
      popupBackground.forEach(function (element) {
        if (popupSupportsInert) element.inert = inert;
      });
    }

    function closePopup() {
      if (popup.hidden || popupClosing) return;
      popupClosing = true;
      popup.classList.add("is-closing");
      setPopupBackground(false);

      window.setTimeout(function () {
        popup.hidden = true;
        popup.classList.remove("is-closing");
        popupClosing = false;
        document.body.classList.remove("is-popup-open");
        if (
          popupPreviousFocus &&
          popupPreviousFocus !== document.body &&
          typeof popupPreviousFocus.focus === "function"
        ) {
          popupPreviousFocus.focus();
        }
      }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320);
    }

    if (popupClose) popupClose.addEventListener("click", closePopup);
    if (popupDismiss) popupDismiss.addEventListener("click", closePopup);

    popup.addEventListener("click", function (event) {
      if (event.target === popup) closePopup();
    });

    popup.addEventListener("keydown", function (event) {
      if (event.key !== "Tab" || popupClosing) return;
      var focusable = popupFocusable();
      if (!focusable.length) return;

      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      var active = document.activeElement;

      if (event.shiftKey && (active === first || active === popupPanel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closePopup();
    });

    document.body.classList.add("is-popup-open");
    setPopupBackground(true);
    window.requestAnimationFrame(function () {
      if (popupPanel) popupPanel.focus({ preventScroll: true });
    });
  }

  /* ---------- GitHub star count (optional, fails silently) ---------- */
  var starNodes = document.querySelectorAll("[data-github-stars]");
  if (starNodes.length && "fetch" in window) {
    fetch("https://api.github.com/repos/" + GITHUB_REPO, {
      headers: { Accept: "application/vnd.github+json" }
    })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        if (!data || typeof data.stargazers_count !== "number") return;
        var count = data.stargazers_count;
        var label = count >= 1000
          ? (count / 1000).toFixed(1).replace(/\.0$/, "") + "k"
          : String(count);
        starNodes.forEach(function (node) {
          node.textContent = count > 0 ? "★ " + label : "★";
          node.hidden = false;
        });
      })
      .catch(function () { /* offline or rate limited — keep fallback text */ });
  }

  /* ---------- Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
