import {
  Controller,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common';

import { MessagesService } from './messages.service';

import { CurrentUser } from '../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessageController {
  constructor(
    private readonly messagesService: MessagesService,
  ) {}

  @Get(':id')
  async findOne(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.messagesService.findOne(
      user.id,
      id,
    );
  }
}