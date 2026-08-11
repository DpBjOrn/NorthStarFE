'use strict';

const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const redwoodSource = path.join(
  projectRoot,
  'node_modules/@oracle/oraclejet/dist/css/redwood/oj-redwood.css'
);
const redwoodStylesheets = [
  'staged-themes/redwood/web/redwood.css',
  'web/styles/redwood/20.1.3/web/redwood.css'
].map((file) => path.join(projectRoot, file));

const unsupportedSelector = /::-moz-focus-inner|::-ms-clear|::-ms-reveal|:-ms-input-placeholder|::-ms-expand/;

function matchingBrace(source, openIndex) {
  let depth = 1;
  let quote = null;
  let inComment = false;

  for (let index = openIndex + 1; index < source.length; index += 1) {
    const character = source[index];
    const nextCharacter = source[index + 1];
    if (inComment) {
      if (character === '*' && nextCharacter === '/') {
        inComment = false;
        index += 1;
      }
    } else if (quote) {
      if (character === '\\') index += 1;
      else if (character === quote) quote = null;
    } else if (character === '/' && nextCharacter === '*') {
      inComment = true;
      index += 1;
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '{') {
      depth += 1;
    } else if (character === '}' && --depth === 0) {
      return index;
    }
  }

  return -1;
}

function removeUnsupportedRules(source) {
  let result = '';
  let cursor = 0;

  while (cursor < source.length) {
    const openIndex = source.indexOf('{', cursor);
    if (openIndex === -1) return result + source.slice(cursor);

    const closeIndex = matchingBrace(source, openIndex);
    if (closeIndex === -1) return result + source.slice(cursor);

    const selector = source.slice(cursor, openIndex);
    const body = source.slice(openIndex + 1, closeIndex);
    if (!unsupportedSelector.test(selector)) {
      result += `${selector}{${removeUnsupportedRules(body)}}`;
    }
    cursor = closeIndex + 1;
  }

  return result;
}

function sanitizeStylesheet(stylesheet) {
  return removeUnsupportedRules(stylesheet)
    .replace(/box-sizing:\s*border-content\b/g, 'box-sizing: content-box')
    .replace(/padding-left:\s*-10px\b/g, 'padding-left: 10px')
    .replace(/\s*speak:\s*none;\r?\n/g, '\n')
    .replace(/\s*-moz-osx-font-smoothing:\s*grayscale;\r?\n/g, '\n')
    .replace(/-webkit-text-size-adjust/g, 'text-size-adjust')
    .replace(/-webkit-fill-available/g, 'stretch');
}

function sanitizeStylesheets() {
  if (!fs.existsSync(redwoodSource)) return;
  const source = fs.readFileSync(redwoodSource, 'utf8');
  const sanitized = sanitizeStylesheet(source);
  for (const stylesheetPath of redwoodStylesheets) {
    const original = fs.existsSync(stylesheetPath) ? fs.readFileSync(stylesheetPath, 'utf8') : '';
    if (sanitized !== original) fs.writeFileSync(stylesheetPath, sanitized);
  }
}

function removeEmptySourceMapReferences(directory) {
  if (!fs.existsSync(directory)) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      removeEmptySourceMapReferences(entryPath);
    } else if (entry.name.endsWith('.map')) {
      try {
        const sourceMap = JSON.parse(fs.readFileSync(entryPath, 'utf8'));
        if (!Array.isArray(sourceMap.sources) || sourceMap.sources.length !== 0) continue;
        const scriptPath = entryPath.slice(0, -4);
        if (!fs.existsSync(scriptPath)) continue;
        const script = fs.readFileSync(scriptPath, 'utf8');
        const reference = `//# sourceMappingURL=${entry.name}`;
        const sanitized = script
          .split(/\r?\n/)
          .filter((line) => line.trim() !== reference)
          .join('\n');
        if (sanitized !== script) fs.writeFileSync(scriptPath, sanitized);
      } catch (_) {
        // Ignore non-JSON files and leave valid vendor source maps untouched.
      }
    }
  }
}

sanitizeStylesheets();
removeEmptySourceMapReferences(path.join(projectRoot, 'web', 'libs', 'oraclejet-preact', 'amd'));
