import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';

export type Diagnostic = { line: number; message: string };

export function diagnosticsOf(file: string): Diagnostic[] {
  const path = resolve(file);
  const found = configPathOf(file, dirname(path));
  const { options, errors } = configOf(dirname(found));
  if (errors.length > 0) {
    const said = errors.map(messageOf).join('; ');
    throw new Error(`the tsconfig.json of the package of ${file} has errors: ${said}`);
  }
  const host = ts.createCompilerHost(options);
  const readFile = host.readFile.bind(host);
  host.readFile = name =>
    resolve(name) === path ? readFile(name)?.replace(EXPECT_ERROR_LINE, '') : readFile(name);
  const program = ts.createProgram([path], options, host);
  return ts.getPreEmitDiagnostics(program, program.getSourceFile(path)).map(diagnostic => ({
    line: lineOf(diagnostic),
    message: messageOf(diagnostic),
  }));
}

function configPathOf(file: string, directory: string): string {
  const config = join(directory, 'tsconfig.json');
  if (ts.sys.fileExists(config)) return config;
  const parent = dirname(directory);
  if (ts.sys.fileExists(join(directory, 'package.json')) || parent === directory) {
    const from = dirname(resolve(file));
    throw new Error(
      `no tsconfig.json stands in the package of ${file}, from ${from} up to ${directory}`,
    );
  }
  return configPathOf(file, parent);
}

const EXPECT_ERROR_LINE = /^[ \t]*\/\/ @ts-expect-error.*$/gm;

function configOf(root: string) {
  const path = join(root, 'tsconfig.json');
  const read = ts.readConfigFile(path, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config ?? {}, ts.sys, root, undefined, path);
  return read.error === undefined ? parsed : { ...parsed, errors: [read.error, ...parsed.errors] };
}

const messageOf = (diagnostic: ts.Diagnostic) =>
  ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');

const lineOf = ({ file, start = 0 }: ts.Diagnostic) =>
  file === undefined ? 0 : file.getLineAndCharacterOfPosition(start).line + 1;
