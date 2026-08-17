import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AvatarsModule } from './avatars/avatars.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { VoicesModule } from './voices/voices.module';
import { SessionsModule } from './sessions/sessions.module';
import { UsersModule } from './users/users.module';
import { ConversationsModule } from './conversations/conversations.module';
import { MessagesModule } from './messages/messages.module';
import { OpenAIModule } from './openai/openai.module';
import { TtsModule } from './tts/tts.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,
    AuthModule,
    AvatarsModule,
    VoicesModule,
    SessionsModule,
    UsersModule,
    ConversationsModule,
    MessagesModule,
    OpenAIModule,
    TtsModule,
  ],

  controllers: [AppController],

  providers: [AppService],
})
export class AppModule {}