import {
  Body,
  Controller,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';

import type { Response } from 'express';

import { TtsService } from './tts.service';

import { CreateSpeechDto } from './dto/create-speech.dto';

import { CurrentUser } from '../common/decorators';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('tts')
@UseGuards(JwtAuthGuard)
export class TtsController {
  constructor(
    private readonly ttsService: TtsService,
  ) { }

  // =====================================================
  // POST /api/tts/speech
  // =====================================================

  @Post('speech')
  async generateSpeech(
    @CurrentUser()
    user: { id: string },

    @Body()
    createSpeechDto: CreateSpeechDto,

    @Res()
    res: Response,
  ) {
    const result =
      await this.ttsService.generateSpeech(
        user.id,

        createSpeechDto.conversationId,

        createSpeechDto.text,
      );

    return res.status(201).json({
      audioUrl: result.audioUrl,

      voiceId: result.voiceId,

      voiceName: result.voiceName,
    });
  }
}