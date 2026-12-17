// ===================== MAIN.JS =====================
// Medieval-themed interactions and future expansion hooks

// Shared presentation for both static logs and data-rendered campaign pages.
const setupContentLists = (root = document) => {
  root.querySelectorAll("ul").forEach((list) => list.setAttribute("role", "list"));
  const rows = root.querySelectorAll(
    ".story-note > ul:not(.card-list) > li, .record-card > ul:not(.card-list) > li, " +
    ".campaign-log-list > li, .session-notes-list > li"
  );
  rows.forEach((row) => {
    if (row.classList.contains("content-fact") || row.closest('[contenteditable="true"]')) return;
    const first = row.firstChild;
    if (!first || first.nodeType !== Node.TEXT_NODE) return;
    // Only explicit result fields, never arbitrary card titles or prose colons.
    const match = first.textContent.match(/^(\s*(?:Resolution|Victory Display|Bonus XP|Experience|XP earned|Trauma|Physical trauma|Mental trauma|Outcome|Survivors)\s*:\s*)/i);
    if (!match || !row.textContent.slice(match[1].length).trim()) return;
    const label = document.createElement("span");
    label.className = "content-fact-label";
    label.textContent = match[1];
    first.textContent = first.textContent.slice(match[1].length);
    const value = document.createElement("span");
    value.className = "content-fact-value";
    while (row.firstChild) value.appendChild(row.firstChild);
    row.append(label, value);
    row.classList.add("content-fact");
  });
};

setupContentLists();

// 1. Smooth Scrolling for Anchor Links
const setupSmoothScrollLinks = () => {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    if (anchor.dataset.smoothScrollBound === "1") return;
    anchor.dataset.smoothScrollBound = "1";
    anchor.addEventListener("click", function(e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute("href"));
      if (!target) return;
      target.scrollIntoView({
        behavior: "smooth"
      });
    });
  });
};

setupSmoothScrollLinks();

