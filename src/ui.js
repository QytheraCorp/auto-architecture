// Terminal UI primitives: a vertical "guide" on the left, prompts that redraw
// in place (no screen clearing), spinners and notes. Without a TTY everything
// degrades to plain lines, so logs stay readable in CI.
import readline from "node:readline";
import { stripVTControlCharacters } from "node:util";
import chalk from "chalk";

const out = process.stdout;

export const isInteractive = () => Boolean(process.stdin.isTTY && process.stdout.isTTY);

export const SYMBOL = {
  start: "┌",
  bar: "│",
  end: "└",
  active: "◆",
  done: "◇",
  cancel: "■",
  warn: "▲",
  error: "✖",
  radioOn: "●",
  radioOff: "○",
  checkOn: "◼",
  checkOff: "◻",
};

export const theme = {
  accent: chalk.cyan,
  muted: chalk.dim,
  ok: chalk.green,
  warn: chalk.yellow,
  error: chalk.red,
  bold: chalk.bold,
};

export const bar = (paint = chalk.gray) => paint(SYMBOL.bar);

// Cuts a line to the terminal width without breaking ANSI color codes, so
// redrawing in place never miscounts wrapped lines.
const fit = (line) => {
  if (!out.isTTY) return line;
  const width = (out.columns || 100) - 1;
  if (stripVTControlCharacters(line).length <= width) return line;
  let visible = 0;
  let result = "";
  // ANSI color codes start with the ESC control character on purpose.
  // eslint-disable-next-line no-control-regex
  for (const token of line.split(/(\x1b\[[0-9;]*m)/)) {
    if (token.startsWith("\x1b[")) {
      result += token;
      continue;
    }
    for (const char of token) {
      if (visible >= width - 1) return result + "…\x1b[0m";
      result += char;
      visible++;
    }
  }
  return result;
};

const write = (lines) => out.write(lines.map(fit).join("\n") + "\n");

/** A block of lines that can be redrawn in place. */
export const createFrame = () => {
  let height = 0;
  return {
    draw(lines) {
      if (height && isInteractive()) {
        readline.moveCursor(out, 0, -height);
        readline.cursorTo(out, 0);
        readline.clearScreenDown(out);
      }
      write(lines);
      height = lines.length;
    },
  };
};

const hideCursor = () => isInteractive() && out.write("\x1b[?25l");
const showCursor = () => isInteractive() && out.write("\x1b[?25h");
process.on("exit", showCursor);

export const cursor = { hide: hideCursor, show: showCursor };

/** First lines of every command. */
export const intro = (title, subtitle) => {
  const lines = [`${chalk.gray(SYMBOL.start)}  ${chalk.bgCyan.black(` ${title} `)}`];
  if (subtitle) lines.push(`${bar()}  ${theme.muted(subtitle)}`);
  lines.push(bar());
  write(lines);
};

/** Last line of every command. */
export const outro = (message) => write([`${chalk.gray(SYMBOL.end)}  ${message}`, ""]);

/** Lines rendered after a completed step: "◇ title" and its answer. */
export const doneLines = (title, value) => [
  `${theme.ok(SYMBOL.done)}  ${title}`,
  ...(value === undefined ? [] : [`${bar()}  ${theme.muted(value)}`]),
  bar(),
];

export const cancelLines = (title) => [
  `${theme.error(SYMBOL.cancel)}  ${title}`,
  `${bar()}  ${theme.muted("cancelled")}`,
];

/** A titled block of "label  value" rows (or plain lines). */
export const note = (title, rows) => {
  const width = Math.max(0, ...rows.filter(Array.isArray).map(([label]) => label.length));
  write([
    `${theme.ok(SYMBOL.done)}  ${title}`,
    ...rows.map((row) =>
      Array.isArray(row)
        ? `${bar()}  ${theme.muted(row[0].padEnd(width))}  ${row[1]}`
        : `${bar()}  ${row}`,
    ),
    bar(),
  ]);
};

export const log = {
  step: (message) => write([`${theme.ok(SYMBOL.done)}  ${message}`, bar()]),
  info: (message) => write([`${bar()}  ${message}`, bar()]),
  warn: (message) => write([`${theme.warn(SYMBOL.warn)}  ${theme.warn(message)}`, bar()]),
  error: (message) => write([`${theme.error(SYMBOL.error)}  ${theme.error(message)}`, bar()]),
  lines: (lines) => write(lines.map((line) => `${bar()}  ${line}`)),
};

const FRAMES = ["◒", "◐", "◓", "◑"];

/** Spinner for a running task; `stop` replaces it with a final line. */
export const spinner = () => {
  let timer;
  let index = 0;
  let message = "";
  return {
    start(text) {
      message = text;
      if (!isInteractive()) return;
      hideCursor();
      const render = () => {
        readline.cursorTo(out, 0);
        readline.clearLine(out, 0);
        out.write(fit(`${theme.accent(FRAMES[index++ % FRAMES.length])}  ${message}`));
      };
      render();
      timer = setInterval(render, 90);
    },
    stop(text = message, kind = "ok") {
      if (timer) {
        clearInterval(timer);
        readline.cursorTo(out, 0);
        readline.clearLine(out, 0);
        showCursor();
      }
      const symbol = {
        ok: theme.ok(SYMBOL.done),
        warn: theme.warn(SYMBOL.warn),
        error: theme.error(SYMBOL.error),
      }[kind];
      const paint = kind === "ok" ? (value) => value : theme[kind];
      write([`${symbol}  ${paint(text)}`, bar()]);
    },
  };
};

/** Footer with the keys a prompt accepts. */
export const keysLine = (keys, paint = theme.accent) =>
  `${paint(SYMBOL.end)}  ${keys
    .map(([key, action]) => `${chalk.white(key)} ${theme.muted(action)}`)
    .join(theme.muted("  ·  "))}`;
