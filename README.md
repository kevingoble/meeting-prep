# meeting-prep

Auto-generate meeting briefings from your calendar. Parses `.ics` files, researches attendees on GitHub, and outputs structured briefing docs with talking points.

## Features

- **Calendar parsing** — reads standard `.ics` files from Google Calendar, Apple Calendar, or Outlook
- **Attendee research** — finds GitHub profiles by email/name, shows bio, company, top repos, languages
- **Talking points** — AI-ready prompt tailored to each attendee's background
- **Upcoming filter** — shows only meetings in the next N minutes

## Setup

```bash
cd ~/meeting-prep
npm install
npm run build
cp .env.example .env
# Add GITHUB_TOKEN for attendee research
```

## Usage

```bash
# List meetings in the next 2 hours
meeting-prep upcoming -f ~/calendar.ics

# Full briefing for the next meeting
meeting-prep brief -f ~/calendar.ics

# Briefing for a specific meeting
meeting-prep brief -f ~/calendar.ics --name "Sprint Planning"

# Skip GitHub research
meeting-prep brief -f ~/calendar.ics --no-research

# Show all events today
meeting-prep parse -f ~/calendar.ics --today
```

## Sample Output

```
# Meeting Briefing: Design Review
Date: Monday, April 21
Time: 2:00 PM (60 min)
Location: https://meet.google.com/...

## Attendees (3)

### Alice Chen
Email: alice@example.com
GitHub: https://github.com/alicechen
Company: Acme Corp
Languages: TypeScript, Go, Rust
Notable repos: api-gateway (⭐420) | go-tools (⭐88)

## Talking Points Prompt
Given this meeting "Design Review" with attendees...
```

## OpenClaw Integration

```bash
mkdir -p ~/.openclaw/skills/meeting-prep
cp SKILL.md ~/.openclaw/skills/meeting-prep/SKILL.md
```

Then: *"Prep me for my next meeting"* or *"Who's in the 3pm call?"*
