(function (global) {
  const DEFAULT_INVITATION_DATA = {
    couple: {
      groomFirst: "Rohan",
      groomLast: "Ahmed",
      brideFirst: "Hijab",
      brideLast: "Sohail",
      monogram: "R & H",
      city: "Lahore",
      signoff: "Mr. & Mrs. Imtiaz",
      eyebrow: "With the blessings of Allah Almighty and the loving prayers of our families",
      message: "We would be honoured to have you beside us as our happiest chapter begins.",
      showBismillah: true
    },
    guest: {
      name: "Ameer Hamza",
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
        hostedBy: "Mr. & Mrs. Imtiaz"
      },
      barat: {
        key: "barat",
        title: "Barat",
        urduTitle: "بارات",
        eyebrow: "Nikah · Rukhsati · Duaein",
        story: "Under glowing chandeliers and crimson roses, we welcome the Barat and witness Rohan and Hijab begin their lifelong journey together.",
        dateTime: "2026-11-21T19:00",
        venue: "Kabana Executive Lounge",
        address: "19-Km Lahore–Kasur Road, Glaxo Town, Lahore",
        mapUrl: "https://maps.app.goo.gl/Snk42dog6GfuFPrcA",
        hostedBy: "Mr. & Mrs. Imtiaz"
      },
      walima: {
        key: "walima",
        title: "Walima",
        urduTitle: "ولیمہ",
        eyebrow: "Shukr · Ziyafat · Nayi Shuruaat",
        story: "With grateful hearts, we share an elegant dinner and celebrate the first beautiful evening of Rohan and Hijab’s new chapter.",
        dateTime: "2026-11-22T19:00",
        venue: "Kabana Executive Lounge",
        address: "19-Km Lahore–Kasur Road, Glaxo Town, Lahore",
        mapUrl: "https://maps.app.goo.gl/Snk42dog6GfuFPrcA",
        hostedBy: "Mumtaz Begum"
      }
    },
    contacts: [
      { name: "Imtiaz Ahmed", phone: "0300 8474531" },
      { name: "Affan Ahmed", phone: "0339 2007358" },
      { name: "M. Shafqat", phone: "0334 9774908" }
    ]
  };

  const EVENT_ORDER = ["mehndi", "barat", "walima"];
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

  function encodeInvitePayload(data) {
    return toBase64Url(JSON.stringify(data));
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

  function decodeInvitePayload() {
    try {
      const hash = window.location.hash || "";
      const search = window.location.search || "";
      let encoded = null;

      if (hash.startsWith("#d=")) {
        encoded = hash.slice(3);
      } else if (hash.includes("d=")) {
        encoded = new URLSearchParams(hash.slice(1)).get("d");
      } else if (search) {
        encoded = new URLSearchParams(search).get("d");
      }

      if (!encoded) return cloneDefault();
      const json = fromBase64Url(encoded);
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

  function buildIcsContent(eventObj, coupleLabel) {
    const start = parseLocalDateTime(eventObj.dateTime);
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    const location = [eventObj.venue, eventObj.address].filter(Boolean).join(", ");
    const description = `${eventObj.title} hosted by ${eventObj.hostedBy} celebrating ${coupleLabel}.`;

    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wedding Invitation//EN",
      "BEGIN:VEVENT",
      `SUMMARY:${eventObj.title} - ${coupleLabel}`,
      `DTSTART:${toIcsUtcStamp(start)}`,
      `DTEND:${toIcsUtcStamp(end)}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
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
    encodeInvitePayload,
    decodeInvitePayload,
    parseLocalDateTime,
    formatEventDateParts,
    formatDateRange,
    buildIcsContent,
    formatTelHref
  };
})(window);
