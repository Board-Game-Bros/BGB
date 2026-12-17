// Data-driven renderer for Arkham parallel campaign record pages.
(() => {
  const root = document.getElementById("arkham-parallel-campaign-root");
  if (!root) return;

  const dataSource = String(root.getAttribute("data-source") || "").trim();
  if (!dataSource) return;
  const customizableStateUtils = window.AHLCG_CUSTOMIZABLE_STATE_UTILS && typeof window.AHLCG_CUSTOMIZABLE_STATE_UTILS === "object"
    ? window.AHLCG_CUSTOMIZABLE_STATE_UTILS
    : null;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (typeof text === "string") node.textContent = text;
    return node;
  }

  const INLINE_ARKHAM_TOKENS = [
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
    ...["A", "B", "C", "D", "E"].map((letter) => ({
      pattern: `seal ${letter}`,
      src: `/assets/icon/seal_${letter.toLowerCase()}.svg`,
      alt: `seal ${letter}`,
    })),
  ];
  const inlineArkhamTokenPattern = new RegExp(
    `(?<![\\w+−-])(["“]?(?:${INLINE_ARKHAM_TOKENS.map((token) => token.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})["”]?(?=\\s+tokens?\\b)|(?:\\+1|0|[-−][1-8])(?=\\s*×\\s*\\d+))`,
    "gi"
  );

  function appendInlineArkhamText(node, text) {
    let source = String(text || "");
    if (/\btokens:\s/i.test(source)) {
      source = source.replace(/([+−-][1-8]|\b0)(?=\s+\(\d+\))/g, "$1 token");
    }
    if (!source) return;
    const parts = source.split(inlineArkhamTokenPattern);
    parts.forEach((part) => {
      if (!part) return;
      const token = INLINE_ARKHAM_TOKENS.find((entry) => entry.pattern.toLowerCase() === part.replace(/["“”]/g, "").replace(/−/g, "-").toLowerCase());
      if (token) {
        const img = document.createElement("img");
        img.className = "inline-chaos-token";
        img.src = token.src;
        img.alt = token.alt;
        img.title = token.alt;
        node.appendChild(img);
        return;
      }
      node.appendChild(document.createTextNode(part));
    });
  }

  function elWithInlineArkhamText(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (typeof text === "string") appendInlineArkhamText(node, text);
    return node;
  }

  function appendItems(parent, items, className) {
    (Array.isArray(items) ? items : []).forEach((item) => {
      parent.appendChild(el("span", className, String(item || "")));
    });
  }

  function normalizeCatalogKey(text) {
    if (customizableStateUtils && typeof customizableStateUtils.normalizeCatalogKey === "function") {
      return customizableStateUtils.normalizeCatalogKey(text);
    }
    return String(text || "")
      .toLowerCase()
      .replace(/["']/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .replace(/\s+/g, " ");
  }

  function getCustomizableDefinition(cardName) {
    if (customizableStateUtils && typeof customizableStateUtils.getCustomizableDefinition === "function") {
      return customizableStateUtils.getCustomizableDefinition(cardName);
    }
    const lib = window.AHLCG_CUSTOMIZABLE_LIBRARY && typeof window.AHLCG_CUSTOMIZABLE_LIBRARY === "object"
      ? window.AHLCG_CUSTOMIZABLE_LIBRARY.cards || {}
      : {};
    return lib[normalizeCatalogKey(cardName)] || null;
  }

  function getCustomizableGroupIds(group) {
    if (customizableStateUtils && typeof customizableStateUtils.getCustomizableGroupIds === "function") {
      return customizableStateUtils.getCustomizableGroupIds(group);
    }
    const boxes = Number(group && group.boxes) > 0 ? Number(group.boxes) : 0;
    const baseId = String(group && group.id ? group.id : "").trim();
    if (!baseId || boxes <= 0) return [];
    return Array.from({ length: boxes }, (_, idx) => `${baseId}.${idx + 1}`);
  }

  function inferCardImagePath(cardName) {
    const normalized = normalizeCatalogKey(cardName).replace(/\s+/g, "_");
    return normalized ? `/assets/boardgames/ahlcg_cards/${normalized}.png` : "";
  }

  function getBaselineCustomizableIds(investigator, cardName) {
    const registry = window.BGB_AHLCG_CUSTOMIZABLE_REGISTRY || null;
    if (customizableStateUtils && registry && typeof customizableStateUtils.getBaselineIds === "function") {
      return customizableStateUtils.getBaselineIds(registry, investigator, cardName);
    }
    const state = window.BGB_AHLCG_CUSTOMIZABLE_STATE && typeof window.BGB_AHLCG_CUSTOMIZABLE_STATE === "object"
      ? window.BGB_AHLCG_CUSTOMIZABLE_STATE
      : {};
    const investigatorState = state[String(investigator || "").trim()];
    if (!investigatorState || typeof investigatorState !== "object") return [];
    const ids = investigatorState[String(cardName || "").trim()];
    return Array.isArray(ids) ? ids.map((id) => String(id || "").trim()).filter(Boolean) : [];
  }

  function getCurrentCustomizableIds(investigator, cardName) {
    const investigatorName = String(investigator || "").trim();
    const targetCardKey = normalizeCatalogKey(cardName);
    let latestIds = [];

    Array.from(document.querySelectorAll(".upgrade-card")).forEach((card) => {
      const heading = card.querySelector("h3");
      if (!heading) return;
      const name = String(heading.getAttribute("data-investigator-name") || "").trim();
      if (name !== investigatorName) return;
      const rows = Array.from(card.querySelectorAll("[data-customizable-card-key]")).filter((row) => {
        return normalizeCatalogKey(row.getAttribute("data-customizable-card-key") || "") === targetCardKey;
      });
      if (!rows.length) return;
      const lastRow = rows[rows.length - 1];
      latestIds = String(lastRow.getAttribute("data-customizable-effective-ids") || "")
        .split(",")
        .map((id) => String(id || "").trim())
        .filter(Boolean);
    });

    return latestIds.length ? latestIds : getBaselineCustomizableIds(investigatorName, cardName);
  }

  function getStateScopedCustomizableIds(investigator, cardName, stateId) {
    const registry = window.BGB_AHLCG_CUSTOMIZABLE_REGISTRY || null;
    if (customizableStateUtils && registry && typeof customizableStateUtils.resolveStateIds === "function") {
      return customizableStateUtils.resolveStateIds(registry, investigator, cardName, stateId);
    }
    return [];
  }

  function buildCurrentCustomizablePreview(cardName, investigator, stateId, overrideCheckedIds) {
    const definition = getCustomizableDefinition(cardName);
    if (!definition) return null;

    const wrap = el("div", "card-preview customizable-preview story-note-customizable-preview");
    const img = document.createElement("img");
    img.className = "customizable-preview-image";
    img.src = inferCardImagePath(cardName);
    img.alt = String(cardName || "");
    wrap.appendChild(img);

    const panel = el("div", "customizable-preview-panel story-note-customizable-panel");
    const checked = new Set(
      Array.isArray(overrideCheckedIds) && overrideCheckedIds.length
        ? overrideCheckedIds.map((id) => String(id || "").trim()).filter(Boolean)
        : (stateId ? getStateScopedCustomizableIds(investigator, cardName, stateId) : [])
      || []
    );
    if (!checked.size && (!Array.isArray(overrideCheckedIds) || !overrideCheckedIds.length) && !stateId) {
      getCurrentCustomizableIds(investigator, cardName).forEach((id) => checked.add(id));
    }

    (definition.groups || []).forEach((group) => {
      const row = el("div", "customizable-group");
      const head = el("div", "customizable-group-head");
      head.appendChild(el("span", "customizable-group-label", String(group.label || "").replace(/\.$/, "")));
      const boxes = el("div", "customizable-group-boxes");
      getCustomizableGroupIds(group).forEach((id, idx) => {
        const chip = el("span", "customizable-box", String(idx + 1));
        if (checked.has(id)) chip.classList.add("is-inherited");
        boxes.appendChild(chip);
      });
      head.appendChild(boxes);
      row.appendChild(head);
      if (group.text) {
        const text = el("p", "customizable-group-text");
        customizableStateUtils.appendRulesText(text, group.text);
        row.appendChild(text);
      }
      panel.appendChild(row);
    });

    wrap.appendChild(panel);
    return wrap;
  }

  function renderStoryNoteItem(item) {
    if (item && typeof item === "object" && item.customizableHover) {
      const li = el("li", item.className ? String(item.className) : "");
      const config = item.customizableHover;
      const ref = elWithInlineArkhamText("span", "card-ref story-note-inline-card-ref", String(config.text || ""));
      const syncPreview = () => {
        const existing = ref.querySelector(".card-preview");
        const preview = buildCurrentCustomizablePreview(config.card, config.investigator, config.stateId, config.checkedIds);
        // Keep the live scroller when entering it; replace only changed state.
        if (existing && preview && existing.innerHTML === preview.innerHTML) return;
        if (existing) existing.remove();
        if (preview) ref.appendChild(preview);
      };
      ref.addEventListener("mouseenter", syncPreview);
      ref.addEventListener("focus", syncPreview);
      syncPreview();
      li.appendChild(ref);
      return li;
    }
    return elWithInlineArkhamText("li", item && item.className ? String(item.className) : "", String(item && item.text ? item.text : item || ""));
  }

  function renderPartnerPortraits(partners) {
    const gallery = el("div", "campaign-partner-gallery");
    gallery.setAttribute("role", "list");

    (Array.isArray(partners) ? partners : []).forEach((partner) => {
      const name = String(partner && partner.name ? partner.name : "").trim();
      const role = String(partner && partner.role ? partner.role : "").trim();
      const item = el("button", "campaign-partner card-ref");
      item.type = "button";
      item.setAttribute("role", "listitem");
      item.setAttribute("aria-label", role ? `${name}, ${role}` : name);
      item.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "mouse") return;
        event.preventDefault();
        if (document.activeElement === item) item.blur();
      });

      const portrait = el("span", "campaign-partner-portrait");
      const avatar = document.createElement("img");
      avatar.className = "campaign-partner-avatar";
      avatar.src = String(partner && partner.avatarSrc ? partner.avatarSrc : "");
      avatar.alt = "";
      avatar.loading = "lazy";
      portrait.appendChild(avatar);

      const frame = document.createElement("img");
      frame.className = "campaign-partner-frame";
      frame.src = "/assets/boardgames/ahlcg_partner_avatars/medieval_round_frame.png";
      frame.alt = "";
      frame.loading = "lazy";
      portrait.appendChild(frame);
      item.appendChild(portrait);

      item.appendChild(el("span", "campaign-partner-name", name));

      const preview = document.createElement("img");
      preview.className = "card-preview campaign-partner-card-preview";
      preview.src = String(partner && partner.cardSrc ? partner.cardSrc : "");
      preview.alt = `${name} card`;
      item.appendChild(preview);
      gallery.appendChild(item);
    });

    return gallery;
  }

  function renderAssignmentCharacter(person, kind) {
    const name = String(person && person.name ? person.name : "").trim();
    const role = String(person && person.role ? person.role : "").trim();
    const item = el("button", `campaign-assignment-character campaign-assignment-${kind} card-ref`);
    item.type = "button";
    item.setAttribute("aria-label", role ? `${name}, ${role}` : name);
    item.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse") return;
      event.preventDefault();
      if (document.activeElement === item) item.blur();
    });

    const portrait = el("span", "campaign-assignment-portrait");
    const avatar = document.createElement("img");
    avatar.className = "campaign-assignment-avatar";
    avatar.src = String(person && person.avatarSrc ? person.avatarSrc : "");
    avatar.alt = "";
    avatar.loading = "lazy";
    portrait.appendChild(avatar);

    const frame = document.createElement("img");
    frame.className = "campaign-assignment-frame";
    frame.src = "/assets/boardgames/ahlcg_partner_avatars/medieval_round_frame.png";
    frame.alt = "";
    frame.loading = "lazy";
    portrait.appendChild(frame);
    item.appendChild(portrait);

    const text = el("span", "campaign-assignment-character-text");
    text.appendChild(el("strong", "campaign-assignment-name", name));
    if (role) text.appendChild(el("small", "campaign-assignment-role", role));
    item.appendChild(text);

    const cardSrc = String(person && person.cardSrc ? person.cardSrc : "").trim();
    if (cardSrc) {
      const preview = document.createElement("img");
      preview.className = "card-preview campaign-assignment-card-preview";
      preview.src = cardSrc;
      preview.alt = `${name} card`;
      item.appendChild(preview);
    }
    return item;
  }

  function renderPartnerAssignments(assignments) {
    const list = el("div", "campaign-partner-assignments");
    list.setAttribute("role", "list");
    list.setAttribute("aria-label", "Investigator partner assignments");

    (Array.isArray(assignments) ? assignments : []).forEach((assignment) => {
      const row = el("div", "campaign-partner-assignment");
      row.setAttribute("role", "listitem");
      row.appendChild(renderAssignmentCharacter(assignment && assignment.investigator, "investigator"));

      const connector = el("span", "campaign-assignment-connector");
      connector.appendChild(el("span", "campaign-assignment-line"));
      connector.appendChild(el("span", "campaign-assignment-label", "accompanied by"));
      connector.appendChild(el("span", "campaign-assignment-arrow", "›"));
      row.appendChild(connector);

      row.appendChild(renderAssignmentCharacter(assignment && assignment.partner, "partner"));
      list.appendChild(row);
    });

    return list;
  }

  function renderExpeditionTeam(members) {
    const list = el("div", "campaign-expedition-team");
    list.setAttribute("role", "list");
    list.setAttribute("aria-label", "Expedition Team status");

    (Array.isArray(members) ? members : []).forEach((member) => {
      const name = String(member && member.name ? member.name : "").trim();
      const role = String(member && member.role ? member.role : "").trim();
      const status = String(member && member.status ? member.status : "active").trim();
      const row = el("div", `campaign-expedition-member campaign-expedition-member-${status}`);
      row.setAttribute("role", "listitem");

      const portrait = el("span", "campaign-expedition-portrait");
      const avatar = document.createElement("img");
      avatar.className = "campaign-expedition-avatar";
      avatar.src = String(member && member.avatarSrc ? member.avatarSrc : "");
      avatar.alt = "";
      avatar.loading = "lazy";
      portrait.appendChild(avatar);

      const frame = document.createElement("img");
      frame.className = "campaign-expedition-frame";
      frame.src = "/assets/boardgames/ahlcg_partner_avatars/medieval_round_frame.png";
      frame.alt = "";
      frame.loading = "lazy";
      portrait.appendChild(frame);
      row.appendChild(portrait);

      const identity = el("span", "campaign-expedition-identity");
      identity.appendChild(el("strong", "campaign-expedition-name", name));
      if (role) identity.appendChild(el("small", "campaign-expedition-role", role));
      row.appendChild(identity);

      const state = el("span", "campaign-expedition-state");
      const appendConditionIcons = (type, count) => {
        const amount = Math.max(0, Number.parseInt(String(count || 0), 10) || 0);
        for (let index = 0; index < amount; index += 1) {
          const icon = document.createElement("img");
          icon.className = `campaign-expedition-condition campaign-expedition-${type}`;
          icon.src = `/assets/icon/${type}_icon.png`;
          icon.alt = type;
          icon.title = `${name}: ${amount} ${type}`;
          state.appendChild(icon);
        }
      };
      appendConditionIcons("damage", member && member.damage);
      appendConditionIcons("horror", member && member.horror);
      if (member && member.resolute === true) {
        const resolute = el("span", "campaign-expedition-status-label campaign-expedition-resolute", "✓");
        resolute.setAttribute("role", "img");
        resolute.setAttribute("aria-label", "Resolute");
        resolute.title = `${name}: Resolute`;
        state.appendChild(resolute);
      }
      if (status === "mia" || status === "rescued") {
        const statusLabel = el("span", "campaign-expedition-status-label", "MIA");
        if (status === "rescued") statusLabel.classList.add("campaign-expedition-status-rescued");
        state.appendChild(statusLabel);
      }
      row.appendChild(state);
      list.appendChild(row);
    });

    return list;
  }

  function renderCustomizableStateNote(note) {
    const wrap = el("div", "story-note customizable-state-note");
    if (note.title) wrap.appendChild(el("h4", "", String(note.title)));
    if (note.text) wrap.appendChild(el("p", "", String(note.text)));

    const definition = getCustomizableDefinition(note.card);
    if (!definition) return wrap;

    const meta = el("div", "record-meta");
    appendItems(meta, [
      `Investigator: ${String(note.investigator || "")}`,
      `Card: ${String(definition.displayName || note.card || "")}`,
    ], "meta-item");
    wrap.appendChild(meta);

    const checked = new Set(Array.isArray(note.checkedIds) ? note.checkedIds.map((id) => String(id || "").trim()).filter(Boolean) : []);
    const list = el("div", "customizable-preview-panel");
    (definition.groups || []).forEach((group) => {
      const row = el("div", "customizable-group");
      const head = el("div", "customizable-group-head");
      head.appendChild(el("span", "customizable-group-label", String(group.label || "").replace(/\.$/, "")));
      const boxes = el("div", "customizable-group-boxes");
      getCustomizableGroupIds(group).forEach((id, idx) => {
        const chip = el("span", "customizable-box", String(idx + 1));
        if (checked.has(id)) chip.classList.add("is-inherited");
        boxes.appendChild(chip);
      });
      head.appendChild(boxes);
      row.appendChild(head);
      if (group.text) {
        const text = el("p", "customizable-group-text");
        customizableStateUtils.appendRulesText(text, group.text);
        row.appendChild(text);
      }
      list.appendChild(row);
    });
    wrap.appendChild(list);
    return wrap;
  }

  function renderStoryNote(note) {
    if (note && typeof note === "object" && note.customizableState) {
      return renderCustomizableStateNote(note.customizableState);
    }
    const wrap = el("div", "story-note");
    if (note.title) wrap.appendChild(el("h4", "", String(note.title)));
    if (note.text) wrap.appendChild(elWithInlineArkhamText("p", "", String(note.text)));
    if (Array.isArray(note.partnerPortraits) && note.partnerPortraits.length) {
      wrap.appendChild(renderPartnerPortraits(note.partnerPortraits));
    }
    if (Array.isArray(note.partnerAssignments) && note.partnerAssignments.length) {
      wrap.appendChild(renderPartnerAssignments(note.partnerAssignments));
    }
    if (Array.isArray(note.expeditionTeam) && note.expeditionTeam.length) {
      wrap.appendChild(renderExpeditionTeam(note.expeditionTeam));
    }
    if (Array.isArray(note.items) && note.items.length) {
      const list = el("ul", note.listClass || "");
      note.items.forEach((item) => {
        list.appendChild(renderStoryNoteItem(item));
      });
      wrap.appendChild(list);
    }
    return wrap;
  }

  function appendStoryNoteContent(parent, note) {
    if (!note || typeof note !== "object") return;
    if (note.title) parent.appendChild(el("h4", "", String(note.title)));
    if (note.text) parent.appendChild(elWithInlineArkhamText("p", "", String(note.text)));
    if (note.keyCard && window.BGBArkhamJourney) {
      parent.appendChild(window.BGBArkhamJourney.renderKey(note.keyCard));
    }
    if (Array.isArray(note.partnerPortraits) && note.partnerPortraits.length) {
      parent.appendChild(renderPartnerPortraits(note.partnerPortraits));
    }
    if (Array.isArray(note.partnerAssignments) && note.partnerAssignments.length) {
      parent.appendChild(renderPartnerAssignments(note.partnerAssignments));
    }
    if (Array.isArray(note.expeditionTeam) && note.expeditionTeam.length) {
      parent.appendChild(renderExpeditionTeam(note.expeditionTeam));
    }
    if (Array.isArray(note.items) && note.items.length) {
      const list = el("ul", note.listClass || "");
      note.items.forEach((item) => {
        list.appendChild(renderStoryNoteItem(item));
      });
      parent.appendChild(list);
    }
  }

  function renderLinearStoryEntry(entry) {
    if (window.BGBArkhamJourney && ["visit", "travel"].includes(entry.variant)) {
      return window.BGBArkhamJourney.renderEntry(entry, renderLinearStoryEntry);
    }
    if (String(entry.variant || "") === "session-meta") {
      const meta = el("div", "record-meta linear-session-meta");
      appendItems(meta, entry.metaItems, "meta-item");
      return meta;
    }
    const section = el("div", "scenario-log linear-story-entry");
    if (entry.id) section.id = String(entry.id);
    section.appendChild(el("h3", "", String(entry.title || "")));

    if (Array.isArray(entry.statusChips) && entry.statusChips.length) {
      const status = el("div", "campaign-status");
      appendItems(status, entry.statusChips, "status-chip");
      section.appendChild(status);
    }

    if (Array.isArray(entry.metaItems) && entry.metaItems.length) {
      const meta = el("div", "record-meta");
      appendItems(meta, entry.metaItems, "meta-item");
      section.appendChild(meta);
    }

    const storyNote = el("div", "story-note");
    (Array.isArray(entry.notes) ? entry.notes : []).forEach((note) => {
      appendStoryNoteContent(storyNote, note || {});
    });
    section.appendChild(storyNote);

    return section;
  }

  function renderCampaignLogSection(data, main) {
    if (!data || !Array.isArray(data.sections) || !data.sections.length) return;
    const section = el("section", "record-section");
    section.id = "campaign-log";
    section.appendChild(el("h2", "section-title", String(data.title || "Campaign Log")));
    const card = el("div", "record-card");
    (Array.isArray(data.sections) ? data.sections : []).forEach((entry) => {
      const block = el("div", "campaign-log-group");
      if (String(entry.title || "").trim() === "Expedition Team") {
        block.classList.add("campaign-log-group-expedition");
      }
      if (entry.title) {
        block.appendChild(el("h3", "campaign-log-group-title", String(entry.title)));
      }
      if (Array.isArray(entry.metaItems) && entry.metaItems.length) {
        const meta = el("div", "record-meta");
        appendItems(meta, entry.metaItems, "meta-item");
        block.appendChild(meta);
      }
      const noteWrap = el("div", "story-note");
      (Array.isArray(entry.notes) ? entry.notes : []).forEach((note) => {
        appendStoryNoteContent(noteWrap, note || {});
      });
      block.appendChild(noteWrap);
      card.appendChild(block);
    });

    section.appendChild(card);
    main.appendChild(section);
  }

  function renderUpgradeCard(card) {
    const article = el("article", "upgrade-card");
    const startingTrauma = card && typeof card.startingTrauma === "object" && card.startingTrauma
      ? card.startingTrauma
      : {};
    const startingPhysical = Math.max(0, Number.parseInt(String(startingTrauma.physical || 0), 10) || 0);
    const startingMental = Math.max(0, Number.parseInt(String(startingTrauma.mental || 0), 10) || 0);
    article.dataset.startingPhysicalTrauma = String(startingPhysical);
    article.dataset.startingMentalTrauma = String(startingMental);
    article.dataset.startingXp = String(Math.max(0, Number.parseInt(String(card.startingXp || 0), 10) || 0));

    const heading = el("h3");
    if (card.name) {
      heading.setAttribute("data-investigator-name", String(card.name));
    }
    const pill = el("span", "investigator-pill card-ref", String(card.name || ""));
    const preview = document.createElement("img");
    preview.className = "card-preview";
    preview.src = String(card.imageSrc || "");
    preview.alt = String(card.imageAlt || card.name || "");
    pill.appendChild(preview);
    heading.appendChild(pill);
    article.appendChild(heading);

    article.appendChild(el("p", "xp-line", String(card.currentXp || "Current XP: 0")));

    const upgradeList = el("div", "upgrade-list");
    upgradeList.innerHTML = String(card.upgradeHtml || "").trim();
    (Array.isArray(card.storyWeaknessOverrides) ? card.storyWeaknessOverrides : []).forEach((override) => {
      const entryUid = String(override && override.entryUid ? override.entryUid : "").trim();
      const counts = override && typeof override.counts === "object" && override.counts ? override.counts : null;
      if (!entryUid || !counts) return;
      const entry = Array.from(upgradeList.querySelectorAll("[data-entry-uid]")).find((node) => {
        return String(node.getAttribute("data-entry-uid") || "").trim() === entryUid;
      });
      if (entry) entry.dataset.storyWeaknessStatus = JSON.stringify(counts);
    });
    article.appendChild(upgradeList);

    article.appendChild(el("p", "current-trauma-status", String(card.currentTraumaStatus || "Current Trauma Status: Physical 0, Mental 0.")));
    return article;
  }

  function renderUpgradeTrack(track) {
    const wrap = el("div", "dream-upgrade-track");
    wrap.appendChild(el("h3", "track-upgrade-title", String(track.title || "")));

    if (Array.isArray(track.cards) && track.cards.length) {
      const grid = el("div", "upgrade-grid");
      track.cards.forEach((card) => grid.appendChild(renderUpgradeCard(card || {})));
      wrap.appendChild(grid);
      return wrap;
    }

    if (track.emptyNote) {
      wrap.appendChild(renderStoryNote(track.emptyNote));
    }
    return wrap;
  }

  function slugifyDeckDataName(name) {
    return String(name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  function compactDate(value) {
    const match = String(value || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return "";
    return match[3] + match[1] + match[2];
  }

  function extractInitialDeckCards(deckData) {
    const rows = [];
    (Array.isArray(deckData && deckData.deckColumns) ? deckData.deckColumns : []).forEach((column) => {
      (Array.isArray(column && column.sections) ? column.sections : []).forEach((section) => {
        const title = String(section && section.title ? section.title : "").trim();
        if (/^Side Deck\b/i.test(title)) return;
        (Array.isArray(section && section.cards) ? section.cards : []).forEach((card) => {
          const name = String(card && card.name ? card.name : "").trim();
          if (!name) return;
          const qty = Number(card && card.qty);
          rows.push({
            name,
            qty: Number.isFinite(qty) && qty > 0 ? Math.trunc(qty) : 1,
          });
        });
      });
    });
    return rows;
  }

  async function loadInitialDecks(data) {
    const initialDecks = {};
    const campaignDate = compactDate(data && data.upgradeManager && data.upgradeManager.campaignStartNote
      ? data.upgradeManager.campaignStartNote.date
      : "");
    const cards = (Array.isArray(data.upgradeTracks) ? data.upgradeTracks : [])
      .flatMap((track) => Array.isArray(track && track.cards) ? track.cards : []);

    await Promise.all(cards.map(async (card) => {
      const name = String(card && card.name ? card.name : "").trim();
      if (!name) return;
      if (Array.isArray(card.initialDeckCards)) {
        initialDecks[name] = extractInitialDeckCards({ deckColumns: [{ sections: [{ cards: card.initialDeckCards }] }] });
        return;
      }
      const source = String(card && card.deckSource ? card.deckSource : "").trim()
        || (campaignDate && slugifyDeckDataName(name)
          ? `/assets/data/arkham_${slugifyDeckDataName(name)}_${campaignDate}.json`
          : "");
      if (!source) return;
      try {
        const response = await window.fetch(source, { cache: "no-cache" });
        if (!response.ok) return;
        const deckData = await response.json();
        const rows = extractInitialDeckCards(deckData || {});
        if (rows.length) initialDecks[name] = rows;
      } catch (_error) {
        // Missing deck data should not block rendering; it only disables removed-card validation for that investigator.
      }
    }));

    return initialDecks;
  }

  function buildPersistableParallelCampaignJson(state, sourceContent) {
    const payload = JSON.parse(String(sourceContent || "{}"));
    const tracks = Array.isArray(payload.upgradeTracks) ? payload.upgradeTracks : [];
    tracks.forEach((track) => {
      const cards = Array.isArray(track.cards) ? track.cards : [];
      cards.forEach((card) => {
        const name = String(card && card.name ? card.name : "").trim();
        if (!name || typeof state[name] !== "string") return;
        const renderedCard = Array.from(document.querySelectorAll(".upgrade-card")).find((node) => {
          const heading = node.querySelector("h3");
          if (!heading) return false;
          const dataName = String(heading.getAttribute("data-investigator-name") || "").trim();
          return dataName === name;
        });
        if (!renderedCard) return;
        const xpLine = renderedCard.querySelector(".xp-line");
        const traumaStatus = renderedCard.querySelector(".current-trauma-status");
        card.upgradeHtml = state[name];
        if (xpLine) card.currentXp = xpLine.textContent.trim();
        if (traumaStatus) card.currentTraumaStatus = traumaStatus.textContent.trim();
      });
    });
    return JSON.stringify(payload, null, 2) + "\n";
  }

  async function renderPage(data) {
    root.innerHTML = "";
    document.title = String(data.pageTitle || "Arkham Horror LCG");
    const rawCustomizableState = Array.isArray(data.customizableState) ? data.customizableState : [];
    window.BGB_AHLCG_CUSTOMIZABLE_REGISTRY = customizableStateUtils && typeof customizableStateUtils.createRegistry === "function"
      ? customizableStateUtils.createRegistry(rawCustomizableState)
      : null;
    window.BGB_AHLCG_CUSTOMIZABLE_STATE = customizableStateUtils && typeof customizableStateUtils.toBaselineStateMap === "function"
      ? customizableStateUtils.toBaselineStateMap(rawCustomizableState)
      : {};
    window.BGB_AHLCG_CUSTOMIZABLE_INITIAL_STATE = customizableStateUtils && typeof customizableStateUtils.toInitialStateMap === "function"
      ? customizableStateUtils.toInitialStateMap(rawCustomizableState)
      : {};

    const main = el("main", "container");
    main.appendChild(el("h1", "page-title", String(data.headerTitle || data.pageTitle || "Arkham Horror LCG")));

    const subnav = el("div", "subnav");
    (Array.isArray(data.subnav) ? data.subnav : []).forEach((item) => {
      const link = el("a", "", String(item.label || ""));
      link.href = String(item.href || "#");
      subnav.appendChild(link);
    });
    main.appendChild(subnav);

    if (data.worldMap && window.BGBArkhamJourney) {
      main.appendChild(await window.BGBArkhamJourney.renderMap(data.worldMap));
    }

    const overview = data.overview || {};
    const overviewSection = el("section", "record-section");
    overviewSection.id = "story-notes";
    overviewSection.appendChild(el("h2", "section-title", String(overview.title || "Campaign Overview")));
    const overviewCard = el("div", "record-card");

    const campaignStatus = el("div", "campaign-status");
    appendItems(campaignStatus, overview.statusChips, "status-chip");
    overviewCard.appendChild(campaignStatus);

    if (Array.isArray(overview.metaItems) && overview.metaItems.length) {
      const meta = el("div", "record-meta");
      appendItems(meta, overview.metaItems, "meta-item");
      overviewCard.appendChild(meta);
    }

    const useLinearStoryLayout = Boolean(data.linearStoryLayout);
    if (Array.isArray(data.storyNotes) && data.storyNotes.length) {
      data.storyNotes.forEach((entry) => {
        overviewCard.appendChild(renderLinearStoryEntry(entry || {}));
      });
      overviewSection.appendChild(overviewCard);
      main.appendChild(overviewSection);
    } else {
      (Array.isArray(overview.sections) ? overview.sections : []).forEach((section) => {
        const scenarioLog = el("div", "scenario-log");
        scenarioLog.appendChild(el("h3", "", String(section.title || "")));
        if (Array.isArray(section.metaItems) && section.metaItems.length) {
          const innerMeta = el("div", "record-meta");
          appendItems(innerMeta, section.metaItems, "meta-item");
          scenarioLog.appendChild(innerMeta);
        }
        (Array.isArray(section.notes) ? section.notes : []).forEach((note) => {
          scenarioLog.appendChild(renderStoryNote(note || {}));
        });
        overviewCard.appendChild(scenarioLog);
      });

      if (Array.isArray(overview.teamColumns) && overview.teamColumns.length) {
        const teamGrid = el("div", "dream-eaters-overview-grid");
        overview.teamColumns.forEach((note) => teamGrid.appendChild(renderStoryNote(note || {})));
        overviewCard.appendChild(teamGrid);
      }
      overviewSection.appendChild(overviewCard);
      main.appendChild(overviewSection);
    }

    if (data.nextSession && Array.isArray(data.nextSession.entries) && data.nextSession.entries.length) {
      const plannedSection = el("section", "record-section");
      plannedSection.id = "next-session";
      plannedSection.appendChild(el("h2", "section-title", String(data.nextSession.title || "Next Session")));
      const plannedCard = el("div", "record-card");
      data.nextSession.entries.forEach((entry) => plannedCard.appendChild(renderLinearStoryEntry(entry || {})));
      plannedSection.appendChild(plannedCard);
      main.appendChild(plannedSection);
    }

    if (useLinearStoryLayout) {
      renderCampaignLogSection(data.campaignLog || {}, main);
    } else {
      const timeline = data.timeline || {};
      const timelineSection = el("section", "record-section");
      timelineSection.id = "timeline";
      timelineSection.appendChild(el("h2", "section-title", String(timeline.title || "Interwoven Timeline")));
      const timelineCard = el("div", "record-card");
      const timelineGrid = el("div", "timeline-grid");
      (Array.isArray(timeline.steps) ? timeline.steps : []).forEach((step) => {
        timelineGrid.appendChild(renderStoryNote({
          title: step.title || "",
          text: step.text || "",
        }));
        timelineGrid.lastChild.classList.add("timeline-step");
      });
      timelineCard.appendChild(timelineGrid);
      if (timeline.crossNotes) timelineCard.appendChild(renderStoryNote(timeline.crossNotes));
      timelineSection.appendChild(timelineCard);
      main.appendChild(timelineSection);

      const trackSection = el("section", "record-section");
      trackSection.id = "parallel-campaigns";
      trackSection.appendChild(el("h2", "section-title", String(data.trackSectionTitle || "Parallel Campaign Tracks")));
      const trackGrid = el("div", "dream-track-grid");
      (Array.isArray(data.tracks) ? data.tracks : []).forEach((track) => {
        const article = el("article", "record-card dream-track-card");
        if (track.id) article.id = String(track.id);
        const header = el("div", "track-header");
        header.appendChild(el("h3", "", String(track.title || "")));
        if (track.subtitle) header.appendChild(el("p", "track-subtitle", String(track.subtitle)));
        article.appendChild(header);

        const status = el("div", "campaign-status");
        appendItems(status, track.statusChips, "status-chip");
        article.appendChild(status);

        const trackMeta = el("div", "record-meta");
        appendItems(trackMeta, track.metaItems, "meta-item");
        article.appendChild(trackMeta);

        (Array.isArray(track.notes) ? track.notes : []).forEach((note) => article.appendChild(renderStoryNote(note || {})));

        const scenarioGrid = el("div", "track-scenario-grid");
        (Array.isArray(track.scenarios) ? track.scenarios : []).forEach((note) => scenarioGrid.appendChild(renderStoryNote(note || {})));
        article.appendChild(scenarioGrid);
        trackGrid.appendChild(article);
      });
      trackSection.appendChild(trackGrid);
      main.appendChild(trackSection);
    }

    const upgradeSection = el("section", "record-section");
    upgradeSection.id = "upgrade-history";
    upgradeSection.appendChild(el("h2", "section-title", String(data.upgradeHistoryTitle || "Deck Upgrade History")));
    const upgradeCard = el("div", "record-card");
    (Array.isArray(data.upgradeTracks) ? data.upgradeTracks : []).forEach((track) => {
      upgradeCard.appendChild(renderUpgradeTrack(track || {}));
    });
    upgradeSection.appendChild(upgradeCard);
    main.appendChild(upgradeSection);

    const backWrap = el("div", "back-link-wrap");
    const backLink = el("a", "back-link", String(data.backLabel || "Back to Arkham Horror LCG"));
    backLink.href = String(data.backHref || "/games/ahlcg/");
    backWrap.appendChild(backLink);
    main.appendChild(backWrap);

    root.appendChild(main);

    window.BGB?.setupContentLists?.(root);

    if (window.BGB && typeof window.BGB.setupHoverImagePreview === "function") {
      window.BGB.setupHoverImagePreview();
    }
    if (window.BGB && typeof window.BGB.bindCardRefViewportPreviews === "function") {
      [
        overviewSection,
        main.querySelector("#campaign-log"),
        main.querySelector("#timeline"),
        main.querySelector("#parallel-campaigns"),
      ].forEach((section) => {
        if (section) window.BGB.bindCardRefViewportPreviews(section);
      });
    }

    const ahlcgLibrary = window.AHLCG_STANDARD_NAME_LIBRARY || {};
    const upgradeConfig = data.upgradeManager || {};
    const initialDecks = await loadInitialDecks(data || {});
    if (typeof window.initAhlcgUpgradeManager === "function") {
      window.initAhlcgUpgradeManager({
        storageKey: String(upgradeConfig.storageKey || "ahlcg_parallel_campaign_upgrade_state_v1"),
        editPassword: String(upgradeConfig.editPassword || ""),
        cardDir: String(upgradeConfig.cardDir || "/assets/boardgames/ahlcg_cards"),
        investigatorDir: String(upgradeConfig.investigatorDir || "/assets/boardgames/ahlcg_investigators"),
        cardImageFiles: ahlcgLibrary.cardImageFiles || [],
        standardCardNames: ahlcgLibrary.standardCardNames || [],
        myriadCardNames: ahlcgLibrary.myriadCardNames || [],
        exceptionalCardNames: ahlcgLibrary.exceptionalCardNames || [],
        customizableCardNames: ahlcgLibrary.customizableCardNames || [],
        signatureCardNames: ahlcgLibrary.signatureCardNames || [],
        noXpCardNames: Array.isArray(upgradeConfig.noXpCardNames) ? upgradeConfig.noXpCardNames : [],
        storyWeaknessNames: Array.isArray(upgradeConfig.storyWeaknessNames) ? upgradeConfig.storyWeaknessNames : [],
        permanentCardNames: ahlcgLibrary.permanentCardNames || [],
        initialDecks,
        customizableBaselineState: window.BGB_AHLCG_CUSTOMIZABLE_STATE || {},
        customizableInitialState: window.BGB_AHLCG_CUSTOMIZABLE_INITIAL_STATE || {},
        campaignStartNote: upgradeConfig.campaignStartNote || null,
        inactivityMs: Number(upgradeConfig.inactivityMs) > 0 ? Number(upgradeConfig.inactivityMs) : 120000,
        remoteSync: upgradeConfig.remoteSync || null,
        remoteSyncTokenStorageKey: String(upgradeConfig.remoteSyncTokenStorageKey || "bgb_github_sync_token_v1"),
        remoteSyncDebounceMs: Number(upgradeConfig.remoteSyncDebounceMs) > 0 ? Number(upgradeConfig.remoteSyncDebounceMs) : 2800,
        buildPersistableContent: buildPersistableParallelCampaignJson,
      });
    }
  }

  async function init() {
    try {
      const response = await window.fetch(dataSource, { cache: "no-cache" });
      if (!response.ok) throw new Error(`Failed to load parallel campaign data (${response.status})`);
      const data = await response.json();
      await renderPage(data || {});
    } catch (error) {
      const main = el("main", "container");
      main.appendChild(el("h1", "page-title", "Arkham Horror LCG"));
      const card = el("div", "record-card");
      card.appendChild(el("p", "", error && error.message ? error.message : "Unable to render parallel campaign page."));
      main.appendChild(card);
      root.replaceChildren(main);
    }
  }

  void init();
})();
