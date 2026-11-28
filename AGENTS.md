# Agent guidance

## Website design

- For new website pages, landing pages, or substantial UI design, read and apply `.agents/skills/hallmark/SKILL.md` and the relevant references it points to. For an existing design, use Hallmark only when the user explicitly asks for it or requests a redesign.
- For critique, design audits, and visual refinement of existing UI, read and apply `.agents/skills/impeccable/SKILL.md`, then consult the relevant files in `.agents/skills/impeccable/reference/`.
- Use Hallmark to establish the design direction and structure, then Impeccable to critique and refine it. Preserve the product's actual content, established design system, accessibility, and behavior.
- Use browser screenshots to review meaningful UI changes when a browser is available. The repository's Playwright setup is the default repeatable route.

## Free tools and safe execution

- Use free, open-source tools and local browser testing. Do not require a paid API key, subscription, paid image service, or paid asset source.
- Hallmark's Together AI image-generation integration is optional; do not use it or require its API key. Prefer user-provided assets and the bundled skill references.
- Before executing an imported or upstream script, inspect its source, dependencies, network access, and file-system effects. Do not run upstream installers; both skills are already installed in this repository.
- Do not execute generated code or download an optional engine without checking that it is needed and that its checksum and source are documented.
