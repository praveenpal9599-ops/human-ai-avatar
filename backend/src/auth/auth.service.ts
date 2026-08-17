import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import {
  comparePassword,
  hashPassword,
} from '../common/utils';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // ============================================================
  // REGISTER
  // ============================================================

  async register(registerDto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: registerDto.email,
      },
    });

    if (existingUser) {
      throw new ConflictException(
        'An account with this email already exists',
      );
    }

    const passwordHash = await hashPassword(registerDto.password);

    const user = await this.prisma.user.create({
      data: {
        email: registerDto.email,
        passwordHash,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
      },
    });

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      status: user.status,
    };
  }

  // ============================================================
  // LOGIN
  // ============================================================

  async login(loginDto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        email: loginDto.email,
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const passwordMatches = await comparePassword(
      loginDto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException(
        'User account is not active',
      );
    }

    // Generate access + refresh tokens
    const tokens = await this.generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Hash refresh token before storing it
    const refreshTokenHash = await bcrypt.hash(
      tokens.refreshToken,
      12,
    );

    // Create login session
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash,
        expiresAt,
      },
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,

      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status,
      },
    };
  }

  // ============================================================
  // LOGOUT
  // ============================================================

 async logout(refreshToken: string) {
  let payload: {
    sub: string;
  };

  try {
    payload = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.configService.getOrThrow<string>(
        'JWT_REFRESH_SECRET',
      ),
    });
  } catch {
    throw new UnauthorizedException(
      'Invalid refresh token',
    );
  }

  const sessions = await this.prisma.session.findMany({
    where: {
      userId: payload.sub,
    },
  });

  for (const session of sessions) {
    const isMatch = await bcrypt.compare(
      refreshToken,
      session.refreshTokenHash,
    );

    if (isMatch) {
      await this.prisma.session.delete({
        where: {
          id: session.id,
        },
      });

      return {
        message: 'Logged out successfully',
      };
    }
  }

  throw new UnauthorizedException(
    'Session not found',
  );
}

  // ============================================================
  // GENERATE TOKENS
  // ============================================================

  private async generateTokens(user: {
    id: string;
    email: string;
    role: string;
  }) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    // Access token
    const accessToken =
      await this.jwtService.signAsync(payload);

    // Refresh token
    const refreshToken =
      await this.jwtService.signAsync(payload, {
        secret:
          this.configService.getOrThrow<string>(
            'JWT_REFRESH_SECRET',
          ),
        expiresIn: '7d',
      });

    return {
      accessToken,
      refreshToken,
      user
    };
  }

  // ============================================================
  // REFRESH TOKEN
  // ============================================================

  async refresh(refreshToken: string) {
    let payload: {
      sub: string;
      email: string;
      role: string;
    };

    // Verify refresh token
    try {
      payload =
        await this.jwtService.verifyAsync(refreshToken, {
          secret:
            this.configService.getOrThrow<string>(
              'JWT_REFRESH_SECRET',
            ),
        });
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired refresh token',
      );
    }

    // Find active sessions for this user
    const sessions =
      await this.prisma.session.findMany({
        where: {
          userId: payload.sub,
          expiresAt: {
            gt: new Date(),
          },
        },
      });

    let matchedSession: (typeof sessions)[number] | null =
      null;

    // Compare supplied refresh token with stored hash
    for (const session of sessions) {
      const isMatch = await bcrypt.compare(
        refreshToken,
        session.refreshTokenHash,
      );

      if (isMatch) {
        matchedSession = session;
        break;
      }
    }

    if (!matchedSession) {
      throw new UnauthorizedException(
        'Invalid refresh token',
      );
    }

    // Get current user
    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException(
        'User is not active',
      );
    }

    // Generate new tokens
    const tokens = await this.generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Hash new refresh token
    const newRefreshTokenHash =
      await bcrypt.hash(tokens.refreshToken, 12);

    // New expiration date
    const newExpiresAt = new Date();
    newExpiresAt.setDate(
      newExpiresAt.getDate() + 7,
    );

    // Rotate refresh token
    await this.prisma.session.update({
      where: {
        id: matchedSession.id,
      },
      data: {
        refreshTokenHash: newRefreshTokenHash,
        expiresAt: newExpiresAt,
        lastActivity: new Date(),
      },
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }
}