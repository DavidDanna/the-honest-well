/* Renders latest tips from tips.json and swipe guides from
   carousels.json so new items can be added without editing the HTML.
   If a fetch fails, the cards already in index.html stay in place. */

(function () {
  "use strict";

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (key === "className") node.className = attrs[key];
        else if (key === "text") node.textContent = attrs[key];
        else if (key === "html") node.innerHTML = attrs[key];
        else node.setAttribute(key, attrs[key]);
      });
    }
    (children || []).forEach(function (child) {
      if (child) node.appendChild(child);
    });
    return node;
  }

  function sourceParagraph(item) {
    if (!item.sourceUrl || !item.sourceName) return null;
    var sourceLink = el("a", {
      className: "ext",
      href: item.sourceUrl,
      target: "_blank",
      rel: "noopener noreferrer"
    });
    sourceLink.textContent = item.sourceName;
    var hiddenText = "";
    if (item.sourceTitle) {
      hiddenText += ", " + item.sourceTitle;
      sourceLink.setAttribute("title", item.sourceTitle);
    }
    hiddenText += " (opens in a new tab)";
    sourceLink.appendChild(el("span", { className: "visually-hidden", text: hiddenText }));
    var p = el("p", { className: "source" });
    p.appendChild(document.createTextNode("Source: "));
    p.appendChild(sourceLink);
    return p;
  }

  function renderTip(tip) {
    var article = el("article", { className: "tip-card", id: "tip-" + tip.id });

    if (tip.video) {
      var video = el("video", {
        controls: "",
        playsinline: "",
        preload: "metadata",
        width: "540",
        height: "960"
      });
      if (tip.poster) video.setAttribute("poster", tip.poster);
      var src = el("source", { src: tip.video, type: "video/mp4" });
      video.appendChild(src);
      video.appendChild(
        el("p", null, [
          document.createTextNode("Your browser can't play this video. "),
          el("a", { href: tip.video, text: "Download the Short" })
        ])
      );
      article.appendChild(el("div", { className: "tip-media" }, [video]));
    }

    article.appendChild(el("h3", { text: tip.title }));
    article.appendChild(el("p", { className: "summary", text: tip.summary }));
    var source = sourceParagraph(tip);
    if (source) article.appendChild(source);
    return article;
  }

  function renderGuide(guide) {
    var article = el("article", { className: "guide-card", id: "guide-" + guide.id });
    article.appendChild(el("h3", { text: guide.title }));

    var track = el("ul", {
      className: "guide-track",
      tabindex: "0",
      "aria-label": (guide.title || "Guide") + ", " + (guide.slides || []).length + " slides"
    });

    (guide.slides || []).forEach(function (slide, index) {
      var imgAttrs = {
        src: slide.jpg,
        width: "1080",
        height: "1920",
        alt: slide.alt || ("Slide " + (index + 1)),
        loading: index === 0 ? "eager" : "lazy",
        decoding: "async"
      };
      if (index === 0) imgAttrs.fetchpriority = "high";
      var img = el("img", imgAttrs);
      var picture = el("picture");
      if (slide.webp) {
        picture.appendChild(el("source", { type: "image/webp", srcset: slide.webp }));
      }
      picture.appendChild(img);
      track.appendChild(el("li", { className: "guide-slide" }, [picture]));
    });

    var gallery = el("div", { className: "guide-gallery", "data-guide": guide.id }, [track]);
    article.appendChild(gallery);
    article.appendChild(el("p", { className: "summary", text: guide.summary || "" }));
    var source = sourceParagraph(guide);
    if (source) article.appendChild(source);
    article.appendChild(
      el("p", {
        className: "guide-note",
        text: guide.disclaimer || "General info, not medical advice. Talk with your doctor about your own health."
      })
    );
    return article;
  }

  function chevron(points) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2.4");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("d", points);
    svg.appendChild(path);
    return svg;
  }

  function enhanceGallery(gallery) {
    if (!gallery || gallery.getAttribute("data-enhanced") === "true") return;
    var track = gallery.querySelector(".guide-track");
    if (!track) return;
    var slides = Array.prototype.slice.call(track.querySelectorAll(".guide-slide"));
    if (slides.length < 2) return;

    gallery.setAttribute("data-enhanced", "true");

    var prev = el("button", { type: "button", className: "guide-btn guide-prev", "aria-label": "Previous slide" });
    prev.appendChild(chevron("M15 5 L8 12 L15 19"));
    var next = el("button", { type: "button", className: "guide-btn guide-next", "aria-label": "Next slide" });
    next.appendChild(chevron("M9 5 L16 12 L9 19"));
    gallery.insertBefore(prev, track);
    gallery.appendChild(next);

    var status = el("p", { className: "guide-status", "aria-live": "polite" });
    var dots = el("div", { className: "guide-dots", role: "tablist", "aria-label": "Choose a slide" });
    slides.forEach(function (_, i) {
      dots.appendChild(
        el("button", {
          type: "button",
          className: "guide-dot",
          role: "tab",
          "aria-label": "Slide " + (i + 1) + " of " + slides.length
        })
      );
    });
    gallery.appendChild(status);
    gallery.appendChild(dots);

    function currentIndex() {
      var left = track.scrollLeft;
      var best = 0;
      var bestDist = Infinity;
      slides.forEach(function (slide, i) {
        var dist = Math.abs(slide.offsetLeft - left);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      return best;
    }

    function go(index) {
      var clamped = Math.max(0, Math.min(slides.length - 1, index));
      slides[clamped].scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
    }

    function sync() {
      var i = currentIndex();
      status.textContent = "Slide " + (i + 1) + " of " + slides.length;
      prev.disabled = i === 0;
      next.disabled = i === slides.length - 1;
      Array.prototype.forEach.call(dots.children, function (dot, di) {
        if (di === i) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    }

    prev.addEventListener("click", function () { go(currentIndex() - 1); });
    next.addEventListener("click", function () { go(currentIndex() + 1); });
    Array.prototype.forEach.call(dots.children, function (dot, di) {
      dot.addEventListener("click", function () { go(di); });
    });
    track.addEventListener("scroll", sync, { passive: true });
    track.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        go(currentIndex() + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(currentIndex() - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        go(0);
      } else if (event.key === "End") {
        event.preventDefault();
        go(slides.length - 1);
      }
    });
    sync();
  }

  function enhanceAllGalleries(root) {
    (root || document).querySelectorAll(".guide-gallery").forEach(enhanceGallery);
  }

  var tipsGrid = document.getElementById("tips-grid");
  if (tipsGrid) {
    fetch("tips.json")
      .then(function (res) {
        if (!res.ok) throw new Error("Could not load tips.json");
        return res.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.tips) || data.tips.length === 0) return;
        tipsGrid.replaceChildren.apply(tipsGrid, data.tips.map(renderTip));
      })
      .catch(function () {
        /* Keep the static HTML fallback. */
      });
  }

  var guidesList = document.getElementById("guides-list");
  if (guidesList) {
    fetch("carousels.json")
      .then(function (res) {
        if (!res.ok) throw new Error("Could not load carousels.json");
        return res.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.carousels) || data.carousels.length === 0) {
          enhanceAllGalleries(guidesList);
          return;
        }
        guidesList.replaceChildren.apply(guidesList, data.carousels.map(renderGuide));
        enhanceAllGalleries(guidesList);
      })
      .catch(function () {
        enhanceAllGalleries(guidesList);
      });
  } else {
    enhanceAllGalleries(document);
  }
})();
