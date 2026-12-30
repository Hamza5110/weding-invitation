(function (global) {
  const DEFAULT_INVITATION_DATA = {
    couple: {
      groomFirst: "Ali",
      groomLast: "Khan",
      brideFirst: "Sara",
      brideLast: "Malik",
      monogram: "A & S",
      city: "Lahore",
      signoff: "Mr. & Mrs. Khan",
      eyebrow: "With the blessings of Allah Almighty and the loving prayers of our families",
      message: "We would be honoured to have you beside us as our happiest chapter begins.",
      showBismillah: true
    },
    guest: {
      name: "Bilal Ahmed",
      invitedEvents: ["mehndi", "barat", "walima"]
    },
    events: {
      mehndi: {
        key: "mehndi",
        title: "Mehndi",
        urduTitle: "مہندی",
        eyebrow: "Rang · Dholki · Khushiyan",
        story: "An evening bathed in marigold garlands, rhythmic dholki beats and joyful laughter as both families gather to celebrate love and tradition.",
        dateTime: "2026-11-20T19:00",
        venue: "Kabana Executive Lounge",
        address: "19-Km Lahore–Kasur Road, Glaxo Town, Lahore",
        mapUrl: "https://maps.app.goo.gl/Snk42dog6GfuFPrcA",
        hostedBy: "Mr. & Mrs. Khan"
      },
      barat: {
        key: "barat",
        title: "Barat",
        urduTitle: "بارات",
        eyebrow: "Nikah · Rukhsati · Duaein",
        story: "Under glowing chandeliers and crimson roses, we welcome the Barat and witness Ali and Sara begin their lifelong journey together.",
        dateTime: "2026-11-21T19:00",
        venue: "Kabana Executive Lounge",
        address: "19-Km Lahore–Kasur Road, Glaxo Town, Lahore",
        mapUrl: "https://maps.app.goo.gl/Snk42dog6GfuFPrcA",
        hostedBy: "Mr. & Mrs. Khan"
      },
      walima: {
        key: "walima",
        title: "Walima",
        urduTitle: "ولیمہ",
        eyebrow: "Shukr · Ziyafat · Nayi Shuruaat",
        story: "With grateful hearts, we share an elegant dinner and celebrate the first beautiful evening of Ali and Sara’s new chapter.",
        dateTime: "2026-11-22T19:00",
        venue: "Kabana Executive Lounge",
        address: "19-Km Lahore–Kasur Road, Glaxo Town, Lahore",
        mapUrl: "https://maps.app.goo.gl/Snk42dog6GfuFPrcA",
        hostedBy: "Mrs. Fatima Khan"
      }
    },
    contacts: [
      { name: "Usman Khan", phone: "0300 0000001" },
      { name: "Hamza Malik", phone: "0300 0000002" },
      { name: "Zainab Ali", phone: "0300 0000003" }
    ]
  };

  const EVENT_ORDER = ["mehndi", "barat", "walima"];
  const EVENT_BITS = { mehndi: 1, barat: 2, walima: 4 };
  const MONTHS_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const MONTHS_LONG = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_INVITATION_DATA));
  }

  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function fromBase64Url(b64) {
    let padded = b64.replace(/-/g, "+").replace(/_/g, "/");
    while (padded.length % 4) padded += "=";
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function bytesToBase64Url(bytes) {
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function base64UrlToBytes(b64) {
    let padded = b64.replace(/-/g, "+").replace(/_/g, "/");
    while (padded.length % 4) padded += "=";
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  // Remove fields that already match the default invitation, so the link is smaller.
  function stripDefaults(data) {
    const base = cloneDefault();
    if (!data || typeof data !== "object") return base;
    const out = {};

    const couple = {};
    const srcCouple = data.couple || {};
    Object.keys(base.couple).forEach((key) => {
      if (srcCouple[key] === undefined) return;
      if (JSON.stringify(srcCouple[key]) !== JSON.stringify(base.couple[key])) {
        couple[key] = srcCouple[key];
      }
    });
    if (Object.keys(couple).length) out.couple = couple;

    if (data.guest && typeof data.guest === "object") {
      const invited = Array.isArray(data.guest.invitedEvents)
        ? EVENT_ORDER.filter((k) => data.guest.invitedEvents.includes(k))
        : base.guest.invitedEvents;
      const guestObj = { name: String(data.guest.name || "").trim() };
      if (JSON.stringify(invited) !== JSON.stringify(base.guest.invitedEvents)) {
        guestObj.invitedEvents = invited;
      }
      out.guest = guestObj;
    }

    const events = {};
    EVENT_ORDER.forEach((key) => {
      const src = data.events && data.events[key];
      if (!src) return;
      const diff = {};
      Object.keys(src).forEach((field) => {
        if (field === "key") return;
        const baseVal = base.events[key][field];
        if (baseVal === undefined || JSON.stringify(src[field]) !== JSON.stringify(baseVal)) {
          diff[field] = src[field];
        }
      });
      if (Object.keys(diff).length) events[key] = diff;
    });
    if (Object.keys(events).length) out.events = events;

    if (Array.isArray(data.contacts) && data.contacts.length) {
      const same = JSON.stringify(data.contacts) === JSON.stringify(base.contacts);
      if (!same) out.contacts = data.contacts;
    }

    return out;
  }

  function encodeEventsMask(eventsList) {
    const list = Array.isArray(eventsList) ? eventsList : EVENT_ORDER;
    let mask = 0;
    EVENT_ORDER.forEach((key) => {
      if (list.includes(key)) mask |= EVENT_BITS[key];
    });
    return mask || 7;
  }

  function decodeEventsMask(maskStr) {
    const mask = Number.parseInt(maskStr, 10);
    if (!Number.isFinite(mask) || mask <= 0) return EVENT_ORDER.slice();
    const out = EVENT_ORDER.filter((key) => (mask & EVENT_BITS[key]) !== 0);
    return out.length ? out : EVENT_ORDER.slice();
  }

  async function encodeInvitePayload(data) {
    const json = JSON.stringify(data);
    const plain = "j." + toBase64Url(json);
    if (typeof CompressionStream === "function") {
      try {
        const stream = new Blob([json])
          .stream()
          .pipeThrough(new CompressionStream("deflate-raw"));
        const buf = await new Response(stream).arrayBuffer();
        const compressed = "z." + bytesToBase64Url(new Uint8Array(buf));
        // Always pick whichever format is shorter (deflate adds overhead to small payloads).
        return compressed.length < plain.length ? compressed : plain;
      } catch (err) {
        // Fall back to plain encoding below.
      }
    }
    return plain;
  }

  async function buildInviteHash(strippedPayload) {
    if (
      strippedPayload &&
      typeof strippedPayload === "object" &&
      !strippedPayload.couple &&
      !strippedPayload.events &&
      !strippedPayload.contacts &&
      strippedPayload.guest &&
      typeof strippedPayload.guest.name === "string" &&
      strippedPayload.guest.name.trim()
    ) {
      const mask = encodeEventsMask(strippedPayload.guest.invitedEvents);
      const safeName = encodeURIComponent(strippedPayload.guest.name.trim());
      return `g=${mask}.${safeName}`;
    }
    return `d=${await encodeInvitePayload(strippedPayload)}`;
  }

  function mergeWithDefaults(parsed) {
    const base = cloneDefault();
    if (!parsed || typeof parsed !== "object") return base;

    if (parsed.couple && typeof parsed.couple === "object") {
      Object.assign(base.couple, parsed.couple);
    }
    if (parsed.guest && typeof parsed.guest === "object") {
      if (typeof parsed.guest.name === "string" && parsed.guest.name.trim()) {
        base.guest.name = parsed.guest.name.trim();
      }
      if (Array.isArray(parsed.guest.invitedEvents)) {
        const valid = EVENT_ORDER.filter((k) => parsed.guest.invitedEvents.includes(k));
        if (valid.length > 0) {
          base.guest.invitedEvents = valid;
        }
      }
    }
    if (parsed.events && typeof parsed.events === "object") {
      EVENT_ORDER.forEach((key) => {
        if (parsed.events[key] && typeof parsed.events[key] === "object") {
          Object.assign(base.events[key], parsed.events[key]);
          base.events[key].key = key;
        }
      });
    }
    if (Array.isArray(parsed.contacts) && parsed.contacts.length > 0) {
      const cleaned = parsed.contacts
        .filter((c) => c && (c.name || c.phone))
        .map((c) => ({
          name: String(c.name || "").trim(),
          phone: String(c.phone || "").trim()
        }));
      if (cleaned.length > 0) {
        base.contacts = cleaned;
      }
    }
    return base;
  }

  async function decodeInvitePayload() {
    try {
      // Short link: /i/<id> (served by the API + storage).
      const path = window.location.pathname || "";
      const shortMatch = path.match(/^\/i\/([a-z0-9]+)\/?$/i);
      if (shortMatch) {
        const res = await fetch(
          `/api/invite?id=${encodeURIComponent(shortMatch[1].toLowerCase())}`,
          { headers: { Accept: "application/json" }, cache: "no-store" }
        );
        if (res.ok) {
          const parsed = await res.json();
          return mergeWithDefaults(parsed);
        }
        console.warn("Short invitation not found:", res.status);
        return cloneDefault();
      }

      const hash = window.location.hash || "";
      const search = window.location.search || "";
      let compactGuest = null;
      let encoded = null;

      if (hash.startsWith("#g=")) {
        compactGuest = hash.slice(3);
      } else if (hash.includes("g=")) {
        compactGuest = new URLSearchParams(hash.slice(1)).get("g");
      } else if (search) {
        compactGuest = new URLSearchParams(search).get("g");
      }

      if (compactGuest) {
        const dotIdx = compactGuest.indexOf(".");
        if (dotIdx > 0) {
          const maskStr = compactGuest.slice(0, dotIdx);
          const rawName = compactGuest.slice(dotIdx + 1);
          const decodedName = decodeURIComponent(rawName).trim();
          if (decodedName) {
            return mergeWithDefaults({
              guest: {
                name: decodedName,
                invitedEvents: decodeEventsMask(maskStr)
              }
            });
          }
        }
      }

      if (hash.startsWith("#d=")) {
        encoded = hash.slice(3);
      } else if (hash.includes("d=")) {
        encoded = new URLSearchParams(hash.slice(1)).get("d");
      } else if (search) {
        encoded = new URLSearchParams(search).get("d");
      }

      if (!encoded) return cloneDefault();

      let json;
      if (encoded.startsWith("z.")) {
        const bytes = base64UrlToBytes(encoded.slice(2));
        const stream = new Blob([bytes])
          .stream()
          .pipeThrough(new DecompressionStream("deflate-raw"));
        json = await new Response(stream).text();
      } else if (encoded.startsWith("j.")) {
        json = fromBase64Url(encoded.slice(2));
      } else {
        // Old links without a prefix.
        json = fromBase64Url(encoded);
      }

      const parsed = JSON.parse(json);
      return mergeWithDefaults(parsed);
    } catch (err) {
      console.warn("Invalid invitation payload, falling back to default:", err);
      return cloneDefault();
    }
  }

  function parseLocalDateTime(dtStr) {
    if (!dtStr || typeof dtStr !== "string") {
      return new Date(2026, 10, 22, 19, 0, 0);
    }
    const [datePart, timePart = "19:00"] = dtStr.split("T");
    const [y, m, d] = datePart.split("-").map(Number);
    const [hh, mm] = timePart.split(":").map(Number);
    if (!y || !m || !d) return new Date(2026, 10, 22, 19, 0, 0);
    return new Date(y, m - 1, d, isNaN(hh) ? 19 : hh, isNaN(mm) ? 0 : mm, 0);
  }

  function formatTime12(date) {
    let hours = date.getHours();
    const mins = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${hours}:${mins} ${ampm}`;
  }

  function formatEventDateParts(dtStr) {
    const date = parseLocalDateTime(dtStr);
    const day = String(date.getDate());
    const monthShort = MONTHS_SHORT[date.getMonth()];
    const monthLong = MONTHS_LONG[date.getMonth()];
    const weekday = WEEKDAYS[date.getDay()];
    const year = date.getFullYear();
    const time12 = formatTime12(date);

    return {
      dateObj: date,
      day,
      monthShort,
      monthLong,
      weekday,
      year,
      time12,
      fullDisplay: `${weekday}, ${day} ${monthLong} ${year} · ${time12}`
    };
  }

  function formatDateRange(eventsList) {
    if (!eventsList || eventsList.length === 0) return "22 NOV · 2026";
    const sorted = [...eventsList].sort(
      (a, b) => parseLocalDateTime(a.dateTime) - parseLocalDateTime(b.dateTime)
    );
    const parts = sorted.map((e) => formatEventDateParts(e.dateTime));

    if (parts.length === 1) {
      return `${parts[0].day} ${parts[0].monthShort} · ${parts[0].year}`;
    }

    const first = parts[0];
    const last = parts[parts.length - 1];
    const sameMonthYear = first.monthShort === last.monthShort && first.year === last.year;

    if (parts.length === 2 && sameMonthYear) {
      const diffDays = Number(last.day) - Number(first.day);
      const sep = diffDays === 1 ? " – " : " & ";
      return `${first.day}${sep}${last.day} ${first.monthShort} · ${first.year}`;
    }

    if (sameMonthYear) {
      return `${first.day} – ${last.day} ${first.monthShort} · ${first.year}`;
    }

    return `${first.day} ${first.monthShort} – ${last.day} ${last.monthShort} · ${last.year}`;
  }

  function toIcsUtcStamp(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      date.getUTCFullYear() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      "T" +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      "Z"
    );
  }

  function escapeIcsText(value) {
    return String(value || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function buildVeventLines(eventObj, coupleLabel) {
    const start = parseLocalDateTime(eventObj.dateTime);
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    const location = [eventObj.venue, eventObj.address].filter(Boolean).join(", ");
    const description = `${eventObj.title} hosted by ${eventObj.hostedBy} celebrating ${coupleLabel}.`;

    return [
      "BEGIN:VEVENT",
      `UID:${eventObj.key}-${toIcsUtcStamp(start)}@wedding-invitation`,
      `SUMMARY:${escapeIcsText(`${eventObj.title} - ${coupleLabel}`)}`,
      `DTSTART:${toIcsUtcStamp(start)}`,
      `DTEND:${toIcsUtcStamp(end)}`,
      `LOCATION:${escapeIcsText(location)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      "END:VEVENT"
    ];
  }

  function buildIcsContentForEvents(eventsList, coupleLabel) {
    const list = Array.isArray(eventsList) ? eventsList.filter(Boolean) : [];
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wedding Invitation//EN",
      "CALSCALE:GREGORIAN"
    ];
    list.forEach((evt) => {
      lines.push(...buildVeventLines(evt, coupleLabel));
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }

  function buildIcsContent(eventObj, coupleLabel) {
    return buildIcsContentForEvents([eventObj], coupleLabel);
  }

  function formatTelHref(phone) {
    const cleaned = String(phone || "").replace(/[^\d+]/g, "");
    if (!cleaned) return "#";
    if (cleaned.startsWith("+")) return `tel:${cleaned}`;
    if (cleaned.startsWith("0") && cleaned.length >= 10) {
      return `tel:+92${cleaned.slice(1)}`;
    }
    return `tel:${cleaned}`;
  }

  global.InviteData = {
    DEFAULT_INVITATION_DATA,
    EVENT_ORDER,
    cloneDefault,
    mergeWithDefaults,
    stripDefaults,
    encodeInvitePayload,
    buildInviteHash,
    decodeInvitePayload,
    parseLocalDateTime,
    formatEventDateParts,
    formatDateRange,
    buildIcsContent,
    buildIcsContentForEvents,
    formatTelHref
  };
})(window);
