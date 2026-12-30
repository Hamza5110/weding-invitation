(function () {
  const body = document.body;
  const stage = document.querySelector("[data-envelope-stage]");
  const petalField = document.querySelector("[data-petal-field]");
  const track = document.querySelector("[data-deck-track]");
  const finaleSlide = document.querySelector("[data-finale-slide]");
  const prevBtn = document.querySelector("[data-deck-prev]");
  const nextBtn = document.querySelector("[data-deck-next]");
  const currentLabel = document.querySelector("[data-deck-current]");
  const totalLabel = document.querySelector("[data-deck-total]");
  const progressBar = document.querySelector("[data-deck-bar]");
  const countdownEl = document.querySelector("[data-countdown]");
  const countdownPastEl = document.querySelector("[data-countdown-past]");
  const saveAllBtn = document.querySelector("[data-save-all]");

  const AUTO_DELAY = 6000;
  let slides = [];
  let currentIndex = 0;
  let autoTimer = null;
  let isDeckStarted = false;
  let targetTimestamp = Date.now();

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let autoStopped = prefersReduced;

  // Background music (attempts autoplay immediately; unlocks on first gesture if browser blocks it)
  const music = document.getElementById("bg-music");
  const musicToggle = document.getElementById("music-toggle");
  const musicLabel = musicToggle ? musicToggle.querySelector("[data-music-label]") : null;
  const MUSIC_VOLUME = 0.42;
  let musicWanted = true;
  let musicFadeTimer = null;
  let musicUnlockHandler = null;
  const UNLOCK_EVENTS = ["pointerdown", "touchstart", "touchend", "click", "keydown"];

  function setMusicUi(isPlaying, isWaiting) {
    if (!musicToggle) return;
    musicToggle.classList.toggle("is-playing", isPlaying);
    musicToggle.classList.toggle("is-waiting", Boolean(!isPlaying && isWaiting));
    musicToggle.setAttribute("aria-pressed", String(isPlaying));
    musicToggle.setAttribute("aria-label", isPlaying ? "Mute background music" : "Play background music");
    if (musicLabel) {
      musicLabel.textContent = isPlaying ? "Sound On" : isWaiting ? "Tap Sound" : "Sound Off";
    }
  }

  function fadeMusicTo(target, done) {
    if (!music) return;
    window.clearInterval(musicFadeTimer);
    const start = music.volume;
    const steps = 20;
    let i = 0;
    musicFadeTimer = window.setInterval(() => {
      i += 1;
      const next = start + ((target - start) * i) / steps;
      music.volume = Math.min(1, Math.max(0, next));
      if (i >= steps) {
        window.clearInterval(musicFadeTimer);
        if (done) done();
      }
    }, 35);
  }

  function removeMusicUnlock() {
    if (!musicUnlockHandler) return;
    UNLOCK_EVENTS.forEach((evt) => {
      window.removeEventListener(evt, musicUnlockHandler, true);
    });
    musicUnlockHandler = null;
  }

  function bindMusicUnlock() {
    if (musicUnlockHandler) return;
    musicUnlockHandler = (event) => {
      // Let the music toggle button handle its own click without double-toggling.
      if (event.target && event.target.closest && event.target.closest("#music-toggle")) {
        return;
      }
      if (!musicWanted || !music) {
        removeMusicUnlock();
        return;
      }
      if (music.paused) {
        playMusic(true);
      } else {
        removeMusicUnlock();
      }
    };
    UNLOCK_EVENTS.forEach((evt) => {
      window.addEventListener(evt, musicUnlockHandler, { capture: true, passive: true });
    });
  }

  function playMusic(fromGesture) {
    if (!music) return;
    music.muted = false;
    try {
      if (music.volume <= 0 || music.paused) {
        music.volume = fromGesture ? 0.08 : 0;
      }
    } catch (err) { /* ignore */ }
    const attempt = music.play();
    if (attempt && typeof attempt.then === "function") {
      attempt
        .then(() => {
          removeMusicUnlock();
          fadeMusicTo(MUSIC_VOLUME);
          setMusicUi(true, false);
        })
        .catch(() => {
          setMusicUi(false, musicWanted);
          if (musicWanted) bindMusicUnlock();
        });
    } else {
      removeMusicUnlock();
      try { music.volume = MUSIC_VOLUME; } catch (err) { /* ignore */ }
      setMusicUi(true, false);
    }
  }

  function pauseMusic() {
    if (!music) return;
    window.clearInterval(musicFadeTimer);
    fadeMusicTo(0, () => {
      music.pause();
    });
    setMusicUi(false, false);
  }

  function startMusic() {
    if (!music || !musicWanted) return;
    if (!music.paused) {
      setMusicUi(true, false);
      return;
    }
    playMusic(false);
  }

  if (music) {
    music.muted = false;
    try { music.volume = MUSIC_VOLUME; } catch (err) { /* ignore */ }
    music.addEventListener("play", () => {
      removeMusicUnlock();
      setMusicUi(true, false);
    });
    music.addEventListener("pause", () => {
      window.clearInterval(musicFadeTimer);
      setMusicUi(false, false);
    });
    // Try starting audio immediately on load.
    startMusic();
  }

  if (musicToggle) {
    musicToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      if (!music) return;
      if (musicWanted && !music.paused && !music.muted) {
        musicWanted = false;
        removeMusicUnlock();
        pauseMusic();
      } else {
        musicWanted = true;
        removeMusicUnlock();
        playMusic(true);
      }
    });
  }

  function spawnAmbientPetals() {
    if (prefersReduced || !body) return;
    if (document.querySelector(".ambient-petals")) return;
    const wrap = document.createElement("div");
    wrap.className = "ambient-petals";
    wrap.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 16; i++) {
      const petal = document.createElement("span");
      petal.className = "ambient-petal";
      petal.style.left = `${Math.random() * 100}%`;
      petal.style.setProperty("--dur", `${8 + Math.random() * 7}s`);
      petal.style.setProperty("--delay", `${Math.random() * 9}s`);
      petal.style.setProperty("--drift", `${(Math.random() - 0.5) * 220}px`);
      petal.style.setProperty("--size", `${6 + Math.random() * 8}px`);
      wrap.appendChild(petal);
    }
    document.body.appendChild(wrap);
    spawnAurora();
  }

  function spawnAurora() {
    if (prefersReduced || !body) return;
    if (document.querySelector(".deck-aurora")) return;
    const aurora = document.createElement("div");
    aurora.className = "deck-aurora";
    aurora.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 3; i++) {
      aurora.appendChild(document.createElement("span"));
    }
    document.body.appendChild(aurora);
  }

  function downloadIcs(content, filename) {
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function copyNumber(text, button) {
    const finish = () => {
      const old = button.textContent;
      button.textContent = "Copied ✓";
      window.setTimeout(() => {
        button.textContent = old;
      }, 1600);
    };
    const fallback = () => {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        finish();
      } catch {
        // Ignore copy errors
      }
      document.body.removeChild(area);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(finish).catch(fallback);
    } else {
      fallback();
    }
  }

  function joinNames(list) {
    const names = list.map((e) => e.title);
    if (names.length <= 1) return names.join("");
    if (names.length === 2) return `${names[0]} and ${names[1]}`;
    return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  }

  function createEventSlideElement(eventObj, chapterNum, coupleLabel) {
    const parts = window.InviteData.formatEventDateParts(eventObj.dateTime);
    const section = document.createElement("section");
    section.className = `story-slide event-story-slide event-story-slide--${eventObj.key}`;
    section.setAttribute("aria-label", `${eventObj.title} Event Details`);

    const media = document.createElement("div");
    media.className = "event-slide-media";

    const imgDiv = document.createElement("div");
    imgDiv.className = "event-slide-image";
    imgDiv.setAttribute("role", "img");
    imgDiv.setAttribute("aria-label", `${eventObj.title} celebration`);

    const scrim = document.createElement("div");
    scrim.className = "event-slide-scrim";
    scrim.setAttribute("aria-hidden", "true");

    const chapter = document.createElement("div");
    chapter.className = "event-slide-chapter";
    const chapSpan = document.createElement("span");
    chapSpan.textContent = `Celebration ${String(chapterNum).padStart(2, "0")}`;
    const urduSpan = document.createElement("span");
    urduSpan.className = "urdu-title";
    urduSpan.setAttribute("dir", "rtl");
    urduSpan.setAttribute("lang", "ur");
    urduSpan.textContent = eventObj.urduTitle || "";
    chapter.append(chapSpan, urduSpan);

    const dateBadge = document.createElement("div");
    dateBadge.className = "event-slide-date";
    const daySpan = document.createElement("span");
    daySpan.className = "date-day";
    daySpan.textContent = parts.day;
    const metaDiv = document.createElement("div");
    metaDiv.className = "date-meta";
    const monSpan = document.createElement("span");
    monSpan.textContent = parts.monthShort;
    const wkSpan = document.createElement("span");
    wkSpan.textContent = parts.weekday;
    metaDiv.append(monSpan, wkSpan);
    dateBadge.append(daySpan, metaDiv);

    media.append(imgDiv, scrim, chapter, dateBadge);

    const copy = document.createElement("div");
    copy.className = "event-slide-copy";
    const inner = document.createElement("div");
    inner.className = "event-copy-inner";

    const headingRow = document.createElement("div");
    headingRow.className = "event-heading-row";

    const headingMain = document.createElement("div");
    headingMain.className = "event-heading-main";

    const eyebrow = document.createElement("p");
    eyebrow.className = "event-eyebrow";
    eyebrow.textContent = eventObj.eyebrow || "";

    const h2 = document.createElement("h2");
    h2.textContent = eventObj.title;

    headingMain.append(eyebrow, h2);

    const cardDate = document.createElement("div");
    cardDate.className = "event-card-date";
    cardDate.setAttribute("aria-hidden", "true");
    const cardDay = document.createElement("strong");
    cardDay.textContent = parts.day;
    const cardMeta = document.createElement("span");
    cardMeta.textContent = `${parts.monthShort} · ${parts.weekday.slice(0, 3)}`;
    cardDate.append(cardDay, cardMeta);

    headingRow.append(headingMain, cardDate);

    const story = document.createElement("p");
    story.className = "event-story";
    story.textContent = eventObj.story || "";

    const facts = document.createElement("dl");
    facts.className = "event-slide-facts";

    // Date & Time row
    const dtRow = document.createElement("div");
    dtRow.className = "fact-row";
    const dtLabel = document.createElement("dt");
    dtLabel.textContent = "Date & Time";
    const dtVal = document.createElement("dd");
    const dtStrong = document.createElement("strong");
    dtStrong.textContent = parts.fullDisplay;
    dtVal.appendChild(dtStrong);
    dtRow.append(dtLabel, dtVal);

    // Venue row
    const vRow = document.createElement("div");
    vRow.className = "fact-row";
    const vLabel = document.createElement("dt");
    vLabel.textContent = "Venue";
    const vVal = document.createElement("dd");
    const vStrong = document.createElement("strong");
    vStrong.textContent = eventObj.venue || "";
    vVal.appendChild(vStrong);
    if (eventObj.address) {
      const vSub = document.createElement("span");
      vSub.className = "fact-sub";
      vSub.textContent = eventObj.address;
      vVal.appendChild(vSub);
    }
    vRow.append(vLabel, vVal);

    // Hosted By row
    const hRow = document.createElement("div");
    hRow.className = "fact-row";
    const hLabel = document.createElement("dt");
    hLabel.textContent = "Hosted By";
    const hVal = document.createElement("dd");
    const hStrong = document.createElement("strong");
    hStrong.textContent = eventObj.hostedBy || "";
    hVal.appendChild(hStrong);
    hRow.append(hLabel, hVal);

    facts.append(dtRow, vRow, hRow);

    const actions = document.createElement("div");
    actions.className = "event-slide-actions";

    const mapLink = document.createElement("a");
    mapLink.className = "event-btn event-btn--primary";
    mapLink.href = eventObj.mapUrl || "https://maps.google.com";
    mapLink.target = "_blank";
    mapLink.rel = "noopener noreferrer";
    mapLink.innerHTML = 'Open Location <span aria-hidden="true">↗</span>';

    const calBtn = document.createElement("button");
    calBtn.type = "button";
    calBtn.className = "event-btn event-btn--secondary";
    calBtn.innerHTML = 'Add to Calendar <span aria-hidden="true">＋</span>';
    calBtn.addEventListener("click", () => {
      const ics = window.InviteData.buildIcsContent(eventObj, coupleLabel);
      downloadIcs(ics, `${eventObj.key}-invitation.ics`);
    });

    actions.append(mapLink, calBtn);
    inner.append(headingRow, story, facts, actions);
    copy.appendChild(inner);
    section.append(media, copy);

    return section;
  }

  async function renderInvitation() {
    const data = await window.InviteData.decodeInvitePayload();
    const { couple, guest, events, contacts } = data;
    const coupleLabel = `${couple.groomFirst} ${couple.groomLast} Weds ${couple.brideFirst} ${couple.brideLast}`.trim();

    document.title = `${guest.name} · ${coupleLabel}`;

    document.querySelectorAll("[data-monogram]").forEach((el) => {
      el.textContent = couple.monogram;
    });
    document.querySelectorAll("[data-guest-name]").forEach((el) => {
      el.textContent = guest.name;
    });
    document.querySelectorAll("[data-bismillah]").forEach((el) => {
      el.style.display = couple.showBismillah === false ? "none" : "";
    });

    const eyebrowEl = document.querySelector("[data-eyebrow]");
    if (eyebrowEl) eyebrowEl.textContent = couple.eyebrow;

    const groomFirstEl = document.querySelector("[data-groom-first]");
    const groomLastEl = document.querySelector("[data-groom-last]");
    const brideFirstEl = document.querySelector("[data-bride-first]");
    const brideLastEl = document.querySelector("[data-bride-last]");
    if (groomFirstEl) groomFirstEl.textContent = couple.groomFirst;
    if (groomLastEl) groomLastEl.textContent = couple.groomLast;
    if (brideFirstEl) brideFirstEl.textContent = couple.brideFirst;
    if (brideLastEl) brideLastEl.textContent = couple.brideLast;

    const msgEl = document.querySelector("[data-cover-message]");
    if (msgEl) msgEl.textContent = couple.message;

    const cityEl = document.querySelector("[data-city]");
    if (cityEl) cityEl.textContent = couple.city;

    const signoffEl = document.querySelector("[data-signoff]");
    if (signoffEl) signoffEl.textContent = `With love, ${couple.signoff}`;

    // Build invited event list sorted chronologically
    const invitedList = guest.invitedEvents
      .map((key) => events[key])
      .filter(Boolean)
      .sort(
        (a, b) =>
          window.InviteData.parseLocalDateTime(a.dateTime) -
          window.InviteData.parseLocalDateTime(b.dateTime)
      );

    const dateRangeStr = window.InviteData.formatDateRange(invitedList);
    document.querySelectorAll("[data-date-range]").forEach((el) => {
      el.textContent = dateRangeStr;
    });

    const earliest = invitedList[0];
    if (earliest) {
      const earliestParts = window.InviteData.formatEventDateParts(earliest.dateTime);
      const startTimeEl = document.querySelector("[data-start-time]");
      if (startTimeEl) startTimeEl.textContent = earliestParts.time12;
      targetTimestamp = earliestParts.dateObj.getTime();
    }

    const finaleFooterEl = document.querySelector("[data-finale-footer]");
    if (finaleFooterEl) {
      finaleFooterEl.textContent = `${coupleLabel} · ${dateRangeStr}`;
    }

    // Clear previously injected event slides and inject fresh ones
    track.querySelectorAll(".event-story-slide").forEach((el) => el.remove());
    invitedList.forEach((evt, idx) => {
      const slideEl = createEventSlideElement(evt, idx + 1, coupleLabel);
      track.insertBefore(slideEl, finaleSlide);
    });

    // Populate contacts
    const contactsListEl = document.querySelector("[data-contacts-list]");
    if (contactsListEl) {
      contactsListEl.innerHTML = "";
      contacts.forEach((c) => {
        const telHref = window.InviteData.formatTelHref(c.phone);
        const initials = String(c.name || "?")
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part.charAt(0).toUpperCase())
          .join("") || "?";

        const li = document.createElement("li");
        li.className = "contact-item";

        const mainLink = document.createElement("a");
        mainLink.className = "contact-main";
        mainLink.href = telHref;
        mainLink.setAttribute("aria-label", `Call ${c.name} at ${c.phone}`);

        const avatar = document.createElement("span");
        avatar.className = "contact-avatar";
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = initials;

        const info = document.createElement("div");
        info.className = "contact-info";
        const nameSpan = document.createElement("span");
        nameSpan.className = "contact-name";
        nameSpan.textContent = c.name;
        const phoneStrong = document.createElement("strong");
        phoneStrong.className = "contact-phone";
        phoneStrong.textContent = c.phone;
        info.append(nameSpan, phoneStrong);

        mainLink.append(avatar, info);

        const actionsWrap = document.createElement("div");
        actionsWrap.className = "contact-actions";

        const callLink = document.createElement("a");
        callLink.className = "contact-action contact-action--call";
        callLink.href = telHref;
        callLink.setAttribute("aria-label", `Call ${c.name}`);
        callLink.textContent = "Call";

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "contact-copy";
        copyBtn.textContent = "Copy";
        copyBtn.setAttribute("aria-label", `Copy phone number for ${c.name}`);
        copyBtn.addEventListener("click", () => copyNumber(c.phone, copyBtn));

        actionsWrap.append(callLink, copyBtn);
        li.append(mainLink, actionsWrap);
        contactsListEl.appendChild(li);
      });
    }

    slides = Array.from(track.querySelectorAll(".story-slide"));
    if (totalLabel) {
      totalLabel.textContent = String(slides.length).padStart(2, "0");
    }

    // Cover summary line
    const summaryEl = document.querySelector("[data-cover-summary]");
    if (summaryEl) {
      const listText = joinNames(invitedList);
      summaryEl.textContent = listText ? `You are invited to ${listText} · ${dateRangeStr}` : "";
      summaryEl.hidden = !listText;
    }

    // Jump menu on the cover
    const jumpEl = document.querySelector("[data-deck-jump]");
    if (jumpEl) {
      jumpEl.innerHTML = "";
      invitedList.forEach((evt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "deck-jump-chip";
        btn.textContent = evt.title;
        btn.addEventListener("click", () => goToSlide(2 + idx, true));
        jumpEl.appendChild(btn);
      });
      const contactBtn = document.createElement("button");
      contactBtn.type = "button";
      contactBtn.className = "deck-jump-chip deck-jump-chip--alt";
      contactBtn.textContent = "Contacts";
      contactBtn.addEventListener("click", () => goToSlide(slides.length - 1, true));
      jumpEl.appendChild(contactBtn);
      jumpEl.hidden = !slides.length;
    }

    // Save all invited events in one calendar file
    if (saveAllBtn) {
      saveAllBtn.hidden = invitedList.length < 2;
      saveAllBtn.onclick = () => {
        const ics = window.InviteData.buildIcsContentForEvents(invitedList, coupleLabel);
        downloadIcs(ics, "wedding-events.ics");
      };
    }

    updateCountdown();
  }

  function spawnPetals() {
    if (!petalField) return;
    const count = 34;
    for (let i = 0; i < count; i++) {
      const petal = document.createElement("span");
      petal.className = "petal";
      petal.style.left = `${Math.random() * 100}%`;
      petal.style.setProperty("--dur", `${2.2 + Math.random() * 1.6}s`);
      petal.style.setProperty("--delay", `${Math.random() * 0.65}s`);
      petal.style.setProperty("--drift", `${(Math.random() - 0.5) * 180}px`);
      petalField.appendChild(petal);
    }
  }

  function openInvitation() {
    if (!stage || stage.classList.contains("opening")) return;
    stage.classList.add("opening");
    spawnPetals();
    spawnAmbientPetals();
    startMusic();

    window.setTimeout(() => {
      body.classList.remove("is-sealed");
      body.classList.add("is-open");
      if (!isDeckStarted) {
        isDeckStarted = true;
        goToSlide(0);
      }
    }, 760);

    window.setTimeout(() => {
      stage.classList.add("stage-away");
      stage.setAttribute("aria-hidden", "true");
    }, 2050);
  }

  function restartProgressBar() {
    if (!progressBar) return;
    progressBar.classList.remove("is-running");
    void progressBar.offsetWidth;
    progressBar.classList.add("is-running");
  }

  function clearAutoAdvance() {
    if (autoTimer) {
      window.clearTimeout(autoTimer);
      autoTimer = null;
    }
  }

  function stopAutoAdvance() {
    autoStopped = true;
    clearAutoAdvance();
    if (progressBar) progressBar.classList.remove("is-running");
  }

  function scheduleAutoAdvance() {
    clearAutoAdvance();
    if (autoStopped) {
      if (progressBar) progressBar.classList.remove("is-running");
      return;
    }
    restartProgressBar();
    autoTimer = window.setTimeout(() => {
      goToSlide((currentIndex + 1) % slides.length);
    }, AUTO_DELAY);
  }

  function goToSlide(index, fromUser) {
    if (!slides.length) return;
    if (fromUser) stopAutoAdvance();
    currentIndex = (index + slides.length) % slides.length;
    if (track) {
      track.style.transform = `translateX(-${currentIndex * 100}%)`;
    }
    slides.forEach((slide, idx) => {
      slide.classList.toggle("is-active", idx === currentIndex);
    });
    if (currentLabel) {
      currentLabel.textContent = String(currentIndex + 1).padStart(2, "0");
    }
    scheduleAutoAdvance();
  }

  function updateCountdown() {
    if (!countdownEl) return;
    const now = Date.now();
    const isPast = now >= targetTimestamp;
    countdownEl.hidden = isPast;
    if (countdownPastEl) countdownPastEl.hidden = !isPast;
    if (isPast) return;
    const diff = Math.max(0, targetTimestamp - now);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    countdownEl.querySelector("[data-cd-days]").textContent = String(days).padStart(2, "0");
    countdownEl.querySelector("[data-cd-hours]").textContent = String(hours).padStart(2, "0");
    countdownEl.querySelector("[data-cd-minutes]").textContent = String(minutes).padStart(2, "0");
    const secondsEl = countdownEl.querySelector("[data-cd-seconds]");
    const secondsText = String(seconds).padStart(2, "0");
    if (secondsEl && secondsEl.textContent !== secondsText) {
      secondsEl.textContent = secondsText;
      if (!prefersReduced) {
        secondsEl.classList.remove("is-tick");
        void secondsEl.offsetWidth;
        secondsEl.classList.add("is-tick");
      }
    }
  }

  if (prevBtn) prevBtn.addEventListener("click", () => goToSlide(currentIndex - 1, true));
  if (nextBtn) nextBtn.addEventListener("click", () => goToSlide(currentIndex + 1, true));

  window.addEventListener("keydown", (event) => {
    if (body.classList.contains("is-sealed")) return;
    if (event.key === "ArrowRight") goToSlide(currentIndex + 1, true);
    if (event.key === "ArrowLeft") goToSlide(currentIndex - 1, true);
  });

  // Touch / Pointer horizontal swipe (ignore mostly vertical scrolls inside tall cards)
  let startX = null;
  let startY = null;
  const deck = document.querySelector("[data-deck]");
  if (deck) {
    deck.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, a")) return;
      startX = e.clientX;
      startY = e.clientY;
    });
    deck.addEventListener("pointerup", (e) => {
      if (startX === null || startY === null) return;
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      startX = null;
      startY = null;
      if (Math.abs(deltaX) >= 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
        if (deltaX < 0) goToSlide(currentIndex + 1, true);
        else goToSlide(currentIndex - 1, true);
      }
    });
    deck.addEventListener("pointercancel", () => {
      startX = null;
      startY = null;
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (!isDeckStarted) return;
    if (document.hidden) {
      clearAutoAdvance();
      if (music && !music.paused) music.pause();
    } else {
      if (!autoStopped) scheduleAutoAdvance();
      if (musicWanted && music && music.paused) playMusic();
    }
  });

  window.addEventListener("hashchange", async () => {
    await renderInvitation();
    if (isDeckStarted) goToSlide(0);
  });

  renderInvitation();
  window.setInterval(updateCountdown, 1000);
  window.setTimeout(openInvitation, prefersReduced ? 80 : 850);
})();
