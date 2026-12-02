
import { useTasksStore } from '../store/tasks'
import { useProjectsStore } from '../store/projects'

export async function importTaskFlowData(file) {
  if (!file) {
    throw new Error('Файл не вибрано.')
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Файл завеликий. Максимум — 5 МБ.')
  }

  let data

  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('Файл містить некоректний JSON.')
  }

  if (
    !data ||
    typeof data !== 'object' ||
    !Array.isArray(data.tasks) ||
    !Array.isArray(data.projects)
  ) {
    throw new Error(
      'JSON повинен містити масиви tasks і projects.'
    )
  }

  const projectIds = new Set()

  for (const project of data.projects) {
    if (
      !project ||
      typeof project !== 'object' ||
      typeof project.id !== 'string' ||
      !project.id.trim() ||
      typeof project.title !== 'string' ||
      !project.title.trim()
    ) {
      throw new Error('Некоректні дані проєкту.')
    }

    if (projectIds.has(project.id)) {
      throw new Error(
        'У JSON повторюються ID проєктів.'
      )
    }

    projectIds.add(project.id)
  }

  const taskIds = new Set()

  for (const task of data.tasks) {
    if (!task || typeof task !== 'object') {
      throw new Error('Некоректний запис завдання.')
    }

    if (
      !Number.isSafeInteger(task.id) ||
      task.id <= 0 ||
      taskIds.has(task.id)
    ) {
      throw new Error(
        'ID завдань повинні бути унікальними додатними числами.'
      )
    }

    if (
      typeof task.title !== 'string' ||
      task.title.trim().length < 3 ||
      task.title.length > 80 ||
      typeof task.description !== 'string'
    ) {
      throw new Error(
        'Некоректна назва або опис завдання.'
      )
    }

    if (
      !['todo', 'progress', 'done'].includes(task.status) ||
      !['low', 'medium', 'high'].includes(task.priority)
    ) {
      throw new Error(
        'Некоректний статус або пріоритет завдання.'
      )
    }

    if (
      typeof task.projectId !== 'string' ||
      !projectIds.has(task.projectId)
    ) {
      throw new Error(
        'Завдання посилається на неіснуючий проєкт.'
      )
    }

    if (
      task.dueDate != null &&
      task.dueDate !== '' &&
      (
        typeof task.dueDate !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)
      )
    ) {
      throw new Error(
        'Некоректна дата завершення завдання.'
      )
    }

    if (
      task.category != null &&
      typeof task.category !== 'string'
    ) {
      throw new Error('Некоректна категорія завдання.')
    }

    if (
      task.completed != null &&
      typeof task.completed !== 'boolean'
    ) {
      throw new Error('Некоректне поле completed.')
    }

    taskIds.add(task.id)
  }

  const confirmed = window.confirm(
    `Імпортувати ${data.tasks.length} завдань ` +
    `і ${data.projects.length} проєктів?\n\n` +
    'УВАГА: поточні завдання та проєкти буде замінено. ' +
    'Переконайтеся, що резервну копію вже завантажено.'
  )

  if (!confirmed) {
    return {
      cancelled: true
    }
  }

  const taskStore = useTasksStore()
  const projectStore = useProjectsStore()

  const nextProjectId = Math.max(
    0,
    ...data.projects.map((project) => {
      const match = /^project-(\d+)$/.exec(project.id)
      return match ? Number(match[1]) : 0
    })
  ) + 1

  projectStore.$patch({
    projects: data.projects,
    nextProjectId
  })

  taskStore.$patch({
    tasks: data.tasks
  })

  taskStore.resetFilters()

  return {
    cancelled: false,
    taskCount: data.tasks.length,
    projectCount: data.projects.length
  }
}

