<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePagination } from './usePagination';
import type { ItemsPerPageList } from './types';

const { t } = useI18n();

const props = withDefaults(defineProps<{
  page: number;
  totalItems: number;
  itemsPerPage: number;
  itemsPerPageList?: number[];
  disabled?: boolean;
}>(), {
  itemsPerPageList: () => [15, 25, 50, 100],
  disabled: false
});

const emit = defineEmits<{
  (e: 'update:itemsPerPage', itemsPerPage: number): void;
  (e: 'update:page', page: number): void;
  (e: 'page-change', page: number): void;
}>();

const pagination = usePagination(props, emit);

const itemsPerPageIsOpen = ref(false);
const gotoPageNumber = ref(props.page);

const selectedPerPageDisplay = computed(() => {
  return props.itemsPerPage === -1 ? t('dataTable.all') : props.itemsPerPage.toString();
});

const availableItemsPerPageList = computed(() => {
  if (props.totalItems === 0) return [];

  const baseValues = props.itemsPerPageList.filter(val => val <= props.totalItems || val === -1);
  
  const list: ItemsPerPageList[] = baseValues.map(value => ({
    value,
    isSelected: value === props.itemsPerPage,
    display: value === -1 ? t('dataTable.all') : value.toString()
  }));

  if (props.totalItems > 0 && !list.some(item => item.value === -1)) {
    list.push({
      value: -1,
      isSelected: -1 === props.itemsPerPage,
      display: t('dataTable.all')
    });
  }

  return list;
});

const changeItemsPerPage = (selectedItem: number) => {
  emit('update:itemsPerPage', selectedItem);
  setTimeout(() => {
    const newTotalPages = pagination.totalPages.value;
    let newPage = props.page;
    if (props.page > newTotalPages) {
      pagination.goToPage(newTotalPages);
      newPage = newTotalPages;
    }
    gotoPageNumber.value = newPage;
    itemsPerPageIsOpen.value = false;
    emit('page-change', newPage);
  }, 0);
};

const handlePageInput = (value: string) => {
  const numValue = parseInt(value.replace(/[^\d]/g, '')) || 1;
  gotoPageNumber.value = Math.max(1, Math.min(numValue, pagination.totalPages.value));
};

const handleGotoPage = () => {
  let pageNum = Number(gotoPageNumber.value);
  if (!pageNum || pageNum < 1) pageNum = 1;
  if (pageNum > pagination.totalPages.value) pageNum = pagination.totalPages.value;
  gotoPageNumber.value = pageNum;
  pagination.goToPage(pageNum);
  emit('page-change', pageNum);
};

const handlePageClick = (pageNumber: number) => {
  if (props.disabled) return;
  pagination.goToPage(pageNumber);
  emit('page-change', pageNumber);
};

watch(() => props.page, (newPage) => {
  gotoPageNumber.value = newPage;
});

watch(() => props.totalItems, (newTotalItems, oldTotalItems) => {
  if (newTotalItems < oldTotalItems && props.page > pagination.totalPages.value) {
    pagination.goToPage(pagination.totalPages.value);
    gotoPageNumber.value = pagination.totalPages.value;
  }
});

onMounted(() => {
  gotoPageNumber.value = props.page;
});
</script>

