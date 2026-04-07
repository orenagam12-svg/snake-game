# Snake

Small no-dependency Snake game built as a static web page.

## Run

From the repo root:

```powershell
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Manual Verification

- Start movement with arrow keys or `W`, `A`, `S`, `D`.
- Confirm the snake advances one cell per tick and cannot reverse directly into itself.
- Eat food and verify the score increments and the snake grows by one segment.
- Hit a wall or the snake body and verify the game ends.
- Press `Space` to pause and resume.
- Press `Restart` or `Enter` after game over and verify the game resets cleanly.
- On small screens, tap the on-screen directional buttons and verify movement works.
