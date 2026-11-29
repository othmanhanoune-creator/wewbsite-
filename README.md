# Website

This repository contains the website project and its repository-local design skills.

## Design workflow

- Use [Hallmark](.agents/skills/hallmark/SKILL.md) for website design and new pages.
- Use [Impeccable](.agents/skills/impeccable/SKILL.md) for critique, auditing, and visual refinement.
- Both skills include their complete upstream instructions, references, supporting scripts, and license files.

The core design workflow needs no paid API or subscription. Hallmark's image-generation integration is optional and is not part of the default workflow.

## Browser visual checks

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

## Little Wood storefront prototype

Serve the prototype with `python -m http.server 3000 --directory dist` and open `http://localhost:3000/`. No build step or API keys are needed. The catalogue, images and prices are illustrative. Checkout is a browser-only demonstration and has no payment, order or personal data collection.
