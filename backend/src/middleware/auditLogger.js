import prisma from '../config/prisma.js';

/**
 * Creates an entry in the AuditLog table.
 */
export async function createAuditLog({
  actorId,
  actorType,
  action,
  resource,
  beforeState,
  afterState,
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: actorId || 'system',
        actorType: actorType || 'system',
        action,
        resource,
        beforeState: beforeState ? JSON.parse(JSON.stringify(beforeState)) : null,
        afterState: afterState ? JSON.parse(JSON.stringify(afterState)) : null,
      },
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
}
