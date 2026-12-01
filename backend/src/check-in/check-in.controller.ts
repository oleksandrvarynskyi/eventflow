import {
  BadRequestException,
  Body,
  Controller,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { db } from '../prisma/db.js';

import { AccessGuard, EventAccessGuard } from '../auth/access.guard.js';

@Controller('events/:eventId/check-in')
export class CheckInController {
  @Post()
  @UseGuards(AccessGuard, EventAccessGuard)
  async checkIn(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Body() body: { registrationToken: string },
  ) {
    if (
      typeof body?.registrationToken !== 'string' ||
      !body.registrationToken.trim()
    ) {
      throw new BadRequestException('Invalid registrationToken');
    }
    const attendees = await db.orm.public.Attendee.all();

    const attendee = attendees.find(
      (item) =>
        item.registrationToken === body.registrationToken &&
        item.eventId === eventId,
    );

    if (!attendee) {
      return {
        status: 'INVALID_TICKET',
        message: 'Ticket not found for this event',
      };
    }

    if (attendee.checkedInAt) {
      return {
        status: 'ALREADY_CHECKED_IN',
        message: 'This ticket has already been used',
        checkedInAt: attendee.checkedInAt,
      };
    }

    const checkedInAt = new Date().toISOString();

    const updatedAttendee = await db.orm.public.Attendee.where({
      id: attendee.id,
      eventId,
      checkedInAt: null,
    }).update({ checkedInAt });

    if (!updatedAttendee) {
      return {
        status: 'ALREADY_CHECKED_IN',
        message: 'This ticket has already been used',
      };
    }

    return {
      status: 'ACCESS_GRANTED',
      message: 'Check-in successful',
      attendeeId: attendee.id,
      attendeeName: `${attendee.firstName} ${attendee.lastName}`,
      checkedInAt: updatedAttendee.checkedInAt,
    };
  }

  @Post('manual')
  @UseGuards(AccessGuard, EventAccessGuard)
  async manualCheckIn(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Body() body: { attendeeId: number },
  ) {
    if (!Number.isInteger(body?.attendeeId) || body.attendeeId <= 0) {
      throw new BadRequestException('Invalid attendeeId');
    }

    const attendees = await db.orm.public.Attendee.all();

    const attendee = attendees.find(
      (item) => item.id === body.attendeeId && item.eventId === eventId,
    );

    if (!attendee) {
      throw new NotFoundException('Attendee not found for this event');
    }

    if (attendee.checkedInAt) {
      return {
        status: 'ALREADY_CHECKED_IN',
        message: 'This attendee has already checked in',
        checkedInAt: attendee.checkedInAt,
      };
    }

    const checkedInAt = new Date().toISOString();

    const updatedAttendee = await db.orm.public.Attendee.where({
      id: attendee.id,
      eventId,
      checkedInAt: null,
    }).update({ checkedInAt });

    if (!updatedAttendee) {
      return {
        status: 'ALREADY_CHECKED_IN',
        message: 'This attendee has already checked in',
      };
    }

    return {
      status: 'ACCESS_GRANTED',
      message: 'Manual check-in successful',
      attendeeId: attendee.id,
      attendeeName: `${attendee.firstName} ${attendee.lastName}`,
      checkedInAt: updatedAttendee.checkedInAt,
    };
  }
}