// 1.1 Highlight active subnav pill on click/scroll
const setupSubnavActiveState = () => {
  const subnavLinks = Array.from(document.querySelectorAll(".subnav a"));
  if (!subnavLinks.length || typeof IntersectionObserver === "undefined") return;

  const subnavSections = subnavLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!subnavSections.length) return;

  const markActive = (targetId) => {
    subnavLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${targetId}`;
      link.classList.toggle("is-active", isActive);
    });
  };

  subnavLinks.forEach((link) => {
    if (link.dataset.subnavActiveBound === "1") return;
    link.dataset.subnavActiveBound = "1";
    link.addEventListener("click", () => {
      const targetId = link.getAttribute("href").slice(1);
      markActive(targetId);
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible && visible.target && visible.target.id) {
        markActive(visible.target.id);
      }
    },
    { threshold: [0.35, 0.6, 0.85] }
  );

  subnavSections.forEach((section) => observer.observe(section));
  markActive(subnavSections[0].id);
};

setupSubnavActiveState();

// 1.15 Inline chaos token replacement for static campaign pages.
const INLINE_CHAOS_TOKENS = [
  { pattern: "+1", src: "/assets/icon/plus_1_token.svg", alt: "+1" },
  { pattern: "0", src: "/assets/icon/0_token.svg", alt: "0" },
  { pattern: "-1", src: "/assets/icon/minus_1_token.svg", alt: "-1" },
  { pattern: "-2", src: "/assets/icon/minus_2_token.svg", alt: "-2" },
  { pattern: "-3", src: "/assets/icon/minus_3_token.svg", alt: "-3" },
  { pattern: "-4", src: "/assets/icon/minus_4_token.svg", alt: "-4" },
  { pattern: "-5", src: "/assets/icon/minus_5_token.svg", alt: "-5" },
  { pattern: "-6", src: "/assets/icon/minus_6_token.svg", alt: "-6" },
  { pattern: "-7", src: "/assets/icon/minus_7_token.svg", alt: "-7" },
  { pattern: "-8", src: "/assets/icon/minus_8_token.svg", alt: "-8" },
  { pattern: "auto-fail", src: "/assets/icon/auto_fail_token.svg", alt: "auto-fail" },
  { pattern: "elder sign", src: "/assets/icon/elder_sign_token.svg", alt: "elder sign" },
  { pattern: "elder thing", src: "/assets/icon/elder_thing_token.svg", alt: "elder thing" },
  { pattern: "cultist", src: "/assets/icon/cultist_token.svg", alt: "cultist" },
  { pattern: "frost", src: "/assets/icon/frost_token.svg", alt: "frost" },
  { pattern: "skull", src: "/assets/icon/skull_token.svg", alt: "skull" },
  { pattern: "tablet", src: "/assets/icon/tablet_token.svg", alt: "tablet" },
];

const inlineChaosTokenPattern = new RegExp(
  `(?<![\\w+−-])(["“]?(?:${INLINE_CHAOS_TOKENS.map((token) => token.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})["”]?(?=\\s+tokens?\\b)|(?:\\+1|0|[-−][1-8])(?=\\s*×\\s*\\d+))`,
  "gi"
);

const replaceInlineChaosTokensInNode = (textNode) => {
  if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
  let source = String(textNode.nodeValue || "");
  if (/\btokens:\s/i.test(source)) {
    source = source.replace(/([+−-][1-8]|\b0)(?=\s+\(\d+\))/g, "$1 token");
  }
  if (!source || !inlineChaosTokenPattern.test(source)) return;
  inlineChaosTokenPattern.lastIndex = 0;

  const frag = document.createDocumentFragment();
  source.split(inlineChaosTokenPattern).forEach((part) => {
    if (!part) return;
    const token = INLINE_CHAOS_TOKENS.find((entry) => entry.pattern.toLowerCase() === part.replace(/["“”]/g, "").replace(/−/g, "-").toLowerCase());
    if (token) {
      const img = document.createElement("img");
      img.className = "inline-chaos-token";
      img.src = token.src;
      img.alt = token.alt;
      frag.appendChild(img);
      return;
    }
    frag.appendChild(document.createTextNode(part));
  });

  if (textNode.parentNode) {
    textNode.parentNode.replaceChild(frag, textNode);
  }
};

const setupInlineChaosTokenText = (root = document) => {
  const scope = root && typeof root.querySelectorAll === "function" ? root : document;
  const containers = scope.querySelectorAll([
    ".story-note",
    ".campaign-log-list",
    ".record-meta",
    ".status-chip",
    ".meta-item",
  ].join(", "));

  containers.forEach((container) => {
    if (!container || container.dataset.inlineChaosTokensBound === "1") return;
    container.dataset.inlineChaosTokensBound = "1";
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node || !node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest(".card-ref, .card-preview, button, script, style")) return NodeFilter.FILTER_REJECT;
        inlineChaosTokenPattern.lastIndex = 0;
        return inlineChaosTokenPattern.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const textNodes = [];
    while (walker.nextNode()) {
      textNodes.push(walker.currentNode);
    }
    textNodes.forEach((node) => replaceInlineChaosTokensInNode(node));
  });
};

window.BGBSetupInlineChaosTokenText = setupInlineChaosTokenText;
setupInlineChaosTokenText();

// 1.2 Shared hover-preview reset helper.
const resetHoverPreviewStyles = (previewEl) => {
  if (!previewEl) return;
  previewEl.style.position = "";
  previewEl.style.left = "";
  previewEl.style.top = "";
  previewEl.style.right = "";
  previewEl.style.bottom = "";
  previewEl.style.transform = "";
  previewEl.style.width = "";
  previewEl.style.height = "";
  previewEl.style.maxWidth = "";
  previewEl.style.maxHeight = "";
  previewEl.style.overflow = "";
  previewEl.style.zIndex = "";
};

const positionCardRefPreview = (cardRef) => {
  if (!cardRef) return;
  const preview = cardRef.querySelector(".card-preview");
  if (!preview) return;
  // Customization images can finish loading after the sheet first opens.
  const images = preview instanceof HTMLImageElement ? [preview] : preview.querySelectorAll("img");
  images.forEach((image) => {
    if (image.complete || image.__bgbViewportLoadBound) return;
    image.__bgbViewportLoadBound = true;
    image.addEventListener("load", () => {
      if (cardRef.isConnected && cardRef.matches(":hover, :focus-within")) {
        window.requestAnimationFrame(() => positionCardRefPreview(cardRef));
      }
    }, { once: true });
  });
  const previewMargin = 8;
  const previewGap = 10;
  const scrollTop = preview.scrollTop;
  // Ensure measurable box on first hover frame.
  preview.style.setProperty("display", preview.classList.contains("customizable-preview") ? "flex" : "block", "important");
  preview.style.setProperty("visibility", "visible", "important");
  preview.style.removeProperty("width");
  preview.style.removeProperty("height");
  preview.style.removeProperty("max-width");
  preview.style.removeProperty("max-height");
  preview.style.removeProperty("overflow");
  preview.style.removeProperty("position");
  preview.style.removeProperty("left");
  preview.style.removeProperty("right");
  preview.style.removeProperty("top");
  preview.style.removeProperty("bottom");
  preview.style.removeProperty("transform");
  preview.style.removeProperty("z-index");

  const rect = preview.getBoundingClientRect();
  const width = rect.width || 0;
  const height = preview instanceof HTMLImageElement && preview.naturalWidth
    ? width * preview.naturalHeight / preview.naturalWidth
    : rect.height || 0;
  if (!width || !height) return;

  const visualViewport = window.visualViewport;
  const viewportLeft = visualViewport ? visualViewport.offsetLeft : 0;
  const viewportTop = visualViewport ? visualViewport.offsetTop : 0;
  const viewportWidth = visualViewport?.width || document.documentElement.clientWidth || window.innerWidth || 0;
  const viewportHeight = visualViewport?.height || document.documentElement.clientHeight || window.innerHeight || 0;
  if (!viewportWidth || !viewportHeight) return;
  const viewportRight = viewportLeft + viewportWidth;
  const viewportBottom = viewportTop + viewportHeight;
  const navRect = document.querySelector("body > nav")?.getBoundingClientRect();
  const contentTop = navRect
    && navRect.top <= viewportTop && navRect.bottom > viewportTop
    ? Math.min(navRect.bottom, viewportBottom - 160 - previewMargin * 2)
    : viewportTop;
  const maxWidth = Math.max(160, viewportWidth - (previewMargin * 2));
  const maxHeight = Math.max(160, viewportBottom - contentTop - (previewMargin * 2));
  const overflowLeft = rect.left < (viewportLeft + previewMargin);
  const overflowRight = rect.right > (viewportRight - previewMargin);
  const overflowTop = rect.top < (contentTop + previewMargin);
  const overflowBottom = rect.bottom > (viewportBottom - previewMargin);
  if (!(overflowLeft || overflowRight || overflowTop || overflowBottom) && Math.abs(height - rect.height) < 1) {
    // Keep default CSS hover behavior when within viewport.
    preview.style.removeProperty("display");
    preview.style.removeProperty("visibility");
    return;
  }

  const clamp = (value, min, max) => {
    if (max < min) return min;
    return Math.min(Math.max(value, min), max);
  };

  let displayWidth = width;
  let displayHeight = height;
  if (preview.tagName === "IMG") {
    const scale = Math.min(1, maxWidth / width, maxHeight / height);
    displayWidth = Math.round(width * scale);
    displayHeight = Math.round(height * scale);
    preview.style.width = displayWidth + "px";
    preview.style.height = displayHeight + "px";
    preview.style.maxWidth = "none";
    preview.style.maxHeight = "none";
    preview.style.overflow = "visible";
  } else {
    preview.style.maxWidth = maxWidth + "px";
    preview.style.maxHeight = maxHeight + "px";
    preview.style.overflow = "auto";
    const constrainedRect = preview.getBoundingClientRect();
    displayWidth = constrainedRect.width;
    displayHeight = constrainedRect.height;
  }

  const anchor = cardRef.getBoundingClientRect();
  let left = anchor.left + (anchor.width / 2) - (displayWidth / 2);
  left = clamp(left, viewportLeft + previewMargin, viewportRight - displayWidth - previewMargin);

  let top = anchor.top - previewGap - displayHeight;
  if (top < (contentTop + previewMargin)) {
    top = anchor.bottom + previewGap;
  }
  top = clamp(top, contentTop + previewMargin, viewportBottom - displayHeight - previewMargin);

  // Measure the actual containing block, including wrapped inline anchors,
  // borders, and torch-mode filters, before converting viewport coordinates.
  preview.style.position = "absolute";
  preview.style.left = "0px";
  preview.style.top = "0px";
  preview.style.right = "auto";
  preview.style.bottom = "auto";
  preview.style.transform = "none";
  const origin = preview.getBoundingClientRect();
  preview.style.left = Math.round(left - origin.left) + "px";
  preview.style.top = Math.round(top - origin.top) + "px";
  preview.style.zIndex = "2147483647";
  preview.scrollTop = scrollTop;
};

const bindCardRefViewportPreviews = (root = document) => {
  const scope = root && typeof root.querySelectorAll === "function" ? root : document;
  let activeCardRef = null;

  const isInteractive = (cardRef) => {
    if (!cardRef) return false;
    const preview = cardRef.querySelector(".card-preview");
    const activeEl = document.activeElement;
    const cardHovered = typeof cardRef.matches === "function" && cardRef.matches(":hover");
    const previewHovered = !!(preview && typeof preview.matches === "function" && preview.matches(":hover"));
    const cardFocused = !!(activeEl && cardRef.contains(activeEl));
    const previewFocused = !!(preview && activeEl && preview.contains(activeEl));
    return cardHovered || previewHovered || cardFocused || previewFocused;
  };

  const resetPreview = (preview) => {
    if (!preview) return;
    resetHoverPreviewStyles(preview);
    preview.style.removeProperty("display");
    preview.style.removeProperty("visibility");
  };

  const forceShow = (preview) => {
    if (!preview) return;
    preview.style.setProperty("display", preview.classList.contains("customizable-preview") ? "flex" : "block", "important");
    preview.style.setProperty("visibility", "visible", "important");
  };

  const clampPreview = positionCardRefPreview;

  const refreshActive = () => {
    if (!activeCardRef) return;
    if (!isInteractive(activeCardRef)) {
      resetPreview(activeCardRef.querySelector(".card-preview"));
      activeCardRef = null;
      return;
    }
    clampPreview(activeCardRef);
  };

  if (scope.__bgbViewportPreviewViewportBound !== true) {
    scope.__bgbViewportPreviewViewportBound = true;
    window.addEventListener("scroll", () => {
      window.requestAnimationFrame(refreshActive);
    }, { passive: true });
    window.addEventListener("resize", () => {
      window.requestAnimationFrame(refreshActive);
    }, { passive: true });
    window.visualViewport?.addEventListener("scroll", () => {
      window.requestAnimationFrame(refreshActive);
    }, { passive: true });
    window.visualViewport?.addEventListener("resize", () => {
      window.requestAnimationFrame(refreshActive);
    }, { passive: true });
  }

  scope.querySelectorAll(".card-ref").forEach((cardRef) => {
    if (cardRef.querySelector(".customizable-preview") && !cardRef.hasAttribute("tabindex")) {
      cardRef.tabIndex = 0;
    }
    if (cardRef.__bgbViewportPreviewBound === true) return;
    cardRef.__bgbViewportPreviewBound = true;

    const activate = () => {
      const preview = cardRef.querySelector(".card-preview");
      if (!preview) return;
      if (activeCardRef && activeCardRef !== cardRef) {
        const focused = document.activeElement;
        if (focused && activeCardRef.contains(focused) && typeof focused.blur === "function") {
          focused.blur();
        }
        resetPreview(activeCardRef.querySelector(".card-preview"));
      }
      activeCardRef = cardRef;
      forceShow(preview);
      window.requestAnimationFrame(() => clampPreview(cardRef));
    };

    const reset = (event) => {
      const relatedTarget = event && event.relatedTarget;
      if (relatedTarget instanceof Node && cardRef.contains(relatedTarget)) {
        return;
      }
      window.requestAnimationFrame(() => {
        if (isInteractive(cardRef)) return;
        resetPreview(cardRef.querySelector(".card-preview"));
        if (activeCardRef === cardRef) activeCardRef = null;
      });
    };

    cardRef.addEventListener("mouseenter", activate);
    cardRef.addEventListener("mousemove", activate);
    cardRef.addEventListener("focusin", activate);
    cardRef.addEventListener("mouseleave", reset);
    cardRef.addEventListener("focusout", reset);

    const preview = cardRef.querySelector(".card-preview");
    const canPreviewReceiveHover = preview && !preview.matches("img.card-preview, .card-preview-placeholder");
    if (canPreviewReceiveHover && preview.__bgbViewportPreviewHoverBound !== true) {
      preview.__bgbViewportPreviewHoverBound = true;
      preview.addEventListener("mouseenter", activate);
      preview.addEventListener("mousemove", activate);
      preview.addEventListener("mouseleave", reset);
    }
  });
};

// 1.3 Generic hover image preview for elements with data-hover-preview-src.
const setupHoverImagePreview = () => {
  const targets = Array.from(document.querySelectorAll("[data-hover-preview-src]"));
  if (!targets.length) return;

  const margin = 10;
  const gap = 18;

  const createPreview = (target) => {
    const src = target.getAttribute("data-hover-preview-src");
    if (!src) return null;
    const alt = target.getAttribute("data-hover-preview-alt") || "Preview";

    const wrap = document.createElement("div");
    wrap.className = "hover-preview-pop";
    const img = document.createElement("img");
    img.src = src;
    img.alt = alt;
    wrap.appendChild(img);
    document.body.appendChild(wrap);
    return { wrap, img };
  };

  const placePreview = (target, preview) => {
    if (!target || !preview) return;
    const { wrap } = preview;
    const anchor = target.getBoundingClientRect();
    const box = wrap.getBoundingClientRect();
    const popupWidth = box.width || 0;
    const popupHeight = box.height || 0;
    if (!popupWidth || !popupHeight) return;

    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
    if (!viewportWidth) return;

    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    let left = anchor.right + gap;
    if (left + popupWidth > viewportWidth - margin) {
      left = anchor.left - popupWidth - gap;
    }
    const minLeft = margin;
    const maxLeft = Math.max(minLeft, viewportWidth - popupWidth - margin);
    left = Math.min(Math.max(left, minLeft), maxLeft);

    const centerY = anchor.top + (anchor.height / 2);
    const top = scrollY + centerY - (popupHeight / 2);

    wrap.style.position = "absolute";
    wrap.style.left = `${Math.round(scrollX + left)}px`;
    wrap.style.top = `${Math.round(Math.max(margin, top))}px`;
  };

  targets.forEach((target) => {
    if (target.dataset.hoverPreviewBound === "1") return;
    target.dataset.hoverPreviewBound = "1";

    const preview = createPreview(target);
    if (!preview) return;
    const { wrap, img } = preview;
    let open = false;

    const show = () => {
      open = true;
      wrap.classList.add("is-open");
      wrap.style.left = "-9999px";
      wrap.style.top = "-9999px";
      window.requestAnimationFrame(() => {
        placePreview(target, preview);
      });
    };

    const hide = () => {
      open = false;
      wrap.classList.remove("is-open");
    };

    const refresh = () => {
      if (!open) return;
      placePreview(target, preview);
    };

    target.addEventListener("mouseenter", show);
    target.addEventListener("mouseleave", hide);
    target.addEventListener("focusin", show);
    target.addEventListener("focusout", hide);
    window.addEventListener("resize", refresh, { passive: true });
    window.addEventListener("scroll", refresh, { passive: true });
    img.addEventListener("load", refresh);
  });
};

setupHoverImagePreview();

// 2. Page Fade-in Animation
window.addEventListener("load", () => {
  document.body.classList.add("loaded");
});

// 3. Dark Mode Toggle (Medieval Torchlight Theme)
let torchFlickerTimer = 0;

const updateTorchToggleLabel = () => {
  const button = document.getElementById("torch-toggle");
  if (!button) return;
  const isTorchMode = document.body.classList.contains("torch-mode");
  button.setAttribute("aria-label", isTorchMode
    ? "Extinguish the torch and switch to light mode"
    : "Light the torch and switch to torch mode");
  button.title = isTorchMode ? "Extinguish the torch" : "Light the torch";
  const image = button.querySelector("img");
  if (image) image.alt = isTorchMode ? "Extinguished medieval torch" : "Lit medieval torch";
};

const startTorchFlicker = () => {
  if (torchFlickerTimer) return;
  torchFlickerTimer = window.setInterval(() => {
    if (!document.body.classList.contains("torch-mode")) return;
    // A body filter makes fixed controls scroll with the document. Flicker only
    // the background glow so the torch and other viewport controls stay fixed.
    document.body.style.setProperty("--torch-glow-opacity", String(0.05 + Math.random() * 0.08));
  }, 200);
};

const stopTorchFlicker = () => {
  if (!torchFlickerTimer) return;
  window.clearInterval(torchFlickerTimer);
  torchFlickerTimer = 0;
};

const enableTorchMode = () => {
  document.body.classList.add("torch-mode");
  updateTorchToggleLabel();
  localStorage.setItem("torchMode", "enabled");
  startTorchFlicker();
};

const disableTorchMode = () => {
  document.body.classList.remove("torch-mode");
  updateTorchToggleLabel();
  localStorage.setItem("torchMode", "disabled");
  stopTorchFlicker();
  document.body.style.removeProperty("--torch-glow-opacity");
};

// Restore saved mode
if (localStorage.getItem("torchMode") === "enabled") enableTorchMode();

// Optional toggle button handler (if added to HTML)
const torchBtn = document.getElementById("torch-toggle");
if (torchBtn) {
  torchBtn.addEventListener("click", () => {
    if (document.body.classList.contains("torch-mode")) disableTorchMode();
    else enableTorchMode();
  });
}

if (document.body.classList.contains("torch-mode")) {
  startTorchFlicker();
}

// 4. Shared helpers used by page-specific scripts.
window.BGB = {
  ...(window.BGB || {}),
  setupContentLists,
  setupSmoothScrollLinks,
  setupSubnavActiveState,
  setupHoverImagePreview,
  resetHoverPreviewStyles,
  bindCardRefViewportPreviews,
  positionCardRefPreview,
};
