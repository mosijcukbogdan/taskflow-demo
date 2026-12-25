
<script setup>
import { onMounted, ref } from 'vue'
import {
  projectsApi,
  tasksApi
} from '../services/d1-client.js'

const projects = ref([])
const tasks = ref([])

const busy = ref(false)
const error = ref('')
const message = ref('')

const editingProjectId = ref(null)
const editingTaskId = ref(null)

function emptyProject() {
  return {
    name: '',
    description: ''
  }
}

function emptyTask() {
  return {
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    projectId: null
  }
}

const projectForm = ref(emptyProject())
const taskForm = ref(emptyTask())

async function execute(action, successMessage = '') {
  if (busy.value) return

  busy.value = true
  error.value = ''
  message.value = ''

  try {
    await action()
    message.value = successMessage
  } catch (err) {
    error.value =
      err?.message || 'Не вдалося виконати операцію.'
  } finally {
    busy.value = false
  }
}

async function refresh() {
  const [projectList, taskList] = await Promise.all([
    projectsApi.list(),
    tasksApi.list()
  ])

  projects.value = projectList
  tasks.value = taskList

  if (
    taskForm.value.projectId &&
    !projectList.some(
      (item) => item.id === taskForm.value.projectId
    )
  ) {
    taskForm.value.projectId = null
  }
}

function load() {
  return execute(refresh, 'Дані успішно завантажено.')
}

onMounted(load)

function resetProject() {
  editingProjectId.value = null
  projectForm.value = emptyProject()
}

function resetTask() {
  editingTaskId.value = null
  taskForm.value = emptyTask()
}

function editProject(item) {
  editingProjectId.value = item.id

  projectForm.value = {
    name: item.name,
    description: item.description
  }

  message.value = 'Редагування проєкту.'
}

function editTask(item) {
  editingTaskId.value = item.id

  taskForm.value = {
    title: item.title,
    description: item.description,
    status: item.status,
    priority: item.priority,
    projectId: item.projectId
  }

  message.value = 'Редагування завдання.'
}

function projectName(id) {
  if (!id) return 'Без проєкту'

  return (
    projects.value.find((item) => item.id === id)?.name ||
    'Без проєкту'
  )
}

function statusName(status) {
  const names = {
    todo: 'Заплановано',
    in_progress: 'У роботі',
    done: 'Виконано'
  }

  return names[status] || status
}

function priorityName(priority) {
  const names = {
    low: 'Низький',
    medium: 'Середній',
    high: 'Високий'
  }

  return names[priority] || priority
}

function saveProject() {
  const isEditing = Boolean(editingProjectId.value)

  return execute(async () => {
    if (isEditing) {
      await projectsApi.update(
        editingProjectId.value,
        projectForm.value
      )
    } else {
      await projectsApi.create(projectForm.value)
    }

    resetProject()
    await refresh()
  }, isEditing
    ? 'Проєкт успішно оновлено.'
    : 'Проєкт успішно створено.'
  )
}

function saveTask() {
  const isEditing = Boolean(editingTaskId.value)

  return execute(async () => {
    if (isEditing) {
      await tasksApi.update(
        editingTaskId.value,
        taskForm.value
      )
    } else {
      await tasksApi.create(taskForm.value)
    }

    resetTask()
    await refresh()
  }, isEditing
    ? 'Завдання успішно оновлено.'
    : 'Завдання успішно створено.'
  )
}

function removeProject(item) {
  const confirmed = window.confirm(
    `Видалити проєкт «${item.name}»? Завдання залишаться без проєкту.`
  )

  if (!confirmed) return

  return execute(async () => {
    await projectsApi.remove(item.id)

    if (editingProjectId.value === item.id) {
      resetProject()
    }

    await refresh()
  }, 'Проєкт видалено. Його завдання збережено.')
}

function removeTask(item) {
  const confirmed = window.confirm(
    `Видалити завдання «${item.title}»?`
  )

  if (!confirmed) return

  return execute(async () => {
    await tasksApi.remove(item.id)

    if (editingTaskId.value === item.id) {
      resetTask()
    }

    await refresh()
  }, 'Завдання успішно видалено.')
}
</script>

