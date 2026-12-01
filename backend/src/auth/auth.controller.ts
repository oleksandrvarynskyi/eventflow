import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import { AccessGuard, type AuthenticatedRequest } from './access.guard.js';
import { AuthService } from './auth.service.js';

import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  async login(@Body() body: { username?: string; password?: string }) {
    const user = await this.authService.validateUser(
      body?.username ?? '',
      body?.password ?? '',
    );

    if (!user) {
      throw new UnauthorizedException('Invalid username or password');
    }

    return {
      success: true,
      user,
    };
  }

  @Get('session')
  @UseGuards(AccessGuard)
  async session(@Req() request: AuthenticatedRequest) {
    return {
      authenticated: true,
      user: request.user,
    };
  }
}
