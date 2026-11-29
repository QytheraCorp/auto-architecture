// Catalog of everything the CLI can generate, plus compatibility rules.

export const ARCHITECTURES = [
  { value: "mvc", label: "MVC", hint: "models, views and controllers" },
  { value: "clean", label: "Clean Architecture", hint: "domain, use cases and adapters" },
];

export const LANGUAGES = [
  { value: "js", label: "JavaScript" },
  { value: "ts", label: "TypeScript" },
];

export const FRAMEWORKS = [
  { value: "express", label: "Express", hint: "minimal and widely used" },
  { value: "fastify", label: "Fastify", hint: "fast, with plugins and schemas" },
  { value: "nest", label: "NestJS", hint: "modules and dependency injection", languages: ["ts"] },
];

export const EXTRAS = [
  { value: "eslint", label: "ESLint + Prettier", hint: "lint and format scripts" },
  { value: "docker", label: "Docker", hint: "multi-stage Dockerfile with healthcheck" },
  { value: "env", label: ".env", hint: "load environment variables with dotenv" },
  { value: "ai", label: "AI agents", hint: "AGENTS.md, plus the assistants you pick next" },
  { value: "github", label: "GitHub", hint: "CI, Dependabot, PR and issue templates" },
  { value: "docs", label: "Docs", hint: "ARCHITECTURE.md, ADRs and CONTRIBUTING.md" },
];

// Assistants that need files of their own. AGENTS.md is always generated with
// the "ai" extra and is read natively by OpenAI Codex, Cursor and others.
export const AI_ASSISTANTS = [
  { value: "claude", label: "Claude Code", hint: "CLAUDE.md, skills, subagent" },
  { value: "copilot", label: "GitHub Copilot", hint: ".github/copilot-instructions.md" },
  { value: "gemini", label: "Gemini CLI", hint: "GEMINI.md" },
];

export const PACKAGE_MANAGERS = [
  { value: "npm", label: "npm" },
  { value: "pnpm", label: "pnpm" },
  { value: "yarn", label: "yarn" },
];

export const DEFAULTS = {
  name: "my-app",
  arch: "mvc",
  lang: "js",
  framework: "express",
  extras: [],
  ai: [],
  pm: "npm",
  install: true,
  git: true,
};

const values = (list) => list.map((item) => item.value);

export const isFrameworkSupported = (framework, lang) => {
  const entry = FRAMEWORKS.find((item) => item.value === framework);
  return Boolean(entry) && (!entry.languages || entry.languages.includes(lang));
};

// Returns a list of human readable problems with the given (partial) config.
export const validateChoices = (config) => {
  const errors = [];
  const check = (key, list) => {
    if (config[key] !== undefined && !values(list).includes(config[key])) {
      errors.push(`Invalid --${key} "${config[key]}". Use one of: ${values(list).join(", ")}.`);
    }
  };

  check("arch", ARCHITECTURES);
  check("lang", LANGUAGES);
  check("framework", FRAMEWORKS);
  check("pm", PACKAGE_MANAGERS);

  for (const extra of config.extras ?? []) {
    if (!values(EXTRAS).includes(extra)) {
      errors.push(`Invalid extra "${extra}". Use one of: ${values(EXTRAS).join(", ")}.`);
    }
  }

  for (const assistant of config.ai ?? []) {
    if (!values(AI_ASSISTANTS).includes(assistant)) {
      errors.push(
        `Invalid AI assistant "${assistant}". Use one of: ${values(AI_ASSISTANTS).join(", ")}.`,
      );
    }
  }

  if (
    config.framework &&
    config.lang &&
    values(FRAMEWORKS).includes(config.framework) &&
    !isFrameworkSupported(config.framework, config.lang)
  ) {
    errors.push(`${config.framework} is only available with TypeScript (--lang ts).`);
  }

  return errors;
};
