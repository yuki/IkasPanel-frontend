export interface StudentAttendancePayload {
  absences: Record<string, number>
  justified: number
}

export async function saveStudentAttendance(
  evaluationId: number,
  studentId: number,
  payload: StudentAttendancePayload
): Promise<void> {
  const response = await fetch(
    `/api/evaluations/${evaluationId}/students/${studentId}/attendance`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'same-origin',
      body: JSON.stringify(payload)
    }
  )

  if (!response.ok) {
    throw new Error(`Error al guardar la asistencia (${response.status})`)
  }
}