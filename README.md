# Madu Hujung Kampung

*The Honey at the End of the Village.* A cosy 3D browser game about raising kelulut bees and reopening a flooded kampung. In Malay and English, for phones and computers. It works offline after the first visit.

## Play

| | Keyboard | Touch |
|---|---|---|
| Walk | WASD or arrow keys | Drag on the left of the screen |
| Use | E | The big round button |
| Choose a tool | 1 to 5 | Tap it |

The game saves on the device. Use the menu to save a copy to a file.

## Work on it

Needs Node 24.

```
npm install
npm run dev        # local server
npm run check      # types, lint, unit tests and build
npm run test:e2e   # browser tests
npm run balance    # pacing simulation
```

`PRD.md` is the full specification and `CLAUDE.md` holds the project rules. A push to `main` publishes the site through GitHub Pages.

## Credits

All models, pictures, music and sound are made in code. The font is [Fredoka](https://github.com/hafontia/Fredoka-One), under the SIL Open Font License (`public/fredoka-license.txt`). Sources for the honey facts are listed in the game's honey book and in PRD Appendix B.
