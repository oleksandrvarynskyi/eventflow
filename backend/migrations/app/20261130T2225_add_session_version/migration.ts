#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/907bc1a7e278c5429b8fa7dafe46b455b3ce276a8240d8589d1636e9900805db/contract';
import startContract from '../../snapshots/907bc1a7e278c5429b8fa7dafe46b455b3ce276a8240d8589d1636e9900805db/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/9a93fedce100f551f0cd26d37b86cb7470548027ca055bcb5b38579e6e5db3c0/contract';
import endContract from '../../snapshots/9a93fedce100f551f0cd26d37b86cb7470548027ca055bcb5b38579e6e5db3c0/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'user',
        column: col('sessionVersion', 'int4', {
          notNull: true,
          default: lit(1),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
