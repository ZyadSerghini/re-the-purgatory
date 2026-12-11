# 🕯️ Re: The Purgatory 🕯️

## 📄 Description

Re: The Purgatory is the second version of **The Purgatory**, one of the three challenges from my [Indie Web](https://github.com/ZyadSerghini/indie-web) repository. The first version was a single hand-coded HTML/CSS/JS page made for The Hunt V2. This one is rebuilt from scratch in **React + TypeScript**, with an Express server behind it, and was used in **The Hunt V4**, a Capture The Flag cybersecurity event made with WhiteOps.

The idea stays the same: a soul is trapped in a purgatory of obscure internet questions and begs you to set it free. This time the purgatory fights back harder, and the server, not the page, decides whether you are right.

<details>
    <summary>
        <strong>Show demo (spoilers)</strong>
    </summary><br>

<p align="center">
  <img src="./assets/re-the-purgatory.gif" alt="Re: The Purgatory demo" width="700"/>
</p>

</details>

## 🎯 Your objective

Answer the questions to fill the slots and earn the flag. Every answer can be found online. Each question only stays on screen for 10 seconds before it is swapped for another one, so you have to be quick or come back to it later.

## ⚙️ How it works

### Two scenes

- **Scene 1** is a faithful copy of The Purgatory v1, permanently stuck at its craziest stage: the four sections shuffle around the grid, tilt and wobble on every new question.
- Winning it plays a fake ending, then **scene 2** begins. It is a brand-new scene built around a flower with an eye, and it gets worse the more you answer. Each right answer raises your level, and the level unlocks **events**: jumpscares, pop-ups, a screen that flips upside down with a reversed mouse, questions that glitch and switch mid-read, a troll that locks the question for 30 seconds, and more. Every event and its rules live in [events.json](src/scenes/scene2/events.json).
- At set levels, a **penalty pop-up** interrupts the game with a short challenge (type a colour, copy a sentence, resist a button, spam a key). Fail it and you lose points. See [server/penalties.ts](server/penalties.ts).
- Some questions are about the game itself, such as the first word of the previous question or how many answers you got wrong so far, so you have to pay attention to what you just saw.

### The server decides everything

The browser only renders what the server sends. Each player has a session, kept in memory and identified by an httpOnly cookie, that tracks the scene, score, current question, timers and open penalties. Answers never leave the server: the client receives the question, sends a guess, and gets the new state back. Matching ignores case, punctuation, spaces and a few filler words. The types shared by both sides are in [shared/types.ts](shared/types.ts).

### Anti-cheat

- **Against chatbots:** each question is sent with about twenty fake questions mixed into it letter by letter, hidden at a font size of 0. On screen you only see the real question, but copy and paste it into a chatbot and you get a tangle of questions ([server/antiCheat.ts](server/antiCheat.ts)).
- **Against scripts:** answers are ignored for a moment after a wrong one, too soon after a question appears, or when too many arrive in one second.
- **Against inspecting the page:** the production build is obfuscated and freezes while DevTools are open. Opening DevTools also wipes your session, sending you back to scene 1 ([src/devtoolsGuard.ts](src/devtoolsGuard.ts)).

## 🛠️ Running it

Requires Node.js 22.18 or later (the server runs its TypeScript files directly).

```bash
npm install
npm run dev                  # dev server on http://localhost:5173
npm run build && npm start   # production build, served on http://localhost:3000 (or $PORT)
```

The dev server adds a few tools for testing: a shorter question timer, the answer `k` that is always right, a mod menu in scene 2 to toggle events and open penalties, and URL shortcuts to jump to any scene or outro (documented at the top of [src/App.tsx](src/App.tsx)). None of them exist in the production build.

Progress is kept in memory, so restarting the server resets every player.

## 🙏 Credits

All characters, artworks, songs, sounds and fonts belong to their respective owners. Each asset folder has a `CREDITS.txt` listing its sources: [images](public/img/CREDITS.txt), [sounds](public/sounds/CREDITS.txt), [fonts](public/fonts/CREDITS.txt) and [cursors](public/cursors/CREDITS.txt).

Some of the assets used here could not be traced back to their original creator. If your work appears here, please contact me and I will credit it or remove it.
