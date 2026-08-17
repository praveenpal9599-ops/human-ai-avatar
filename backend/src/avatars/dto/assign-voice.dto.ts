import { IsNotEmpty, IsUUID } from 'class-validator';

export class AssignVoiceDto {
  @IsUUID()
  @IsNotEmpty()
  voiceId!: string;
}