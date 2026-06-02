// src/users/users.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Role, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Find All Users (Admin only) ───────────────────────────────────────────
  async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          isVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.user.count(),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    };
  }

  // ─── Find By ID ────────────────────────────────────────────────────────────
  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  // ─── Find By Email ─────────────────────────────────────────────────────────
  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  // ─── Find By Username ──────────────────────────────────────────────────────
  async findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { username } });
  }

  // ─── Get Profile ───────────────────────────────────────────────────────────
  async getProfile(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  // ─── Update Profile ────────────────────────────────────────────────────────
  async updateProfile(id: string, dto: UpdateUserDto) {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User not found');

    // Check username uniqueness if being changed
    if (dto.username && dto.username !== user.username) {
      const existing = await this.findByUsername(dto.username);
      if (existing) throw new ConflictException('Username is already taken');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.username && { username: dto.username }),
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    this.logger.log(`Profile updated for user: ${id}`);
    return updated;
  }

  // ─── Update Role (Admin only) ──────────────────────────────────────────────
  async updateRole(targetId: string, role: Role, adminId: string) {
    if (targetId === adminId) {
      throw new ForbiddenException('You cannot change your own role');
    }

    const user = await this.findById(targetId);
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: targetId },
      data: { role },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
      },
    });

    this.logger.log(`Role updated: user ${targetId} → ${role} by admin ${adminId}`);
    return updated;
  }

  // ─── Toggle Active (Admin only) ────────────────────────────────────────────
  async toggleActive(targetId: string, adminId: string) {
    if (targetId === adminId) {
      throw new ForbiddenException('You cannot deactivate your own account');
    }

    const user = await this.findById(targetId);
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: targetId },
      data: {
        isActive: !user.isActive,
        refreshToken: !user.isActive ? user.refreshToken : null,
      },
      select: {
        id: true,
        email: true,
        isActive: true,
      },
    });

    this.logger.log(
      `User ${targetId} ${updated.isActive ? 'activated' : 'deactivated'} by admin ${adminId}`,
    );
    return updated;
  }

  // ─── Delete User (Admin only) ──────────────────────────────────────────────
  async deleteUser(targetId: string, adminId: string) {
    if (targetId === adminId) {
      throw new ForbiddenException('You cannot delete your own account');
    }

    const user = await this.findById(targetId);
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.user.delete({ where: { id: targetId } });
    this.logger.log(`User deleted: ${targetId} by admin ${adminId}`);

    return { message: 'User deleted successfully' };
  }
}
