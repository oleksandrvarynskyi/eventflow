import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hash } from 'bcryptjs';
import { db } from '../prisma/db.js';

import { pool } from '../attendees/create-attendee.js';

type NewUserRole = 'ORGANIZER' | 'RECEPTION';

export type CreateUserDto = {
  username: string;
  password: string;
  name?: string;
  email?: string;
  role: NewUserRole;
  eventIds?: number[];
};

export type UpdateUserDto = {
  username?: string;
  name?: string | null;
  email?: string | null;
  role?: 'ORGANIZER' | 'RECEPTION';
  isActive?: boolean;
  eventIds?: number[];
};

@Injectable()
export class UsersService {
  private handleUniqueConstraintError(error: unknown): never {
    const dbError = error as {
      sqlState?: string;
      constraint?: string;
    };

    if (dbError?.sqlState === '23505') {
      if (dbError.constraint === 'user_username_key') {
        throw new ConflictException('Username already exists');
      }

      if (dbError.constraint === 'user_email_key') {
        throw new ConflictException('Email already exists');
      }
    }

    throw error;
  }
  async findAll() {
    const users = await db.orm.public.User.all();
    const assignments = await db.orm.public.UserEvent.all();

    return users.map((user) => ({
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      organizationId: user.organizationId,
      createdAt: user.createdAt,
      eventIds: assignments
        .filter((item) => item.userId === user.id)
        .map((item) => item.eventId),
    }));
  }
  async create(adminId: number, body: CreateUserDto) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Invalid request body');
    }

    const users = await db.orm.public.User.all();

    const admin = users.find((user) => user.id === adminId);

    if (!admin || !admin.isActive || admin.role !== 'ADMIN') {
      throw new BadRequestException('Invalid administrator');
    }

    const username =
      typeof body?.username === 'string' ? body.username.trim() : '';

    const password = body?.password;

    if (username.length < 3 || username.length > 50) {
      throw new BadRequestException('Username must contain 3-50 characters');
    }

    if (
      typeof password !== 'string' ||
      password.length < 12 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      throw new BadRequestException(
        'Password must contain at least 12 characters and not exceed 72 bytes',
      );
    }

    if (body.role !== 'ORGANIZER' && body.role !== 'RECEPTION') {
      throw new BadRequestException('Invalid user role');
    }

    const duplicate = users.some(
      (user) => user.username.toLowerCase() === username.toLowerCase(),
    );

    if (duplicate) {
      throw new ConflictException('Username already exists');
    }

    const eventIds = body.eventIds === undefined ? [] : body.eventIds;

    if (
      !Array.isArray(eventIds) ||
      eventIds.some((id) => !Number.isSafeInteger(id) || id <= 0) ||
      new Set(eventIds).size !== eventIds.length
    ) {
      throw new BadRequestException('Invalid event IDs');
    }

    if (body.role === 'RECEPTION' && eventIds.length !== 1) {
      throw new BadRequestException(
        'Reception user must be assigned to exactly one event',
      );
    }

    const events = await db.orm.public.Event.all();

    for (const eventId of eventIds) {
      const event = events.find((item) => item.id === eventId);

      if (!event) {
        throw new NotFoundException(`Event ${eventId} not found`);
      }

      if (event.organizationId !== admin.organizationId) {
        throw new BadRequestException(
          'Cannot assign events from another organization',
        );
      }
    }

    if (body.name != null && typeof body.name !== 'string') {
      throw new BadRequestException('Invalid name');
    }

    if (body.email != null && typeof body.email !== 'string') {
      throw new BadRequestException('Invalid email');
    }

    const name = body.name?.trim() || null;
    const email = body.email?.trim() || null;

    if (name && name.length > 150) {
      throw new BadRequestException('Name must not exceed 150 characters');
    }

    if (
      email &&
      (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      throw new BadRequestException('Invalid email format');
    }

    if (
      email &&
      users.some((item) => item.email?.toLowerCase() === email.toLowerCase())
    ) {
      throw new ConflictException('Email already exists');
    }

    const passwordHash = await hash(password, 12);

    try {
      const user = await db.transaction(async (tx) => {
        const createdUser = await tx.orm.public.User.create({
          username,
          passwordHash,
          name,
          email,
          role: body.role,
          isActive: true,
          organizationId: admin.organizationId,
        });

        for (const eventId of eventIds) {
          await tx.orm.public.UserEvent.create({
            userId: createdUser.id,
            eventId,
          });
        }

        return createdUser;
      });

      return {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        organizationId: user.organizationId,
      };
    } catch (error) {
      this.handleUniqueConstraintError(error);
    }
  }

  async update(adminId: number, userId: number, body: UpdateUserDto) {
    const users = await db.orm.public.User.all();

    const admin = users.find((user) => user.id === adminId);
    const user = users.find((item) => item.id === userId);

    if (!admin || !admin.isActive || admin.role !== 'ADMIN') {
      throw new BadRequestException('Invalid administrator');
    }

    if (!user || user.organizationId !== admin.organizationId) {
      throw new NotFoundException('User not found');
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Invalid request body');
    }

    // Пока запрещаем редактирование ADMIN через этот endpoint.
    if (user.role === 'ADMIN') {
      throw new BadRequestException(
        'Administrator accounts cannot be edited here',
      );
    }

    const updates: {
      username?: string;
      name?: string | null;
      email?: string | null;
      role?: 'ORGANIZER' | 'RECEPTION';
      isActive?: boolean;
    } = {};

    if (body.username !== undefined) {
      if (typeof body.username !== 'string') {
        throw new BadRequestException('Invalid username');
      }

      const username = body.username.trim();

      if (username.length < 3 || username.length > 50) {
        throw new BadRequestException('Username must contain 3-50 characters');
      }

      const duplicate = users.some(
        (item) =>
          item.id !== userId &&
          item.username.toLowerCase() === username.toLowerCase(),
      );

      if (duplicate) {
        throw new ConflictException('Username already exists');
      }

      updates.username = username;
    }

    if (body.name !== undefined) {
      if (body.name !== null && typeof body.name !== 'string') {
        throw new BadRequestException('Invalid name');
      }

      updates.name = body.name?.trim() || null;
      if (updates.name && updates.name.length > 150) {
        throw new BadRequestException('Name must not exceed 150 characters');
      }
    }

    if (body.email !== undefined) {
      if (body.email !== null && typeof body.email !== 'string') {
        throw new BadRequestException('Invalid email');
      }

      const email = body.email?.trim() || null;

      if (
        email &&
        (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      ) {
        throw new BadRequestException('Invalid email format');
      }

      updates.email = email;

      if (
        email &&
        users.some(
          (item) =>
            item.id !== userId &&
            item.email?.toLowerCase() === email.toLowerCase(),
        )
      ) {
        throw new ConflictException('Email already exists');
      }
    }

    if (body.role !== undefined) {
      if (body.role !== 'ORGANIZER' && body.role !== 'RECEPTION') {
        throw new BadRequestException('Invalid role');
      }

      updates.role = body.role;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') {
        throw new BadRequestException('Invalid active status');
      }

      updates.isActive = body.isActive;
    }

    const assignments = await db.orm.public.UserEvent.all();

    const currentEventIds = assignments
      .filter((item) => item.userId === userId)
      .map((item) => item.eventId);

    const eventIds =
      body.eventIds === undefined ? currentEventIds : body.eventIds;

    if (
      !Array.isArray(eventIds) ||
      eventIds.some((id) => !Number.isSafeInteger(id) || id <= 0) ||
      new Set(eventIds).size !== eventIds.length
    ) {
      throw new BadRequestException('Invalid event IDs');
    }

    const finalRole = updates.role ?? user.role;

    if (finalRole === 'RECEPTION' && eventIds.length !== 1) {
      throw new BadRequestException(
        'Reception user must be assigned to exactly one event',
      );
    }

    if (body.eventIds !== undefined) {
      const events = await db.orm.public.Event.all();

      for (const eventId of eventIds) {
        const event = events.find((item) => item.id === eventId);

        if (!event || event.organizationId !== admin.organizationId) {
          throw new BadRequestException(`Event ${eventId} is not available`);
        }
      }
    }

    if (Object.keys(updates).length === 0 && body.eventIds === undefined) {
      throw new BadRequestException('No fields to update');
    }

    const shouldRevokeSessions =
      (updates.role !== undefined && updates.role !== user.role) ||
      (updates.isActive !== undefined && updates.isActive !== user.isActive);

    try {
      const updatedUser = await db.transaction(async (tx) => {
        if (Object.keys(updates).length > 0) {
          const result = await tx.orm.public.User.where({
            id: userId,
            sessionVersion: user.sessionVersion,
          }).update({
            ...updates,
            ...(shouldRevokeSessions
              ? { sessionVersion: user.sessionVersion + 1 }
              : {}),
          });

          if (!result) {
            throw new ConflictException(
              'User was modified by another request. Please try again',
            );
          }
        }

        if (body.eventIds !== undefined) {
          const currentAssignments = await tx.orm.public.UserEvent.all();

          const current = currentAssignments.filter(
            (item) => item.userId === userId,
          );

          const currentIds = new Set(current.map((item) => item.eventId));

          const requestedIds = new Set(eventIds);

          // Remove assignments that are no longer needed.
          for (const assignment of current) {
            if (!requestedIds.has(assignment.eventId)) {
              await tx.orm.public.UserEvent.where({
                id: assignment.id,
              }).delete();
            }
          }

          // Add new assignments.
          for (const eventId of eventIds) {
            if (!currentIds.has(eventId)) {
              await tx.orm.public.UserEvent.create({
                userId,
                eventId,
              });
            }
          }
        }

        const usersAfterUpdate = await tx.orm.public.User.all();

        const result = usersAfterUpdate.find((item) => item.id === userId);

        if (!result) {
          throw new NotFoundException('User not found after update');
        }

        return result;
      });

      if (!updatedUser) {
        throw new NotFoundException('User not found after update');
      }

      return {
        id: updatedUser.id,
        username: updatedUser.username,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        isActive: updatedUser.isActive,
        organizationId: updatedUser.organizationId,
      };
    } catch (error) {
      this.handleUniqueConstraintError(error);
    }
  }

  async updateEvents(adminId: number, userId: number, eventIds: number[]) {
    const users = await db.orm.public.User.all();

    const admin = users.find((item) => item.id === adminId);
    const user = users.find((item) => item.id === userId);

    if (!admin || !admin.isActive || admin.role !== 'ADMIN') {
      throw new BadRequestException('Invalid administrator');
    }

    if (!user || user.organizationId !== admin.organizationId) {
      throw new NotFoundException('User not found');
    }

    if (user.role === 'ADMIN') {
      throw new BadRequestException(
        'Cannot modify administrator event assignments',
      );
    }

    if (
      !Array.isArray(eventIds) ||
      eventIds.some((id) => !Number.isSafeInteger(id) || id <= 0) ||
      new Set(eventIds).size !== eventIds.length
    ) {
      throw new BadRequestException('Invalid event IDs');
    }

    if (user.role === 'RECEPTION' && eventIds.length !== 1) {
      throw new BadRequestException(
        'Reception user must be assigned to exactly one event',
      );
    }

    const events = await db.orm.public.Event.all();

    for (const eventId of eventIds) {
      const event = events.find((item) => item.id === eventId);

      if (!event || event.organizationId !== admin.organizationId) {
        throw new BadRequestException(`Event ${eventId} is not available`);
      }
    }

    await db.transaction(async (tx) => {
      const assignments = await tx.orm.public.UserEvent.all();

      const current = assignments.filter((item) => item.userId === userId);

      const currentIds = new Set(current.map((item) => item.eventId));
      const requestedIds = new Set(eventIds);

      // Remove old assignments.
      for (const assignment of current) {
        if (!requestedIds.has(assignment.eventId)) {
          await tx.orm.public.UserEvent.where({
            id: assignment.id,
          }).delete();
        }
      }

      // Add new assignments.
      for (const eventId of eventIds) {
        if (!currentIds.has(eventId)) {
          await tx.orm.public.UserEvent.create({
            userId,
            eventId,
          });
        }
      }
    });

    return {
      userId,
      eventIds,
    };
  }

  async delete(adminId: number, userId: number) {
    return db.transaction(async (tx) => {
      const users = await tx.orm.public.User.all();

      const admin = users.find((item) => item.id === adminId);
      const user = users.find((item) => item.id === userId);

      if (!admin || !admin.isActive || admin.role !== 'ADMIN') {
        throw new BadRequestException('Invalid administrator');
      }

      if (!user || user.organizationId !== admin.organizationId) {
        throw new NotFoundException('User not found');
      }

      if (user.role === 'ADMIN') {
        throw new BadRequestException(
          'Administrator accounts cannot be deleted',
        );
      }

      const assignments = await tx.orm.public.UserEvent.all();

      for (const assignment of assignments) {
        if (assignment.userId === userId) {
          await tx.orm.public.UserEvent.where({
            id: assignment.id,
          }).delete();
        }
      }

      await tx.orm.public.User.where({
        id: userId,
      }).delete();

      return {
        success: true,
        message: 'User deleted successfully',
      };
    });
  }

  async resetPassword(adminId: number, userId: number, newPassword: string) {
    const users = await db.orm.public.User.all();

    const admin = users.find((item) => item.id === adminId);
    const user = users.find((item) => item.id === userId);

    if (!admin || !admin.isActive || admin.role !== 'ADMIN') {
      throw new BadRequestException('Invalid administrator');
    }

    if (!user || user.organizationId !== admin.organizationId) {
      throw new NotFoundException('User not found');
    }

    if (user.role === 'ADMIN') {
      throw new BadRequestException('Cannot reset administrator password');
    }
    if (
      typeof newPassword !== 'string' ||
      newPassword.length < 12 ||
      Buffer.byteLength(newPassword, 'utf8') > 72
    ) {
      throw new BadRequestException(
        'Password must contain at least 12 characters and not exceed 72 bytes',
      );
    }

    const passwordHash = await hash(newPassword, 12);

    await pool.query(
      `
  UPDATE public."user"
  SET
    "passwordHash" = $1,
    "sessionVersion" = "sessionVersion" + 1,
    "updatedAt" = NOW()
  WHERE id = $2
  `,
      [passwordHash, userId],
    );

    return {
      success: true,
      message: 'Password updated successfully',
    };
  }
}
