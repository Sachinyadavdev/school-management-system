import type { Prisma } from '../src/generated/prisma/client';

// The optional prefix lets verification use unique synthetic fixtures without
// touching the real demo records. The CLI always uses the DEMO default.
export async function seedDemo(tx: Prisma.TransactionClient, prefix = 'DEMO') {
  for (const type of ['SCHOOL', 'COLLEGE'] as const) {
    const institution = await tx.institution.upsert({
      where: { code: `${prefix}-${type}` },
      update: {},
      create: {
        code: `${prefix}-${type}`,
        name: `Demo ${type === 'SCHOOL' ? 'School' : 'College'}`,
        type,
      },
    });
    await tx.campus.upsert({
      where: { institutionId_code: { institutionId: institution.id, code: 'MAIN' } },
      update: {},
      create: { institutionId: institution.id, code: 'MAIN', name: 'Main Campus' },
    });
  }
}
