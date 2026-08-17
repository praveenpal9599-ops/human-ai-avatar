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

import { AvatarsService } from './avatars.service';

import { CreateAvatarDto } from './dto/create-avatar.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';
import { AssignVoiceDto } from './dto/assign-voice.dto';

import { CurrentUser } from '../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('avatars')
@UseGuards(JwtAuthGuard)
export class AvatarsController {
  constructor(
    private readonly avatarsService: AvatarsService,
  ) {}

  @Post()
  async create(
    @CurrentUser() user: { id: string },
    @Body() createAvatarDto: CreateAvatarDto,
  ) {
    return this.avatarsService.create(
      user.id,
      createAvatarDto,
    );
  }

  @Get()
  async findAll(
    @CurrentUser() user: { id: string },
  ) {
    return this.avatarsService.findAll(
      user.id,
    );
  }

  // IMPORTANT: This must come BEFORE @Get(':id')
  @Get('public')
  async findPublicAvatars() {
    return this.avatarsService.findPublicAvatars();
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.avatarsService.findOne(
      user.id,
      id,
    );
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() updateAvatarDto: UpdateAvatarDto,
  ) {
    return this.avatarsService.update(
      user.id,
      id,
      updateAvatarDto,
    );
  }

  @Patch(':id/voice')
  async assignVoice(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() assignVoiceDto: AssignVoiceDto,
  ) {
    return this.avatarsService.assignVoice(
      user.id,
      id,
      assignVoiceDto.voiceId,
    );
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.avatarsService.remove(
      user.id,
      id,
    );
  }
}