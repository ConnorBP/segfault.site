(function () {
  "use strict";

  var localHosts = { localhost: true, "127.0.0.1": true, "[::1]": true };

  function hardenExternalLink(link) {
    var rawHref = link.getAttribute("href");
    if (!rawHref || rawHref.charAt(0) === "#") return;

    var url;
    try {
      url = new URL(link.href, location.href);
    } catch (e) {
      return;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") return;
    if (localHosts[url.hostname]) return;
    if (url.origin === location.origin) return;

    var wasBlank = link.getAttribute("target") === "_blank";
    link.setAttribute("target", "_blank");

    var relTokens = (link.getAttribute("rel") || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (relTokens.indexOf("noopener") === -1) relTokens.push("noopener");
    if (relTokens.indexOf("noreferrer") === -1) relTokens.push("noreferrer");
    link.setAttribute("rel", relTokens.join(" "));

    if (!wasBlank && !/new tab/i.test(link.textContent || "") && !link.querySelector(".sr-only")) {
      var sr = document.createElement("span");
      sr.className = "sr-only";
      sr.textContent = " (opens in a new tab)";
      link.appendChild(sr);
    }
  }

  function sweep() {
    var links = document.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      hardenExternalLink(links[i]);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", sweep);
  } else {
    sweep();
  }
})();
