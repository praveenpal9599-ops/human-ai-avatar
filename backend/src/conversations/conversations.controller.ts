import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { CurrentUser } from '../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ConversationsController {
  constructor(
    private readonly conversationsService: ConversationsService,
  ) { }

  @Post()
  async create(
    @CurrentUser() user: { id: string },
    @Body() createConversationDto: CreateConversationDto,
  ) {
    return this.conversationsService.create(
      user.id,
      createConversationDto,
    );
  }

  @Get()
  async findAll(
    @CurrentUser() user: { id: string },
  ) {
    return this.conversationsService.findAll(
      user.id,
    );
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.conversationsService.findOne(
      user.id,
      id,
    );
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() updateConversationDto: UpdateConversationDto,
  ) {
    return this.conversationsService.update(
      user.id,
      id,
      updateConversationDto,
    );
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.conversationsService.remove(
      user.id,
      id,
    );
  }
  
  @Patch(':id/archive')
  async archive(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.conversationsService.archive(
      user.id,
      id,
    );
  }
}