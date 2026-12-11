import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }

  if (!username || username.length > 50) {
    throw new Error('ADMIN_USERNAME must contain 1–50 characters');
  }

  if (
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new Error(
      'ADMIN_PASSWORD must contain at least 12 characters and no more than 72 bytes',
    );
  }

  const pool = new Pool({ connectionString: databaseUrl });

  try {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      await client.query(
        'LOCK TABLE public.organization, public."user" IN SHARE ROW EXCLUSIVE MODE',
      );

      const existingAdmin = await client.query(`
        SELECT id FROM public."user"
        WHERE role = 'ADMIN'
        LIMIT 1
      `);

      if (existingAdmin.rowCount > 0) {
        await client.query('COMMIT');
        console.log('Admin already exists. No changes made.');
        return;
      }

      const organizations = await client.query(`
        SELECT id FROM public.organization
        ORDER BY id
        LIMIT 2
      `);

      if (organizations.rowCount > 1) {
        throw new Error('Multiple organizations found. Seed aborted.');
      }

      let organizationId = organizations.rows[0]?.id;

      if (!organizationId) {
        const organization = await client.query(`
          INSERT INTO public.organization
            (name, "createdAt", "updatedAt")
          VALUES ('EventFlow', NOW(), NOW())
          RETURNING id
        `);

        organizationId = organization.rows[0].id;
      }

      const passwordHash = await bcrypt.hash(password, 12);

      await client.query(
        `
        INSERT INTO public."user" (
          username,
          "passwordHash",
          name,
          role,
          "isActive",
          "sessionVersion",
          "organizationId",
          "createdAt",
          "updatedAt"
        )
        VALUES ($1, $2, $3, 'ADMIN', TRUE, 1, $4, NOW(), NOW())
      `,
        [username, passwordHash, 'Administrator', organizationId],
      );

      await client.query('COMMIT');

      console.log('EventFlow administrator created successfully.');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}
seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
