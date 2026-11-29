# ssegu
ssegu site

## Local Node.js tooling

The repository pins Node.js `22.23.2` in `.nvmrc`. When the bundled toolchain
is present at `.tools/node-v22.23.2-linux-x64`, run local commands through the
wrapper so Node.js and npm are added to `PATH` for that command only:

```sh
scripts/local-tooling.sh node --version
scripts/local-tooling.sh npm run build
scripts/local-tooling.sh npm run dev
```

The `.tools/` directory is ignored by Git and remains a local tool installation;
the wrapper reports a clear error if it is missing. GitHub Actions continues to
install the pinned Node.js version independently.
