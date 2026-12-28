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
  const generatedUrlEl = document.getElementById("generated-url");
  const copyLinkBtn = document.getElementById("copy-link-btn");
  const whatsappBtn = document.getElementById("whatsapp-share-btn");
  const previewLinkBtn = document.getElementById("preview-link-btn");
  const saveStatusEl = document.getElementById("save-status");

  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return window.InviteData.cloneDefault();
      return window.InviteData.mergeWithDefaults(JSON.parse(raw));
    } catch {
      return window.InviteData.cloneDefault();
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
    return g || b || "R & H";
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

    guestNameEl.value = state.guest.name;
    invitedCheckboxes.forEach((cb) => {
      cb.checked = state.guest.invitedEvents.includes(cb.value);
    });
  }

  function renderEventEditor() {
    const evt = state.events[activeEventTab];
    eventEditorEl.innerHTML = "";

    const grid = document.createElement("div");
    grid.className = "field-grid";

    const fields = [
      { key: "title", label: "Function Title", type: "text", val: evt.title },
      { key: "urduTitle", label: "Urdu Title", type: "text", val: evt.urduTitle },
      { key: "dateTime", label: "Date & Time", type: "datetime-local", val: evt.dateTime },
      { key: "hostedBy", label: "Hosted By", type: "text", val: evt.hostedBy },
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

  function buildShareUrl() {
    const base = new URL("./index.html", window.location.href);
    base.search = "";
    base.hash = `d=${window.InviteData.encodeInvitePayload(state)}`;
    return base.toString();
  }

  function refreshOutput() {
    saveDraft();

    const errors = [];
    if (!state.couple.groomFirst.trim()) errors.push("Groom first name is required.");
    if (!state.couple.brideFirst.trim()) errors.push("Bride first name is required.");
    if (!state.guest.name.trim()) errors.push("Guest name is required.");
    if (!state.guest.invitedEvents.length) errors.push("Select at least 1 function (Mehndi, Barat, or Walima).");

    if (errors.length) {
      validationErrorEl.hidden = false;
      validationErrorEl.textContent = errors[0];
    } else {
      validationErrorEl.hidden = true;
    }

    const invitedObjs = state.guest.invitedEvents.map((k) => state.events[k]).filter(Boolean);
    const slideCount = 3 + invitedObjs.length;
    const names = invitedObjs.map((e) => e.title).join(", ") || "None";
    const dateRange = window.InviteData.formatDateRange(invitedObjs);
    summaryStripEl.innerHTML = `<span>${slideCount} Slides</span><i>·</i><span>${names}</span><i>·</i><span>${dateRange}</span>`;

    const url = buildShareUrl();
    generatedUrlEl.value = url;
    previewLinkBtn.href = url;

    const coupleLabel = `${state.couple.groomFirst} & ${state.couple.brideFirst}`;
    const waText = `Assalam-o-Alaikum ${state.guest.name},\nYou are warmly invited to the wedding celebrations of ${coupleLabel} (${names} · ${dateRange}).\n\nOpen your personal invitation card:\n${url}`;
    whatsappBtn.href = `https://wa.me/?text=${encodeURIComponent(waText)}`;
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

  guestNameEl.addEventListener("input", () => {
    state.guest.name = guestNameEl.value;
    refreshOutput();
  });

  invitedCheckboxes.forEach((cb) => {
    cb.addEventListener("change", () => {
      state.guest.invitedEvents = window.InviteData.EVENT_ORDER.filter((k) =>
        invitedCheckboxes.some((box) => box.value === k && box.checked)
      );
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
      state.guest.invitedEvents = selected;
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

  copyLinkBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(generatedUrlEl.value);
      copyLinkBtn.textContent = "Copied ✓";
      window.setTimeout(() => {
        copyLinkBtn.textContent = "Copy Link";
      }, 1800);
    } catch {
      generatedUrlEl.select();
      document.execCommand("copy");
    }
  });

  resetBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = window.InviteData.cloneDefault();
    customMonogram = false;
    hydrateCoupleInputs();
    renderEventEditor();
    renderContactsEditor();
    updateCheckDates();
    refreshOutput();
  });

  // Init
  hydrateCoupleInputs();
  renderEventEditor();
  renderContactsEditor();
  updateCheckDates();
  refreshOutput();
})();
