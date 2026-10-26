# Tests

These scripts launch a real Chrome against `http://localhost:5173/` so the
engine actually runs in a browser. They are meant to be invoked individually
during development:

```bash
npm run dev               # in one terminal
xattr -d com.apple.quarantine path/to/Chrome.app  # macOS, if pip-installed
node tests/test-scatter-timing.cjs
```

Or as a sequence:

```bash
npm test
```

`npm test` runs `pretest` (install puppeteer-core), executes the core
checks, then `posttest` (prune).

All scripts rely on Chrome being installed locally. They read the path from
the `CHROME` constant at the top — change it if yours lives elsewhere.
