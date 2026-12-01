import { BadRequestException } from '@nestjs/common';

export function validateAttendee(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Invalid attendee data');
  }

  const data = body as Record<string, unknown>;

  if (
    typeof data.firstName !== 'string' ||
    typeof data.lastName !== 'string' ||
    typeof data.email !== 'string'
  ) {
    throw new BadRequestException(
      'First name, last name and email must be strings',
    );
  }

  const firstName = data.firstName.trim();
  const lastName = data.lastName.trim();
  const email = data.email.trim().toLowerCase();

  if (!firstName || !lastName || !email) {
    throw new BadRequestException(
      'First name, last name and email are required',
    );
  }

  if (firstName.length > 100 || lastName.length > 100) {
    throw new BadRequestException(
      'First name and last name must not exceed 100 characters',
    );
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestException('Invalid email address');
  }

  return {
    firstName,
    lastName,
    email,
  };
}
