import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { CategoryType, Prisma } from 'src/generated/prisma/client';
import { CreateCategoryDto } from './dto/createCategory.dto';
import { UpdateCategoryDto } from './dto/updateCategory.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class CategoriesService {
    constructor(private readonly prisma: PrismaService) {}

    async getCategories(userId: string) {
        
        const categories = await this.prisma.categories.findMany({
            where: {
                userId
            },
            select: {
                id: true,
                name: true,
                type: true
            }
        })

        return categories
    }

    async createCategories(dto: CreateCategoryDto, userId: string) {
        try {
            const category = await this.prisma.categories.create({
                data: {
                    name: dto.name,
                    type: dto.type,
                    userId
                },
                select: {
                    id: true,
                    name: true,
                    type: true
                }
            })
            return category
        } catch (e) {
            if(e instanceof Prisma.PrismaClientKnownRequestError) {
                if (e.code === 'P2002') {
                    throw new HttpException('Категория с таким именем уже создана', HttpStatus.CONFLICT)
                }
            }

            throw e
        }
    }

    async updateCategory(dto: UpdateCategoryDto, id: string, userId: string) {
        try {
            const category = await this.prisma.categories.update({
                where: {
                    id,
                    userId,
                },
                data: {
                    name: dto.name
                },
                select: {
                    id: true,
                    name: true,
                    type: true,
                }
            })

            return category
        } catch (e) {
            if(e instanceof Prisma.PrismaClientKnownRequestError) {
                if(e.code === 'P2025') {
                    throw new HttpException('Категория не найдена', HttpStatus.NOT_FOUND)
                }
                if(e.code === 'P2002') {
                    throw new HttpException('Категория с таким именем уже создана', HttpStatus.CONFLICT)
                }
            }

            throw e
        }
    }

    async deleteCategory(id: string, userId: string) {
        try {
            await this.prisma.categories.delete({
                where: {
                    id,
                    userId
                }
            })
        } catch (e) {
            if(e instanceof Prisma.PrismaClientKnownRequestError) {
                if(e.code === 'P2025') {
                    throw new HttpException('Категория не найдена', HttpStatus.NOT_FOUND)
                }
                if(e.code === 'P2003') {
                    throw new HttpException('Удаление блокируется операциями', HttpStatus.CONFLICT)
                }
            }

            throw e            
        }
    }

    async createSystemCategories(userId: string) {
        const groupedData = [
        { type: CategoryType.income, names: ['Зарплата', 'Подарки', 'Подработки', 'Прочее'] },
        { type: CategoryType.expense, names: ['Еда', 'Транспорт', 'Жильё', 'Здоровье', 'Развлечения', 'Одежда', 'Образование'] },
        ];
        
        const formattedData = groupedData.flatMap((group) =>
        group.names.map((name) => ({
            name: name,
            type: group.type,
            userId: userId,
        }))
        )

        const result = await this.prisma.categories.createMany({
            data: formattedData
        })

        return result
    }
}
