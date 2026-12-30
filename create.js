(function () {
  const STORAGE_KEY = "weeking_card_builder_v1";
  let state = loadDraft();
  let activeEventTab = "mehndi";
  let customMonogram = false;

  // Couple inputs
  const groomFirstEl = document.getElementById("groomFirst");
  const groomLastEl = document.getElementById("groomLast");
  const brideFirstEl = document.getElementById("brideFirst");
  const brideLastEl = document.getElementById("brideLast");
  const monogramEl = document.getElementById("monogram");
  const previewMonogramEl = document.getElementById("preview-monogram");
  const cityEl = document.getElementById("city");
  const signoffEl = document.getElementById("signoff");
  const coverMessageEl = document.getElementById("coverMessage");
  const showBismillahEl = document.getElementById("showBismillah");

  // Guest & Share elements
  const guestNameEl = document.getElementById("guestName");
  const invitedCheckboxes = Array.from(document.querySelectorAll('input[name="invitedEvent"]'));
  const eventTabBtns = Array.from(document.querySelectorAll("[data-event-tab]"));
  const eventEditorEl = document.getElementById("event-editor-container");
  const contactsEditorEl = document.getElementById("contacts-editor");
  const addContactBtn = document.getElementById("add-contact-btn");
  const resetBtn = document.getElementById("reset-btn");

  const validationErrorEl = document.getElementById("validation-error");
  const summaryStripEl = document.getElementById("summary-strip");
  const addGuestBtn = document.getElementById("add-guest-btn");
  const guestListEl = document.getElementById("guest-list");
  const guestCountEl = document.getElementById("guest-count");
  const saveStatusEl = document.getElementById("save-status");
  const downloadTemplateBtn = document.getElementById("download-template-btn");
  const importBtn = document.getElementById("import-btn");
  const importFileEl = document.getElementById("import-file");
  const importStatusEl = document.getElementById("import-status");

  const YES_VALUES = ["yes", "y", "1", "true", "x", "✓", "haan", "ha"];
  const NO_VALUES = ["no", "n", "0", "false", "-"];

  function makeGuestId() {
    return `g_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function normalizeGuests(rawList, fallbackGuest) {
    const list = Array.isArray(rawList) ? rawList : [];
    const out = [];
    list.forEach((g) => {
      if (!g || typeof g !== "object") return;
      const name = String(g.name || "").trim();
      if (!name) return;
      const invited = Array.isArray(g.invitedEvents)
        ? window.InviteData.EVENT_ORDER.filter((k) => g.invitedEvents.includes(k))
        : [];
      out.push({
        id: String(g.id || makeGuestId()),
        name,
        invitedEvents: invited.length ? invited : window.InviteData.EVENT_ORDER.slice()
      });
    });

    if (!out.length && fallbackGuest && typeof fallbackGuest === "object") {
      const name = String(fallbackGuest.name || "").trim();
      if (name) {
        const invited = Array.isArray(fallbackGuest.invitedEvents)
          ? window.InviteData.EVENT_ORDER.filter((k) => fallbackGuest.invitedEvents.includes(k))
          : [];
        out.push({
          id: makeGuestId(),
          name,
          invitedEvents: invited.length ? invited : window.InviteData.EVENT_ORDER.slice()
        });
      }
    }
    return out;
  }

  function loadDraft() {
    const defaults = window.InviteData.cloneDefault();
    defaults.guests = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const merged = window.InviteData.mergeWithDefaults(parsed);
      merged.guests = normalizeGuests(parsed && parsed.guests, parsed && parsed.guest);
      return merged;
    } catch {
      return defaults;
    }
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (saveStatusEl) {
        saveStatusEl.textContent = "Draft saved locally";
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  function autoMonogram() {
    const g = (state.couple.groomFirst || "").trim().charAt(0).toUpperCase();
    const b = (state.couple.brideFirst || "").trim().charAt(0).toUpperCase();
    if (g && b) return `${g} & ${b}`;
    return g || b || "A & S";
  }

  function hydrateCoupleInputs() {
    groomFirstEl.value = state.couple.groomFirst;
    groomLastEl.value = state.couple.groomLast;
    brideFirstEl.value = state.couple.brideFirst;
    brideLastEl.value = state.couple.brideLast;
    monogramEl.value = state.couple.monogram;
    previewMonogramEl.textContent = state.couple.monogram;
    cityEl.value = state.couple.city;
    signoffEl.value = state.couple.signoff;
    coverMessageEl.value = state.couple.message;
    showBismillahEl.checked = state.couple.showBismillah !== false;

    guestNameEl.value = "";
  }

  function renderEventEditor() {
    const evt = state.events[activeEventTab];
    eventEditorEl.innerHTML = "";

    const grid = document.createElement("div");
    grid.className = "field-grid";

    const fields = [
      { key: "title", label: "Function Title", type: "text", val: evt.title },
      { key: "urduTitle", label: "Urdu Title", type: "text", val: evt.urduTitle },
      { key: "dateTime", label: "Date & Time", type: "datetime-local", val: evt.dateTime, full: true },
      { key: "hostedBy", label: "Hosted By (separate multiple names with commas or new lines)", type: "textarea", val: evt.hostedBy, full: true },
      { key: "venue", label: "Venue Name", type: "text", val: evt.venue, full: true },
      { key: "address", label: "Venue Address", type: "text", val: evt.address, full: true },
      { key: "mapUrl", label: "Google Maps Link", type: "url", val: evt.mapUrl, full: true },
      { key: "eyebrow", label: "Subtitle / Tagline", type: "text", val: evt.eyebrow, full: true },
      { key: "story", label: "Short Invitation Note", type: "textarea", val: evt.story, full: true }
    ];

    fields.forEach((f) => {
      const label = document.createElement("label");
      label.className = f.full ? "field field-full" : "field";
      const span = document.createElement("span");
      span.textContent = f.label;
      label.appendChild(span);

      const input = f.type === "textarea" ? document.createElement("textarea") : document.createElement("input");
      if (f.type === "textarea") {
        input.rows = 2;
      } else {
        input.type = f.type;
      }
      input.value = f.val || "";
      input.addEventListener("input", () => {
        state.events[activeEventTab][f.key] = input.value;
        updateCheckDates();
        refreshOutput();
      });

      label.appendChild(input);
      grid.appendChild(label);
    });

    eventEditorEl.appendChild(grid);
  }

  function renderContactsEditor() {
    contactsEditorEl.innerHTML = "";
    state.contacts.forEach((c, idx) => {
      const row = document.createElement("div");
      row.className = "contact-row";

      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.placeholder = "Contact Name";
      nameInput.value = c.name;
      nameInput.addEventListener("input", () => {
        state.contacts[idx].name = nameInput.value;
        refreshOutput();
      });

      const phoneInput = document.createElement("input");
      phoneInput.type = "tel";
      phoneInput.placeholder = "0300 1234567";
      phoneInput.value = c.phone;
      phoneInput.addEventListener("input", () => {
        state.contacts[idx].phone = phoneInput.value;
        refreshOutput();
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-remove";
      removeBtn.title = "Remove contact";
      removeBtn.textContent = "×";
      removeBtn.disabled = state.contacts.length <= 1;
      removeBtn.addEventListener("click", () => {
        if (state.contacts.length <= 1) return;
        state.contacts.splice(idx, 1);
        renderContactsEditor();
        refreshOutput();
      });

      row.append(nameInput, phoneInput, removeBtn);
      contactsEditorEl.appendChild(row);
    });

    addContactBtn.disabled = state.contacts.length >= 5;
  }

  function updateCheckDates() {
    window.InviteData.EVENT_ORDER.forEach((key) => {
      const el = document.getElementById(`check-date-${key}`);
      if (!el) return;
      const parts = window.InviteData.formatEventDateParts(state.events[key].dateTime);
      el.textContent = `${parts.day} ${parts.monthShort}`;
    });
  }

  function getPendingEvents() {
    return window.InviteData.EVENT_ORDER.filter((k) =>
      invitedCheckboxes.some((box) => box.value === k && box.checked)
    );
  }

  const shortLinkCache = new Map();
  let shortLinkTimer = null;
  let shortLinkUnavailable = false;
  const linkModeBadgeEl = document.getElementById("link-mode-badge");

  function setLinkModeBadge(mode) {
    if (!linkModeBadgeEl) return;
    if (mode === "short") {
      linkModeBadgeEl.textContent = "Short Links Active";
      linkModeBadgeEl.className = "link-mode-badge is-short";
      linkModeBadgeEl.title = "Guests get clean /i/<code> links stored on the server.";
    } else if (mode === "local") {
      linkModeBadgeEl.textContent = "Compact Local Links";
      linkModeBadgeEl.className = "link-mode-badge is-local";
      linkModeBadgeEl.title = "Short /i/<code> links need the Vercel API + Redis backend. Using compact hash links locally.";
    }
  }

  async function buildShareForGuest(guest) {
    const payload = window.InviteData.stripDefaults({
      couple: state.couple,
      guest: { name: guest.name, invitedEvents: guest.invitedEvents },
      events: state.events,
      contacts: state.contacts
    });
    const isLocal =
      ["localhost", "127.0.0.1"].includes(window.location.hostname) ||
      window.location.protocol === "file:";
    const base = new URL(isLocal ? "./invite.html" : "./invite", window.location.href);
    base.search = "";
    base.hash = await window.InviteData.buildInviteHash(payload);
    return {
      longUrl: base.toString(),
      payload,
      signature: JSON.stringify(payload)
    };
  }

  async function requestShortLink(info) {
    const res = await fetch("/api/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: info.payload })
    });
    if (res.status === 404 || res.status === 405 || res.status === 503) {
      shortLinkUnavailable = true;
      setLinkModeBadge("local");
      throw new Error(`Short link API unavailable: ${res.status}`);
    }
    if (!res.ok) {
      throw new Error(`Short link request failed: ${res.status}`);
    }
    const data = await res.json();
    if (!data || !data.id) {
      throw new Error("Short link response is missing an id");
    }
    setLinkModeBadge("short");
    return `${window.location.origin}/i/${data.id}`;
  }

  function scheduleShortLinks(infos, seq) {
    window.clearTimeout(shortLinkTimer);
    if (shortLinkUnavailable || window.location.protocol === "file:") {
      setLinkModeBadge("local");
      return;
    }
    shortLinkTimer = window.setTimeout(async () => {
      let created = false;
      for (const info of infos) {
        if (shortLinkUnavailable) break;
        if (shortLinkCache.has(info.signature)) continue;
        try {
          const shortUrl = await requestShortLink(info);
          shortLinkCache.set(info.signature, shortUrl);
          created = true;
        } catch (err) {
          if (shortLinkUnavailable) {
            break;
          }
          shortLinkUnavailable = true;
          setLinkModeBadge("local");
          break;
        }
      }
      if (created && seq === guestRenderSeq) renderGuestList();
    }, 600);
  }

  function buildWhatsAppText(guest, names, dateRange, url) {
    const coupleLabel = `${state.couple.groomFirst} & ${state.couple.brideFirst}`;
    return `Assalam-o-Alaikum ${guest.name},\nYou are warmly invited to the wedding celebrations of ${coupleLabel} (${names} · ${dateRange}).\n\nOpen your personal invitation card:\n${url}`;
  }

  function copyText(text, button) {
    const done = () => {
      const old = button.textContent;
      button.textContent = "Copied ✓";
      window.setTimeout(() => {
        button.textContent = old;
      }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      done();
    } catch {
      // Ignore copy errors
    }
    document.body.removeChild(area);
  }

  let guestRenderSeq = 0;

  async function renderGuestList() {
    if (!guestListEl) return;
    const seq = ++guestRenderSeq;
    guestListEl.innerHTML = "";

    if (guestCountEl) {
      guestCountEl.textContent = `${state.guests.length} guest${state.guests.length === 1 ? "" : "s"}`;
    }

    if (!state.guests.length) {
      const empty = document.createElement("p");
      empty.className = "guest-empty";
      empty.textContent = "No guests yet. Add one above, or import a list.";
      guestListEl.appendChild(empty);
      return;
    }

    const entries = state.guests.map((guest) => {
      const invitedObjs = guest.invitedEvents
        .map((k) => state.events[k])
        .filter(Boolean)
        .sort(
          (a, b) =>
            window.InviteData.parseLocalDateTime(a.dateTime) -
            window.InviteData.parseLocalDateTime(b.dateTime)
        );
      const names = invitedObjs.map((e) => e.title).join(", ") || "None";
      const dateRange = window.InviteData.formatDateRange(invitedObjs);
      return { guest, names, dateRange };
    });

    const infos = await Promise.all(
      entries.map(({ guest }) => buildShareForGuest(guest))
    );
    if (seq !== guestRenderSeq) return;

    const missingShort = [];

    entries.forEach(({ guest, names, dateRange }, index) => {
      const info = infos[index];
      const shortUrl = shortLinkCache.get(info.signature);
      if (!shortUrl) missingShort.push(info);
      const url = shortUrl || info.longUrl;

      const card = document.createElement("article");
      card.className = "guest-card";

      const head = document.createElement("div");
      head.className = "guest-card-head";
      const nameEl = document.createElement("strong");
      nameEl.textContent = guest.name;
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-remove btn-remove--sm";
      removeBtn.title = "Remove guest";
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        state.guests = state.guests.filter((item) => item.id !== guest.id);
        refreshOutput();
      });
      head.append(nameEl, removeBtn);

      const eventsWrap = document.createElement("div");
      eventsWrap.className = "guest-events";
      eventsWrap.setAttribute("role", "group");
      eventsWrap.setAttribute("aria-label", `Functions for ${guest.name}`);
      window.InviteData.EVENT_ORDER.forEach((key) => {
        const evt = state.events[key];
        const parts = window.InviteData.formatEventDateParts(evt.dateTime);
        const label = document.createElement("label");
        label.className = `guest-event guest-event--${key}`;
        const box = document.createElement("input");
        box.type = "checkbox";
        box.checked = guest.invitedEvents.includes(key);
        const chip = document.createElement("span");
        chip.textContent = `${evt.title} · ${parts.day} ${parts.monthShort}`;
        box.addEventListener("change", () => {
          const current = new Set(guest.invitedEvents);
          if (box.checked) current.add(key);
          else current.delete(key);
          const next = window.InviteData.EVENT_ORDER.filter((k) => current.has(k));
          if (!next.length) {
            box.checked = true;
            return;
          }
          guest.invitedEvents = next;
          refreshOutput();
        });
        label.append(box, chip);
        eventsWrap.appendChild(label);
      });

      const linkArea = document.createElement("input");
      linkArea.type = "text";
      linkArea.className = "guest-link";
      linkArea.readOnly = true;
      linkArea.value = url;
      linkArea.setAttribute("aria-label", `Invitation link for ${guest.name}`);
      linkArea.addEventListener("focus", () => linkArea.select());

      const actions = document.createElement("div");
      actions.className = "guest-card-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-gold btn-sm";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => copyText(url, copyBtn));

      const waLink = document.createElement("a");
      waLink.className = "btn btn-whatsapp btn-sm";
      waLink.href = `https://wa.me/?text=${encodeURIComponent(buildWhatsAppText(guest, names, dateRange, url))}`;
      waLink.target = "_blank";
      waLink.rel = "noopener noreferrer";
      waLink.textContent = "WhatsApp";

      const previewLink = document.createElement("a");
      previewLink.className = "btn btn-outline btn-sm";
      previewLink.href = url;
      previewLink.target = "_blank";
      previewLink.rel = "noopener noreferrer";
      previewLink.textContent = "Preview ↗";

      actions.append(copyBtn, waLink, previewLink);

      card.append(head, eventsWrap, linkArea, actions);
      guestListEl.appendChild(card);
    });

    if (missingShort.length) {
      scheduleShortLinks(missingShort, seq);
    }
  }

  function refreshOutput() {
    saveDraft();

    const errors = [];
    if (!state.couple.groomFirst.trim()) errors.push("Groom first name is required.");
    if (!state.couple.brideFirst.trim()) errors.push("Bride first name is required.");

    if (errors.length) {
      validationErrorEl.hidden = false;
      validationErrorEl.textContent = errors[0];
    } else {
      validationErrorEl.hidden = true;
    }

    const pendingEvents = getPendingEvents();
    const invitedObjs = pendingEvents.map((k) => state.events[k]).filter(Boolean);
    const slideCount = 3 + invitedObjs.length;
    const names = invitedObjs.map((e) => e.title).join(", ") || "None";
    const dateRange = window.InviteData.formatDateRange(invitedObjs);
    summaryStripEl.innerHTML = `<span>${slideCount} Slides</span><i>·</i><span>${names}</span><i>·</i><span>${dateRange}</span>`;

    renderGuestList();
  }

  function addGuest() {
    const errors = [];
    if (!state.couple.groomFirst.trim()) errors.push("Groom first name is required.");
    if (!state.couple.brideFirst.trim()) errors.push("Bride first name is required.");
    const name = guestNameEl.value.trim();
    if (!name) errors.push("Guest name is required.");
    const events = getPendingEvents();
    if (!events.length) errors.push("Select at least 1 function (Mehndi, Barat, or Walima).");

    if (errors.length) {
      validationErrorEl.hidden = false;
      validationErrorEl.textContent = errors[0];
      return;
    }

    state.guests.unshift({ id: makeGuestId(), name, invitedEvents: events });
    guestNameEl.value = "";
    guestNameEl.focus();
    refreshOutput();
  }

  // Bulk guests: CSV template, import and per-guest function toggles
  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;
    const src = String(text || "").replace(/^\uFEFF/, "");
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && src[i + 1] === "\n") i++;
        row.push(field);
        field = "";
        rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    if (field.length || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
  }

  function parseYesNo(value, fallback) {
    const v = String(value || "").trim().toLowerCase();
    if (!v) return fallback;
    if (YES_VALUES.includes(v)) return true;
    if (NO_VALUES.includes(v)) return false;
    return null;
  }

  function detectColumns(headerRow) {
    const cols = { name: -1, events: {} };
    headerRow.forEach((cell, idx) => {
      const h = String(cell || "").trim().toLowerCase();
      if (cols.name < 0 && ["name", "guest", "guest name", "full name"].includes(h)) {
        cols.name = idx;
      }
      window.InviteData.EVENT_ORDER.forEach((key) => {
        if (cols.events[key] === undefined && (h === key || h === `${key}?` || h.startsWith(`${key} `))) {
          cols.events[key] = idx;
        }
      });
    });
    return cols;
  }

  function buildGuestFromRow(cells, cols) {
    const name = String(cells[cols.name] || "").trim();
    if (!name) return { error: "name" };
    const invited = [];
    let badValue = false;
    window.InviteData.EVENT_ORDER.forEach((key) => {
      const col = cols.events[key];
      if (col === undefined) {
        invited.push(key);
        return;
      }
      const val = parseYesNo(cells[col], true);
      if (val === null) badValue = true;
      else if (val) invited.push(key);
    });
    if (badValue) return { error: "value" };
    if (!invited.length) return { error: "events" };
    return { name, invitedEvents: invited };
  }

  function showImportStatus(text, isError) {
    if (!importStatusEl) return;
    importStatusEl.hidden = false;
    importStatusEl.textContent = text;
    importStatusEl.classList.toggle("is-error", Boolean(isError));
  }

  function handleImportText(text) {
    const rows = parseCsv(text);
    if (!rows.length) {
      showImportStatus("The file is empty.", true);
      return;
    }

    let cols = detectColumns(rows[0]);
    let dataRows;
    if (cols.name >= 0) {
      dataRows = rows.slice(1);
    } else {
      cols = { name: 0, events: {} };
      dataRows = rows;
    }

    const existing = new Set(state.guests.map((g) => g.name.toLowerCase()));
    const added = [];
    let duplicates = 0;
    let skipped = 0;

    dataRows.forEach((cells) => {
      const res = buildGuestFromRow(cells, cols);
      if (res.error) {
        skipped++;
        return;
      }
      const key = res.name.toLowerCase();
      if (existing.has(key)) {
        duplicates++;
        return;
      }
      existing.add(key);
      added.push({ id: makeGuestId(), name: res.name, invitedEvents: res.invitedEvents });
    });

    if (!added.length) {
      const parts = [];
      if (duplicates) parts.push(`${duplicates} duplicate${duplicates === 1 ? "" : "s"}`);
      if (skipped) parts.push(`${skipped} row${skipped === 1 ? "" : "s"} with a missing or wrong value`);
      showImportStatus(`No new guests added. ${parts.length ? `Skipped ${parts.join(" and ")}.` : ""}`.trim(), true);
      return;
    }

    state.guests = state.guests.concat(added);
    refreshOutput();

    const parts = [`Imported ${added.length} guest${added.length === 1 ? "" : "s"}.`];
    if (duplicates) parts.push(`Skipped ${duplicates} duplicate${duplicates === 1 ? "" : "s"}.`);
    if (skipped) parts.push(`Skipped ${skipped} row${skipped === 1 ? "" : "s"} with a missing or wrong value.`);
    showImportStatus(parts.join(" "), false);
  }

  function downloadTemplate() {
    const lines = [
      "name,mehndi,barat,walima",
      "Bilal Ahmed,YES,YES,YES",
      "Khan Family,YES,NO,YES",
      "Zainab Ali,NO,NO,YES",
      "Usman Malik,YES,YES,NO",
      "Ayesha Khan,YES,YES,YES"
    ];
    const blob = new Blob([`${lines.join("\r\n")}\r\n`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "guest-list-template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Event Listeners
  [
    [groomFirstEl, "groomFirst", true],
    [groomLastEl, "groomLast", false],
    [brideFirstEl, "brideFirst", true],
    [brideLastEl, "brideLast", false],
    [cityEl, "city", false],
    [signoffEl, "signoff", false],
    [coverMessageEl, "message", false]
  ].forEach(([el, key, affectsMonogram]) => {
    el.addEventListener("input", () => {
      state.couple[key] = el.value;
      if (affectsMonogram && !customMonogram) {
        state.couple.monogram = autoMonogram();
        monogramEl.value = state.couple.monogram;
        previewMonogramEl.textContent = state.couple.monogram;
      }
      refreshOutput();
    });
  });

  monogramEl.addEventListener("input", () => {
    customMonogram = monogramEl.value.trim().length > 0;
    state.couple.monogram = monogramEl.value || autoMonogram();
    previewMonogramEl.textContent = state.couple.monogram;
    refreshOutput();
  });

  showBismillahEl.addEventListener("change", () => {
    state.couple.showBismillah = showBismillahEl.checked;
    refreshOutput();
  });

  addGuestBtn.addEventListener("click", addGuest);
  downloadTemplateBtn.addEventListener("click", downloadTemplate);
  importBtn.addEventListener("click", () => importFileEl.click());
  importFileEl.addEventListener("change", () => {
    const file = importFileEl.files && importFileEl.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      handleImportText(String(reader.result || ""));
      importFileEl.value = "";
    };
    reader.onerror = () => {
      showImportStatus("Could not read the file. Try again.", true);
      importFileEl.value = "";
    };
    reader.readAsText(file);
  });
  guestNameEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addGuest();
    }
  });

  invitedCheckboxes.forEach((cb) => {
    cb.addEventListener("change", () => {
      refreshOutput();
    });
  });

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.dataset.preset;
      const map = {
        all: ["mehndi", "barat", "walima"],
        mb: ["mehndi", "barat"],
        bw: ["barat", "walima"],
        w: ["walima"]
      };
      const selected = map[preset] || ["mehndi", "barat", "walima"];
      invitedCheckboxes.forEach((cb) => {
        cb.checked = selected.includes(cb.value);
      });
      refreshOutput();
    });
  });

  eventTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeEventTab = btn.dataset.eventTab;
      eventTabBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderEventEditor();
    });
  });

  addContactBtn.addEventListener("click", () => {
    if (state.contacts.length >= 5) return;
    state.contacts.push({ name: "", phone: "" });
    renderContactsEditor();
    refreshOutput();
  });

  resetBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = window.InviteData.cloneDefault();
    state.guests = [];
    customMonogram = false;
    hydratedReset();
  });

  function hydratedReset() {
    hydrateCoupleInputs();
    invitedCheckboxes.forEach((cb) => {
      cb.checked = true;
    });
    renderEventEditor();
    renderContactsEditor();
    updateCheckDates();
    refreshOutput();
  }

  // Init
  hydrateCoupleInputs();
  renderEventEditor();
  renderContactsEditor();
  updateCheckDates();
  refreshOutput();
})();
