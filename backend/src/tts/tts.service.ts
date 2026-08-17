import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import OpenAI from 'openai';
import { promises as fs } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TtsService {
  private readonly openai: OpenAI;

  constructor(
    private readonly prisma: PrismaService,
  ) {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  // =====================================================
  // SAVE AUDIO FILE
  // =====================================================

  private async saveAudioFile(
    audioBuffer: Buffer,
  ): Promise<string> {
    const audioDirectory =
      join(
        process.cwd(),
        'uploads',
        'audio',
      );

    // Create directory if it doesn't exist
    await fs.mkdir(
      audioDirectory,
      {
        recursive: true,
      },
    );

    // Generate unique filename
    const fileName =
      `${randomUUID()}.mp3`;

    const filePath =
      join(
        audioDirectory,
        fileName,
      );

    // Save MP3
    await fs.writeFile(
      filePath,
      audioBuffer,
    );

    // URL stored in database
    return `/api/uploads/audio/${fileName}`;
  }

  // =====================================================
  // GENERATE SPEECH
  // =====================================================

  async generateSpeech(
    userId: string,
    conversationId: string,
    text: string,
  ) {
    // -----------------------------------------------------
    // 1. Validate text
    // -----------------------------------------------------

    const cleanText = text.trim();

    if (!cleanText) {
      throw new BadRequestException(
        'Text is required',
      );
    }

    if (cleanText.length > 4096) {
      throw new BadRequestException(
        'Text cannot exceed 4096 characters',
      );
    }

    // -----------------------------------------------------
    // 2. Find conversation
    // -----------------------------------------------------

    const conversation =
      await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
        },

        include: {
          avatar: {
            include: {
              voice: true,
            },
          },
        },
      });

    if (!conversation) {
      throw new NotFoundException(
        'Conversation not found',
      );
    }

    // -----------------------------------------------------
    // 3. Check avatar
    // -----------------------------------------------------

    if (!conversation.avatar) {
      throw new BadRequestException(
        'No avatar is assigned to this conversation',
      );
    }

    // -----------------------------------------------------
    // 4. Check voice
    // -----------------------------------------------------

    if (!conversation.avatar.voice) {
      throw new BadRequestException(
        'No voice is assigned to this avatar',
      );
    }

    const voice =
      conversation.avatar.voice;

    // -----------------------------------------------------
    // 5. Check voice status
    // -----------------------------------------------------

    if (!voice.isActive) {
      throw new BadRequestException(
        'Assigned voice is inactive',
      );
    }

    // -----------------------------------------------------
    // 6. Check provider
    // -----------------------------------------------------

    if (voice.provider !== 'OPENAI') {
      throw new BadRequestException(
        `TTS provider ${voice.provider} is not implemented yet`,
      );
    }

    // -----------------------------------------------------
    // 7. Check provider voice ID
    // -----------------------------------------------------

    if (!voice.providerVoiceId) {
      throw new BadRequestException(
        'Voice providerVoiceId is missing',
      );
    }

    // -----------------------------------------------------
    // 8. Generate speech
    // -----------------------------------------------------

    try {
      console.log(
        '==============================',
      );

      console.log(
        'Starting TTS generation...',
      );

      console.log(
        'Voice:',
        voice.providerVoiceId,
      );

      console.log(
        'Text length:',
        cleanText.length,
      );

      const speech =
        await this.openai.audio.speech.create({
          model: 'gpt-4o-mini-tts',

          voice:
            voice.providerVoiceId as any,

          input: cleanText,

          response_format: 'mp3',

          speed: Math.min(
            Math.max(voice.speed, 0.25),
            4.0,
          ),
        });

      // ---------------------------------------------------
      // 9. Convert response to Buffer
      // ---------------------------------------------------

      const arrayBuffer =
        await speech.arrayBuffer();

      const audioBuffer =
        Buffer.from(arrayBuffer);

      console.log(
        'Audio generated successfully',
      );

      console.log(
        'Audio size:',
        audioBuffer.length,
        'bytes',
      );

      console.log(
        '==============================',
      );


      // ---------------------------------------------------
      // Save generated MP3
      // ---------------------------------------------------

      const audioUrl =
        await this.saveAudioFile(
          audioBuffer,
        );

      console.log(
        'Audio URL:',
        audioUrl,
      );


      // ---------------------------------------------------
      // 10. Return audio
      // ---------------------------------------------------

      return {
        audioBuffer,

        audioUrl,

        contentType:
          'audio/mpeg',

        fileExtension:
          'mp3',

        voiceId:
          voice.id,

        voiceName:
          voice.name,
      };

    } catch (error) {
      console.error(
        '==============================',
      );

      console.error(
        'TTS ERROR:',
        error,
      );

      console.error(
        '==============================',
      );

      throw new InternalServerErrorException(
        'Failed to generate speech',
      );
    }
  }
}