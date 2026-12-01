import {
  ConflictException,
  Controller,
  NotFoundException,
  Param,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';

import { Logger } from '@nestjs/common';
import { EmailService } from '../email/email.service.js';

import { randomUUID } from 'node:crypto';
import { db } from '../prisma/db.js';

import { createAttendeeWithNumber } from '../attendees/create-attendee.js';

import { validateAttendee } from '../attendees/validate-attendee.js';

import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('events/:publicSlug/register')
export class PublicRegistrationController {
  private readonly logger = new Logger(PublicRegistrationController.name);

  constructor(private readonly emailService: EmailService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post()
  async register(
    @Param('publicSlug') publicSlug: string,
    @Body()
    body: {
      firstName: string;
      lastName: string;
      email: string;
    },
  ) {
    const { firstName, lastName, email } = validateAttendee(body);

    // Check that the event exists
    const events = await db.orm.public.Event.all();

    const event = events.find((item) => item.publicSlug === publicSlug);

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const eventId = event.id;

    // Prevent duplicate registrations
    const attendees = await db.orm.public.Attendee.all();

    const alreadyRegistered = attendees.some(
      (attendee) =>
        attendee.eventId === eventId && attendee.email.toLowerCase() === email,
    );

    if (alreadyRegistered) {
      throw new ConflictException(
        'This email is already registered for this event',
      );
    }

    // Generate a unique ticket token
    const registrationToken = randomUUID();

    // Save registration
    const attendee = await createAttendeeWithNumber({
      firstName,
      lastName,
      email,
      eventId,
      registrationToken,
    });

    // Send confirmation email without cancelling registration on failure
    try {
      await this.emailService.sendRegistrationConfirmation({
        to: email,
        firstName,
        eventName: event.name,
        eventLocation: event.location,
        eventStartsAt: event.startsAt,
        registrationToken,
      });
    } catch (error) {
      this.logger.error(
        'Registration saved, but confirmation email could not be sent',
        error instanceof Error ? error.stack : String(error),
      );
    }

    return {
      success: true,
      message: 'Registration successful',
      attendee: {
        id: attendee.id,
        registrationToken: attendee.registrationToken,
      },
    };
  }
}
