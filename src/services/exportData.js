
import { useTasksStore } from '../store/tasks'
import { useProjectsStore } from '../store/projects'

export function exportTaskFlowData() {
  const taskStore = useTasksStore()
  const projectStore = useProjectsStore()

  const exportData = {
    exportedAt: new Date().toISOString(),
    tasks: JSON.parse(JSON.stringify(taskStore.tasks)),
    projects: JSON.parse(JSON.stringify(projectStore.projects))
  }

  const json = JSON.stringify(exportData, null, 2)

  const blob = new Blob([json], {
    type: 'application/json;charset=utf-8'
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  const date = new Date().toISOString().slice(0, 10)

  link.href = url
  link.download = `taskflow-backup-${date}.json`

  document.body.appendChild(link)
  link.click()
  link.remove()

  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
}
