import { 
    Injectable, 
    ConflictException, 
    NotFoundException 
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';

@Injectable()
export class StudentsService {
    constructor(private readonly prisma: PrismaService) {}

    async create(dto: CreateStudentDto, teacherId: string) {
        try {
            return await this.prisma.student.create({
                data: {
                    name: dto.name,
                    code: dto.code,
                    className: dto.className,
                    phone: dto.phone,
                    teacherId,
                }
            })
        } catch (error) {
            if (this.isDuplicateCode(error)) {
                throw new ConflictException(
                    `Student code "${dto.code}" already exist`,
                );
            }
            throw error;
        }
    }

    async findAll(teacherId: string) {
        return this.prisma.student.findMany({
            where: { teacherId },
            orderBy: { name: 'asc' },
        });
    }

    async findOne(id: string, teacherId: string) {
        const student = await this.prisma.student.findFirst({
            where: { id, teacherId },
        });

        if (!student) {
            throw new NotFoundException('Student not found');
        }

        return student;
    }

    async update(id: string, dto: UpdateStudentDto, teacherId: string) {
        let updated = 0;

        try {
            const result = await this.prisma.student.updateMany({
                where: { id,  teacherId },
                data: {
                    name: dto.name,
                    code: dto.code,
                    className: dto.className,
                    phone: dto.phone,
                },
            });
            updated = result.count;
        } catch (error) {
            if (this.isDuplicateCode(error)) {
                throw new ConflictException(
                    `Student code already exist`,
                );
            }
            throw error;
        }

        if (updated === 0) {
            throw new NotFoundException('Student not found');
        }

        return this.findOne(id, teacherId);
    }

    async remove(id: string, teacherId: string) {
        const result = await this.prisma.student.deleteMany({
            where: { id, teacherId },
        });

        if(result.count === 0) {
            throw new NotFoundException('Student not found');
        }

        return { deleted: true, id };
    }
    
    private isDuplicateCode(error: unknown): boolean {
        return (
            error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
        );
    }
}