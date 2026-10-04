"use client"

import { motion } from "framer-motion"
import { GraduationCap, User, Clock, FileText } from "lucide-react"

const courses = [
  {
    name: "Data Structures & Algorithms",
    credits: 4,
    grade: "A-",
    professor: "Ms. Sarah Chen",
    schedule: "Mon/Wed 10:00",
    assignment: "Hash Table Analysis",
    weight: "20%",
    deadline: "Due in 3 days",
    progress: 65,
    color: "bg-primary-light",
  },
  {
    name: "Organic Chemistry II",
    credits: 3,
    grade: "B+",
    professor: "Mr. James Park",
    schedule: "Tue/Thu 14:00",
    assignment: "Lab Report: Stereochemistry",
    weight: "15%",
    deadline: "Due in 5 days",
    progress: 42,
    color: "bg-warning",
  },
  {
    name: "Linear Algebra",
    credits: 4,
    grade: "A",
    professor: "Mrs. Maria Rodriguez",
    schedule: "Mon/Wed/Fri 09:00",
    assignment: "Problem Set 7",
    weight: "10%",
    deadline: "Due tomorrow",
    progress: 88,
    color: "bg-info",
  },
]

export function AcademicSection() {
  return (
    <section id="academic" className="py-24 sm:py-32">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <span className="text-[11px] uppercase tracking-[0.18em] text-primary-light font-medium">
            School-Grade Productivity
          </span>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-text tracking-tight">
            Built for Academic Rigor
          </h2>
          <p className="mt-4 text-base text-text-secondary max-w-2xl">
            FlowSpace connects daily tasks with school syllabus management. Track courses, assignments, grades, and deadlines in one place.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {courses.map((course) => (
            <div
              key={course.name}
              className="p-5 rounded-xl bg-card border border-border hover:border-primary-light/20 transition-colors"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <GraduationCap className="w-3.5 h-3.5 text-primary-light" />
                    <span className="text-[10px] text-text-tertiary">{course.credits} credits</span>
                  </div>
                  <h3 className="text-sm font-semibold text-text leading-snug">{course.name}</h3>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-xs font-bold text-primary-light shrink-0">
                  {course.grade}
                </span>
              </div>

              <div className="space-y-1.5 mb-4">
                <div className="flex items-center gap-2 text-xs text-text-secondary">
                  <User className="w-3 h-3 shrink-0" />
                  <span className="truncate">{course.professor}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-text-secondary">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span className="truncate">{course.schedule}</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-background/60 border border-border/40 mb-4">
                <div className="flex items-center gap-1.5 mb-1">
                  <FileText className="w-3 h-3 text-text-tertiary" />
                  <span className="text-[10px] text-text-tertiary">Current assignment</span>
                </div>
                <p className="text-xs text-text font-medium">{course.assignment}</p>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[10px] text-text-tertiary">Weight: {course.weight}</span>
                  <span className="text-[10px] font-medium text-primary-light">{course.deadline}</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-text-tertiary">Course progress</span>
                  <span className="text-[10px] text-text-secondary font-medium">{course.progress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-border overflow-hidden">
                  <div
                    className={`h-full rounded-full ${course.color} transition-all duration-500`}
                    style={{ width: `${course.progress}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
