import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';

@Injectable()
export class ConversationsService {
    constructor(
        private readonly prisma: PrismaService,
    ) { }

    async create(
        userId: string,
        createConversationDto: CreateConversationDto,
    ) {
        let avatarId: string | null =
            createConversationDto.avatarId ?? null;

        // If an avatar was provided, verify that the
        // logged-in user is allowed to use it.
        if (avatarId) {
            const avatar = await this.prisma.avatar.findFirst({
                where: {
                    id: avatarId,

                    OR: [
                        {
                            userId,
                        },
                        {
                            isPublic: true,
                        },
                    ],
                },
            });

            if (!avatar) {
                throw new NotFoundException(
                    'Avatar not found or you do not have access to this avatar',
                );
            }

            // Make sure the avatar is not accidentally unusable.
            if (!avatar.modelUrl) {
                throw new BadRequestException(
                    'Selected avatar does not have a model URL',
                );
            }
        }

        const conversation =
            await this.prisma.conversation.create({
                data: {
                    userId,

                    avatarId,

                    title:
                        createConversationDto.title ??
                        null,

                    language:
                        createConversationDto.language ??
                        'en',
                },

                include: {
                    avatar: true,
                },
            });

        return conversation;
    }

    async findAll(userId: string) {
        return this.prisma.conversation.findMany({
            where: {
                userId,
            },

            include: {
                avatar: true,
            },

            orderBy: {
                createdAt: 'desc',
            },
        });
    }

    async findOne(
        userId: string,
        id: string,
    ) {
        const conversation =
            await this.prisma.conversation.findFirst({
                where: {
                    id,
                    userId,
                },

                include: {
                    avatar: true,
                    messages: {
                        orderBy: {
                            createdAt: 'asc',
                        },
                    },
                },
            });

        if (!conversation) {
            throw new NotFoundException(
                'Conversation not found',
            );
        }

        return conversation;
    }

    async update(
        userId: string,
        id: string,
        updateConversationDto: UpdateConversationDto,
    ) {
        // 1. Make sure the conversation belongs
        //    to the logged-in user
        const conversation =
            await this.prisma.conversation.findFirst({
                where: {
                    id,
                    userId,
                },
            });

        if (!conversation) {
            throw new NotFoundException(
                'Conversation not found',
            );
        }

        // 2. If avatarId is being changed,
        //    make sure the user can access that avatar
        if (updateConversationDto.avatarId) {
            const avatar =
                await this.prisma.avatar.findFirst({
                    where: {
                        id: updateConversationDto.avatarId,

                        OR: [
                            {
                                userId,
                            },
                            {
                                isPublic: true,
                            },
                        ],
                    },
                });

            if (!avatar) {
                throw new NotFoundException(
                    'Avatar not found or you do not have access to this avatar',
                );
            }
        }

        // 3. Update the conversation
        return this.prisma.conversation.update({
            where: {
                id,
            },

            data: {
                title: updateConversationDto.title,
                language: updateConversationDto.language,
                avatarId: updateConversationDto.avatarId,
            },

            include: {
                avatar: true,
            },
        });
    }

    async remove(
        userId: string,
        id: string,
    ) {
        // 1. Check ownership
        const conversation =
            await this.prisma.conversation.findFirst({
                where: {
                    id,
                    userId,
                },
            });

        if (!conversation) {
            throw new NotFoundException(
                'Conversation not found',
            );
        }

        // 2. Delete the conversation
        await this.prisma.conversation.delete({
            where: {
                id,
            },
        });

        return {
            message: 'Conversation deleted successfully',
        };
    }

    async archive(
        userId: string,
        id: string,
    ) {
        // 1. Check ownership
        const conversation =
            await this.prisma.conversation.findFirst({
                where: {
                    id,
                    userId,
                },
            });

        if (!conversation) {
            throw new NotFoundException(
                'Conversation not found',
            );
        }

        // 2. Archive the conversation
        return this.prisma.conversation.update({
            where: {
                id,
            },
            data: {
                status: 'ARCHIVED',
                endedAt: new Date(),
            },
        });
    }
}