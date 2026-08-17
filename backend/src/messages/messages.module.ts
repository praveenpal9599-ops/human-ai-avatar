import { Module } from '@nestjs/common';

import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { MessageController } from './/message.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { OpenAIModule } from '../openai/openai.module';

@Module({
  imports: [
    PrismaModule,
    OpenAIModule,
  ],

  controllers: [
    MessagesController,
    MessageController,
  ],

  providers: [
    MessagesService,
  ],

  exports: [
    MessagesService,
  ],
})
export class MessagesModule {}