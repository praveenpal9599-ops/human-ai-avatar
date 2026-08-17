import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateVoiceDto } from './dto/create-voice.dto';
import { UpdateVoiceDto } from './dto/update-voice.dto';

@Injectable()
export class VoicesService {
  constructor(
    private readonly prisma: PrismaService,
  ) { }

  // =====================================================
  // GET ALL VOICES
  // =====================================================

  async findAll() {
    return this.prisma.voice.findMany({
      orderBy: [
        {
          isDefault: 'desc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });
  }

  async create(createVoiceDto: CreateVoiceDto) {

    if (createVoiceDto.isDefault === true) {
      await this.prisma.voice.updateMany({
        where: {
          isDefault: true,
        },

        data: {
          isDefault: false,
        },
      });
    }
    return this.prisma.voice.create({
      data: {
        name: createVoiceDto.name,
        provider: createVoiceDto.provider,
        providerVoiceId: createVoiceDto.providerVoiceId,
        language: createVoiceDto.language,
        gender: createVoiceDto.gender,
        speed: createVoiceDto.speed ?? 1.0,
        pitch: createVoiceDto.pitch ?? 0.0,
        isDefault: createVoiceDto.isDefault ?? false,
        isActive: createVoiceDto.isActive ?? true,
      },
    });
  }

  // =====================================================
  // GET ACTIVE VOICES
  // =====================================================

  async findActive() {
    return this.prisma.voice.findMany({
      where: {
        isActive: true,
      },

      orderBy: [
        {
          isDefault: 'desc',
        },
        {
          name: 'asc',
        },
      ],
    });
  }

  // =====================================================
  // GET ONE VOICE
  // =====================================================

  async findOne(id: string) {
    const voice =
      await this.prisma.voice.findUnique({
        where: {
          id,
        },

        include: {
          avatars: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

    if (!voice) {
      throw new NotFoundException(
        'Voice not found',
      );
    }

    return voice;
  }

  // =====================================================
  // UPDATE VOICE
  // =====================================================

  async update(
    id: string,
    updateVoiceDto: UpdateVoiceDto,
  ) {
    // Check voice exists
    const voice =
      await this.prisma.voice.findUnique({
        where: {
          id,
        },
      });

    if (!voice) {
      throw new NotFoundException(
        'Voice not found',
      );
    }

    // If making this voice default,
    // remove default from all other voices.

    if (
      updateVoiceDto.isDefault === true
    ) {
      await this.prisma.voice.updateMany({
        where: {
          id: {
            not: id,
          },

          isDefault: true,
        },

        data: {
          isDefault: false,
        },
      });
    }

    return this.prisma.voice.update({
      where: {
        id,
      },

      data: {
        ...(updateVoiceDto.name !== undefined && {
          name: updateVoiceDto.name,
        }),

        ...(updateVoiceDto.provider !== undefined && {
          provider:
            updateVoiceDto.provider,
        }),

        ...(updateVoiceDto.providerVoiceId !== undefined && {
          providerVoiceId:
            updateVoiceDto.providerVoiceId,
        }),

        ...(updateVoiceDto.language !== undefined && {
          language:
            updateVoiceDto.language,
        }),

        ...(updateVoiceDto.gender !== undefined && {
          gender:
            updateVoiceDto.gender,
        }),

        ...(updateVoiceDto.speed !== undefined && {
          speed:
            updateVoiceDto.speed,
        }),

        ...(updateVoiceDto.pitch !== undefined && {
          pitch:
            updateVoiceDto.pitch,
        }),

        ...(updateVoiceDto.isDefault !== undefined && {
          isDefault:
            updateVoiceDto.isDefault,
        }),

        ...(updateVoiceDto.isActive !== undefined && {
          isActive:
            updateVoiceDto.isActive,
        }),
      },
    });
  }

  // =====================================================
  // DELETE VOICE
  // =====================================================

  async remove(id: string) {
    const voice =
      await this.prisma.voice.findUnique({
        where: {
          id,
        },

        include: {
          avatars: {
            select: {
              id: true,
            },
          },
        },
      });

    if (!voice) {
      throw new NotFoundException(
        'Voice not found',
      );
    }

    // Don't delete a voice that is
    // currently assigned to an avatar.

    if (voice.avatars.length > 0) {
      throw new BadRequestException(
        'Cannot delete voice because it is assigned to one or more avatars',
      );
    }

    await this.prisma.voice.delete({
      where: {
        id,
      },
    });

    return {
      message: 'Voice deleted successfully',
    };
  }

}