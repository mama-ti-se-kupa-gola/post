# Post

A free, private intermittent fasting tracker built with Expo. Every feature is unlocked, there are no ads and no account, and the app never plays sounds.

## Features

- **Fasting timer.** A gradient progress ring with stage markers, elapsed/remaining toggle, editable start and end times, and confetti when you hit your goal.
- **Fasting stages.** Eight stages from Digesting to Immune Reset, with practical tips for each.
- **Plans.** Flexi, beginner (12:12 to 15:9), intermediate (16:8 to 19:5), advanced (20:4 to 23:1 / OMAD) and extended (24h to 72h) plans.
- **Custom templates.** Save your own fasting lengths.
- **Programs.** Four multi-week programs (Gentle Start, Steady Burn, Sharp Focus, Deep Reset) with a day-by-day schedule.
- **Journal.** A calendar with completion rings, a monthly summary, and editable history with mood and notes. You can add past fasts.
- **Progress.** Stats, a last-7-days chart, a weight chart (week, month, year or all) and a goal weight.
- **Water tracking.** Quick-add buttons, custom amounts, a daily goal and a 7-day chart.
- **Extra trackers.** Body measurements, ketones and glucose, electrolytes, and mood and notes.
- **Silent reminders.** Goal reached, stage milestones, water reminders and an ongoing fasting status notification.
- **Scheduled fasts.** Fasts can start automatically on chosen days and times.
- **Themes.** True Black, Dark or Light, plus 6 accent colours.
- **Your data.** Export or restore a backup through the clipboard, or delete all data.
- **Onboarding.** A short setup that ends with a personalised "Your plan is ready" screen.

## Run it (CachyOS / Arch)

```bash
sudo pacman -S --needed nodejs-lts-krypton npm unzip
cd ~/post
npm install
npx expo start
```

Install **Expo Go** on your phone, connect it to the same Wi-Fi network as the PC, and scan the QR code.
If the phone cannot connect, try `npx expo start --tunnel`.

## Useful commands

```bash
npx tsc --noEmit     # typecheck
npx expo lint        # lint
```

Post is a tracking tool and does not replace medical advice.
