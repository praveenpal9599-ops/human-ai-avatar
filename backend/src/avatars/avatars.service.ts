import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateAvatarDto } from './dto/create-avatar.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';

@Injectable()
export class AvatarsService {
  constructor(
    private readonly prisma: PrismaService,
  ) { }

  // =========================================================
  // CREATE AVATAR
  // =========================================================

  async create(
    userId: string,
    createAvatarDto: CreateAvatarDto,
  ) {
    const avatar = await this.prisma.avatar.create({
      data: {
        name: createAvatarDto.name,
        description: createAvatarDto.description,
        modelUrl: createAvatarDto.modelUrl,
        thumbnailUrl: createAvatarDto.thumbnailUrl,
        gender: createAvatarDto.gender,
        language: createAvatarDto.language,
        isDefault: createAvatarDto.isDefault ?? false,
        isPublic: createAvatarDto.isPublic ?? false,
        voiceId: createAvatarDto.voiceId,
        userId,
      },
    });

    return avatar;
  }

  // =========================================================
  // GET ALL AVATARS OF CURRENT USER
  // =========================================================

  async findAll(userId: string) {
    return this.prisma.avatar.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // =========================================================
  // GET SINGLE AVATAR
  // Only the owner can access it
  // =========================================================

  async findOne(
    userId: string,
    id: string,
  ) {
    const avatar = await this.prisma.avatar.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!avatar) {
      throw new NotFoundException(
        'Avatar not found',
      );
    }

    return avatar;
  }

  // =========================================================
  // UPDATE AVATAR
  // Includes ownership + default avatar handling
  // =========================================================

  async update(
    userId: string,
    id: string,
    updateAvatarDto: UpdateAvatarDto,
  ) {
    // 1. Verify ownership
    await this.findOne(userId, id);

    // 2. If this avatar is becoming the default avatar

    if (updateAvatarDto.voiceId) {
      const voice =
        await this.prisma.voice.findUnique({
          where: {
            id: updateAvatarDto.voiceId,
          },
        });

      if (!voice) {
        throw new NotFoundException(
          'Voice not found',
        );
      }

      if (!voice.isActive) {
        throw new BadRequestException(
          'Voice is inactive',
        );
      }
    }

    if (updateAvatarDto.isDefault === true) {
      return this.prisma.$transaction(async (tx) => {
        // Remove default status from all other
        // avatars belonging to this user
        await tx.avatar.updateMany({
          where: {
            userId,
            id: {
              not: id,
            },
            isDefault: true,
          },
          data: {
            isDefault: false,
          },
        });

        // Make this avatar the default
        return tx.avatar.update({
          where: {
            id,
          },
          data: {
            ...updateAvatarDto,
            isDefault: true,
          },
        });
      });
    }


    // 3. Normal update
    // Ownership was already verified above.
    return this.prisma.avatar.update({
      where: {
        id,
      },
      data: {
        ...updateAvatarDto,
      },
    });


  }

  // =========================================================
  // DELETE AVATAR
  // Only the owner can delete it
  // =========================================================

  async remove(
    userId: string,
    id: string,
  ) {
    // Verify ownership first
    await this.findOne(userId, id);



    // Delete only after ownership has been confirmed
    await this.prisma.avatar.delete({
      where: {
        id,
      },
    });

    return {
      message: 'Avatar deleted successfully',
    };
  }

  // =========================================================
  // ASSIGN VOICE TO AVATAR
  // Only the owner can assign a voice
  // =========================================================

  async assignVoice(
    userId: string,
    avatarId: string,
    voiceId: string,
  ) {
    // 1. Verify avatar ownership
    await this.findOne(
      userId,
      avatarId,
    );

    // 2. Check that the voice exists
    const voice = await this.prisma.voice.findUnique({
      where: {
        id: voiceId,
      },
    });

    if (!voice) {
      throw new NotFoundException(
        'Voice not found',
      );
    }

    // 3. Make sure the voice is active
    if (!voice.isActive) {
      throw new BadRequestException(
        'This voice is not active',
      );
    }

    // 4. Assign voice to avatar
    const avatar = await this.prisma.avatar.update({
      where: {
        id: avatarId,
      },
      data: {
        voiceId: voice.id,
      },
      include: {
        voice: true,
      },
    });

    return avatar;
  }

  // =========================================================
  // GET PUBLIC AVATARS
  // =========================================================

  async findPublicAvatars() {
    return this.prisma.avatar.findMany({
      where: {
        isPublic: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}