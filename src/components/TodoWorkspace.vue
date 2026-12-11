<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref, useId, watch } from 'vue'
import BottomSheet from '@/components/BottomSheet.vue'
import TodoCategoryForm from '@/components/TodoCategoryForm.vue'
import TodoCategoryTabs from '@/components/TodoCategoryTabs.vue'
import TodoCategoryActions from '@/components/TodoCategoryActions.vue'
import TodoFilters from '@/components/TodoFilters.vue'
import TodoForm from '@/components/TodoForm.vue'
import TodoList from '@/components/TodoList.vue'
import TodoNoteDialog from '@/components/TodoNoteDialog.vue'
import LoadingState from '@/components/LoadingState.vue'
import TodoSort from '@/components/TodoSort.vue'
import TodoSummary from '@/components/TodoSummary.vue'
import { PHONE_MEDIA_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import { useTodoFilters } from '@/composables/useTodoFilters'
import { useTodoStore } from '@/stores/todo'
import { TodoFilter, TodoSort as TodoSortOrder, type TodoPriorityId } from '@/types/todo'

defineProps<{ accountBusy: boolean; authError: string }>()
const todoStore = useTodoStore()
const { todos, categories } = storeToRefs(todoStore)
const {
  filter,
  priorityId,
  categoryId,
  sort,
  filteredTodos,
  activeCount,
  hasCompleted,
  hasCategoryTodos,
  activeCounts,
} = useTodoFilters(todos, categories)
const categoryPanelId = useId()
// On a phone, quick add and the filters open in sheets, so that the list comes first.
const isPhone = useMediaQuery(PHONE_MEDIA_QUERY)
const addSheetOpen = ref(false)
const filterSheetOpen = ref(false)
// A new list for another tab or filter: its tasks then appear at once, and only the tasks added,
// deleted or done within one view slide in or out.
const listView = computed(
  () => `${String(categoryId.value)}|${filter.value}|${String(priorityId.value)}`,
)
const filtersChanged = computed(
  () =>
    filter.value !== TodoFilter.All ||
    priorityId.value !== null ||
    sort.value !== TodoSortOrder.OldestFirst,
)
const categoryResetVersion = ref(0)
const todoResetVersion = ref(0)
const categoryActionResetVersion = ref(0)
const actionsCategoryId = ref<string | null>(null)
const noteTodoId = ref<string | null>(null)
const noteTodo = computed(() => todos.value.find((todo) => todo.id === noteTodoId.value))
const selectedCategory = computed(() =>
  categories.value.find((category) => category.id === categoryId.value),
)
const categoryPanelLabel = computed(
  () =>
    categories.value.find((category) => category.id === categoryId.value)?.name ??
    (categoryId.value === undefined ? 'All tasks' : 'Uncategorized'),
)

watch(categoryId, (id) => {
  if (id !== actionsCategoryId.value) actionsCategoryId.value = null
})

async function closeCategoryActions() {
  const id = actionsCategoryId.value
  actionsCategoryId.value = null
  await nextTick()
  if (id) document.getElementById(`${categoryPanelId}-manage-${id}`)?.focus()
}

async function manageCategory(id: string) {
  if (actionsCategoryId.value === id) {
    await closeCategoryActions()
    return
  }
  categoryId.value = id
  actionsCategoryId.value = id
  await nextTick()
  document
    .getElementById(`${categoryPanelId}-actions`)
    ?.querySelector<HTMLButtonElement>('button')
    ?.focus()
}

async function createCategory(name: string) {
  const category = await todoStore.addCategory(name)
  if (category) {
    categoryId.value = category.id
    categoryResetVersion.value += 1
    filter.value = TodoFilter.All
    priorityId.value = null
  }
}

async function addTodo(title: string, priority: TodoPriorityId, category: string | null) {
  if (await todoStore.addTodo(title, priority, category)) {
    todoResetVersion.value += 1
    addSheetOpen.value = false
  }
}

// From the empty list: the quick add field, or its sheet on a phone.
function startNewTodo() {
  if (isPhone.value) addSheetOpen.value = true
  else document.getElementById('new-todo')?.focus()
}

async function showAllTodos() {
  filter.value = TodoFilter.All
  priorityId.value = null
  await nextTick()
  document.getElementById(categoryPanelId)?.focus()
}

async function saveTodoNote(id: string, note: string) {
  if (await todoStore.updateTodoNote(id, note)) noteTodoId.value = null
}

async function renameCategory(id: string, name: string) {
  if (await todoStore.renameCategory(id, name)) categoryActionResetVersion.value += 1
}

async function removeCategory(id: string) {
  if (await todoStore.removeCategory(id)) {
    await nextTick()
    document.getElementById(categoryPanelId)?.focus()
  }
}
</script>

<template>
  <p
    v-if="authError || todoStore.error"
    class="account-message account-message--error"
    role="alert"
  >
    {{ authError || todoStore.error }}
  </p>
  <!-- <p v-if="todoStore.loading" class="account-message" role="status">Loading your tasks…</p> -->
  <!-- <p v-else-if="todoStore.saving" class="account-message" role="status">Saving changes…</p> -->
  <div v-if="todoStore.canImport" class="browser-import">
    <p>This browser has tasks from the earlier version. Import them into this account?</p>
    <button
      class="button button--secondary"
      type="button"
      :disabled="todoStore.busy"
      @click="todoStore.importLocalData"
    >
      Import browser tasks
    </button>
  </div>
  <fieldset
    class="workspace"
    :disabled="todoStore.busy || !todoStore.loaded || accountBusy"
    :aria-busy="todoStore.busy"
  >
    <legend class="sr-only">Your tasks and categories</legend>
    <div class="sidebar">
      <TodoCategoryTabs
        v-model="categoryId"
        :categories="categories"
        :panel-id="categoryPanelId"
        :actions-category-id="actionsCategoryId"
        :counts="activeCounts"
        @manage="manageCategory"
      />
      <TodoCategoryActions
        v-if="selectedCategory && actionsCategoryId === selectedCategory.id"
        :id="`${categoryPanelId}-actions`"
        :key="selectedCategory.id"
        :category="selectedCategory"
        :categories="categories"
        :busy="todoStore.busy || accountBusy"
        :reset-version="categoryActionResetVersion"
        @rename="renameCategory"
        @remove="removeCategory"
        @close="closeCategoryActions"
      />
      <TodoCategoryForm
        :categories="categories"
        :reset-version="categoryResetVersion"
        @create="createCategory"
      />
    </div>
    <div
      :id="categoryPanelId"
      class="workspace__content"
      role="tabpanel"
      :aria-label="categoryPanelLabel"
      tabindex="0"
    >
      <div class="workspace__header">
        <h2 class="workspace__title">{{ categoryPanelLabel }}</h2>
      </div>
      <BottomSheet title="New task" :open="addSheetOpen" @close="addSheetOpen = false">
        <TodoForm
          :categories="categories"
          :default-category-id="categoryId ?? null"
          :choose-category="categoryId === undefined"
          :reset-version="todoResetVersion"
          @add="addTodo"
        />
      </BottomSheet>
      <button
        v-if="isPhone"
        class="button button--primary workspace__new"
        type="button"
        aria-haspopup="dialog"
        @click="addSheetOpen = true"
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span class="workspace__new-label">New task</span>
      </button>
      <div class="todo-controls">
        <button
          v-if="isPhone"
          class="todo-filter todo-filter--menu"
          :class="{ 'todo-filter--selected': filtersChanged }"
          type="button"
          aria-haspopup="dialog"
          @click="filterSheetOpen = true"
        >
          Filters
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M7 12h10M10 17h4" />
          </svg>
        </button>
        <BottomSheet title="Filters" :open="filterSheetOpen" @close="filterSheetOpen = false">
          <TodoFilters v-model="filter" v-model:priority-id="priorityId" :in-sheet="isPhone" />
          <TodoSort v-model="sort" />
        </BottomSheet>
        <TodoSummary
          v-if="todoStore.loaded"
          :active-count="activeCount"
          :has-completed="hasCompleted"
          @clear-completed="todoStore.clearCompleted(categoryId)"
        />
      </div>
      <TodoList
        v-if="todoStore.loaded"
        :key="listView"
        :todos="filteredTodos"
        :categories="categories"
        :toggling-ids="todoStore.togglingIds"
        :show-category="categoryId === undefined"
        :has-hidden-todos="hasCategoryTodos"
        @toggle="todoStore.toggleTodo"
        @remove="todoStore.removeTodo"
        @move="todoStore.moveTodo"
        @open-note="noteTodoId = $event"
        @add="startNewTodo"
        @show-all="showAllTodos"
      />
      <!-- After a failed first load the error above says why there is no list. -->
      <LoadingState v-else-if="!todoStore.error" label="Loading tasks…" />
    </div>
  </fieldset>
  <TodoNoteDialog
    v-if="noteTodo"
    :key="noteTodo.id"
    :todo="noteTodo"
    :busy="todoStore.busy || accountBusy"
    :error="todoStore.error"
    @save="saveTodoNote"
    @close="noteTodoId = null"
  />
</template>