<template>
  <div 
    class="ce-paginator"
    :class="{ 'paginator--disabled': disabled }"
    @keydown="pagination.handleKeydown"
  >
    <div class="paginator_wrapper">
      <!-- Items Per Page Selector -->
      <div class="paginator-select__container">
        <div class="paginator-select-per-page">
          <div 
            class="paginator-select-per-page__index"
            :class="{ 'select--disabled': disabled }"
            @click="!disabled && (itemsPerPageIsOpen = !itemsPerPageIsOpen)"
            role="button"
            :aria-label="t('pagination.itemsPerPage')"
            :aria-expanded="itemsPerPageIsOpen"
            :aria-disabled="disabled ? 'true' : 'false'"
          >
            <span>{{ selectedPerPageDisplay }}</span>
            <i 
              class="ce-icon ce-icon__chevron_left" 
              :class="{ active: itemsPerPageIsOpen }"
            ></i>
          </div>
          <ul 
            v-if="itemsPerPageIsOpen && !disabled" 
            class="paginator-select__items"
            v-close-click-outside="() => itemsPerPageIsOpen = false"
            role="listbox"
          >
            <li 
              v-for="item in availableItemsPerPageList" 
              :key="item.value" 
              class="paginator-select__item"
              :class="{ 
                'paginator_select__item--selected': item.isSelected,
                'paginator_select__item--disabled': disabled
              }"
              @click="changeItemsPerPage(item.value)"
              role="option"
              :aria-selected="item.isSelected"
            >
              {{ item.display }}
            </li>
          </ul>
        </div>
  <span class="paginator-label">{{ t('dataTable.perPage') }}</span>
      </div>

      <!-- Pagination Controls -->
      <div class="paginator_controls">
        <div class="paginator-controls__items">
          <!-- Navigation Buttons -->
          <div class="navigation-buttons">
            <div 
              class="page-change_button"
              :class="{ 
                'disabled': page === 1 || disabled,
                'button--disabled': disabled
              }" 
              @click="!disabled && handlePageClick(1)"
              role="button"
              :aria-label="t('pagination.firstPage')"
              :aria-disabled="(page === 1 || disabled) ? 'true' : 'false'"
            >
              <i class="ce-icon ce-icon__first_page"></i>
            </div>
            <div 
              class="page-change_button"
              :class="{ 
                'disabled': page === 1 || disabled,
                'button--disabled': disabled
              }" 
              @click="!disabled && handlePageClick(page - 1)"
              role="button"
              :aria-label="t('pagination.previousPage')"
              :aria-disabled="(page === 1 || disabled) ? 'true' : 'false'"
            >
              <i class="ce-icon ce-icon__chevron_left"></i>
            </div>
          </div>

          <!-- Page Numbers -->
          <div 
            v-for="(pageNumber, index) in pagination.visiblePages" 
            :key="index"
            class="paginator-pages_list"
          >
            <span 
              v-if="typeof pageNumber === 'number'" 
              class="page-value_label"
              :class="{
                'selected_item': pageNumber === page,
                'page--disabled': disabled
              }" 
              @click="!disabled && handlePageClick(pageNumber)"
              role="button"
              :aria-label="t('pagination.goToPage', { page: pageNumber })"
              :aria-current="pageNumber === page ? 'page' : undefined"
            >
              {{ pageNumber }}
            </span>
            <span v-else class="page-value__dot">...</span>
          </div>

          <!-- Navigation Buttons -->
          <div class="navigation-buttons">
            <div 
              class="page-change_button"
              :class="{ 
                'disabled': page === pagination.totalPages.value || disabled,
                'button--disabled': disabled
              }" 
              @click="!disabled && handlePageClick(page + 1)"
              role="button"
              :aria-label="t('pagination.nextPage')"
              :aria-disabled="(page === pagination.totalPages.value || disabled) ? 'true' : 'false'"
            >
              <i class="ce-icon ce-icon__chevron_right"></i>
            </div>
            <div 
              class="page-change_button"
              :class="{ 
                'disabled': page === pagination.totalPages.value || disabled,
                'button--disabled': disabled
              }" 
              @click="!disabled && handlePageClick(pagination.totalPages.value)"
              role="button"
              :aria-label="t('pagination.lastPage')"
              :aria-disabled="(page === pagination.totalPages.value || disabled) ? 'true' : 'false'"
            >
              <i class="ce-icon ce-icon__last_page"></i>
            </div>
          </div>
        </div>

        <!-- Go to Page -->
        <div class="pagination-goto">
          <span class="paginator-label">{{ t('dataTable.gotoPage') }}</span>
          <input 
            type="number"
            v-model="gotoPageNumber"
            @input="handlePageInput(($event.target as HTMLInputElement).value)"
            @keyup.enter="!disabled && handleGotoPage()"
            @blur="!disabled && handleGotoPage()"
            :min="1"
            :max="pagination.totalPages.value"
            :disabled="disabled"
            class="goto-input"
            :class="{ 'input--disabled': disabled }"
            :aria-disabled="disabled ? 'true' : 'false'"
            aria-label="Page number"
          />
        </div>
      </div>

      <!-- Items Info -->
      <div class="controls_hint">
        {{ pagination.itemsOnPageHint }}
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ce-paginator {
  min-height: 32px;
  max-height: 32px;
  margin-top: 16px;

  &.paginator--disabled {
    opacity: 0.6;
    pointer-events: none;
  }
}

