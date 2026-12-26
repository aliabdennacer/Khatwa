# خُطوة · Khatwa

An Arabic-only Android app that introduces a child to Islam and builds thinking skills, with content chosen by age.

![Screens](docs/images/screens.png)

## Install on a phone

Open [Releases → latest](../../releases/tag/latest) on the phone, download **Khatwa.apk** and open it. Android will ask to allow installs from the browser. Newer builds install over the old one and keep the garden and recordings.

## What is inside

| Age | Mode | Content |
|---|---|---|
| Under 1, 1 | Parent-led | 30 activity cards across 6 skills, 10 faith cards, surahs and daily adhkar |
| 2 | Together | Cards plus 2 easy games, 10 minutes a day |
| 3–4 | Child | 9 games, animals in the Quran, real-life missions, 15 minutes a day |
| 5–6 | Child | 10 games, wudu, the pillars of Islam, 9 surahs, 20 minutes a day |

- **Daily path:** three steps a day. Each finished activity grows a palm (faith) or a flowering tree (mind). Nothing is ever lost for missing a day.
- **Family voice:** the Quran is never read by a synthetic voice. A family member records each surah on the phone.
- **Games adapt:** harder after three clean rounds, easier after two rounds with mistakes.
- **Private:** the app has no internet permission. Everything stays on the phone.

## Before publishing

- The hadith wording, stories, wudu and pillars **still need review by a qualified person**.
- Create a private release key. `app/debug.keystore` is a public test key.

## Code

The app is a small Kotlin shell (`Bridge.kt`: saved state, Arabic speech, recording) around an offline page in `app/src/main/assets/www`. All texts are in `content.js`.

```
node tests/content.test.js        # content checks; fails if any letter of the Quran text changes
python3 tests/ui_test.py          # plays through every screen and game (needs Playwright)
node tools/make-icons.js <icons.json from @iconify-json/noto>   # after using a new icon
```

## Credits

Quran text: [quran-json](https://github.com/risan/quran-json) (CC BY 4.0), from [quranenc.com](https://quranenc.com). Icons: Noto Emoji (Apache 2.0). Fonts: Baloo Bhaijaan 2 and Amiri Quran (OFL).
