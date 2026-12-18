# Post

**A free, private intermittent fasting tracker for Android.**
Every feature unlocked. No ads, no account, no subscriptions, and no sounds. Your data never leaves your phone.

[**⬇️ Download the latest version**](https://github.com/mama-ti-se-kupa-gola/post/releases/latest)

<p align="center">
  <img src="screenshots/01-fast.png" width="200" alt="Fasting timer" />
  <img src="screenshots/03-stages.png" width="200" alt="Fasting stages" />
  <img src="screenshots/04-plans.png" width="200" alt="Plans and programs" />
  <img src="screenshots/05-journal.png" width="200" alt="Journal" />
</p>
<p align="center">
  <img src="screenshots/06-progress.png" width="200" alt="Progress" />
  <img src="screenshots/09-onboarding.png" width="200" alt="Your plan is ready" />
  <img src="screenshots/10-light-theme.png" width="200" alt="Light theme" />
  <img src="screenshots/11-settings.png" width="200" alt="Settings" />
</p>

---

## Features

### Fasting
- **Live timer** with a gradient progress ring and stage markers
- Tap the timer to switch between **elapsed** and **remaining** time, and hold it to switch between days (**4d 4h**) and hours (**100h 12m**)
- Edit start and end times at any point, even after a fast is finished
- A confetti celebration when you reach your goal

### Fasting stages
Eight stages from *Digesting* to *Immune Reset*, each with what may be happening in your body, how it may feel, and practical tips.

### Plans and programs
- **Flexi:** fast as long as you want, with no time limit
- **Quick plans:** 12:12 through 23:1 (OMAD), plus extended 24h, 36h, 48h and 72h fasts
- **Custom templates:** save your own fasting lengths
- **Multi-week programs:** Gentle Start, Steady Burn, Sharp Focus and Deep Reset, each with a day-by-day schedule

### Tracking
- **Journal** with a calendar, monthly stats, moods and notes, and the option to add past fasts
- **Progress** with streaks, totals, a last-7-days chart and a weight chart (week, month, year or all)
- **Water** with quick-add buttons, a daily goal and a history chart
- **Body measurements, ketones and glucose, electrolytes, and mood**

### Everything else
- **Live notification** that shows your fast as it counts, stays put while you fast, and comes back if you swipe it away
- **Home screen widgets** in three sizes: 2×2, 4×1 and 4×2
- **Silent reminders:** goal reached, new stage and drink water
- **Scheduled fasts** that can start automatically on chosen days
- **Themes:** True Black, Dark or Light, with 6 accent colors
- **Backup and restore** through the clipboard

---

## Install

1. Download the latest `.apk` from [Releases](https://github.com/mama-ti-se-kupa-gola/post/releases/latest).
2. Open it on your phone. If asked, allow installs from your browser or file manager.
3. **Samsung phones:** you may need to temporarily turn off **Auto Blocker** (Settings → Security and privacy → Auto Blocker).

Requires Android 7.0 or newer.

---

## Build from source

Built with [Expo](https://expo.dev) (SDK 58), React Native and TypeScript.

**Requirements:** Node.js 22, 24 or 26+, plus npm.

```bash
git clone https://github.com/mama-ti-se-kupa-gola/post.git
cd post
npm install
npx expo start
```

Scan the QR code with the [Expo Go](https://expo.dev/go) app to run it on your phone.

**Build an APK** (needs a free Expo account):

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

---

## Privacy

Post has no server, no analytics and no accounts. Everything is stored locally on your device. You can export a backup or delete all your data at any time from Settings.

## Disclaimer

Post is a tracking tool, not medical advice. Fasting isn't right for everyone. Talk to a doctor before fasting if you are pregnant, diabetic, under 18, have a history of eating disorders, or take medication, and before any fast longer than 24 hours. Please take care of yourselves and listen to your body :3


## License

[MIT](LICENSE). Free to use, modify and share.
