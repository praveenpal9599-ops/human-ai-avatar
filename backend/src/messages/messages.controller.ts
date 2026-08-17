import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';

import { MessagesService } from './messages.service';
import type { Response } from 'express';
import { CreateMessageDto } from './dto/create-message.dto';
import { CurrentUser } from '../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(
    private readonly messagesService: MessagesService,
  ) { }

  @Post(':conversationId')
  async create(
    @CurrentUser() user: { id: string },

    @Param('conversationId')
    conversationId: string,

    @Body()
    createMessageDto: CreateMessageDto,
  ) {
    return this.messagesService.create(
      user.id,
      conversationId,
      createMessageDto,
    );
  }

  @Get()
  async findAll(
    @CurrentUser() user: { id: string },
    @Param('conversationId') conversationId: string,
  ) {
    return this.messagesService.findAll(
      user.id,
      conversationId,
    );
  }

  @Get(':conversationId/:id')
  async findOne(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.messagesService.findOne(
      user.id,
      id,
    );
  }

  @Get(':conversationId/:id')
  async remove(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.messagesService.remove(
      user.id,
      id,
    );
  }

  @Post('stream/:conversationId')
  async stream(
    @CurrentUser() user: { id: string },

    @Param('conversationId')
    conversationId: string,

    @Body()
    createMessageDto: CreateMessageDto,

    @Res()
    res: Response,
  ) {
    await this.messagesService.stream(
      user.id,
      conversationId,
      createMessageDto,
      res,
    );
  }
}