.paginator_wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

// Select Styles
.paginator-select__container {
  display: flex;
  height: 32px;
  gap: 12px;
  align-items: center;
}

.paginator-select-per-page {
  position: relative;
  min-width: 72px;
  height: 100%;
}

.paginator-select-per-page__index {
  display: flex;
  width: 100%;
  height: 100%;
  cursor: pointer;
  border-radius: 8px;
  user-select: none;
  align-items: center;
  padding: 0 12px;
  position: relative;
  border: 1px solid var(--border-primary-color);
  background: var(--bg-primary-color);
  transition: border-color 0.2s ease;

  &:hover:not(.select--disabled) {
    border-color: var(--border-secondary-color);
  }

  &.select--disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.paginator-select__items {
  display: flex;
  flex-direction: column;
  width: 100%;
  bottom: 100%;
  position: absolute;
  box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.25);
  border-radius: 12px;
  border: 1px solid var(--border-primary-color);
  overflow: hidden;
  z-index: 1000;
  background: var(--bg-primary-color);
}

.paginator-select__item {
  display: flex;
  min-width: 72px;
  height: 32px;
  align-items: center;
  padding: 0 12px;
  cursor: pointer;
  user-select: none;
  background: var(--bg-primary-color);
  transition: background-color 0.2s ease;

  &:hover:not(.paginator_select__item--disabled) {
    background: var(--sidebar-bg-color);
  }

  &.paginator_select__item--selected {
    background-color: var(--sidebar-bg-color);
  }

  &.paginator_select__item--disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.ce-icon {
  transition: transform 0.3s ease;
  position: absolute;
  rotate: -90deg;
  right: 4px;

  &.active {
    rotate: 90deg;
  }
}

.paginator-label {
  font-size: 14px;
  color: var(--fg-secondary-color);
}

.paginator_controls {
  display: flex;
  gap: 16px;
  align-items: center;
}

.paginator-controls__items {
  display: flex;
  align-items: center;
  gap: 8px;
}

.navigation-buttons {
  display: flex;
  gap: 8px;
}

.page-change_button,
.page-value_label {
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid transparent;

  &:hover:not(.disabled):not(.button--disabled) {
    background-color: var(--bg-secondary-color);
    border-color: var(--border-secondary-color);
  }

  &.disabled,
  &.button--disabled {
    cursor: not-allowed;
    opacity: 0.4;

    .ce-icon::before {
      color: var(--icon-disable-primary);
    }
  }
}

.page-value_label {
  &.selected_item {
    background-color: var(--bg-secondary-color);
    border-color: var(--border-secondary-color);
    font-weight: 600;
  }

  &.page--disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.page-value__dot {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 32px;
  height: 32px;
  font-size: 14px;
  pointer-events: none;
  color: var(--fg-secondary-color);
}

.pagination-goto {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.goto-input {
  height: 32px;
  width: 48px;
  text-align: center;
  outline: none;
  border: 1px solid var(--border-secondary-color);
  background: transparent;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s ease;

  &:focus {
    background: var(--bg-secondary-color);
    border-color: var(--border-primary-color);
  }

  &.input--disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.goto-input::-webkit-outer-spin-button,
.goto-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.goto-input[type=number] {
  appearance: textfield;
  -moz-appearance: textfield;
}

.controls_hint {
  color: var(--fg-secondary-color);
  font-size: 14px;
  user-select: none;
}

@media (max-width: 768px) {
  .paginator_wrapper {
    flex-wrap: wrap;
    gap: 12px;
    justify-content: center;
  }

  .paginator_controls {
    order: -1;
    width: 100%;
    justify-content: center;
  }
}
</style>