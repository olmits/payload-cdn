import * as migration_20261227_160002_initial from './20261227_160002_initial';
import * as migration_20261227_192455_audit_log from './20261227_192455_audit_log';

export const migrations = [
  {
    up: migration_20261227_160002_initial.up,
    down: migration_20261227_160002_initial.down,
    name: '20261227_160002_initial',
  },
  {
    up: migration_20261227_192455_audit_log.up,
    down: migration_20261227_192455_audit_log.down,
    name: '20261227_192455_audit_log'
  },
];
