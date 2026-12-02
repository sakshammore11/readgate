# ReadGate

ReadGate is a full-screen, anti-skim PDF reader that locks you into reading **200 pages per day** and rewards you after every **10-page checkpoint**.

## Features

- **Full-Screen Gated Reader**: Opens directly into the reader with no distraction menus until today's 200-page goal is complete.
- **Built-in Sample & Local Persistence**: Upload any PDF (persisted in IndexedDB via `idb`) or start immediately with the built-in 220-page sample PDF. Daily progress resets at midnight while your book position carries over.
- **Anti-Skim Enforcement**:
  - **Dwell Timer**: Minimum dwell time per page is `ceil((wordCount / 220) * 60)` seconds, with a 10-second floor. Image-only/scanned pages (`< 15` words) enforce a fixed 15-second dwell timer.
  - **Scroll + Countdown Gating**: The **Next Page** button displays a live SVG countdown ring and stays disabled until both the dwell timer completes and you scroll to the bottom of the page.
  - **Visibility & Idle Pause**: Automatically pauses the timer (with an explicit overlay) when the browser tab is hidden (`visibilitychange`) or when no mouse/scroll/keyboard activity occurs for 30+ seconds.
  - **Fullscreen & Tab-Switch Penalties**: Requests fullscreen on start. Exiting fullscreen or switching tabs more than 3 times in a session rewinds progress by 2 pages and deducts 5 coins (never below 0).
  - **No Skip-Ahead**: Jumping ahead of unlocked pages is blocked, and keyboard shortcuts (`Space` / `Right`, `Left`, `F`, `M`, `T`) respect all lock rules.
- **Proof of Reading (Every 10 Pages)**:
  - Calls `POST /api/quiz` to generate 3 strict-JSON multiple-choice questions from the 10-page block via an LLM API (OpenAI-compatible or Gemini).
  - Requires `>= 2/3` to pass; failing rewinds the 10-page block so you must re-read and take a fresh quiz.
  - If no API key is configured or the API fails, seamlessly falls back to an **Active Reading** checkpoint (15+ word summary + key sentence highlight).
- **Reward Mode**:
  - Confetti + Web Audio celebration chime (with mute toggle).
  - **Weighted Mystery Box**: Common (60% quote/fact), Uncommon (25% 5–15 bonus coins), Rare (12% 5-min break token), Legendary (3% 50 coins + Jackpot Legend badge).
  - **Coins & Custom Reward Shop**: Base 10 coins per checkpoint (+5 for 3/3 quiz, +5 for expected reading time). Add, edit, delete, and redeem custom rewards.
  - **Break Timer**: Redeem break tokens for a 5-minute countdown with optional synthesized lo-fi audio and a configurable daily cap (default 30 min).
  - **Unlockables, Badges, XP & Grand Reward**: Themes (`sepia`, `midnight`, `forest`), fonts (`serif`, `mono`), and ambient sounds (`rain`, `cafe`) unlock at 50, 100, and 200 pages.
- **Streaks & Stakes**: Daily deadline tracking, "Streak at Risk" warnings, streak reset on missed days, and optional `POST /api/notify` accountability emails.

## Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` to add `LLM_API_KEY` (or `GEMINI_API_KEY` with `LLM_PROVIDER=gemini`) if you want AI-generated checkpoint quizzes. Leave blank to use the built-in Active Reading fallback.

3. **Run frontend & backend together**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001`

4. **Run unit tests**:
   ```bash
   npm test
   ```

5. **Production build**:
   ```bash
   npm run build
   ```
