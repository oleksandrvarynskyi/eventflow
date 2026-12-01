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

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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
