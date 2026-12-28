import { ESLint } from 'eslint';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const eslint = new ESLint({
  overrideConfigFile: join(import.meta.dirname, '../eslint.config.ts'),
  passOnNoPatterns: true,
  warnIgnored: false,
});
const results = await eslint.lintFiles(filesOfRepository());
const formatter = await eslint.loadFormatter('stylish');
process.stdout.write(await formatter.format(results));
if (results.some(result => result.errorCount + result.warningCount > 0)) process.exitCode = 1;

function filesOfRepository() {
  const listed = ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', '*.ts'];
  const files = execFileSync('git', listed, { encoding: 'utf8' }).split('\0');
  return files.filter(file => file !== '' && existsSync(file));
}
