<p align="center">
  <img src="docs/images/banner.png" alt="Khatwa: small steps in faith and thinking, for children up to 6" width="100%">
</p>

<p align="center">
  <a href="https://github.com/aliabdennacer/Khatwa/actions/workflows/android.yml"><img src="https://github.com/aliabdennacer/Khatwa/actions/workflows/android.yml/badge.svg" alt="Build status"></a>
  <img src="https://img.shields.io/badge/Android-8.0%2B-1F7A5C" alt="Android 8.0 or later">
  <img src="https://img.shields.io/badge/language-Arabic-2F4B8A" alt="Arabic">
  <img src="https://img.shields.io/badge/works-offline-C9492B" alt="Works offline">
  <img src="https://img.shields.io/badge/status-early%20test-DB9A1C" alt="Early test version">
</p>

<p align="center">
  <b><a href="https://github.com/aliabdennacer/Khatwa/releases/tag/latest">Download the APK</a></b> ·
  <a href="#by-age">By age</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#build-it">Build it</a> ·
  <a href="#بالعربية">بالعربية</a>
</p>

Khatwa (خُطوة, "a step") is an Arabic Android app that introduces young children to Islam and gives them short activities for memory, language, attention and feelings. Parents choose the child's age, and the app shows three small steps for the day.

For babies, those steps are for the parent: read a card, put the phone down and play together. Games on the screen begin at age 2, with a daily time limit.

## A look inside

| Today's path | Play together | Family recitation |
|:---:|:---:|:---:|
| <img src="docs/images/path.png" width="240" alt="A garden path with three activities for today"> | <img src="docs/images/card.png" width="240" alt="A parent card explaining a hide-and-find game with two cups"> | <img src="docs/images/surah.png" width="240" alt="Surah Al-Ikhlas with a button to play the family recording"> |
| Three steps a day, chosen by age | Things to do with what's at home | Surahs in the voices a child knows |

| Animals in the Quran | Thinking games | The garden |
|:---:|:---:|:---:|
| <img src="docs/images/story.png" width="240" alt="A page from the story of the whale"> | <img src="docs/images/game.png" width="240" alt="A game matching an elephant to its shadow"> | <img src="docs/images/garden.png" width="240" alt="A garden of palms, flowering trees and flowers"> |
| Short stories, each with one lesson | Harder or easier as the child plays | Faith grows palms, thinking grows trees |

## By age

| Age | Who leads | What they get |
|---|---|---|
| **Under 1** and **1** | The parent | 30 play cards across both ages, 10 faith cards, 4 short surahs, daily adhkar |
| **2** | Parent and child | Play cards, 2 easy games, 10 minutes a day |
| **3–4** | The child | 9 games, 7 surahs, 6 animal stories, real-life missions, 15 minutes a day |
| **5–6** | The child | 10 games, 9 surahs, wudu, the five pillars, 20 minutes a day |

Parents can change the time limit. Content for ages 7 and up is planned.

## Choices behind the design

- **The Quran is never read by a synthetic voice.** A parent or grandparent records each surah, and the child hears it from them.
- **Prophets are never drawn.** Their stories are shown through animals.
- **Growth, not points for worship.** An activity grows the garden. The app doesn't count rewards that only Allah knows.
- **Missed days cost nothing.** There are no streaks to lose and no trees that wither.
- **Good deeds happen off the screen.** The child shares a toy or helps at home, then a parent confirms it.
- **No promises about intelligence.** The games practise specific skills, and the parent area shows activity, not a score.

## Privacy

Khatwa has no internet permission, no ads, no accounts and no analytics. The child's name, progress and family recordings stay on the phone. The microphone is used only when someone taps record.

Uninstalling the app deletes this data, and there is no backup yet.

## Install

1. On an Android phone, open the [latest release](https://github.com/aliabdennacer/Khatwa/releases/tag/latest) and download **Khatwa.apk**.
2. Open the file and allow installs from your browser when Android asks.
3. Choose the child's age, then open a surah and record it.

Spoken questions need an Arabic text-to-speech voice. If the phone has none, the parent area links to the setting.

## Status

Khatwa is an early test version and isn't on Google Play. Still to do:

- [ ] Review of the adhkar, stories, wudu and pillars by a qualified person
- [ ] Testing on a range of Android phones
- [ ] Original illustrations for the Quran animals
- [ ] Content for ages 7 and up
- [ ] Private release key and Google Play children's policy review

Found a mistake, especially in the religious content? Please [open an issue](https://github.com/aliabdennacer/Khatwa/issues).

## Build it

You need JDK 17 and the Android SDK.

```bash
git clone https://github.com/aliabdennacer/Khatwa.git
cd Khatwa
./gradlew assembleDebug
```

The app is a small Kotlin shell around an offline web page.

| Path | What it does |
|---|---|
| `app/src/main/java/com/khatwa/kids/` | Saved progress, Arabic speech, recording and playback |
| `app/src/main/assets/www/content.js` | Every card, story, dua and game word |
| `app/src/main/assets/www/app.js` | Screens and games |
| `app/src/main/assets/www/quran.js` | Quran text, generated from its source and never edited by hand |
| `tests/` | Content checks and a full playthrough |

```bash
node tests/content.test.js   # stops the build if one mark of the Quran text changes
python3 tests/ui_test.py     # plays every screen and game (needs Playwright)
```

`app/debug.keystore` is a public test key, kept here so that updates install over each other. Don't use it for a store release.

## Credits

Designed by **Ali Abdennacer Echchayh**, Lead UX/UI Designer · [Portfolio](https://aliabdennacer.github.io) · [Behance](https://behance.net/aliabdennacer) · [LinkedIn](https://linkedin.com/in/aliabdennacer)

- Quran text: [quran-json](https://github.com/risan/quran-json) (CC BY 4.0), from [The Noble Qur'an Encyclopedia](https://quranenc.com)
- Icons: [Noto Emoji](https://github.com/googlefonts/noto-emoji) (Apache 2.0)
- Fonts: Baloo Bhaijaan 2 and Amiri Quran (SIL Open Font License)

---

<div dir="rtl">

## بالعربية

**خُطوة** تطبيق أندرويد باللغة العربية، يعرّف الأطفال الصغار بالإسلام، ويقدّم لهم أنشطة قصيرة للذاكرة واللغة والانتباه والمشاعر. يختار الوالدان عمر الطفل، فتظهر له ثلاث خطوات كل يوم.

- **قبل عمر السنتين:** بطاقات للوالدين. اقرأ البطاقة، ضع الهاتف جانبًا، والعب مع طفلك.
- **من سنتين إلى ٦ سنوات:** ألعاب تناسب العمر، مع حدّ يومي لوقت الشاشة.
- **القرآن بصوت العائلة:** يسجّل الوالدان أو الأجداد السور، ولا تُقرأ بصوت آلي أبدًا.
- **بستان ينمو:** كل نشاط ينمّي نخلة أو شجرة، ولا يخسر الطفل شيئًا إذا غاب يومًا.
- **خصوصية كاملة:** يعمل دون إنترنت ودون إعلانات، وتبقى البيانات والتسجيلات على الهاتف.

هذه نسخة تجريبية، ولم يراجع محتواها الديني مختصٌّ بعد.

**[تحميل التطبيق](https://github.com/aliabdennacer/Khatwa/releases/tag/latest)**

</div>
