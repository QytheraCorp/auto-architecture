// Interactive prompts drawn on the UI guide. Each prompt redraws itself in
// place and collapses into a one-line summary when answered. Without a TTY
// the prompts return their defaults (text reads one line from stdin).
import readline from "node:readline";
import chalk from "chalk";
import {
  SYMBOL,
  bar,
  cancelLines,
  createFrame,
  cursor,
  doneLines,
  isInteractive,
  keysLine,
  theme,
} from "./ui.js";

const KEY = {
  UP: ["\u001B[A", "k"],
  DOWN: ["\u001B[B", "j"],
  LEFT: "\u001B[D",
  RIGHT: "\u001B[C",
  ENTER: ["\r", "\n"],
  SPACE: " ",
  TAB: "\t",
  BACKSPACE: ["\u007F", "\b"],
  CTRL_C: "\u0003",
  ESCAPE: "\u001B",
};

export const CANCELLED = Symbol("cancelled");

const activeHeader = (title, description) => [
  `${theme.accent(SYMBOL.active)}  ${chalk.bold(title)}`,
  ...(description
    ? description.split("\n").map((line) => `${bar(theme.accent)}  ${theme.muted(line)}`)
    : []),
];

const plainDone = (title, value) => process.stdout.write(doneLines(title, value).join("\n") + "\n");

// Runs a raw-mode keypress loop until `onKey` calls `finish(result)`.
const keypressLoop = (frame, title, render, onKey) =>
  new Promise((resolve) => {
    const { stdin } = process;

    const finish = (result, summary) => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      cursor.show();
      frame.draw(result === CANCELLED ? cancelLines(title) : doneLines(title, summary));
      resolve(result);
    };

    const onData = (buffer) => {
      const key = buffer.toString();
      if (key === KEY.CTRL_C || key === KEY.ESCAPE) return finish(CANCELLED);
      onKey(key, finish);
    };

    cursor.hide();
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
    render();
  });

const labelWidth = (options) => Math.max(...options.map((option) => option.label.length));

/**
 * Single choice list.
 * @param {string} title
 * @param {{ label: string, value: any, disabled?: boolean, hint?: string }[]} options
 * @param {{ initial?: any, description?: string }} [settings]
 */
export const select = (title, options, { initial, description } = {}) => {
  const enabled = options.flatMap((option, index) => (option.disabled ? [] : [index]));
  if (enabled.length === 0) return Promise.reject(new Error(`No selectable option for "${title}"`));

  let position = Math.max(
    enabled.findIndex((index) => options[index].value === initial),
    0,
  );

  if (!isInteractive()) {
    const option = options[enabled[position]];
    plainDone(title, option.label);
    return Promise.resolve(option.value);
  }

  const frame = createFrame();
  const width = labelWidth(options);
  const render = () =>
    frame.draw([
      ...activeHeader(title, description),
      ...options.map((option, index) => {
        const label = option.label.padEnd(width);
        const hint = option.hint ? `  ${theme.muted(option.hint)}` : "";
        if (option.disabled) {
          return `${bar(theme.accent)}  ${theme.muted(`${SYMBOL.radioOff} ${chalk.strikethrough(option.label)}${" ".repeat(width - option.label.length)}`)}${hint}`;
        }
        return index === enabled[position]
          ? `${bar(theme.accent)}  ${theme.ok(SYMBOL.radioOn)} ${chalk.bold(label)}${hint}`
          : `${bar(theme.accent)}  ${theme.muted(SYMBOL.radioOff)} ${label}${hint}`;
      }),
      keysLine([
        ["↑↓", "move"],
        ["enter", "select"],
        ["esc", "cancel"],
      ]),
    ]);

  return keypressLoop(frame, title, render, (key, finish) => {
    if (KEY.UP.includes(key)) {
      position = (position - 1 + enabled.length) % enabled.length;
      render();
    } else if (KEY.DOWN.includes(key)) {
      position = (position + 1) % enabled.length;
      render();
    } else if (KEY.ENTER.includes(key)) {
      const option = options[enabled[position]];
      finish(option.value, option.label);
    }
  });
};

/**
 * Multiple choice list: space toggles, "a" toggles all, enter confirms.
 * @param {{ initial?: any[], description?: string, emptyText?: string }} [settings]
 *        `emptyText` describes the result of selecting nothing.
 * @returns {Promise<any[] | typeof CANCELLED>}
 */
