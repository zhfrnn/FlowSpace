export interface ClassSchedule {
  id: string
  user_id: string
  subject_id: string | null
  day_of_week: number
  start_time: string
  end_time: string
  room: string | null
  created_at: string
}

export interface ClassScheduleWithSubject extends ClassSchedule {
  subject: { name: string; color: string } | null
}

export interface CreateClassScheduleInput {
  subject_id?: string
  day_of_week: number
  start_time: string
  end_time: string
  room?: string
}