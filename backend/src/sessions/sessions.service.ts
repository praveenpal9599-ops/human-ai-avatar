import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
  ) { }

  // =========================================================
  // GET ALL SESSIONS FOR CURRENT USER
  // =========================================================

  async findAll(userId: string) {
    return this.prisma.session.findMany({
      where: {
        userId,
      },
      select: {
        id: true,
        device: true,
        browser: true,
        operatingSystem: true,
        ipAddress: true,
        expiresAt: true,
        lastActivity: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // =========================================================
  // GET SINGLE SESSION
  // Only the owner can access it
  // =========================================================

  async findOne(
    userId: string,
    id: string,
  ) {
    const session = await this.prisma.session.findFirst({
      where: {
        id,
        userId,
      },

      select: {
        id: true,
        device: true,
        browser: true,
        operatingSystem: true,
        ipAddress: true,
        expiresAt: true,
        lastActivity: true,
        createdAt: true,
      },
    });

    if (!session) {
      throw new NotFoundException(
        'Session not found',
      );
    }

    return session;
  }

  // =========================================================
  // END SESSION
  // =========================================================

  async remove(
    userId: string,
    id: string,
  ) {
    // Verify ownership
    await this.findOne(userId, id);

    await this.prisma.session.delete({
      where: {
        id,
      },
    });

    return {
      message: 'Session ended successfully',
    };
  }
}