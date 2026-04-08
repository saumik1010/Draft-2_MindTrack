# MIND-TRACK 📓

**A personal journaling platform with an immersive, real-diary feel.**

---

## ✨ Features

- **Realistic Diary Cover** — A physical red leather diary sits on a warm wooden desk
- **Book-Opening Animation** — Click "Open My Diary" and the cover swings open like a real book
- **Sign In / Register** — Both login and account creation on the cover page
- **Flipbook Page Turns** — Smooth 3D page-flip animation with physics-inspired easing
- **Ruled Paper Pages** — Both pages have margin lines and ruled lines for authentic feel
- **Book Spine & Depth** — Page stack effect and center spine give genuine depth
- **4 Guided Journal Sections** per entry:
  - ✦ Reflection
  - ✦ Gratitude (3 bullet points)
  - ✦ Goal Check-In (checkable goals)
  - ✦ Mind Dump (free writing)
- **Bookmark Entries** — Star important pages
- **Past Entries Sidebar** — Browse, search, jump between entries
- **Day / Night Mode** — Warm paper tones vs. cool midnight palette
- **Auto-save** — Everything saves to localStorage as you type
- **Keyboard Navigation** — Arrow keys / Page Up/Down to flip pages
- **Fully Responsive** — Works on desktop and mobile

---

## 🚀 Getting Started

No build step required. Just open `index.html` in any modern browser.

```bash
# Option 1: Open directly
open index.html

# Option 2: Local server (recommended)
npx serve .
# or
python3 -m http.server 3000
```

---

## 📁 Project Structure

```
mindtrack/
├── index.html     — App shell & structure
├── style.css      — All styling, animations, theming
├── app.js         — Application logic, state, page flip
└── README.md
```

---

## 🎨 Design

- **Fonts**: Playfair Display (headings), IM Fell English (body writing), Crimson Text (UI)
- **Cover**: Deep crimson leather with gold embossed title
- **Pages**: Aged paper tones with ruled lines and red margin
- **Desk**: Warm mahogany with ambient lighting

---

## 🛠 Tech Stack

- Pure HTML / CSS / JavaScript — zero dependencies, zero frameworks
- CSS 3D transforms for page flip
- `localStorage` for persistence

---

*Built with ✦ and a love for the written word.*
