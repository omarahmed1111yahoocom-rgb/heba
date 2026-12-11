# Bumble Bee 🐝

Bumble Bee is a little app made with love for Heba. It reminds her to drink water, eat, take her vitamins and pray, and lets her log each one with a tap. Water is measured in ml on her 500 ml bottle.

**Open it:** https://omarahmed1111yahoocom-rgb.github.io/heba/

On iPhone: open the link in Safari → Share → **Add to Home Screen** → open it from the home screen → **Turn on reminders**.

## How it works
- The app is a home-screen web app (this repo, hosted free on GitHub Pages).
- Reminders come from a small free Supabase server (`server/`): a database for her logs and settings, and a function that runs every minute, works out what's due (water every few hours, meal times, the 5 prayer times for her city) and sends a push notification with a random nickname.
- Prayer times are calculated with [adhan](https://github.com/batoulapps/adhan-js) (Egyptian General Authority method by default).
- Nothing secret lives in this repo: the push keys are stored in the private database.
