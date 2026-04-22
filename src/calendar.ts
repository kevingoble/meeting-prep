import ical from "node-ical";
import { readFileSync, existsSync } from "fs";

export interface Meeting {
  uid: string;
  summary: string;
  description: string | null;
  location: string | null;
  start: Date;
  end: Date;
  attendees: Attendee[];
  organizer: string | null;
  url: string | null;
}

export interface Attendee {
  email: string;
  name: string | null;
  role: string | null;
}

function extractEmail(val: string | { val: string } | undefined): string {
  if (!val) return "";
  const raw = typeof val === "object" ? val.val : val;
  return raw.replace(/^mailto:/i, "").toLowerCase().trim();
}

function extractName(params: Record<string, string> | undefined): string | null {
  if (!params) return null;
  return params["CN"] ?? params["cn"] ?? null;
}

export function parseMeetingsFromFile(icsPath: string): Meeting[] {
  if (!existsSync(icsPath)) {
    throw new Error(`Calendar file not found: ${icsPath}`);
  }
  const raw = readFileSync(icsPath, "utf-8");
  return parseMeetingsFromString(raw);
}

export function parseMeetingsFromString(icsContent: string): Meeting[] {
  const parsed = ical.sync.parseICS(icsContent);
  const meetings: Meeting[] = [];

  for (const key of Object.keys(parsed)) {
    const event = parsed[key];
    if (event.type !== "VEVENT") continue;

    const start = event.start instanceof Date ? event.start : new Date(event.start as string);
    const end = event.end instanceof Date ? event.end : new Date(event.end as string);

    const attendees: Attendee[] = [];
    if (event.attendee) {
      const raw = Array.isArray(event.attendee) ? event.attendee : [event.attendee];
      for (const a of raw) {
        const email = extractEmail(typeof a === "object" && "val" in a ? a.val : String(a));
        if (!email) continue;
        const params = typeof a === "object" && "params" in a
          ? (a.params as Record<string, string>)
          : undefined;
        attendees.push({
          email,
          name: extractName(params),
          role: params?.["ROLE"] ?? null,
        });
      }
    }

    const organizerRaw = event.organizer;
    const organizer = organizerRaw
      ? extractEmail(typeof organizerRaw === "object" && "val" in organizerRaw
          ? (organizerRaw as { val: string }).val
          : String(organizerRaw))
      : null;

    meetings.push({
      uid: event.uid ?? key,
      summary: (event.summary as string) ?? "Untitled",
      description: (event.description as string | null) ?? null,
      location: (event.location as string | null) ?? null,
      start,
      end,
      attendees,
      organizer,
      url: (event.url as string | null) ?? null,
    });
  }

  return meetings.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function findUpcomingMeetings(
  meetings: Meeting[],
  withinMinutes = 60
): Meeting[] {
  const now = Date.now();
  const cutoff = now + withinMinutes * 60 * 1000;
  return meetings.filter(
    (m) => m.start.getTime() >= now && m.start.getTime() <= cutoff
  );
}

export function formatMeetingTime(meeting: Meeting): string {
  const start = meeting.start.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const durationMs = meeting.end.getTime() - meeting.start.getTime();
  const durationMin = Math.round(durationMs / 60000);
  return `${start} (${durationMin} min)`;
}
