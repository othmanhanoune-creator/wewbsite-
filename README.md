# Web Design Engineering

Repository-local design tooling and visual regression testing for responsive websites. This repository is a development scaffold, not a finished storefront.

## Toolchain

| Component | Purpose |
| --- | --- |
| Hallmark | Design direction and page composition |
| Impeccable | Interface review and refinement |
| Playwright | Desktop and mobile Chromium screenshot comparisons |

## Design workflow

- Use [Hallmark](.agents/skills/hallmark/SKILL.md) for website design and new pages.
- Use [Impeccable](.agents/skills/impeccable/SKILL.md) for critique, auditing, and visual refinement.
- Both skills include their complete upstream instructions, references, supporting scripts, and license files.

The core design workflow needs no paid API or subscription. Hallmark's image-generation integration is optional and is not part of the default workflow.

## Visual regression testing

The repository includes Playwright screenshot comparisons for desktop and mobile Chromium. Playwright is free and open source. Install the project dependencies and the free Chromium browser once:

```sh
npm install
npx playwright install chromium
```

When the site can be served locally or is deployed, create the first screenshot baselines and then compare future changes:

```sh
VISUAL_TEST_URL=http://localhost:3000/ npm run test:visual:update
VISUAL_TEST_URL=http://localhost:3000/ npm run test:visual
```

Use the same operating system and Playwright browser version for baseline creation and comparisons. Set `VISUAL_TEST_URL` to the page to capture. The visual test is skipped when that variable is unset, so this starter repository can be installed before the website is ready.

## Repository layout

- `.agents/skills/`: upstream design skills and licenses.
- `tests/`: visual regression tests.
- `playwright.config.js`: browser and viewport configuration.
- `AGENTS.md`: development guidance.
