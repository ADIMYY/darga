import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from '../common/prisma-error';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAssessmentDto } from './dto/create-assessment.dto';
import { RecordGradesDto } from './dto/record-grades.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class AssessmentsService {
    constructor(private readonly prisma: PrismaService) {}

    async create(dto: CreateAssessmentDto, teacherId: string) {
        this.assertDateNotInTheFuture(dto.date);

        const subjectId = await this.subjectOf(teacherId);
        
        try {
            return await this.prisma.assessment.create({
                data: {
                    title: dto.title.trim(),
                    date: new Date(dto.date),
                    maxScore: dto.maxScore,
                    teacherId,
                    subjectId,
                },
            });
        } catch (error) {
            // @@unique([teacherId, title, date]) — a second assessment with the
            // same title on the same day is the teacher's mistake, not a crash.
            if (isUniqueViolation(error)) {
                throw new ConflictException(
                    'You already have an assessment with this title on this date',
                );
            }
            throw error;
        }
    }

    async findAll(teacherId: string, page: PaginationQueryDto) {
        const [data, total] = await Promise.all([
            this.prisma.assessment.findMany({
                where: { teacherId },
                orderBy: { date: 'desc' },
                include: { _count: { select: { grades: true } } },
                skip: page.skip,
                take: page.limit,
            }),
            this.prisma.assessment.count({ where: { teacherId } }),
        ]);

        return { data, total, page: page.page, limit: page.limit };
    }

    async findOne(id: string, teacherId: string) {
        const assessment = await this.prisma.assessment.findFirst({
            where: { id, teacherId },
        });

        if (!assessment) {
            throw new NotFoundException('Assessment not found');
        }

        return assessment;
    }

    async remove(id: string, teacherId: string) {
        // deleteMany with teacherId in the filter: an assessment of another
        // teacher looks exactly like a missing one (0 rows).
        const result = await this.prisma.assessment.deleteMany({
            where: { id, teacherId },
        });

        if (result.count === 0) {
            throw new NotFoundException('Assessment not found');
        }

        return { deleted: true, id };
    }

    async recordGrades(id: string, dto: RecordGradesDto, teacherId: string) {
        const assessment = await this.findOne(id, teacherId);

        const studentIds = dto.grades.map((row) => row.studentId);
        if (new Set(studentIds).size !== studentIds.length) {
            throw new BadRequestException('The same student appears twice');
        }
        
        // teacherId is part of the filter: a student id that belongs to another
        // teacher must look exactly like a student id that does not exist.
        const his = await this.prisma.student.findMany({
            where: { id: { in: studentIds }, teacherId },
            select: { id: true },
        });

        if (his.length !== studentIds.length) {
            throw new NotFoundException('Student not found');
        }

        for (const row of dto.grades) {
            if (row.score > assessment.maxScore) {
                throw new BadRequestException(
                    'A score is higher than the assessment max',
                );
            }
        }

        await this.prisma.$transaction(
            dto.grades.map((row) =>
                this.prisma.grade.upsert({
                    where: {
                        studentId_assessmentId: {
                            studentId: row.studentId,
                            assessmentId: id,
                        },
                    },
                    create: {
                        studentId: row.studentId,
                        assessmentId: id,
                        teacherId,
                        score: row.score,
                    },
                    update: { score: row.score },
                }),
            ),
        );

        return this.gradesOf(id, teacherId);
    }

    async gradesOf(id: string, teacherId: string) {
        // Same rule as findOne: a foreign id and a missing id must look identical.
        await this.findOne(id, teacherId);

        return await this.prisma.grade.findMany({
            where: { assessmentId: id, teacherId },
            orderBy: { student: { name: 'asc' } },
            include: {
                student: { select: { id: true, name: true, code: true } },
            },
        });
    }

    async historyOf(
        studentId: string, 
        teacherId: string,
        page: PaginationQueryDto,
    ) {
        const student = await this.prisma.student.findFirst({
            where: { id: studentId, teacherId },
            select: { id: true },
        });

        if (!student) {
            throw new NotFoundException('Student not found');
        }

        const where = { studentId, teacherId };

        const [data, total] = await Promise.all([
            this.prisma.grade.findMany({
                where,
                orderBy: { assessment: { date: 'desc' } },
                include: {
                    assessment: {
                        select: {
                            id: true,
                            title: true,
                            date: true,
                            maxScore: true,
                        },
                    },
                },
                skip: page.page,
                take: page.limit,
            }),
            this.prisma.grade.count({ where }),
        ]);

        return { data, total, page: page.page, limit: page.limit };
    }

    async averageOf(id: string, teacherId: string) {
        await this.findOne(id, teacherId);

        const result = await this.prisma.grade.aggregate({
            where: { assessmentId: id, teacherId },
            _avg: { score: true },
            _count: { _all: true },
        });
        return { average: result._avg.score, count: result._count._all };
    }

    private async subjectOf(teacherId: string) {
        const teacher = await this.prisma.user.findUnique({
            where: { id: teacherId },
            select: { subject: { select: { id: true } } },
        });

        if (!teacher?.subject?.id) {
            throw new ForbiddenException('your Account has no subject yet');
        }

        return teacher.subject.id;
    }

    private assertDateNotInTheFuture(date: string) {
        const today = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Africa/Cairo',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());

        if (date.slice(0, 10) > today) {
            throw new BadRequestException('The date in the future');
        }
    }
}