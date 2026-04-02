export type Role = 'admin' | 'student' | 'tutor';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  pathway?: 'gmn' | 'nnn';
  avatar?: string;
  location?: string;
  createdAt?: string;
  status?: 'active' | 'inactive';
}

export interface Course {
  id: string;
  title: string;
  description: string;
  phase: 'rooting' | 'blueprint' | 'skills';
  track: 'digital' | 'handson';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  thumbnail?: string;
  lessons?: Lesson[];
}

export interface Lesson {
  id: string;
  title: string;
  content: string;
  type: 'video' | 'audio' | 'text';
  mediaUrl?: string;
}

export interface UserProgress {
  id: string;
  userId: string;
  courseId: string;
  completedLessons: string[];
  isCompleted: boolean;
  completedAt?: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  message: string;
  status: 'pending' | 'in-progress' | 'resolved';
  createdAt: string;
  assignedTo?: string;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  questions: QuizQuestion[];
  passingScore: number;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface QuizResult {
  id: string;
  userId: string;
  quizId: string;
  score: number;
  passed: boolean;
  completedAt: string;
}

export interface MentorshipRequest {
  id: string;
  userId: string;
  userName: string;
  tutorId?: string;
  tutorName?: string;
  category: 'personal' | 'financial' | 'marital' | 'career' | 'other';
  status: 'pending' | 'active' | 'completed';
  message: string;
  createdAt: string;
}
