# Legendary · People & HR

An HR system for Legendary, a Malaysian perfume house with a head office and counters in six
towns: rosters, attendance with a selfie clock in, leave by the Employment Act, claims, and payroll
with EPF, SOCSO, EIS, PCB and HRDF worked out.

It is a **working demo**: every role and every screen works, on sample data kept in your browser.
Nothing is sent anywhere. The people's names, usernames, roles and towns are Legendary's own;
**every salary, IC number, birthday, leave balance and claim is invented sample data, and every photo is an AI-made stand-in, not the person.**

**Live demo:** https://23f3000111.github.io/legendary-hr/

```bash
npm install
npm run dev      # http://localhost:5181
npm test         # 173 tests over the rules
npm run build    # type check and production build into dist/
```

## Signing in

The sign-in screen lists everyone, one tap each. Every demo login's password is `hrdemo2026`.
It is a demo password of its own, unrelated to any live system.

| Who | Lands on | What they do |
|---|---|---|
| **Lim Davy** (Managing Director) | Home | Who is at which counter right now, the pay run to approve, requests from Kelly and Chloe |
| **Vins Lim** (Director and Founder) | Home | Everything, view only: no button anywhere |
| **Kelly Tew** (Operational Manager) | Home | Shifts with nobody on them, overtime and missing clock outs, leave and claims for the counters, the warehouse and Finance |
| **Chloe Chock** (PA to the MD, HR) | Home | Joiners and leavers, probation, airport passes, notices, training |
| **Siew Fang, Ivvi Chin, Eunice Lim** (Finance) | Home | Pay runs, what the next one still needs, statutory payments due on the 15th |
| **Imran** (IT) | Home | Logins to open or close, the activity log |
| **Promoters and the warehouse** | Today | Clock in with a selfie, this week's shifts, leave left, claims, payslips |

A five-minute walk: as Davy, approve last month's pay run. As Kelly, fill the counter left short
by someone who reported sick this morning. As a promoter, clock in. As Siew Fang, mark the run
paid, then open a payslip.

## What is in it

- **People**: a directory, an org chart, each person's record, adding a person, a leaving checklist.
- **Roster**: each town's week, the people on each shift, gaps filled from whoever is free, publishing.
- **Attendance**: today's board, overtime and missing clock outs to decide, timesheets.
- **Leave**: 8, 12 or 16 days annual and 14, 18 or 22 days sick by service; 60 days hospitalisation; 98 maternity; 7 paternity; a replacement day for each public holiday worked. Each state's public holidays for 2026 and 2027.
- **Claims**: mileage at RM 0.60 a km, parking, tolls, clinic visits; repaid with the next pay, never taxed.
- **Payroll**: person by person (the month's hours on a calendar beside the person's papers), monthly runs (Finance sends, the Managing Director approves, Finance pays); EPF by the Third Schedule; SOCSO and EIS by band with the RM 6,000 ceiling; PCB by LHDN's monthly formula with year to date; HRDF; payslips; CSV for accounting and a bank file; the EA figures.
- **Joining and leaving** checklists, **training**, **notices** with read counts, **reports**, an **activity log** that never records an amount of pay, and **settings**.

## How it is built

Vite, React 18, TypeScript, Tailwind, zustand and Recharts.

- `src/domain/` holds every rule as pure functions with tests: dates, statutory contributions, PCB, pay, leave, roster, attendance, access.
- `src/data/` holds the people, stores, public holidays and the sample, which is made fresh for the day the demo is opened (Malaysia time).
- `src/store/selectors.ts` is the only place figures are worked out, so two screens cannot disagree.
- `src/store/useData.ts` is the only way anything changes: every action checks the role, writes one activity line, and refuses cleanly otherwise.

## In the demo, assumed

Shift times (8.5 hour spans with an hour's break, six days a week), pay day on the 7th with overtime
paid a month behind, a replacement day for public holidays worked, three days of compassionate
and marriage leave, and up to five annual days carried to 31 March. All are settings or one-line
changes. The statutory tables are as published in 2026; check them against KWSP, PERKESO and LHDN
before any real pay is worked out with this.
