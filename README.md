# ikaspanel-frontend

This template should help get you started developing with Vue 3 in Vite.

The dashboard navigation lets users select the system, light, or dark theme. The preference is
saved in the browser and applies throughout the application.
The user menu also allows switching between Basque (EU) and Spanish (ES) without reloading.
The language preference is saved in the browser; Spanish is used by default. Messages supplied
by the server are displayed as received.

In administration settings, users can select and save the active academic year. The available
years are loaded from the API, including all pages.
The generated API client uses Axios and shares the application's authentication settings. Update
it with `npm run api:types` when the API schema changes.
The administration students page displays a paginated list using the links returned by the API.
Its page-size selector offers 15, 30, 50, or 100 results and resets to the first page when changed.
Students can be sorted by code, name, first surname, or email using the column headers; sorting
is performed by the API before pagination.
Saving notebook weekly hours loads the notebook calendar and stores `classSessions` alongside
the hours. E1, E2 and E3 contain `{ data, duration }` entries for class dates from calendar level
ranges 0–1, 2–3 and 4–5, inclusive; the duration is the corresponding weekday's weekly hours.
Weekends, zero-hour weekdays and no-class dates or vacation ranges are excluded. F1 and F2 contain
the dates at level positions 6 and 7.
The attendance view loads notebook students and displays only the selected evaluation's configured
sessions. Attendance is loaded in one request for all students and autosaved per student using ETags.
The module absence percentage uses its configured hours and accumulates absences through the selected
evaluation; values above 20% are highlighted. Missing or zero module hours make the percentage unavailable.
Attendance entries must fit their session's duration and justified hours cannot exceed total absences.
The application warns before navigating away from unsaved changes.
The attendance detail dialog persists observations, including on days with zero absences.
Conflicting updates are not overwritten: reload the affected student after preserving local changes.
The teaching-activities view loads the selected evaluation's sessions and autosaves each edited row
after 1.5 seconds of inactivity. ETags prevent overwriting concurrent changes; preserve local edits
before reloading a conflicting session.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
npm run test:unit
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```
