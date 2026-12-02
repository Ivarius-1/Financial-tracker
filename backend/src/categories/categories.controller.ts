import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Res, Patch, Delete } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CurrentUser } from 'src/auth/user.decorator';
import type { Response } from 'express';
import { CreateCategoryDto } from './dto/createCategory.dto';
import { UpdateCategoryDto } from './dto/updateCategory.dto';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}
  @Get()
  async getCategories(@CurrentUser() userId: string, @Res() res: Response) {
     const result = await this.categoriesService.getCategories(userId) 

     return res.status(200).json(result)
  }

  @Post()
  async createCategory(@Body() dto: CreateCategoryDto, @CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.categoriesService.createCategories(dto, userId)

    return res.status(201).json(result)
  }

  @Patch(':categoryId')
  async updateCategory(@Param('categoryId', ParseUUIDPipe) categoryId: string, @Body() dto: UpdateCategoryDto, @CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.categoriesService.updateCategory(dto, categoryId, userId)

    return res.status(200).json(result)
  }

  @Delete(':categoryId')
  async deleteCategory(@Param('categoryId', ParseUUIDPipe) categoryId: string, @CurrentUser() userId: string, @Res() res: Response) {
    await this.categoriesService.deleteCategory(categoryId, userId)

    return res.status(200).json({success: true})
  }
}
