import { computed, ref, watch } from 'vue';
import { debounce } from '@shared/debounce';

export function usePagination(props, emit) {
  const totalPages = computed(() => {
    if (props.itemsPerPage === -1 || props.totalItems === 0) return 1;
    return Math.max(1, Math.ceil(props.totalItems / props.itemsPerPage));
  });

  const currentPage = computed({
    get: () => props.page,
    set: (value) => emit('update:page', Math.max(1, Math.min(value, totalPages.value)))
  });

  const currentItemsPerPage = computed({
    get: () => props.itemsPerPage,
    set: (value) => emit('update:itemsPerPage', value)
  });

  const visiblePages = computed(() => {
    const current = currentPage.value;
    const total = totalPages.value;

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages = [1];

    if (current <= 4) {
      for (let i = 2; i <= 5; i++) pages.push(i);
      pages.push('...', total);
    } else if (current >= total - 3) {
      pages.push('...');
      for (let i = Math.max(2, total - 4); i <= total; i++) {
        pages.push(i);
      }
    } else {
      pages.push('...', current - 1, current, current + 1, '...', total);
    }

    return pages;
  });

  const itemsOnPageHint = computed(() => {
    return `${props.totalItems} entries total`;
  });

  // Methods
  const goToPage = (pageNumber) => {
    const page = typeof pageNumber === 'number' ? pageNumber : parseInt(pageNumber);
    if (!page || page < 1 || page > totalPages.value) return;
    
    currentPage.value = page;
  };

  const goToPageDebounced = debounce(goToPage, 300);

  const handleKeydown = (event) => {
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        goToPage(currentPage.value - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        goToPage(currentPage.value + 1);
        break;
      case 'Home':
        event.preventDefault();
        goToPage(1);
        break;
      case 'End':
        event.preventDefault();
        goToPage(totalPages.value);
        break;
    }
  };

  return {
    totalPages,
    currentPage,
    currentItemsPerPage,
    visiblePages,
    itemsOnPageHint,
    goToPage,
    goToPageDebounced,
    handleKeydown
  };
}