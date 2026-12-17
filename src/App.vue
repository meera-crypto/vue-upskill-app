<script setup lang="ts">
/**
 * App.vue — root shell.
 *
 * Header, main landmark, and Footer live here so they stay mounted across
 * routes. RouterView swaps only the page body inside <main>. CartOffcanvas
 * and ToastContainer stay here so any page can open the mini cart or toast.
 *
 * Vue concept: shared layout chrome in the root; page-specific UI in views.
 */
import AppHeader from "@/components/layout/AppHeader.vue";
import AppFooter from "@/components/layout/AppFooter.vue";
import ToastContainer from "@/components/layout/ToastContainer.vue";
import CartOffcanvas from "@/components/cart/CartOffcanvas.vue";
import { useAppHeader } from "@/composables/useAppHeader";

const {
  searchQuery,
  setQuery,
  applySearch,
  clearSearch,
  categories,
  selectedCategories,
  toggleCategory,
} = useAppHeader();
</script>

<template>
  <!--
    Skip link: first in the tab order. Hidden until focused so keyboard users
    can jump past header/nav into the shared <main> on any route.
  -->
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <AppHeader
    :search-query="searchQuery"
    :categories="categories"
    :selected-categories="selectedCategories"
    @update:search-query="setQuery"
    @submit-search="applySearch"
    @clear-search="clearSearch"
    @toggle-category="toggleCategory"
  />
  <main id="main-content" tabindex="-1">
    <RouterView />
  </main>
  <AppFooter />
  <CartOffcanvas />
  <ToastContainer />
</template>
