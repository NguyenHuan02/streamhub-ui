# StreamHub UI - Design System & UI Documentation

This document describes the design system, visual layouts, dark/light theme tokens, custom animations, and CSS structures used in the StreamHub UI Angular application.

---

## 1. Global Styling & Design Tokens (`src/styles.css` / `src/app/app.css`)

StreamHub uses a premium dark-cinema aesthetic combined with dynamic colorful accents (neon red and royal blue gradients).

### 1.1 Core CSS Variable Tokens (`theme-dark`)
* **`--bg-primary`**: Pure black slate `#0c0c0e` for immersive video playback.
* **`--bg-secondary`**: Soft dark slate `#121214` for floating cards and menus.
* **`--border-color`**: Semi-transparent border highlight `rgba(255, 255, 255, 0.08)`.
* **`--text-primary`**: High contrast white `#ffffff`.
* **`--text-secondary`**: Slate gray `#94a3b8` for metadata, dates, and micro-text.
* **`--accent-color`**: Neon warning red `#ef4444` (used for likes, active progress, and recording indicators).

### 1.2 Glassmorphic Elements (`.glass-header` / `.glass-card`)
Provides translucent layouts using modern browser backdrop filters:
* **Properties**:
  ```css
  background-color: rgba(12, 12, 14, 0.85) !important;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  ```

---

## 2. Interactive Video Player Layouts (`video-detail.css`)

The core user experience revolves around the **Cinema Mode** (Long Video) and **Immersive Portrait Mode** (Shorts).

### 2.1 Dynamic Ambient Backdrop Glow (`.ambient-shorts-glow`)
Behind the player, a soft glowing background automatically replicates the active video thumbnail color profile.
* **Filter Rule**:
  ```css
  width: 550px;
  height: 750px;
  filter: blur(100px);
  opacity: 0.35;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  ```

### 2.2 Portrait Video Card Glows (`.shorts-video-card`)
Adds physical depth to the player using CSS hover transitions:
* **Normal State**: Box shadow `0 0 25px rgba(0, 0, 0, 0.9), 0 0 15px rgba(239, 68, 68, 0.15)`.
* **Hover State**: Border transforms to `#ef4444` and glow grows (`box-shadow: 0 0 35px rgba(239, 68, 68, 0.3)`).

### 2.3 Sliding Side Comments Panel (`.shorts-comments-panel`)
Provides fluid horizontal sliding panels without layout jumps:
* **CSS Transitions**:
  ```css
  transition: width 0.4s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.3s ease, margin 0.4s ease;
  ```
* When `.open` class is appended, width expands from `0px` to `360px`, fading comments in smoothly.

---

## 3. Micro-Animations and Visual Feedback

### 3.1 Bouncing Audio Equalizer (`.eq-bar`)
Indicates video is playing with sound. Bounces 4 vertical red lines independently:
* **Keyframe Rule**:
  ```css
  @keyframes bounceEq {
    0% { height: 15%; }
    100% { height: 100%; }
  }
  ```

### 3.2 Play / Pause Center Pop Overlay (`.play-pause-pop`)
Provides instant state feedback when users click to pause or play:
* **Keyframe Rule**:
  ```css
  @keyframes popScaleFade {
    0% { transform: translate(-50%, -50%) scale(0.5); opacity: 0; }
    50% { transform: translate(-50%, -50%) scale(1.1); opacity: 0.9; }
    100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
  }
  ```

### 3.3 Heart Burst Overlay Animation (`.floating-heart`)
When liking a video, floating hearts spawn programmatically and drift upward:
* **Animation Properties**:
  ```css
  transition: transform 1.5s ease-out, opacity 1.5s ease-out;
  transform: translate(random_drift_X, -300px) scale(1.3) rotate(random_degrees);
  opacity: 0;
  ```

### 3.4 Custom Range Volume Slider (`.shorts-volume-slider`)
A thin, customizable input range selector:
* Styled with `accent-color: #ef4444` to override native browser inputs, matching the brand color palette.
