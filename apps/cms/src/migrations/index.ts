import * as migration_20261227_160002_initial from './20261227_160002_initial';

export const migrations = [
  {
    up: migration_20261227_160002_initial.up,
    down: migration_20261227_160002_initial.down,
    name: '20261227_160002_initial'
  },
];
