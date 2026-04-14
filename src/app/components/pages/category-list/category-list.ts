import { Component, inject, model, output, resource, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CategoryService } from '@app/services/category-service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastService } from '@app/services/toast-service';
import { UserService } from '@app/services/user';
import { Category } from '@app/models/category';
import { LoadingBtn } from '@app/directives/loading-btn';
import { InputValidationDirective } from '@app/directives/input-validation';
import { firstValueFrom } from 'rxjs';
import { NgClass } from '@angular/common';
import { ESource } from '@app/models/common';
import { CommonDialog } from '@app/components/commons/common-dialog/common-dialog';
import { Spinner } from '@app/components/commons/spinner/spinner';

@Component({
  selector: 'app-category-list',
  imports: [CommonDialog, ReactiveFormsModule, LoadingBtn, InputValidationDirective, NgClass, Spinner],
  templateUrl: './category-list.html',
  styles: ``
})
export class CategoryList {

  public eSource = ESource;
  public selectedSource = model.required<ESource | null>();
  private categoryService = inject(CategoryService);
  private userService = inject(UserService)
  private toastService = inject(ToastService); // Assuming ToastService is used for error handling
  public categoryChanged = output<Category>();
  protected selectedCategoryId = signal<Category['id']>('');
  protected categoryForm = new FormBuilder().group({
    name: ['', Validators.required],
    description: ['']
  });
  protected editCategoryForm = new FormBuilder().group({
    name: ['', Validators.required],
    description: ['']
  });
  protected loadingCreate = signal<boolean>(false);
  protected loadingEdit = signal<boolean>(false);
  protected editingCategory = signal<Category | null>(null);

  public categoryResource = resource({
    loader: () => firstValueFrom(this.categoryService.getMyCategories())
  })

  public createCategory(dialogRef: CommonDialog) {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsDirty();
      this.toastService.showError('Category name is required');
      return;
    }
    const category: Category = {
      name: this.categoryForm.value.name?.trim() || '',
      description: this.categoryForm.value.description?.trim() || '',
      userId: this.userService.user?.id || ''
    }
    this.loadingCreate.set(true);
    this.categoryService.createCategory(category).subscribe({
      next: (createdCategory) => {
        this.selectCategory(createdCategory);
        this.loadingCreate.set(false);
        dialogRef.close();
        this.categoryResource.reload();
        this.categoryForm.reset();
        this.toastService.showSuccess(`Category created successfully!`);
      },
      error: (err) => {
        this.toastService.showError(err);
        this.loadingCreate.set(false);
      }
    });
  }

  public selectCategory(category: Category) {
    this.selectedCategoryId.set(category.id!);
    this.categoryChanged.emit(category);
  }

  public startEditCategory(category: Category, event: MouseEvent, dialogRef: CommonDialog) {
    event.stopPropagation();
    this.editingCategory.set(category);
    this.editCategoryForm.patchValue({
      name: category.name,
      description: category.description || ''
    });
    dialogRef.open();
  }

  public cancelEdit() {
    this.editingCategory.set(null);
    this.editCategoryForm.reset();
  }

  public updateCategory(dialogRef: CommonDialog) {
    if (this.editCategoryForm.invalid) {
      this.editCategoryForm.markAllAsDirty();
      this.toastService.showError('Category name is required');
      return;
    }

    const category: Category = {
      ...this.editingCategory()!,
      name: this.editCategoryForm.value.name?.trim() || '',
      description: this.editCategoryForm.value.description?.trim() || ''
    };

    this.loadingEdit.set(true);
    this.categoryService.updateCategory(category).subscribe({
      next: (updatedCategory) => {
        this.selectCategory(updatedCategory);
        this.loadingEdit.set(false);
        this.cancelEdit();
        dialogRef.close();
        this.categoryResource.reload();
        this.toastService.showSuccess(`Category updated successfully!`);
      },
      error: (err) => {
        this.toastService.showError(err);
        this.loadingEdit.set(false);
      }
    });
  }

}
