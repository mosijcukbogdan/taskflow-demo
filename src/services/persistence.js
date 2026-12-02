
import { reactive } from 'vue'
import { useTasksStore } from '../store/tasks'
import { useProjectsStore } from '../store/projects'
import { readSnapshot, writeSnapshot } from './database'

export const persistenceState = reactive({
  status: 'loading',
  error: '',
  canRetry: false,
  lastSavedAt: null
})

let taskStore = null
let projectStore = null

let enabled = false
let writing = false

let revision = 0
let savedRevision = 0

let lastRequestedSnapshot = ''
let scheduled = false

// Створюємо копію даних Pinia
function makeSnapshot() {
  return JSON.parse(JSON.stringify({
    tasks: taskStore.tasks,
    projects: projectStore.projects,
    nextProjectId: projectStore.nextProjectId
  }))
}

// Перетворюємо дату з IndexedDB
function parseSavedDate(value) {
  if (!value) return null

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? null
    : date
}

// Послідовно зберігаємо зміни в IndexedDB
async function flushChanges() {
  if (!enabled || writing) return

  writing = true

  try {
    while (savedRevision < revision) {
      const targetRevision = revision
      const snapshot = makeSnapshot()

      try {
        // Отримуємо фактичний час запису в базу
        const lastSavedAt = await writeSnapshot(snapshot)

        savedRevision = targetRevision

        persistenceState.lastSavedAt =
          parseSavedDate(lastSavedAt)

      } catch (error) {
        console.error(
          'TaskFlow: збереження не вдалося:',
          error
        )

        persistenceState.status = 'error'
        persistenceState.error =
          'Зміни поки що залишилися лише в пам’яті.'
        persistenceState.canRetry = true

        return
      }
    }

    persistenceState.status = 'saved'
    persistenceState.error = ''
    persistenceState.canRetry = false

  } finally {
    writing = false
  }
}

// Запит на збереження
function requestSave(force = false) {
  if (!enabled) return

  const fingerprint = JSON.stringify(
    makeSnapshot()
  )

  if (
    !force &&
    fingerprint === lastRequestedSnapshot
  ) {
    return
  }

  lastRequestedSnapshot = fingerprint
  revision += 1

  persistenceState.status = 'saving'
  persistenceState.error = ''
  persistenceState.canRetry = false

  void flushChanges()
}

// Стежимо тільки за змінами даних
function onStoreChanged() {
  if (scheduled) return

  scheduled = true

  queueMicrotask(() => {
    scheduled = false
    requestSave()
  })
}

// Повторна спроба збереження
export function retrySave() {
  if (
    !enabled ||
    persistenceState.status !== 'error'
  ) {
    return
  }

  requestSave(true)
}

// Відновлення IndexedDB під час запуску
export async function initializePersistence(pinia) {
  taskStore = useTasksStore(pinia)
  projectStore = useProjectsStore(pinia)

  try {
    const snapshot = await readSnapshot()

    let lastSavedAt = snapshot.lastSavedAt

    if (snapshot.initialized) {
      if (
        !Array.isArray(snapshot.tasks) ||
        !Array.isArray(snapshot.projects)
      ) {
        throw new Error(
          'Некоректний формат локальних даних.'
        )
      }

      // Відновлюємо наступний ID проєкту
      const calculatedNextId = Math.max(
        0,
        ...snapshot.projects.map((project) => {
          const match = /^project-(\d+)$/.exec(
            String(project.id)
          )

          return match ? Number(match[1]) : 0
        })
      ) + 1

      // Відновлюємо проєкти
      projectStore.$patch({
        projects: snapshot.projects,

        nextProjectId:
          Number.isSafeInteger(snapshot.nextProjectId) &&
          snapshot.nextProjectId >= calculatedNextId
            ? snapshot.nextProjectId
            : calculatedNextId
      })

      // Відновлюємо завдання
      taskStore.$patch({
        tasks: snapshot.tasks
      })

    } else {
      // Перший запуск: записуємо початкові дані
      lastSavedAt = await writeSnapshot(
        makeSnapshot()
      )
    }

    // Час відновлюємо саме з IndexedDB
    persistenceState.lastSavedAt =
      parseSavedDate(lastSavedAt)

    persistenceState.status = 'saved'
    persistenceState.error = ''
    persistenceState.canRetry = false

    lastRequestedSnapshot = JSON.stringify(
      makeSnapshot()
    )

    enabled = true

    // Автоматичне збереження змін Pinia
    taskStore.$subscribe(onStoreChanged, {
      detached: true,
      flush: 'sync'
    })

    projectStore.$subscribe(onStoreChanged, {
      detached: true,
      flush: 'sync'
    })

  } catch (error) {
    console.error(
      'TaskFlow: IndexedDB недоступна:',
      error
    )

    persistenceState.status = 'error'
    persistenceState.error =
      'Не вдалося відкрити або відновити локальні дані. ' +
      'Наявну базу не перезаписано.'

    persistenceState.canRetry = false
  }
}