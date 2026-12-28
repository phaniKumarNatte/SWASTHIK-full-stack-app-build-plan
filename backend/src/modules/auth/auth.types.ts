import type { Transaction } from 'sequelize';

export type ClientType = 'mobile' | 'web';

export type Identifier = { kind: 'email' | 'phone'; value: string };

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  sessionExpiresAt: Date;
  remember: boolean;
}

export type Tx = Transaction;
