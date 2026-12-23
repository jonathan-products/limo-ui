# Meridian · Calendly-inspired scheduling

An independent portfolio review desk. All names and bookings are fictional. The clock starts at 12:00 UTC on March 5, 2027. A reload restores the original local fixture. No calendar, email, guest data, payment, account, or remote services are involved.

## Integration handoff

The proposed route is `#/cases/calendly` in Creation & productivity. Keep the shared locale provider mounted while switching languages. Pass its locale through to `CalendlyCase` or let the component read it with `useLocale()`. Register the following project and implementation centrally, replacing the corresponding roadmap entry.

```ts
{
  id: "calendly", group: "creation", name: "Calendly",
  category: "Appointment scheduling", categoryZh: "预约排期",
  summary: "Find open hours across time zones, hold a slot and recover a canceled booking.",
  summaryZh: "跨时区查找空档，临时保留时段并恢复已取消的预约。"
}

// Reviewed source globs
"./calendly/{CalendlyCase,Picker,Agenda}.tsx",
"./calendly/{model,copy}.ts",
"./calendly/meridian.css",

calendly: {
  loadView: async () => (await import("./calendly/CalendlyCase")).CalendlyCase,
  files: files("calendly", "CalendlyCase.tsx"),
  components: ["Calendar", "TimeZonePicker", "Segmented", "Dialog", "ActivityTimeline", "Button"],
}
```

The temporary acceptance preview uses the existing Cases shell with the entries above injected in memory and a temporary gallery illustration. Integration owns the gallery tile, registration and shared review checklist. No shared changes or new public API. The controlled Calendar and TimeZonePicker support a fixed month, fixed today and display-zone dates. AdaptiveHeight is a layout helper without a separate gallery link.

## Reproduce

- Choose March 10. Compare New York 09:00 with London 14:00. On March 15 the same London time shows 10:00 in New York. Select Shanghai to see the previous London date on early morning rows. The host accepts weekday reviews March 8–26, 10:00–12:00 and 14:00–18:00 London time. Each review blocks a further 15 minutes. A 15:00–15:30 studio meeting is fixed. Change duration or reveal conflicts to check why a start disappears. Select Sunday March 14 for the empty state and jump to the next opening.
- Hold a time for a fictional guest. Confirm from Bookings, or advance the simulation by five minutes to expire all current holds. The clock only advances on explicit steps. Restore an expired booking if it is still free.
- Try to restore Ivo Ray’s canceled session. Ana Vale now occupies its slot. Open Ana’s booking from the conflict message to release it and retry, or pick another time for Ivo. A successful move updates the same booking and records the previous and new interval. Abandoning it leaves the original untouched. Each history uses the current display zone.
- Change site language or theme without resetting the selection. Use arrows and Enter on the calendar, Escape to dismiss the review and Tab to reach the next control. Closed dates are struck through and remain selectable for recovery. Recheck the 320px view after a hold. Focus moves to the active record and returns to the original action when a move is abandoned. Expanding conflicts anchors the date and changes the list height in both directions. The display updates immediately during reversal and in reduced motion.

## Verification

From the repository root after registration, run one worker per suite.

```sh
npm run coverage -- --config site/cases/calendly/vitest.config.ts
npm run typecheck
npm run e2e -- --config site/cases/calendly/playwright.config.ts
```

For an isolated preview with the proposed registrations, set `RELAYTIME_PORT` to the loopback Vite port. Browser tests start at Cases, open the card, inspect Source, and exercise keyboard, motion, contrast, touch and both languages. Playwright touch is emulated. No physical device or calendar integration is required.

Public references for interaction design include [real-time booking](https://calendly.com/help/how-to-book-meetings-in-real-time), [time zones](https://calendly.com/help/time-zones-overview), [buffers](https://calendly.com/help/how-to-use-buffers) and [rescheduling](https://calendly.com/help/how-to-reschedule-a-meeting). The five-minute step, conflict fixture and recovery behavior are local product choices. No brand artwork or source is included.
