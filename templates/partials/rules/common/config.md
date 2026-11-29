- `src/config/env.__EXT__` is the only file that reads `process.env`; everything else imports `env` from it.
@@if extra=env
- New variables are added to `src/config/env.__EXT__` and to `.env.example`. `.env` is never committed.
@@endif
