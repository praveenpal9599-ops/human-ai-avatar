import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import type { Response } from 'express';

import { CreateMessageDto } from './dto/create-message.dto';
import { OpenAIService } from '../openai/openai.service';

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly openAIService: OpenAIService,
  ) {}

  // =====================================================
  // CREATE MESSAGE + AI RESPONSE
  // =====================================================

  async create(
    userId: string,
    conversationId: string,
    createMessageDto: CreateMessageDto,
  ) {
    // -----------------------------------------------------
    // 1. Verify conversation ownership
    //    and load assigned avatar
    // -----------------------------------------------------

    const conversation =
      await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
        },

        include: {
          avatar: true,
        },
      });

    if (!conversation) {
      throw new NotFoundException(
        'Conversation not found',
      );
    }

    // -----------------------------------------------------
    // 2. Make sure an avatar is assigned
    // -----------------------------------------------------

    if (!conversation.avatar) {
      throw new BadRequestException(
        'No avatar is assigned to this conversation',
      );
    }

    // -----------------------------------------------------
    // 3. Save USER message
    // -----------------------------------------------------

    const userMessage =
      await this.prisma.message.create({
        data: {
          conversationId,
          sender: 'USER',
          content: createMessageDto.content,
        },
      });

    // -----------------------------------------------------
    // 4. Get conversation history
    // -----------------------------------------------------

    const previousMessages =
      await this.prisma.message.findMany({
        where: {
          conversationId,
        },

        orderBy: {
          createdAt: 'asc',
        },

        select: {
          sender: true,
          content: true,
        },
      });

    // -----------------------------------------------------
    // 5. Convert messages to OpenAI format
    // -----------------------------------------------------

    const aiMessages = previousMessages
      .filter(
        (message) =>
          message.sender === 'USER' ||
          message.sender === 'AI',
      )
      .map((message) => ({
        role:
          message.sender === 'USER'
            ? ('user' as const)
            : ('assistant' as const),

        content: message.content,
      }));

    // -----------------------------------------------------
    // 6. Generate AI response
    // -----------------------------------------------------

    const aiResponse =
      await this.openAIService.generateResponse(
        aiMessages,
        conversation.avatar,
      );

    // -----------------------------------------------------
    // 7. Validate AI response
    // -----------------------------------------------------

    if (!aiResponse.content?.trim()) {
      throw new InternalServerErrorException(
        'AI returned an empty response',
      );
    }

    // -----------------------------------------------------
    // 8. Generate emotion + animation metadata
    // -----------------------------------------------------

    const metadata =
      await this.openAIService.generateEmotionMetadata(
        aiResponse.content,
        conversation.avatar,
      );

    console.log(
      'Emotion:',
      metadata.emotion,
    );

    console.log(
      'Animation:',
      metadata.animation,
    );

    // -----------------------------------------------------
    // 9. Save AI response
    // -----------------------------------------------------

    const aiMessage =
      await this.prisma.message.create({
        data: {
          conversationId,

          sender: 'AI',

          content: aiResponse.content,

          inputTokens:
            aiResponse.inputTokens,

          outputTokens:
            aiResponse.outputTokens,

          emotion:
            metadata.emotion,

          animation:
            metadata.animation,
        },
      });

    // -----------------------------------------------------
    // 10. Return both messages
    // -----------------------------------------------------

    return {
      userMessage,
      aiMessage,
    };
  }

  // =====================================================
  // STREAM AI RESPONSE
  // =====================================================

  async stream(
    userId: string,
    conversationId: string,
    createMessageDto: CreateMessageDto,
    res: Response,
  ) {
    // -----------------------------------------------------
    // 1. Verify conversation ownership
    //    and load assigned avatar
    // -----------------------------------------------------

    const conversation =
      await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
        },

        include: {
          avatar: true,
        },
      });

    if (!conversation) {
      throw new NotFoundException(
        'Conversation not found',
      );
    }

    // -----------------------------------------------------
    // 2. Make sure an avatar is assigned
    // -----------------------------------------------------

    if (!conversation.avatar) {
      throw new BadRequestException(
        'No avatar is assigned to this conversation',
      );
    }

    // -----------------------------------------------------
    // 3. Save USER message
    // -----------------------------------------------------

    const userMessage =
      await this.prisma.message.create({
        data: {
          conversationId,
          sender: 'USER',
          content: createMessageDto.content,
        },
      });

    // -----------------------------------------------------
    // 4. Get conversation history
    // -----------------------------------------------------

    const previousMessages =
      await this.prisma.message.findMany({
        where: {
          conversationId,
        },

        orderBy: {
          createdAt: 'asc',
        },

        select: {
          sender: true,
          content: true,
        },
      });

    // -----------------------------------------------------
    // 5. Convert messages to OpenAI format
    // -----------------------------------------------------

    const aiMessages =
      previousMessages
        .filter(
          (message) =>
            message.sender === 'USER' ||
            message.sender === 'AI',
        )
        .map((message) => ({
          role:
            message.sender === 'USER'
              ? ('user' as const)
              : ('assistant' as const),

          content: message.content,
        }));

    // -----------------------------------------------------
    // 6. Configure SSE response
    // -----------------------------------------------------

    res.status(200);

    res.setHeader(
      'Content-Type',
      'text/event-stream; charset=utf-8',
    );

    res.setHeader(
      'Cache-Control',
      'no-cache, no-transform',
    );

    res.setHeader(
      'Connection',
      'keep-alive',
    );

    res.setHeader(
      'X-Accel-Buffering',
      'no',
    );

    res.flushHeaders();

    // -----------------------------------------------------
    // 7. Send initial event
    // -----------------------------------------------------

    res.write(
      `data: ${JSON.stringify({
        type: 'started',
        messageId: userMessage.id,
      })}\n\n`,
    );

    // -----------------------------------------------------
    // 8. Variables for streaming
    // -----------------------------------------------------

    let fullResponse = '';

    let inputTokens = 0;

    let outputTokens = 0;

    // -----------------------------------------------------
    // 9. Start streaming
    // -----------------------------------------------------

    try {
      console.log(
        '==============================',
      );

      console.log(
        'Starting OpenAI streaming...',
      );

      const stream =
        await this.openAIService.streamResponse(
          aiMessages,
          conversation.avatar,
        );

      console.log(
        'OpenAI stream created successfully',
      );

      // ===================================================
      // 10. Read OpenAI streaming events
      // ===================================================

      for await (const event of stream) {
        console.log(
          'OpenAI event:',
          event.type,
        );

        // -------------------------------------------------
        // Text delta
        // -------------------------------------------------

        if (
          event.type ===
          'response.output_text.delta'
        ) {
          const delta = event.delta;

          if (!delta) {
            continue;
          }

          console.log(
            'AI chunk:',
            delta,
          );

          // Add chunk to complete response
          fullResponse += delta;

          // Send chunk to client immediately
          if (!res.writableEnded) {
            res.write(
              `data: ${JSON.stringify({
                type: 'text',
                content: delta,
              })}\n\n`,
            );
          }
        }

        // -------------------------------------------------
        // Response completed
        // -------------------------------------------------

        if (
          event.type ===
          'response.completed'
        ) {
          console.log(
            'OpenAI response completed',
          );
        }
      }

      // ===================================================
      // 11. Get final response + token usage
      // ===================================================

      const finalResponse =
        await stream.finalResponse();

      const usage =
        finalResponse.usage;

      if (usage) {
        inputTokens =
          usage.input_tokens ?? 0;

        outputTokens =
          usage.output_tokens ?? 0;

        console.log(
          'Input tokens:',
          inputTokens,
        );

        console.log(
          'Output tokens:',
          outputTokens,
        );
      }

      // ===================================================
      // 12. Validate complete AI response
      // ===================================================

      if (!fullResponse.trim()) {
        throw new InternalServerErrorException(
          'AI returned an empty response',
        );
      }

      console.log(
        'Complete AI response:',
        fullResponse,
      );

      // ===================================================
      // 13. Generate emotion + animation metadata
      // ===================================================

      const metadata =
        await this.openAIService.generateEmotionMetadata(
          fullResponse,
          conversation.avatar,
        );

      console.log(
        'Emotion:',
        metadata.emotion,
      );

      console.log(
        'Animation:',
        metadata.animation,
      );

      // -------------------------------------------------
      // Send metadata to client
      // -------------------------------------------------

      if (!res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            type: 'metadata',
            emotion: metadata.emotion,
            animation: metadata.animation,
          })}\n\n`,
        );
      }

      // ===================================================
      // 14. Save AI message
      // ===================================================

      const aiMessage =
        await this.prisma.message.create({
          data: {
            conversationId,

            sender: 'AI',

            content: fullResponse,

            inputTokens,

            outputTokens,

            emotion:
              metadata.emotion,

            animation:
              metadata.animation,
          },
        });

      console.log(
        'AI message saved:',
        aiMessage.id,
      );

      // ===================================================
      // 15. Send saved message ID
      // ===================================================

      if (!res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            type: 'message',
            messageId: aiMessage.id,
          })}\n\n`,
        );
      }

      // ===================================================
      // 16. Send final done event
      // ===================================================

      if (!res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            type: 'done',
          })}\n\n`,
        );
      }

      console.log(
        'Streaming completed successfully',
      );

    } catch (error) {
      console.error(
        '==============================',
      );

      console.error(
        'STREAMING ERROR:',
        error,
      );

      console.error(
        '==============================',
      );

      // -------------------------------------------------
      // Send error to client
      // -------------------------------------------------

      if (!res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            type: 'error',
            message:
              'Unable to generate AI response',
          })}\n\n`,
        );
      }
    } finally {
      // -------------------------------------------------
      // Close SSE connection
      // -------------------------------------------------

      if (!res.writableEnded) {
        res.end();
      }

      console.log(
        'SSE connection closed',
      );
    }
  }

  // =====================================================
  // GET ALL MESSAGES
  // =====================================================

  async findAll(
    userId: string,
    conversationId: string,
  ) {
    // -----------------------------------------------------
    // 1. Verify conversation ownership
    // -----------------------------------------------------

    const conversation =
      await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
        },
      });

    if (!conversation) {
      throw new NotFoundException(
        'Conversation not found',
      );
    }

    // -----------------------------------------------------
    // 2. Get messages
    // -----------------------------------------------------

    return this.prisma.message.findMany({
      where: {
        conversationId,
      },

      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  // =====================================================
  // GET ONE MESSAGE
  // =====================================================

  async findOne(
    userId: string,
    id: string,
  ) {
    const message =
      await this.prisma.message.findFirst({
        where: {
          id,

          conversation: {
            userId,
          },
        },
      });

    if (!message) {
      throw new NotFoundException(
        'Message not found',
      );
    }

    return message;
  }

  // =====================================================
  // DELETE MESSAGE
  // =====================================================

  async remove(
    userId: string,
    id: string,
  ) {
    // -----------------------------------------------------
    // 1. Find message and verify ownership
    // -----------------------------------------------------

    const message =
      await this.prisma.message.findFirst({
        where: {
          id,

          conversation: {
            userId,
          },
        },
      });

    if (!message) {
      throw new NotFoundException(
        'Message not found',
      );
    }

    // -----------------------------------------------------
    // 2. Delete message
    // -----------------------------------------------------

    await this.prisma.message.delete({
      where: {
        id,
      },
    });

    return {
      message: 'Message deleted successfully',
    };
  }
}