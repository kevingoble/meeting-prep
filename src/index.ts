#!/usr/bin/env node
import { config } from "dotenv";
import { Command } from "commander";
import chalk from "chalk";
import { parseMeetingsFromFile, parseMeetingsFromString, findUpcomingMeetings, formatMeetingTime } from "./calendar.js";
import { researchAttendees } from "./researcher.js";
import { formatBriefing } from "./briefing.js";

config();

const program = new Command();

program
  .name("meeting-prep")
  .description("Auto-generate meeting briefings from calendar + GitHub research")
  .version("1.0.0");

// ── upcoming ──────────────────────────────────────────────────────────────────
program
  .command("upcoming")
  .description("List upcoming meetings from a .ics file")
  .requiredOption("-f, --file <path>", "Path to .ics calendar file")
  .option("-w, --within <minutes>", "Show meetings within N minutes", "120")
  .action((opts) => {
    try {
      const meetings = parseMeetingsFromFile(opts.file);
      const upcoming = findUpcomingMeetings(meetings, parseInt(opts.within));

      if (upcoming.length === 0) {
        console.log(chalk.gray(`No meetings in the next ${opts.within} minutes.`));
        return;
      }

      console.log(chalk.cyan(`\n● Upcoming meetings (next ${opts.within} min):\n`));
      for (const m of upcoming) {
        console.log(
          `  ${chalk.white(m.summary.padEnd(40))} ${formatMeetingTime(m)} — ${m.attendees.length} attendee(s)`
        );
      }
      console.log();
    } catch (err) {
      console.error(chalk.red(`✗ ${(err as Error).message}`));
      process.exit(1);
    }
  });

// ── brief ─────────────────────────────────────────────────────────────────────
program
  .command("brief")
  .description("Generate a full briefing for an upcoming meeting")
  .option("-f, --file <path>", "Path to .ics calendar file")
  .option("-w, --within <minutes>", "Prepare for meetings within N minutes", "60")
  .option("-n, --name <title>", "Match meeting by title substring")
  .option("--token <token>", "GitHub token for attendee research (or GITHUB_TOKEN env)")
  .option("--no-research", "Skip GitHub attendee research")
  .action(async (opts) => {
    if (!opts.file && !opts.name) {
      console.error(chalk.red("✗ Provide --file <ics> or --name <meeting title>"));
      process.exit(1);
    }

    const token = opts.token ?? process.env.GITHUB_TOKEN;

    try {
      let meetings = opts.file ? parseMeetingsFromFile(opts.file) : [];
      let targets = opts.name
        ? meetings.filter((m) =>
            m.summary.toLowerCase().includes(opts.name.toLowerCase())
          )
        : findUpcomingMeetings(meetings, parseInt(opts.within));

      if (targets.length === 0) {
        // Try all meetings if nothing upcoming
        targets = meetings.slice(0, 1);
        if (targets.length === 0) {
          console.log(chalk.gray("No matching meetings found."));
          return;
        }
      }

      const meeting = targets[0];
      console.log(chalk.cyan(`\n● Preparing briefing for: ${meeting.summary}\n`));

      let profiles: import("./researcher.js").AttendeeProfile[] = meeting.attendees.map((a) => ({
        email: a.email,
        name: a.name,
        githubLogin: null,
        githubBio: null,
        githubCompany: null,
        githubLocation: null,
        publicRepos: 0,
        topRepos: [] as string[],
        topLanguages: [] as string[],
        followers: 0,
        profileUrl: null,
      }));

      if (opts.research !== false && token) {
        console.log(chalk.gray(`Researching ${Math.min(meeting.attendees.length, 5)} attendee(s)...`));
        profiles = await researchAttendees(token, meeting.attendees);
      } else if (opts.research !== false && !token) {
        console.log(chalk.yellow("⚠ No GitHub token — skipping attendee research. Set GITHUB_TOKEN for full briefings."));
      }

      const briefing = formatBriefing(meeting, profiles);
      console.log(briefing);
    } catch (err) {
      console.error(chalk.red(`✗ ${(err as Error).message}`));
      process.exit(1);
    }
  });

// ── parse ─────────────────────────────────────────────────────────────────────
program
  .command("parse")
  .description("Parse and list all events from a .ics file")
  .requiredOption("-f, --file <path>", "Path to .ics calendar file")
  .option("--today", "Only show today's events")
  .action((opts) => {
    try {
      const meetings = parseMeetingsFromFile(opts.file);
      const today = new Date();
      const filtered = opts.today
        ? meetings.filter(
            (m) =>
              m.start.getDate() === today.getDate() &&
              m.start.getMonth() === today.getMonth() &&
              m.start.getFullYear() === today.getFullYear()
          )
        : meetings.slice(0, 20);

      if (filtered.length === 0) {
        console.log(chalk.gray("No events found."));
        return;
      }

      console.log(chalk.cyan(`\n● ${filtered.length} event(s):\n`));
      for (const m of filtered) {
        const dateStr = m.start.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        console.log(`  ${dateStr} ${formatMeetingTime(m).padEnd(20)} ${m.summary}`);
      }
      console.log();
    } catch (err) {
      console.error(chalk.red(`✗ ${(err as Error).message}`));
      process.exit(1);
    }
  });

program.parse();
