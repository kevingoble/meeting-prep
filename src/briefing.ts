import { Meeting, formatMeetingTime } from "./calendar.js";
import { AttendeeProfile } from "./researcher.js";

export function formatBriefing(
  meeting: Meeting,
  profiles: AttendeeProfile[]
): string {
  const lines: string[] = [
    `# Meeting Briefing: ${meeting.summary}`,
    `Date: ${meeting.start.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}`,
    `Time: ${formatMeetingTime(meeting)}`,
  ];

  if (meeting.location) lines.push(`Location: ${meeting.location}`);
  if (meeting.url) lines.push(`Link: ${meeting.url}`);
  lines.push("");

  if (meeting.description) {
    const desc = meeting.description.replace(/\\n/g, "\n").slice(0, 500);
    lines.push("## Agenda / Description");
    lines.push(desc.trim());
    lines.push("");
  }

  lines.push(`## Attendees (${meeting.attendees.length})`);
  for (const profile of profiles) {
    const attendee = meeting.attendees.find((a) => a.email === profile.email);
    const role = attendee?.role?.replace(/^REQ-PARTICIPANT$/i, "") ?? "";
    const nameStr = profile.name ?? profile.email;
    lines.push(`\n### ${nameStr}${role ? ` — ${role}` : ""}`);
    lines.push(`Email: ${profile.email}`);

    if (profile.githubLogin) {
      lines.push(`GitHub: ${profile.profileUrl ?? `https://github.com/${profile.githubLogin}`}`);
    }
    if (profile.githubCompany) lines.push(`Company: ${profile.githubCompany}`);
    if (profile.githubLocation) lines.push(`Location: ${profile.githubLocation}`);
    if (profile.githubBio) lines.push(`Bio: ${profile.githubBio}`);
    if (profile.topLanguages.length) {
      lines.push(`Languages: ${profile.topLanguages.join(", ")}`);
    }
    if (profile.topRepos.length) {
      lines.push(`Notable repos: ${profile.topRepos.join(" | ")}`);
    }
    if (profile.followers > 100) {
      lines.push(`Followers: ${profile.followers.toLocaleString()}`);
    }
  }

  // Attendees we couldn't research
  const researched = new Set(profiles.map((p) => p.email));
  const unresearched = meeting.attendees.filter((a) => !researched.has(a.email));
  if (unresearched.length > 0) {
    lines.push("");
    lines.push(
      `Other attendees: ${unresearched.map((a) => a.name ?? a.email).join(", ")}`
    );
  }

  lines.push("");
  lines.push("## Talking Points Prompt");
  lines.push(buildTalkingPointsPrompt(meeting, profiles));

  return lines.join("\n");
}

function buildTalkingPointsPrompt(
  meeting: Meeting,
  profiles: AttendeeProfile[]
): string {
  const attendeeSummary = profiles
    .filter((p) => p.githubLogin)
    .map(
      (p) =>
        `${p.name ?? p.email}: works on ${p.topLanguages.slice(0, 2).join("/")} at ${p.githubCompany ?? "unknown company"}`
    )
    .join("; ");

  return `Given this meeting "${meeting.summary}" with attendees: ${attendeeSummary || meeting.attendees.map((a) => a.name ?? a.email).join(", ")}, suggest 3–5 concrete talking points or questions to ask. Be specific to their background. Keep it to bullet points.`;
}
