import type { Db } from '../db';

export type CommandContext = {
  db: Db;
  json: boolean;
  quiet: boolean;
};
