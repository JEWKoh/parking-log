// Runs outside Jest because ESLint loads its config with dynamic import().
// Reads [{ code, path }] as JSON on stdin and prints one list of error messages per case.
const { ESLint } = require('eslint');
const { join } = require('node:path');

const root = join(__dirname, '..', '..');
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', async () => {
  const eslint = new ESLint({ cwd: root });
  const output = [];
  for (const { code, path } of JSON.parse(input)) {
    const [result] = await eslint.lintText(code, { filePath: join(root, path) });
    const messages = result ? result.messages : [];
    const fatal = messages.find((m) => m.fatal);
    if (fatal) {
      output.push({ parseError: fatal.message, errors: [] });
      continue;
    }
    output.push({
      parseError: null,
      errors: messages
        .filter((m) => m.severity === 2 && !(m.ruleId || '').startsWith('import/'))
        .map((m) => `${m.ruleId || 'unknown'}: ${m.message}`),
    });
  }
  process.stdout.write(JSON.stringify(output));
});
