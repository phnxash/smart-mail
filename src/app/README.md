# The app's source, one file per screen or feature

`app/app.js` is **built** from these files by `tools/build-app.js` (run `npm run build`).
Edit the files here, never `app/app.js`: CI fails if the two do not match.

Why a build step and not separate modules? The screens share one set of state (the mail list,
saved settings, the open screen), written as variables inside one function. Joining the files
keeps that exactly as it was, so splitting changed no behaviour (the built file was checked to be
the same as the old one, line for line). The next step, when it is worth it, is to turn one part
at a time into a real module with its own inputs, the way `app/format.js` already is.

The order of the parts is set in `tools/build-app.js` (some parts set up values others use).