<template>
  <f7-page name="server-data">
    <f7-navbar
      title="Серверні дані"
      back-link="Назад"
    />

    <f7-block class="d1-page">
      <header class="d1-header">
        <p class="d1-eyebrow">TASKFLOW / CLOUDFLARE D1</p>

        <h1>Серверні дані</h1>

        <p>
          Керуйте проєктами та завданнями,
          які зберігаються в базі Cloudflare D1.
        </p>

        <div class="d1-stats">
          <div>
            <span>Проєктів</span>
            <strong>{{ projects.length }}</strong>
          </div>

          <div>
            <span>Завдань</span>
            <strong>{{ tasks.length }}</strong>
          </div>
        </div>

        <button
          type="button"
          class="d1-button d1-primary"
          :disabled="busy"
          @click="load"
        >
          Оновити дані
        </button>
      </header>

      <p
        v-if="busy"
        class="d1-notice"
        role="status"
      >
        Завантаження...
      </p>

      <p
        v-if="error"
        class="d1-error"
        role="alert"
      >
        {{ error }}
      </p>

      <p
        v-if="message"
        class="d1-success"
        role="status"
      >
        {{ message }}
      </p>

      <section class="d1-section">
        <h2>Мої проєкти</h2>

        <form
          class="d1-form"
          @submit.prevent="saveProject"
        >
          <h3>
            {{ editingProjectId
              ? 'Редагувати проєкт'
              : 'Новий проєкт' }}
          </h3>

          <label>
            Назва проєкту

            <input
              v-model="projectForm.name"
              type="text"
              required
              maxlength="100"
              placeholder="Введіть назву..."
            />
          </label>

          <label>
            Опис проєкту

            <textarea
              v-model="projectForm.description"
              maxlength="2000"
              rows="3"
              placeholder="Опис проєкту..."
            />
          </label>

          <div class="d1-actions">
            <button
              type="submit"
              class="d1-button d1-primary"
              :disabled="busy"
            >
              {{ editingProjectId
                ? 'Зберегти зміни'
                : 'Додати проєкт' }}
            </button>

            <button
              type="button"
              class="d1-button"
              :disabled="busy"
              @click="resetProject"
            >
              Скасувати
            </button>
          </div>
        </form>

        <p
          v-if="!projects.length"
          class="d1-empty"
        >
          Проєктів поки немає.
        </p>

        <article
          v-for="item in projects"
          :key="item.id"
          class="d1-card"
        >
          <h3>{{ item.name }}</h3>

          <p>{{ item.description || 'Без опису' }}</p>

          <div class="d1-actions">
            <button
              type="button"
              class="d1-button"
              :disabled="busy"
              @click="editProject(item)"
            >
              Редагувати
            </button>

            <button
              type="button"
              class="d1-button d1-danger"
              :disabled="busy"
              @click="removeProject(item)"
            >
              Видалити
            </button>
          </div>
        </article>
      </section>

      <section class="d1-section">
        <h2>Мої завдання</h2>

        <form
          class="d1-form"
          @submit.prevent="saveTask"
        >
          <h3>
            {{ editingTaskId
              ? 'Редагувати завдання'
              : 'Нове завдання' }}
          </h3>

          <label>
            Назва завдання

            <input
              v-model="taskForm.title"
              type="text"
              required
              maxlength="150"
              placeholder="Введіть назву..."
            />
          </label>

          <label>
            Опис завдання

            <textarea
              v-model="taskForm.description"
              maxlength="2000"
              rows="3"
              placeholder="Опис завдання..."
            />
          </label>

          <label>
            Статус

            <select v-model="taskForm.status">
              <option value="todo">Заплановано</option>
              <option value="in_progress">У роботі</option>
              <option value="done">Виконано</option>
            </select>
          </label>

          <label>
            Пріоритет

            <select v-model="taskForm.priority">
              <option value="low">Низький</option>
              <option value="medium">Середній</option>
              <option value="high">Високий</option>
            </select>
          </label>

          <label>
            Проєкт

            <select v-model="taskForm.projectId">
              <option :value="null">Без проєкту</option>

              <option
                v-for="item in projects"
                :key="item.id"
                :value="item.id"
              >
                {{ item.name }}
              </option>
            </select>
          </label>

          <div class="d1-actions">
            <button
              type="submit"
              class="d1-button d1-primary"
              :disabled="busy"
            >
              {{ editingTaskId
                ? 'Зберегти зміни'
                : 'Додати завдання' }}
            </button>

            <button
              type="button"
              class="d1-button"
              :disabled="busy"
              @click="resetTask"
            >
              Скасувати
            </button>
          </div>
        </form>

        <p
          v-if="!tasks.length"
          class="d1-empty"
        >
          Завдань поки немає.
        </p>

        <article
          v-for="item in tasks"
          :key="item.id"
          class="d1-card"
        >
          <h3>{{ item.title }}</h3>

          <p>{{ item.description || 'Без опису' }}</p>

          <p class="d1-meta">
            Статус: {{ statusName(item.status) }}
          </p>

          <p class="d1-meta">
            Пріоритет: {{ priorityName(item.priority) }}
          </p>

          <p class="d1-meta">
            Проєкт: {{ projectName(item.projectId) }}
          </p>

          <div class="d1-actions">
            <button
              type="button"
              class="d1-button"
              :disabled="busy"
              @click="editTask(item)"
            >
              Редагувати
            </button>

            <button
              type="button"
              class="d1-button d1-danger"
              :disabled="busy"
              @click="removeTask(item)"
            >
              Видалити
            </button>
          </div>
        </article>
      </section>
    </f7-block>
  </f7-page>
