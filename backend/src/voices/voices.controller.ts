import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { UpdateVoiceDto } from './dto/update-voice.dto';
import { VoicesService } from './voices.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateVoiceDto } from './dto/create-voice.dto';

@Controller('voices')
@UseGuards(JwtAuthGuard)
export class VoicesController {
    constructor(
        private readonly voicesService: VoicesService,
    ) { }

    @Post()
    async create(
        @Body() createVoiceDto: CreateVoiceDto,
    ) {
        return this.voicesService.create(createVoiceDto);
    }

    @Get()
    async findAll() {
        return this.voicesService.findAll();
    }

    @Get('active')
    async findActive() {
        return this.voicesService.findActive();
    }

    @Get(':id')
    async findOne(
        @Param('id') id: string,
    ) {
        return this.voicesService.findOne(id);
    }

    @Patch(':id')
    async update(
        @Param('id')
        id: string,

        @Body()
        updateVoiceDto: UpdateVoiceDto,
    ) {
        return this.voicesService.update(
            id,
            updateVoiceDto,
        );
    }

    @Delete(':id')
    async remove(
        @Param('id')
        id: string,
    ) {
        return this.voicesService.remove(id);
    }
}