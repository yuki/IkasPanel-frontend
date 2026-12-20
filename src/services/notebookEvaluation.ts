export function getNotebookEvaluationKey(evaluation: string) {
  switch (evaluation.toLowerCase()) {
    case 'e1': return 'notebookE1'
    case 'e2': return 'notebookE2'
    case 'e3': return 'notebookE3'
    default: return undefined
  }
}
