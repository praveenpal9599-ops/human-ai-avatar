import {
  Body,
  Controller,
  Patch,
  Get,
  UseGuards,
} from '@nestjs/common';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CurrentUser } from '../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateStatusDto } from './dto/update-status.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) { }

  @Get('me')
  async findMe(
    @CurrentUser() user: { id: string },
  ) {
    return this.usersService.findMe(
      user.id,
    );
  }
  @Patch('me')
  async updateProfile(
    @CurrentUser() user: { id: string },
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(
      user.id,
      updateProfileDto,
    );
  }
  @Patch('me/status')
  async updateStatus(
    @CurrentUser() user: { id: string },
    @Body() updateStatusDto: UpdateStatusDto,
  ) {
    return this.usersService.updateStatus(
      user.id,
      updateStatusDto,
    );
  }
  @Patch('change-password')
  async changePassword(
    @CurrentUser() user: { id: string },
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(
      user.id,
      changePasswordDto,
    );
  }
  @Get()
  async findAll() {
    return this.usersService.findAll();
  }
}