import {
  Controller,
  Delete,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common';

import { SessionsService } from './sessions.service';

import { CurrentUser } from '../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('sessions')
@UseGuards(JwtAuthGuard)
export class SessionsController {
  constructor(
    private readonly sessionsService: SessionsService,
  ) {}

  // =========================================================
  // GET MY SESSIONS
  // =========================================================

  @Get()
  async findAll(
    @CurrentUser() user: { id: string },
  ) {
    return this.sessionsService.findAll(
      user.id,
    );
  }

  // =========================================================
  // GET SINGLE SESSION
  // =========================================================

  @Get(':id')
  async findOne(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.sessionsService.findOne(
      user.id,
      id,
    );
  }

  // =========================================================
  // END SESSION
  // =========================================================

  @Delete(':id')
  async remove(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.sessionsService.remove(
      user.id,
      id,
    );
  }
}