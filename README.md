# Giffy

Make an animated GIF from your images, right in the browser. Nothing is uploaded anywhere.

1. Choose images.
2. Watch the GIF preview.
3. Share it: save it to your device or send it to another app through the system share sheet. Browsers that cannot share files download it instead.

Speed, size, colors and playback order are always on screen. Move any of them and the preview updates immediately. Up to 60 images, in the order you picked them; play them forward, backward or ping-pong. Images of different shapes are fitted onto white.

The design is deliberately plain: black and white, square corners, icons and numbers instead of words, one column that works best on a phone.

## Developing with an agent

This project is developed by AI coding agents, not by hand. The agent reads `CLAUDE.md`, which holds the architecture, the design system, the testing rules and the design principles every change must follow.

Working with the agent:

- Describe the change you want. The agent makes a plan first.
- The agent checks the plan against the design principles, with one reviewer per principle group, and revises it.
- Nothing is implemented until you explicitly approve the plan.
- Every change ends with the full check suite green: lint, types, unused-export check, tests and build. The same checks run on every pull request.
- Merging to `main` deploys the app to GitHub Pages.

To change how the agent works on this project (conventions, principles, workflow), change `CLAUDE.md`.
