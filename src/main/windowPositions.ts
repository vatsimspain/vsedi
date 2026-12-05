import fs from 'fs';
import path from 'path';

/** Saved values by file (relative to the sectors folder), then by setting. */
export type WindowPositions = Record<string, Record<string, string>>;

type Rule = {
  file: (name: string) => boolean;
  line: RegExp;
  /** Text between the setting name and its value. Defaults to ':'. */
  separator?: string;
  /** Whether the file groups settings in blocks closed by END. Defaults to true. */
  blocks?: boolean;
  /**
   * Some settings are only written once used, so add the ones missing:
   * 'block' inserts them before the END of their block, 'end' appends them
   * at the end of the file.
   */
  addMissing?: 'block' | 'end';
};

const LIST_FILES = new Set(['lists.txt', 'general.txt']);

// Each regex captures the setting name (1) and its value (2).
const RULES: Rule[] = [
  {
    file: (name) => LIST_FILES.has(name),
    line: /^(m_(?:Visible|X|Y)):(.*)$/,
  },
  {
    file: (name) => name === 'plugins.txt',
    addMissing: 'block',
    line: /^(.+(?:Position[XY]|Visibility|\/m_X|\/m_Y|\/m_Visible)):([^:]*)$/,
  },
  {
    file: (name) => name === 'screen.txt',
    line: /^(m_\w+List[XY]|ScenarioEditor[XY]|m_Screen(?:Number|Position|Maximized)):(.*)$/,
  },
  {
    file: (name) => name.endsWith('.asr'),
    line: /^(WINDOWAREA):(.*)$/,
  },
  {
    // VCCS mini control: "TeamSpeakVccs<TAB>TsVccsMiniControlX<TAB>1607"
    file: (name) => name.endsWith('.prf'),
    line: /^(TeamSpeakVccs\tTsVccsMiniControl[XY])\t(.*)$/,
    separator: '\t',
    blocks: false,
    addMissing: 'end',
  },
];

function ruleFor(fileName: string): Rule | undefined {
  const lower = fileName.toLowerCase();
  return RULES.find((rule) => rule.file(lower));
}

function findFiles(dir: string, results: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) findFiles(full, results);
    else if (ruleFor(entry.name)) results.push(full);
  }
  return results;
}

/**
 * Walks the lines of a settings file and calls `visit` for each one that
 * holds a window position. Lists share setting names (m_X, m_Y...), so those
 * are keyed by the block they belong to ("SIL", "SEL"...).
 */
function forEachPositionLine(
  lines: string[],
  rule: Rule,
  visit: (index: number, key: string, name: string, value: string) => void,
): void {
  let block = '';
  lines.forEach((line, index) => {
    if (rule.blocks === false) {
      const match = line.match(rule.line);
      if (match) visit(index, match[1], match[1], match[2]);
      return;
    }
    if (line === 'END') {
      block = '';
      return;
    }
    if (line && !line.includes(':')) {
      block = line;
      return;
    }
    const match = line.match(rule.line);
    if (!match) return;
    const [, name, value] = match;
    visit(index, block ? `${block}/${name}` : name, name, value);
  });
}

export function captureWindowPositions(folder: string): WindowPositions {
  const positions: WindowPositions = {};
  for (const filePath of findFiles(folder)) {
    const rule = ruleFor(path.basename(filePath))!;
    const lines = fs.readFileSync(filePath, 'latin1').split(/\r?\n/);
    const values: Record<string, string> = {};
    forEachPositionLine(lines, rule, (_index, key, _name, value) => {
      values[key] = value;
    });
    if (Object.keys(values).length > 0) {
      positions[path.relative(folder, filePath)] = values;
    }
  }
  return positions;
}

/**
 * Writes the saved values back over the freshly installed files. Only
 * settings that still exist in the new files are touched; returns how many
 * lines were changed.
 */
export async function restoreWindowPositions(
  folder: string,
  positions: WindowPositions,
  write: (filePath: string, content: string) => Promise<void>,
): Promise<number> {
  let changedTotal = 0;
  for (const [relPath, saved] of Object.entries(positions)) {
    const filePath = path.join(folder, relPath);
    const rule = ruleFor(path.basename(filePath));
    if (!rule || !fs.existsSync(filePath)) continue;

    const content = fs.readFileSync(filePath, 'latin1');
    const lineEnding = content.includes('\r\n') ? '\r\n' : '\n';
    const lines = content.split(/\r?\n/);
    const separator = rule.separator ?? ':';
    let changed = 0;
    const present = new Set<string>();
    forEachPositionLine(lines, rule, (index, key, name, value) => {
      present.add(key);
      const previous = saved[key];
      if (previous === undefined || previous === value) return;
      lines[index] = `${name}${separator}${previous}`;
      changed += 1;
    });

    const missing = Object.entries(saved).filter(([key]) => !present.has(key));
    if (rule.addMissing === 'end' && missing.length > 0) {
      // Insert before any trailing empty lines so the file keeps its ending.
      let insertAt = lines.length;
      while (insertAt > 0 && lines[insertAt - 1] === '') insertAt -= 1;
      lines.splice(
        insertAt,
        0,
        ...missing.map(([key, value]) => `${key}${separator}${value}`),
      );
      changed += missing.length;
    }

    if (rule.addMissing === 'block') {
      missing.forEach(([key, value]) => {
        const slash = key.indexOf('/');
        const block = slash > 0 ? key.slice(0, slash) : '';
        const header = block ? lines.indexOf(block) : -1;
        const end = header >= 0 ? lines.indexOf('END', header) : -1;
        if (end < 0) return;
        lines.splice(end, 0, `${key.slice(slash + 1)}${separator}${value}`);
        changed += 1;
      });
    }

    if (changed > 0) {
      await write(filePath, lines.join(lineEnding));
      changedTotal += changed;
    }
  }
  return changedTotal;
}
