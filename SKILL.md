---
name: meeting-prep
description: "Generate a meeting briefing: parse a .ics calendar file, research attendees on GitHub, and output talking points. Use when: asked to prep for a meeting, research attendees, show upcoming meetings, or generate a pre-meeting briefing."
metadata: { "openclaw": { "emoji": "📅", "requires": { "bins": ["node"] } } }
---

# Meeting Prep

Auto-generate briefings for upcoming meetings from .ics calendar files.
Researches attendees on GitHub and suggests talking points.

## Setup

```bash
cd ~/meeting-prep && npm install && npm run build
# Optional: export GITHUB_TOKEN for attendee research
```

## Export your calendar

- **Google Calendar**: Settings → Export → download .ics
- **Apple Calendar**: File → Export → Calendar Archive
- **Outlook**: File → Save Calendar → .ics

Save to `~/calendar.ics` (or specify path with `-f`).

## Commands

### List upcoming meetings
```bash
node ~/meeting-prep/dist/index.js upcoming -f ~/calendar.ics
# Within 2 hours (default), or specify:
node ~/meeting-prep/dist/index.js upcoming -f ~/calendar.ics --within 30
```

### Generate full briefing (next meeting)
```bash
node ~/meeting-prep/dist/index.js brief -f ~/calendar.ics
```

### Briefing for a specific meeting
```bash
node ~/meeting-prep/dist/index.js brief -f ~/calendar.ics --name "Design Review"
```

### Skip GitHub research (faster)
```bash
node ~/meeting-prep/dist/index.js brief -f ~/calendar.ics --no-research
```

### List all events today
```bash
node ~/meeting-prep/dist/index.js parse -f ~/calendar.ics --today
```

## Tips
- Briefings include: time/location, attendee GitHub profiles, top languages, notable repos, and a talking points prompt
- Paste the "Talking Points Prompt" at the bottom of the briefing back to me for AI-generated questions
- Works best with GITHUB_TOKEN set — without it, attendee research is skipped
- Ask me "prep for my next meeting" and I'll run this automatically
