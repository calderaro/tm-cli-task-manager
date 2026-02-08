export type OutputOptions = {
  json: boolean;
  quiet: boolean;
};

export function printJson(data: unknown): void {
  process.stdout.write(JSON.stringify(data));
  process.stdout.write('\n');
}

export function printText(text: string, opts: OutputOptions): void {
  if (opts.quiet) return;
  process.stdout.write(text.endsWith('\n') ? text : text + '\n');
}
