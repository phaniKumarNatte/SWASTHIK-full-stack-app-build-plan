import { parseArgs } from 'node:util';
import { email as emailSchema, password as passwordSchema } from '../common/http/schemas';
import { randomCode, randomToken } from '../common/utils/tokens';
import { createSequelize } from '../database/sequelize';
import { AuthRepository } from '../modules/auth/auth.repository';
import { hashPassword } from '../modules/auth/passwords';

// Usage: npm run admin:create -- --email you@example.com --name "Your Name"
// Set ADMIN_PASSWORD to choose the password; otherwise one is generated and printed once.
async function main() {
  const { values } = parseArgs({
    options: { email: { type: 'string' }, name: { type: 'string' } },
  });
  const email = emailSchema.parse(values.email);
  const sequelize = createSequelize();
  const repository = new AuthRepository(sequelize);
  try {
    const existing = await repository.findByIdentifier({ kind: 'email', value: email });
    if (existing) {
      await repository.grantRole(existing.id, 'super_admin');
      console.log(`${email} is now a super admin. The password is unchanged.`);
      return;
    }
    const chosen = process.env.ADMIN_PASSWORD;
    const password = chosen ? passwordSchema.parse(chosen) : randomToken().slice(0, 20);
    const passwordHash = await hashPassword(password);
    await repository.transaction(async (tx) => {
      const user = await repository.createUser(
        {
          fullName: values.name ?? 'Super Admin',
          email,
          emailVerifiedAt: new Date(),
          passwordHash,
          referralCode: randomCode(8),
        },
        tx,
      );
      await repository.grantRole(user.id, 'super_admin', tx);
    });
    console.log(`Created super admin ${email}`);
    if (!chosen) console.log(`Password (shown once): ${password}`);
  } finally {
    await sequelize.close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
