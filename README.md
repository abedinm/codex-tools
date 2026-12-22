# Codex Tools

11 free web tools for university students: attendance, CGPA planning, deadlines, exams, group projects, lab reports, notes, budget, study partners and class routine. Built for students in Bangladesh, usable anywhere.

Every tool is a plain HTML/CSS/JavaScript page with no build step and no backend. Data stays in your browser's `localStorage`, and the tools keep working offline after your first visit.

**Live: https://abedinm.github.io/codex-tools/**

![Codex Tools landing page with a card for each tool](docs/landing.jpg)

## The tools

| Tool | What it does |
|---|---|
| [Attendance Guardian](https://abedinm.github.io/codex-tools/attendance-guardian/) | Tracks attendance per course, flags Safe / Risky / Danger against the required percentage, and tells you how many more classes you can miss. |
| [CGPA Rescue Planner](https://abedinm.github.io/codex-tools/cgpa-rescue-planner/) | From your current CGPA and credits, works out the GPA you need in your remaining credits to reach a target, and warns when the target is out of reach. |
| [CourseVault](https://abedinm.github.io/codex-tools/coursevault/) | A resource board for notes, previous questions, slides, books and links, with filters by department, semester, course and teacher, plus ratings, comments and reports. |
| [Deadline Panic Shield](https://abedinm.github.io/codex-tools/deadline-panic-shield/) | Assignment tracker sorted by urgency, with progress, word counts and a Panic Mode when a deadline is under 24 hours away. |
| [Exam War Room](https://abedinm.github.io/codex-tools/exam-war-room/) | Builds a day-by-day study plan up to each exam from its topics, difficulty and your daily study time, with a countdown and a revision mode. |
| [GroupFair](https://abedinm.github.io/codex-tools/groupfair/) | Group-project board: assign tasks with a difficulty, see a fairness score per member, and share the whole project as a link. |
| [LabReport Pro](https://abedinm.github.io/codex-tools/labreport-pro/) | Lab report editor with templates (physics, chemistry, electrical, civil, computer), a data table, images, autosave and print. |
| [NoteMorph](https://abedinm.github.io/codex-tools/notemorph/) | Turns messy lecture notes into a summary, bullet notes, flashcards and an MCQ quiz. Processing runs on your device by default; an AI endpoint can be configured. |
| [Student Survival Wallet](https://abedinm.github.io/codex-tools/student-survival-wallet/) | Monthly student budget: allowance, fixed costs and spending logs, plus a safe daily amount for the rest of the month. |
| [StudyBuddy Match](https://abedinm.github.io/codex-tools/studybuddy-match/) | Study-partner profiles scored by shared courses, semester, time and study style, with filters and contact requests. |
| [UniRoute Routine](https://abedinm.github.io/codex-tools/uniroute-routine/) | Weekly class routine with room directions, today's classes, attended / missed status and a live next-class countdown. Installable as a PWA. |

Click a tool name to open it live. Each folder also has its own README with the full feature list.

### Good to know

- **Accounts are local.** Login and signup just keep separate profiles in this browser. Passwords are hashed, but this is not real security, and nothing is synced between devices.
- **Shared tools are single-device.** CourseVault and StudyBuddy Match have no server, so other students can't see what you add. They show how the idea works.
- **Offline:** the first visit to a tool caches it (see [`sw-register.js`](sw-register.js) and [`service-worker.js`](service-worker.js)), after which it opens without a connection.

## Run locally

Any static file server works. From the repository root:

```bash
npx serve .
# or: python -m http.server 8000
```

Then open the address it prints. The landing page links to every tool. Use a server rather than opening the files directly: service workers and some browser APIs don't work on `file://`.

## Project layout

```
index.html          landing page with a card per tool
service-worker.js   shared offline cache used by the tools
sw-register.js      registers that service worker from each tool page
<tool>/             index.html, app.js, styles.css, manifest.webmanifest, README, screenshots
```

UniRoute Routine has its own `sw.js` because it is set up as a standalone installable app.

## Deploy

The site is served by GitHub Pages from the `main` branch, root folder, at https://abedinm.github.io/codex-tools/. Merging to `main` redeploys it; there is no build step. Each tool is at `/<tool>/`. Any other static host works the same way: no build command, repository root as the output folder.

## License

All rights reserved. See [LICENSE](LICENSE). The code is public to view and evaluate, not to reuse.