export const multiselect = (
  title,
  options,
  { initial = [], description, emptyText = "none" } = {},
) => {
  const checked = new Set(initial);
  const selected = () => options.filter((option) => checked.has(option.value));
  const summary = () =>
    selected()
      .map((option) => option.label)
      .join(", ") || emptyText;

  if (!isInteractive()) {
    plainDone(title, summary());
    return Promise.resolve(selected().map((option) => option.value));
  }

  let position = 0;
  const frame = createFrame();
  const width = labelWidth(options);
  const render = () =>
    frame.draw([
      ...activeHeader(title, description),
      ...options.map((option, index) => {
        const isOn = checked.has(option.value);
        const box = isOn ? theme.ok(SYMBOL.checkOn) : theme.muted(SYMBOL.checkOff);
        const label = option.label.padEnd(width);
        const hint = option.hint ? `  ${theme.muted(option.hint)}` : "";
        const text = index === position ? chalk.bold.underline(label) : label;
        const pointer = index === position ? theme.accent("›") : " ";
        return `${bar(theme.accent)} ${pointer} ${box} ${text}${hint}`;
      }),
      `${bar(theme.accent)}`,
      `${bar(theme.accent)}  ${checked.size ? theme.accent(summary()) : theme.muted(`Nothing selected: ${emptyText}`)}`,
      keysLine([
        ["↑↓", "move"],
        ["space", "toggle"],
        ["a", "all"],
        ["enter", "confirm"],
      ]),
    ]);

  return keypressLoop(frame, title, render, (key, finish) => {
    if (KEY.UP.includes(key)) {
      position = (position - 1 + options.length) % options.length;
      render();
    } else if (KEY.DOWN.includes(key)) {
      position = (position + 1) % options.length;
      render();
    } else if (key === KEY.SPACE) {
      const { value } = options[position];
      if (checked.has(value)) checked.delete(value);
      else checked.add(value);
      render();
    } else if (key.toLowerCase() === "a") {
      const all = checked.size === options.length;
      checked.clear();
      if (!all) options.forEach((option) => checked.add(option.value));
      render();
    } else if (KEY.ENTER.includes(key)) {
      finish(
        selected().map((option) => option.value),
        summary(),
      );
    }
  });
};

/** Yes/No question, answered with ←→, y/n or enter. */
export const confirm = (title, { initial = true } = {}) => {
  let value = initial;
  if (!isInteractive()) {
    plainDone(title, value ? "Yes" : "No");
    return Promise.resolve(value);
  }

  const frame = createFrame();
  const option = (label, on) =>
    on
      ? `${theme.ok(SYMBOL.radioOn)} ${chalk.bold(label)}`
      : `${theme.muted(SYMBOL.radioOff)} ${theme.muted(label)}`;
  const render = () =>
    frame.draw([
      ...activeHeader(title),
      `${bar(theme.accent)}  ${option("Yes", value)}  ${option("No", !value)}`,
      keysLine([
        ["←→", "change"],
        ["y/n", ""],
        ["enter", "confirm"],
      ]),
    ]);

  return keypressLoop(frame, title, render, (key, finish) => {
    if ([KEY.LEFT, KEY.RIGHT, KEY.TAB, ...KEY.UP, ...KEY.DOWN].includes(key)) {
      value = !value;
      render();
    } else if (key.toLowerCase() === "y" || key.toLowerCase() === "n") {
      value = key.toLowerCase() === "y";
      finish(value, value ? "Yes" : "No");
    } else if (KEY.ENTER.includes(key)) {
      finish(value, value ? "Yes" : "No");
    }
  });
};

/**
 * Free text question. Empty input accepts the placeholder.
 * @param {{ placeholder?: string, validate?: (value: string) => string | null,
 *           suggest?: (value: string) => string | undefined }} [settings]
 *        After a validation error, `suggest` may provide a new placeholder.
 */
export const text = (title, { placeholder = "", validate = () => null, suggest } = {}) => {
  if (!isInteractive()) return readLine(title, placeholder, validate);

  let value = "";
  let error = null;
  const frame = createFrame();
  const render = () => {
    const input = value
      ? `${value}${chalk.inverse(" ")}`
      : `${chalk.inverse(placeholder[0] ?? " ")}${theme.muted(placeholder.slice(1))}`;
    frame.draw([
      ...activeHeader(title),
      `${bar(error ? theme.warn : theme.accent)}  ${input}`,
      error
        ? `${theme.warn(SYMBOL.end)}  ${theme.warn(error)}`
        : keysLine([
            ["enter", placeholder && !value ? `use "${placeholder}"` : "confirm"],
            ["esc", "cancel"],
          ]),
    ]);
  };

  return keypressLoop(frame, title, render, (key, finish) => {
    if (KEY.ENTER.includes(key)) {
      const answer = value.trim() || placeholder;
      error = validate(answer);
      if (!error) return finish(answer, answer);
      const suggestion = suggest?.(answer);
      if (suggestion) {
        placeholder = suggestion;
        value = "";
      }
      render();
    } else if (KEY.BACKSPACE.includes(key)) {
      value = value.slice(0, -1);
      error = null;
      render();
    } else if (!key.startsWith(KEY.ESCAPE)) {
      // Typed or pasted text: keep printable characters only.
      const printable = [...key].filter((char) => char >= " " && char !== "\u007F").join("");
      if (printable) {
        value += printable;
        error = null;
        render();
      }
    }
  });
};

// Non-interactive text input: one line from stdin (piped answers, CI).
const readLine = (title, placeholder, validate) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, terminal: false });
    let answered = false;
    rl.once("line", (line) => {
      answered = true;
      rl.close();
      const answer = line.trim() || placeholder;
      const error = validate(answer);
      if (error) {
        process.stdout.write(`${theme.error(SYMBOL.error)}  ${title}: ${error}\n`);
        return resolve(CANCELLED);
      }
      plainDone(title, answer);
      resolve(answer);
    });
    rl.once("close", () => {
      if (answered) return;
      // No input at all: accept the placeholder when it is valid.
      const error = validate(placeholder);
      if (!placeholder || error) return resolve(CANCELLED);
      plainDone(title, placeholder);
      resolve(placeholder);
    });
  });
