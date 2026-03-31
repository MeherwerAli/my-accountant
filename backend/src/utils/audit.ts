import { prisma } from '../prisma';

export const logAudit = async (
  entityType: string,
  entityId: string,
  action: string,
  userId: string | null,
  oldValue?: any,
  newValue?: any
) => {
  try {
    await prisma.auditLog.create({
      data: {
        entityType,
        entityId,
        action,
        oldValue: oldValue ?? null,
        newValue: newValue ?? null,
        userId: userId || undefined,
      },
    });
  } catch (err) {
    // Avoid throwing within audit path
    // eslint-disable-next-line no-console
    console.error('audit log failed', err);
  }
};