</template>

<style scoped>
.d1-page {
  padding-bottom: 60px;
  color: #f1f7ff;
}

.d1-header,
.d1-section {
  padding: 22px;
  margin-bottom: 22px;
  border-radius: 20px;
  background: #12243b;
}

.d1-eyebrow {
  color: #45c8ff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 2px;
}

.d1-header h1 {
  margin: 12px 0;
  color: #ffffff;
  font-size: 30px;
}

.d1-header p {
  color: #c5d6ec;
}

.d1-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 22px 0;
}

.d1-stats div {
  display: grid;
  gap: 12px;
  padding: 18px;
  border: 1px solid #395b7b;
  border-radius: 12px;
  background: #1c3653;
}

.d1-stats span {
  font-size: 14px;
}

.d1-stats strong {
  color: #48c9ff;
  font-size: 30px;
}

.d1-section h2 {
  margin: 0 0 20px;
  color: white;
  font-size: 23px;
}

.d1-form,
.d1-card {
  display: grid;
  gap: 14px;
  padding: 18px;
  margin-bottom: 16px;
  border: 1px solid #395b7b;
  border-radius: 13px;
  background: #1b3451;
}

.d1-form h3,
.d1-card h3 {
  margin: 0;
  color: #ffffff;
  font-size: 18px;
}

.d1-form label {
  display: grid;
  gap: 8px;
  color: #e5f0ff;
  font-size: 14px;
  font-weight: 600;
}

.d1-form input,
.d1-form textarea,
.d1-form select {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  padding: 11px;
  border: 1px solid #456583;
  border-radius: 9px;
  outline: none;
  background: #0c1b2e;
  color: #ffffff;
  font: inherit;
}

.d1-form input:focus,
.d1-form textarea:focus,
.d1-form select:focus {
  border-color: #4ccaff;
}

.d1-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.d1-button {
  flex: 1;
  min-height: 43px;
  padding: 10px 15px;
  border: 1px solid #52728e;
  border-radius: 9px;
  background: #253e5b;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

.d1-primary {
  border-color: #38bcea;
  background: #087fad;
}

.d1-danger {
  border-color: #a34e5b;
  background: #763040;
}

.d1-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.d1-card p {
  margin: 0;
  color: #d1deee;
  overflow-wrap: anywhere;
}

.d1-meta {
  font-size: 13px;
}

.d1-notice,
.d1-error,
.d1-success,
.d1-empty {
  padding: 14px;
  border-radius: 10px;
  margin-bottom: 18px;
}

.d1-notice,
.d1-empty {
  background: #213c5b;
  color: #e3f2ff;
}

.d1-error {
  background: #622d39;
  color: white;
}

.d1-success {
  background: #17483f;
  color: #b8fff0;
}

@media (max-width: 600px) {
  .d1-header,
  .d1-section {
    padding: 16px;
  }

  .d1-header h1 {
    font-size: 25px;
  }

  .d1-actions {
    flex-direction: column;
  }
}
</style>
