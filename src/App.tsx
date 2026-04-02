/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Heart, Sprout, Globe, Moon, Sun, ArrowLeft, 
  LayoutDashboard, GraduationCap, BarChart3, UserCircle, 
  Users, BookOpen, Award, Bell, HelpCircle, Settings,
  LogOut, Plus, Edit, Trash2, CheckCircle, Search,
  Filter, Video, Mic, FileText, Download, ChevronRight,
  TrendingUp, Map, MapPin, MessageSquare, Calendar, Star, Sparkles,
  LogIn, UserPlus, ShieldCheck, ShieldAlert, UserMinus, X, Camera, Loader2,
  ChevronUp, ChevronDown, Music
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CountUp } from './components/CountUp';
import { AIMentor } from './components/AIMentor';
import { generateCertificate } from './lib/certificate';
import { cn } from './lib/utils';
import { Role, User, Course, Lesson, UserProgress, Quiz, MentorshipRequest, SupportTicket } from './types';
import { useAuth } from './AuthContext';
import { signInWithGoogle, logout as firebaseLogout, db, handleFirestoreError, OperationType, storage } from './lib/firebase';
import { collection, onSnapshot, query, where, doc, updateDoc, deleteDoc, addDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';

// --- MOCK DATA ---
const INITIAL_COURSES: Course[] = [
  {
    id: '1',
    title: 'Identity Clarity & Purpose',
    description: 'Discover who you are and your unique contribution to the world.',
    phase: 'rooting',
    track: 'digital',
    level: 'Beginner',
    lessons: [
      { id: 'l1', title: 'The Power of Identity', content: '...', type: 'video' },
      { id: 'l2', title: 'Defining Your Values', content: '...', type: 'text' }
    ]
  },
  {
    id: '2',
    title: 'Digital Literacy for Impact',
    description: 'Master the tools of the modern world to amplify your voice.',
    phase: 'skills',
    track: 'digital',
    level: 'Intermediate',
    lessons: []
  }
];

export default function App() {
  const { user, loading: authLoading, isAuthReady } = useAuth();
  const [screen, setScreen] = useState<'landing' | 'login' | 'app'>('landing');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeTab, setActiveTab] = useState('home');
  const [courses, setCourses] = useState<Course[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseFormErrors, setCourseFormErrors] = useState<Record<string, string>>({});
  const [courseDescription, setCourseDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploadingLessonId, setUploadingLessonId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [currentLessons, setCurrentLessons] = useState<Lesson[]>([]);
  const [allProgress, setAllProgress] = useState<UserProgress[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [mentorshipRequests, setMentorshipRequests] = useState<MentorshipRequest[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isMentorshipModalOpen, setIsMentorshipModalOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [activeMentorship, setActiveMentorship] = useState<MentorshipRequest | null>(null);

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  // Stats for landing page
  const [stats, setStats] = useState({
    womenEnrolled: 12500,
    skillsCourses: 48,
    africanCountries: 22,
    certificatesIssued: 8900
  });

  useEffect(() => {
    if (isAuthReady) {
      if (user) {
        setScreen('app');
      } else {
        setScreen('landing');
      }
    }
  }, [user, isAuthReady]);

  useEffect(() => {
    if (!isAuthReady || !user) return;

    const q = collection(db, 'courses');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const coursesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
      setCourses(coursesData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'courses');
    });

    return () => unsubscribe();
  }, [user, isAuthReady]);

  useEffect(() => {
    if (!isAuthReady || user?.role !== 'admin') return;

    const q = collection(db, 'users');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      setAllUsers(usersData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    return () => unsubscribe();
  }, [user, isAuthReady]);

  useEffect(() => {
    if (!isAuthReady || !user) return;

    const q = user.role === 'admin' 
      ? collection(db, 'progress') 
      : query(collection(db, 'progress'), where('userId', '==', user.id));
      
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const progressData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProgress));
      if (user.role === 'admin') {
        setAllProgress(progressData);
      } else {
        // For students, we might want to update their specific progress state if we had one,
        // but here we just update allProgress which is used in the UI.
        setAllProgress(progressData);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'progress');
    });

    return () => unsubscribe();
  }, [user, isAuthReady]);

  useEffect(() => {
    if (!isAuthReady || !user) return;

    const q = collection(db, 'quizzes');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const quizzesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Quiz));
      setQuizzes(quizzesData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'quizzes');
    });

    return () => unsubscribe();
  }, [user, isAuthReady]);

  useEffect(() => {
    if (!isAuthReady || !user) return;

    const q = user.role === 'admin'
      ? collection(db, 'mentorship_requests')
      : query(collection(db, 'mentorship_requests'), where('userId', '==', user.id));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requestsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MentorshipRequest));
      setMentorshipRequests(requestsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'mentorship_requests');
    });

    return () => unsubscribe();
  }, [user, isAuthReady]);

  useEffect(() => {
    if (!isAuthReady || !user) return;

    const q = user.role === 'admin'
      ? collection(db, 'support_tickets')
      : query(collection(db, 'support_tickets'), where('userId', '==', user.id));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ticketsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SupportTicket));
      setSupportTickets(ticketsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'support_tickets');
    });

    return () => unsubscribe();
  }, [user, isAuthReady]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    await firebaseLogout();
    setScreen('landing');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-magenta border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // --- RENDERERS ---

  const renderLanding = () => (
    <div className="bg-bg min-h-screen">
      <nav className="sticky top-0 z-50 bg-bg/90 backdrop-blur-md border-b border-border px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-magenta rounded-xl flex items-center justify-center text-white font-display font-bold text-xl shadow-lg">W</div>
          <div className="font-display font-bold text-xl">WODDI <span className="text-magenta">Institute</span></div>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setScreen('login')} className="px-5 py-2 border border-border rounded-xl font-semibold hover:border-magenta hover:text-magenta transition-all">Sign In</button>
          <button onClick={toggleTheme} className="p-2 border border-border rounded-full hover:border-magenta transition-all">
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
      </nav>

      <section className="relative py-20 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_50%,rgba(212,0,106,0.05),transparent_70%)]" />
        <motion.span 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gold-light text-gold rounded-full text-xs font-bold uppercase tracking-widest mb-8 border border-gold/20"
        >
          <Globe size={14} /> Empowering Women Across Africa
        </motion.span>
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-7xl font-display font-bold leading-tight max-w-5xl mx-auto mb-8"
        >
          Become the Woman You Were <br />
          <em className="text-magenta italic">Designed to Be</em> — and Raise a <br />
          Generation That Transforms Nations.
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-lg text-text2 max-w-2xl mx-auto mb-12"
        >
          A structured platform for identity, leadership, family transformation, and legacy building across Africa.
        </motion.p>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-wrap justify-center gap-4"
        >
          <button onClick={handleLogin} className="px-8 py-4 bg-magenta text-white rounded-2xl font-bold shadow-xl shadow-magenta/20 hover:scale-105 transition-all flex items-center gap-2">
            <Heart size={20} /> Good Mother Network (25+)
          </button>
          <button onClick={handleLogin} className="px-8 py-4 bg-lemon text-white rounded-2xl font-bold shadow-xl shadow-lemon/20 hover:scale-105 transition-all flex items-center gap-2">
            <Sprout size={20} /> Nurture NextGen (18-24)
          </button>
        </motion.div>
      </section>

      <section className="py-20 bg-white border-y border-border">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { label: "Women Enrolled", value: stats.womenEnrolled, icon: <Users className="text-magenta" /> },
            { label: "Skills Courses", value: stats.skillsCourses, icon: <BookOpen className="text-lemon" /> },
            { label: "African Countries", value: stats.africanCountries, icon: <Globe className="text-gold" /> },
            { label: "Certificates Issued", value: stats.certificatesIssued, icon: <Award className="text-magenta" /> }
          ].map((s, i) => (
            <div key={i} className="text-center p-6 rounded-3xl bg-bg border border-border">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">{s.icon}</div>
              <div className="text-4xl font-display font-bold mb-1">
                <CountUp end={s.value} />
              </div>
              <div className="text-xs font-bold uppercase tracking-widest text-text3">{s.label}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );

  const renderLogin = () => (
    <div className="min-h-screen bg-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-surface border border-border rounded-3xl p-8 shadow-2xl">
        <button onClick={() => setScreen('landing')} className="mb-8 text-text3 hover:text-magenta flex items-center gap-2 text-sm font-bold">
          <ArrowLeft size={16} /> Back to Home
        </button>
        <h2 className="text-3xl font-display font-bold mb-2">Welcome Back</h2>
        <p className="text-text2 mb-8">Sign in to access your personalized WODDI dashboard</p>
        
        <button 
          onClick={handleLogin}
          className="w-full p-4 rounded-2xl border border-border bg-white hover:border-magenta hover:bg-magenta-light transition-all flex items-center justify-center gap-4 group"
        >
          <div className="w-10 h-10 bg-magenta rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform">
            <LogIn size={20} />
          </div>
          <div className="font-bold">Sign in with Google</div>
        </button>
        
        <p className="mt-6 text-center text-xs text-text3">
          By signing in, you agree to our terms of service and privacy policy.
        </p>
      </div>
    </div>
  );

  const renderApp = () => (
    <div className="min-h-screen bg-bg flex flex-col">
      <header className="sticky top-0 z-50 bg-surface border-b border-border px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-magenta rounded-lg flex items-center justify-center text-white font-display font-bold">W</div>
          <div className="font-display font-bold text-lg hidden md:block">WODDI <span className="text-magenta">Institute</span></div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-surface2 border border-border rounded-full text-xs font-bold">
            <div className={cn("w-2 h-2 rounded-full", user?.pathway === 'gmn' ? 'bg-magenta' : 'bg-lemon')} />
            {user?.pathway === 'gmn' ? 'Good Mother Network' : 'Nurture NextGen'}
          </div>
          <button className="p-2 text-text3 hover:text-magenta"><Bell size={20} /></button>
          <button onClick={toggleTheme} className="p-2 text-text3 hover:text-magenta">
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          <div className="w-8 h-8 bg-magenta rounded-full flex items-center justify-center text-white font-bold text-xs overflow-hidden border border-border">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              user?.name.charAt(0)
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-20 md:w-64 border-r border-border bg-surface flex flex-col">
          <nav className="flex-1 p-4 space-y-2">
            {getNavItems().map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-xl transition-all group",
                  activeTab === item.id ? "bg-magenta text-white shadow-lg shadow-magenta/20" : "text-text2 hover:bg-bg"
                )}
              >
                <div className={cn("transition-transform group-hover:scale-110", activeTab === item.id ? "text-white" : "text-magenta")}>
                  {item.icon}
                </div>
                <span className="hidden md:block font-semibold">{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="p-4 border-t border-border">
            <button onClick={handleLogout} className="w-full flex items-center gap-3 p-3 rounded-xl text-text3 hover:text-red-500 hover:bg-red-50 transition-all">
              <LogOut size={20} />
              <span className="hidden md:block font-semibold">Logout</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {renderActiveTab()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );

  const getNavItems = () => {
    const common = [{ id: 'home', label: 'Dashboard', icon: <LayoutDashboard size={20} /> }];
    if (user?.role === 'admin') {
      return [
        ...common,
        { id: 'users', label: 'User Management', icon: <Users size={20} /> },
        { id: 'courses', label: 'Course Management', icon: <BookOpen size={20} /> },
        { id: 'tutors', label: 'Mentor Management', icon: <ShieldCheck size={20} /> },
        { id: 'certificates-admin', label: 'Certificates', icon: <Award size={20} /> },
        { id: 'support-admin', label: 'Support Tickets', icon: <HelpCircle size={20} /> },
        { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={20} /> },
        { id: 'settings', label: 'Settings', icon: <Settings size={20} /> }
      ];
    }
    if (user?.role === 'tutor') {
      return [
        ...common,
        { id: 'students', label: 'My Students', icon: <Users size={20} /> },
        { id: 'sessions', label: 'Session Management', icon: <Calendar size={20} /> },
        { id: 'feedback', label: 'Assessments', icon: <MessageSquare size={20} /> },
        { id: 'tutor-profile', label: 'Profile', icon: <UserCircle size={20} /> }
      ];
    }
    return [
      ...common,
      { id: 'my-courses', label: 'My Courses', icon: <GraduationCap size={20} /> },
      { id: 'mentorship', label: 'AI Mentorship', icon: <Sparkles size={20} /> },
      { id: 'certificates', label: 'Certificates', icon: <Award size={20} /> },
      { id: 'support', label: 'Helpline', icon: <HelpCircle size={20} /> },
      { id: 'profile', label: 'Profile Settings', icon: <UserCircle size={20} /> }
    ];
  };

  const renderActiveTab = () => {
    if (selectedCourse) return renderCourseView();

    const navItems = getNavItems();
    const isAllowed = navItems.some(item => item.id === activeTab);

    if (!isAllowed && activeTab !== 'home') {
      setActiveTab('home');
      return renderDashboardHome();
    }

    switch (activeTab) {
      case 'home': return renderDashboardHome();
      case 'mentorship': return <div className="max-w-2xl mx-auto"><h2 className="text-3xl font-display font-bold mb-6">AI Mentorship</h2><AIMentor /></div>;
      case 'my-courses': return renderStudentCourses();
      case 'certificates': return renderCertificates();
      case 'certificates-admin': return renderAdminCertificates();
      case 'analytics': return renderAdminAnalytics();
      case 'courses': return renderAdminCourses();
      case 'users': return renderAdminUsers();
      case 'tutors': return renderAdminTutors();
      case 'support': return renderStudentSupport();
      case 'support-admin': return renderAdminSupport();
      case 'profile': return renderProfile();
      case 'tutor-profile': return renderTutorProfile();
      case 'settings': return renderAdminSettings();
      case 'students': return renderTutorStudents();
      case 'sessions': return renderTutorSessions();
      case 'feedback': return renderTutorFeedback();
      default: return <div className="text-center py-20 text-text3">Module coming soon...</div>;
    }
  };

  const renderDashboardHome = () => {
    if (user?.role === 'admin') return renderAdminDashboard();
    if (user?.role === 'tutor') return renderTutorDashboard();
    return renderStudentDashboard();
  };

  const renderStudentDashboard = () => {
    const studentProgress = allProgress.filter(p => p.userId === user?.id);
    const enrolledCourses = courses.filter(c => studentProgress.some(p => p.courseId === c.id));
    const completedLessonsCount = studentProgress.reduce((acc, curr) => acc + curr.completedLessons.length, 0);
    const certificatesCount = studentProgress.filter(p => p.isCompleted).length;

    return (
      <div className="space-y-8 animate-fade-in">
        {/* Welcome & Profile Summary */}
        <div className="relative overflow-hidden bg-magenta rounded-[2.5rem] p-8 md:p-12 text-white shadow-2xl shadow-magenta/20">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-lemon/20 rounded-full -ml-24 -mb-24 blur-2xl" />
          
          <div className="relative flex flex-col md:flex-row items-center gap-8">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-white/20 p-1 bg-white/10 backdrop-blur-sm shadow-xl">
              <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-magenta text-3xl md:text-4xl font-display font-bold overflow-hidden">
                {user?.avatar ? (
                  <img src={user.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  user?.name.charAt(0)
                )}
              </div>
            </div>
            <div className="text-center md:text-left flex-1">
              <h2 className="text-3xl md:text-5xl font-display font-bold mb-2 tracking-tight">
                Welcome back, {user?.name.split(' ')[0]}!
              </h2>
              <div className="flex flex-wrap justify-center md:justify-start gap-4 text-white/80 font-medium">
                <div className="flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
                  <MapPin size={16} /> {user?.location || 'WODDI Institute'}
                </div>
                <div className="flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
                  <GraduationCap size={16} /> {user?.pathway === 'gmn' ? 'GMN Pathway' : 'NNN Pathway'}
                </div>
                <div className="flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
                  <Calendar size={16} /> Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Recently'}
                </div>
              </div>
            </div>
            <div className="hidden lg:block">
              <button 
                onClick={() => setActiveTab('my-courses')}
                className="px-8 py-4 bg-white text-magenta rounded-2xl font-bold shadow-xl hover:scale-105 transition-transform active:scale-95"
              >
                Continue Learning
              </button>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { id: 'my-courses', label: 'My Courses', icon: <BookOpen />, color: 'bg-magenta text-magenta' },
            { id: 'mentorship', label: 'AI Mentor', icon: <Sparkles />, color: 'bg-lemon text-lemon' },
            { id: 'certificates', label: 'Certificates', icon: <Award />, color: 'bg-gold text-gold' },
            { id: 'support', label: 'Helpline', icon: <HelpCircle />, color: 'bg-blue-500 text-blue-500' }
          ].map((link) => (
            <button
              key={link.id}
              onClick={() => setActiveTab(link.id)}
              className="flex flex-col items-center gap-3 p-4 bg-surface border border-border rounded-3xl hover:border-magenta transition-all group shadow-sm"
            >
              <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center bg-opacity-10 group-hover:scale-110 transition-transform", link.color)}>
                {link.icon}
              </div>
              <span className="font-bold text-sm text-text2">{link.label}</span>
            </button>
          ))}
        </div>

        {/* Progress Overview & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Progress Overview */}
            <div className="bg-surface border border-border rounded-[2rem] p-8 shadow-sm">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-display font-bold">Learning Progress</h3>
                <div className="text-magenta font-bold text-sm bg-magenta/10 px-4 py-1 rounded-full">Phase 1: Rooting</div>
              </div>
              
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm font-bold mb-2">
                    <span className="text-text2">Overall Completion</span>
                    <span className="text-magenta">45%</span>
                  </div>
                  <div className="w-full bg-bg h-4 rounded-full overflow-hidden border border-border p-1">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: '45%' }}
                      className="h-full bg-magenta rounded-full shadow-lg shadow-magenta/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                  <div className="p-4 bg-bg rounded-2xl border border-border">
                    <div className="text-2xl font-display font-bold text-magenta mb-1">{enrolledCourses.length}</div>
                    <div className="text-xs font-bold text-text3 uppercase tracking-wider">Active Courses</div>
                  </div>
                  <div className="p-4 bg-bg rounded-2xl border border-border">
                    <div className="text-2xl font-display font-bold text-lemon mb-1">{completedLessonsCount}</div>
                    <div className="text-xs font-bold text-text3 uppercase tracking-wider">Lessons Done</div>
                  </div>
                  <div className="p-4 bg-bg rounded-2xl border border-border">
                    <div className="text-2xl font-display font-bold text-gold mb-1">{certificatesCount}</div>
                    <div className="text-xs font-bold text-text3 uppercase tracking-wider">Certificates</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enrolled Courses */}
            <div className="bg-surface border border-border rounded-[2rem] p-8 shadow-sm">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-display font-bold">Enrolled Courses</h3>
                <button 
                  onClick={() => setActiveTab('my-courses')}
                  className="text-magenta font-bold text-sm hover:underline"
                >
                  View All
                </button>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {enrolledCourses.length > 0 ? enrolledCourses.slice(0, 4).map(course => {
                  const progress = studentProgress.find(p => p.courseId === course.id);
                  const percent = progress ? Math.round((progress.completedLessons.length / (course.lessons?.length || 1)) * 100) : 0;
                  
                  return (
                    <div 
                      key={course.id}
                      onClick={() => setSelectedCourse(course)}
                      className="group p-4 bg-bg rounded-2xl border border-border hover:border-magenta transition-all cursor-pointer"
                    >
                      <div className="aspect-video bg-white rounded-xl mb-4 overflow-hidden border border-border relative">
                        {course.thumbnail ? (
                          <img src={course.thumbnail} className="w-full h-full object-cover group-hover:scale-110 transition-transform" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-magenta/20"><BookOpen size={48} /></div>
                        )}
                        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-[10px] font-bold text-magenta border border-magenta/20">
                          {course.level}
                        </div>
                      </div>
                      <h4 className="font-bold text-sm mb-3 line-clamp-1 group-hover:text-magenta transition-colors">{course.title}</h4>
                      <div className="flex items-center justify-between text-[10px] font-bold text-text3 mb-2">
                        <span>Progress</span>
                        <span>{percent}%</span>
                      </div>
                      <div className="w-full bg-border h-1.5 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          className="bg-magenta h-full rounded-full"
                        />
                      </div>
                    </div>
                  );
                }) : (
                  <div className="col-span-full py-12 text-center bg-bg rounded-2xl border border-dashed border-border">
                    <BookOpen size={48} className="mx-auto text-text3 mb-4 opacity-20" />
                    <p className="text-text3 font-medium">You haven't enrolled in any courses yet.</p>
                    <button 
                      onClick={() => setActiveTab('my-courses')}
                      className="mt-4 text-magenta font-bold hover:underline"
                    >
                      Browse Courses
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar: AI Mentor & Quick Actions */}
          <div className="space-y-8">
            <div className="bg-surface border border-border rounded-[2rem] p-8 shadow-sm h-full flex flex-col">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-magenta/10 text-magenta rounded-xl flex items-center justify-center">
                  <Sparkles size={20} />
                </div>
                <h3 className="text-xl font-display font-bold">AI Mentor</h3>
              </div>
              <div className="flex-1 bg-bg rounded-2xl border border-border overflow-hidden flex flex-col min-h-[400px]">
                <div className="p-4 bg-magenta/5 border-b border-border">
                  <p className="text-xs font-medium text-text2 italic">"How can I help you with your learning journey today?"</p>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-border text-xs text-text2 shadow-sm max-w-[85%]">
                    Hello! I'm your WODDI AI Mentor. You can ask me questions about your courses or for career advice.
                  </div>
                </div>
                <div className="p-4 bg-white border-t border-border">
                  <button 
                    onClick={() => setActiveTab('mentorship')}
                    className="w-full py-3 bg-magenta text-white rounded-xl font-bold text-sm shadow-lg shadow-magenta/20 hover:scale-[1.02] transition-transform"
                  >
                    Start Full Chat
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminDashboard = () => {
    const adminStats = [
      { label: "Total Students", value: allUsers.filter(u => u.role === 'student').length, icon: <Users className="text-magenta" />, color: "bg-magenta-light" },
      { label: "Total Tutors", value: allUsers.filter(u => u.role === 'tutor').length, icon: <ShieldCheck className="text-lemon" />, color: "bg-lemon-light" },
      { label: "Total Courses", value: courses.length, icon: <BookOpen className="text-gold" />, color: "bg-gold-light" },
      { label: "Certificates Issued", value: stats.certificatesIssued, icon: <Award className="text-magenta" />, color: "bg-magenta-light" },
      { label: "Active Users", value: allUsers.filter(u => u.status === 'active').length, icon: <TrendingUp className="text-lemon" />, color: "bg-lemon-light" },
      { label: "Support Tickets", value: supportTickets.filter(t => t.status === 'pending').length, icon: <HelpCircle className="text-gold" />, color: "bg-gold-light" }
    ];

    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-display font-bold">Admin Dashboard</h2>
          <div className="text-sm font-bold text-text3">Welcome back, {user?.name}</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {adminStats.map((s, i) => (
            <div key={i} className="bg-surface border border-border p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", s.color)}>{s.icon}</div>
                <span className="text-xs font-bold text-text3">Live Data</span>
              </div>
              <div className="text-3xl font-display font-bold mb-1">{s.value}</div>
              <div className="text-sm font-bold text-text2">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
            <h3 className="text-xl font-display font-bold mb-6 flex items-center gap-2">
              <Users size={24} className="text-magenta" /> Recent Registrations
            </h3>
            <div className="space-y-4">
              {allUsers.slice(0, 5).map(u => (
                <div key={u.id} className="flex items-center justify-between p-4 bg-bg rounded-2xl border border-border">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-magenta font-bold border border-border overflow-hidden">
                      {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : u.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-sm">{u.name}</div>
                      <div className="text-xs text-text3">{u.email}</div>
                    </div>
                  </div>
                  <div className="text-xs font-bold px-3 py-1 bg-white border border-border rounded-full capitalize">{u.role}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
            <h3 className="text-xl font-display font-bold mb-6 flex items-center gap-2">
              <HelpCircle size={24} className="text-gold" /> Pending Support Tickets
            </h3>
            <div className="space-y-4">
              {supportTickets.filter(t => t.status === 'pending').slice(0, 5).map(t => (
                <div key={t.id} className="p-4 bg-bg rounded-2xl border border-border">
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-bold text-sm">{t.subject}</div>
                    <div className="text-[10px] font-bold px-2 py-0.5 bg-gold-light text-gold rounded-full uppercase">Pending</div>
                  </div>
                  <p className="text-xs text-text2 line-clamp-2 mb-2">{t.message}</p>
                  <div className="flex justify-between items-center text-[10px] text-text3 font-bold">
                    <span>From: {t.userName}</span>
                    <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
              {supportTickets.filter(t => t.status === 'pending').length === 0 && (
                <div className="text-center py-10 text-text3 italic">No pending tickets</div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTutorDashboard = () => {
    const tutorStats = [
      { label: "Assigned Students", value: 12, icon: <Users className="text-magenta" />, color: "bg-magenta-light" },
      { label: "Upcoming Sessions", value: 3, icon: <Calendar className="text-lemon" />, color: "bg-lemon-light" },
      { label: "Pending Requests", value: 5, icon: <MessageSquare className="text-gold" />, color: "bg-gold-light" },
      { label: "Active Courses", value: 4, icon: <BookOpen className="text-magenta" />, color: "bg-magenta-light" }
    ];

    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-display font-bold">Tutor Dashboard</h2>
          <div className="text-sm font-bold text-text3">Welcome back, {user?.name}</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {tutorStats.map((s, i) => (
            <div key={i} className="bg-surface border border-border p-6 rounded-3xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", s.color)}>{s.icon}</div>
              </div>
              <div className="text-3xl font-display font-bold mb-1">{s.value}</div>
              <div className="text-xs font-bold text-text3 uppercase tracking-widest">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
            <h3 className="text-xl font-display font-bold mb-6 flex items-center gap-2">
              <Calendar size={24} className="text-magenta" /> Upcoming Sessions
            </h3>
            <div className="space-y-4">
              {[
                { student: "Sarah Johnson", time: "Today, 2:00 PM", topic: "Identity & Leadership" },
                { student: "Grace Obi", time: "Tomorrow, 10:00 AM", topic: "Career Mentorship" },
                { student: "Mary Ade", time: "Oct 15, 4:00 PM", topic: "Family Transformation" }
              ].map((s, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-bg rounded-2xl border border-border">
                  <div>
                    <div className="font-bold text-sm">{s.student}</div>
                    <div className="text-xs text-magenta font-bold">{s.time}</div>
                    <div className="text-[10px] text-text3">{s.topic}</div>
                  </div>
                  <button className="px-4 py-2 bg-white border border-border rounded-xl text-xs font-bold hover:border-magenta hover:text-magenta transition-all">Join</button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
            <h3 className="text-xl font-display font-bold mb-6 flex items-center gap-2">
              <MessageSquare size={24} className="text-gold" /> Recent Messages
            </h3>
            <div className="space-y-4">
              {mentorshipRequests.slice(0, 3).map((r, i) => (
                <div key={i} className="p-4 bg-bg rounded-2xl border border-border">
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-bold text-sm">{r.userName}</div>
                    <div className="text-[10px] font-bold px-2 py-0.5 bg-magenta-light text-magenta rounded-full uppercase">{r.category}</div>
                  </div>
                  <p className="text-xs text-text2 line-clamp-1">{r.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderStudentCourses = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-display font-bold">My Courses</h2>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-magenta text-white rounded-xl text-sm font-bold">All Tracks</button>
          <button className="px-4 py-2 bg-white border border-border rounded-xl text-sm font-bold">Digital</button>
          <button className="px-4 py-2 bg-white border border-border rounded-xl text-sm font-bold">Hands-on</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {courses.map(c => (
          <div 
            key={c.id} 
            onClick={() => {
              setSelectedCourse(c);
              setSelectedLesson(c.lessons?.[0] || null);
            }}
            className="bg-surface border border-border rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all group cursor-pointer"
          >
            <div className="h-40 bg-magenta-light flex items-center justify-center text-magenta">
              {c.thumbnail ? (
                <img src={c.thumbnail} alt={c.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" referrerPolicy="no-referrer" />
              ) : (
                <BookOpen size={48} className="group-hover:scale-110 transition-transform" />
              )}
            </div>
            <div className="p-6">
              <div className="flex justify-between items-start mb-2">
                <span className="px-3 py-1 bg-bg border border-border rounded-full text-[10px] font-bold uppercase tracking-wider text-text3">{c.phase} Phase</span>
                <span className="text-xs font-bold text-magenta">{c.level}</span>
              </div>
              <h3 className="font-bold text-xl mb-2">{c.title}</h3>
              <div className="text-sm text-text2 mb-6 line-clamp-2" dangerouslySetInnerHTML={{ __html: c.description }} />
              <div className="flex items-center justify-between">
                <div className="flex-1 mr-4">
                  <div className="flex justify-between text-[10px] font-bold uppercase mb-1">
                    <span>Progress</span>
                    <span>{
                      (() => {
                        const prog = allProgress.find(p => p.userId === user?.id && p.courseId === c.id);
                        if (!prog || !c.lessons?.length) return 0;
                        return Math.round((prog.completedLessons.length / c.lessons.length) * 100);
                      })()
                    }%</span>
                  </div>
                  <div className="w-full bg-bg h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-magenta h-full transition-all duration-500" 
                      style={{ 
                        width: `${(() => {
                          const prog = allProgress.find(p => p.userId === user?.id && p.courseId === c.id);
                          if (!prog || !c.lessons?.length) return 0;
                          return Math.round((prog.completedLessons.length / c.lessons.length) * 100);
                        })()}%` 
                      }} 
                    />
                  </div>
                </div>
                <button className="p-3 bg-magenta text-white rounded-xl hover:bg-magenta-dark transition-colors"><ChevronRight size={20} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderCourseView = () => {
    if (!selectedCourse || !user) return null;

    const userProgress = allProgress.find(p => p.userId === user.id && p.courseId === selectedCourse.id);
    const completedLessons = userProgress?.completedLessons || [];
    const progressPercentage = selectedCourse.lessons?.length 
      ? Math.round((completedLessons.length / selectedCourse.lessons.length) * 100) 
      : 0;

    const toggleLessonComplete = async (lessonId: string) => {
      const isCompleted = completedLessons.includes(lessonId);
      const newCompletedLessons = isCompleted 
        ? completedLessons.filter(id => id !== lessonId)
        : [...completedLessons, lessonId];
      
      const isCourseCompleted = selectedCourse.lessons?.length === newCompletedLessons.length;

      try {
        if (userProgress) {
          await updateDoc(doc(db, 'progress', userProgress.id), {
            completedLessons: newCompletedLessons,
            isCompleted: isCourseCompleted,
            completedAt: isCourseCompleted ? new Date().toISOString() : null
          });
        } else {
          await addDoc(collection(db, 'progress'), {
            userId: user.id,
            courseId: selectedCourse.id,
            completedLessons: newCompletedLessons,
            isCompleted: isCourseCompleted,
            completedAt: isCourseCompleted ? new Date().toISOString() : null
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'progress');
      }
    };

    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <button 
            onClick={() => setSelectedCourse(null)}
            className="flex items-center gap-2 text-text3 hover:text-magenta transition-colors font-bold"
          >
            <ArrowLeft size={20} /> Back to Courses
          </button>
          <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
              <div className="text-[10px] font-bold uppercase text-text3">Course Progress</div>
              <div className="text-sm font-bold text-magenta">{progressPercentage}% Complete</div>
            </div>
            <div className="w-32 h-2 bg-bg border border-border rounded-full overflow-hidden hidden md:block">
              <div className="bg-magenta h-full transition-all duration-500" style={{ width: `${progressPercentage}%` }} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-surface border border-border rounded-3xl overflow-hidden shadow-sm">
              {selectedLesson?.type === 'video' ? (
                <div className="aspect-video bg-black flex items-center justify-center relative overflow-hidden group">
                  {selectedLesson.mediaUrl ? (
                    <video 
                      src={selectedLesson.mediaUrl} 
                      controls 
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-white flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm">
                        <Video size={32} className="text-white/50" />
                      </div>
                      <p className="text-sm font-bold text-white/50">Video content coming soon</p>
                    </div>
                  )}
                </div>
              ) : selectedLesson?.type === 'audio' ? (
                <div className="p-12 bg-magenta-light flex flex-col items-center gap-6">
                  <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center text-magenta shadow-xl">
                    <Music size={40} />
                  </div>
                  {selectedLesson.mediaUrl && (
                    <audio src={selectedLesson.mediaUrl} controls className="w-full max-w-md" />
                  )}
                </div>
              ) : (
                <div className="h-40 bg-magenta-light flex items-center justify-center text-magenta">
                  <FileText size={48} />
                </div>
              )}

              <div className="p-8">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-3xl font-display font-bold">{selectedLesson?.title || selectedCourse.title}</h2>
                  {selectedLesson && (
                    <button 
                      onClick={() => toggleLessonComplete(selectedLesson.id)}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all",
                        completedLessons.includes(selectedLesson.id) 
                          ? "bg-green-100 text-green-600 border border-green-200" 
                          : "bg-bg border border-border text-text3 hover:border-magenta hover:text-magenta"
                      )}
                    >
                      {completedLessons.includes(selectedLesson.id) ? (
                        <><CheckCircle size={16} /> Completed</>
                      ) : (
                        "Mark as Complete"
                      )}
                    </button>
                  )}
                </div>
                <div className="prose prose-magenta max-w-none text-text2">
                  {selectedLesson?.content ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{selectedLesson.content}</p>
                  ) : (
                    <div dangerouslySetInnerHTML={{ __html: selectedCourse.description }} />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-surface border border-border rounded-3xl p-6 shadow-sm">
              <h3 className="font-display font-bold text-xl mb-4">Course Lessons</h3>
              <div className="space-y-2">
                {selectedCourse.lessons?.map((lesson, idx) => (
                  <button
                    key={lesson.id}
                    onClick={() => setSelectedLesson(lesson)}
                    className={cn(
                      "w-full flex items-center gap-3 p-4 rounded-2xl transition-all text-left relative",
                      selectedLesson?.id === lesson.id ? "bg-magenta text-white shadow-lg" : "hover:bg-bg border border-transparent hover:border-border"
                    )}
                  >
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center",
                      selectedLesson?.id === lesson.id ? "bg-white/20" : "bg-surface2 text-magenta"
                    )}>
                      {lesson.type === 'video' ? <Video size={16} /> : lesson.type === 'audio' ? <Music size={16} /> : <FileText size={16} />}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-bold uppercase opacity-60">Lesson {idx + 1}</div>
                      <div className="font-bold text-sm line-clamp-1">{lesson.title}</div>
                    </div>
                    {completedLessons.includes(lesson.id) && (
                      <div className={cn(
                        "absolute -right-1 -top-1 w-5 h-5 rounded-full flex items-center justify-center shadow-sm",
                        selectedLesson?.id === lesson.id ? "bg-white text-magenta" : "bg-green-500 text-white"
                      )}>
                        <CheckCircle size={12} />
                      </div>
                    )}
                    {selectedLesson?.id === lesson.id && <ChevronRight size={16} />}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-lemon-light border border-lemon/20 rounded-3xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-lemon shadow-sm">
                  <Sparkles size={20} />
                </div>
                <h4 className="font-bold text-lemon">AI Tutor Tip</h4>
              </div>
              <p className="text-xs text-lemon-dark font-medium leading-relaxed">
                "Focus on the core values lesson. It's the foundation of everything we'll build in this phase!"
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCertificates = () => (
    <div className="space-y-8">
      <h2 className="text-3xl font-display font-bold">My Certificates</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { id: 'c1', course: 'Identity Clarity & Purpose', date: 'Oct 12, 2025' },
          { id: 'c2', course: 'Basic Digital Literacy', date: 'Dec 05, 2025' }
        ].map(c => (
          <div key={c.id} className="bg-surface border border-border rounded-3xl p-6 flex items-center gap-6">
            <div className="w-20 h-20 bg-gold-light text-gold rounded-2xl flex items-center justify-center border border-gold/20">
              <Award size={40} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg mb-1">{c.course}</h3>
              <p className="text-xs text-text3 mb-4">Completed on {c.date}</p>
              <button 
                onClick={() => generateCertificate(user?.name || 'Student', c.course, c.date)}
                className="px-4 py-2 bg-magenta text-white rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-magenta-dark transition-all"
              >
                <Download size={14} /> Download PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAdminAnalytics = () => {
    const completionData = courses.map(course => {
      const courseProgress = allProgress.filter(p => p.courseId === course.id);
      const totalStudents = courseProgress.length;
      const completedStudents = courseProgress.filter(p => p.isCompleted).length;
      const percentage = totalStudents > 0 ? Math.round((completedStudents / totalStudents) * 100) : 0;
      
      return {
        name: course.title,
        completed: completedStudents,
        total: totalStudents,
        percentage: percentage
      };
    });

    const exportToCSV = () => {
      const headers = ['Course Title', 'Total Students', 'Completed Students', 'Completion Rate (%)'];
      const rows = completionData.map(data => [
        data.name,
        data.total,
        data.completed,
        `${data.percentage}%`
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `course_completion_report_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-display font-bold">Analytics & Reports</h2>
          <button 
            onClick={exportToCSV}
            className="px-6 py-3 bg-magenta text-white rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-magenta/20 hover:bg-magenta-dark transition-all"
          >
            <Download size={20} /> Export CSV Report
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
            <h3 className="font-bold mb-8 flex items-center gap-2 text-xl">
              <TrendingUp size={24} className="text-magenta" /> Course Completion Rates
            </h3>
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45} 
                    textAnchor="end" 
                    interval={0} 
                    height={80}
                    tick={{ fontSize: 10, fontWeight: 600 }}
                  />
                  <YAxis 
                    tickFormatter={(value) => `${value}%`}
                    tick={{ fontSize: 12 }}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: any, name: string) => [name === 'percentage' ? `${value}%` : value, name === 'percentage' ? 'Completion Rate' : name]}
                  />
                  <Bar dataKey="percentage" radius={[8, 8, 0, 0]} barSize={40}>
                    {completionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.percentage > 70 ? '#E91E63' : entry.percentage > 40 ? '#FFD700' : '#FF9800'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
            <h3 className="font-bold mb-8 flex items-center gap-2 text-xl">
              <Users size={24} className="text-lemon" /> Enrollment Breakdown
            </h3>
            <div className="space-y-6">
              {completionData.map((data, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="font-bold text-sm">{data.name}</div>
                      <div className="text-xs text-text3">{data.completed} of {data.total} students completed</div>
                    </div>
                    <div className="text-lg font-display font-bold text-magenta">{data.percentage}%</div>
                  </div>
                  <div className="w-full bg-bg h-3 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${data.percentage}%` }}
                      transition={{ duration: 1, delay: idx * 0.1 }}
                      className="bg-magenta h-full rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminTutors = () => {
    const tutors = allUsers.filter(u => u.role === 'tutor');
    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-display font-bold">Mentor Management</h2>
          <button 
            onClick={() => { setEditingUser(null); setFormErrors({}); setIsUserModalOpen(true); }}
            className="px-6 py-3 bg-magenta text-white rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-magenta/20"
          >
            <Plus size={20} /> Add New Tutor
          </button>
        </div>

        <div className="bg-surface border border-border rounded-3xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg border-b border-border">
                <th className="p-4 text-xs font-bold uppercase text-text3">Tutor</th>
                <th className="p-4 text-xs font-bold uppercase text-text3">Status</th>
                <th className="p-4 text-xs font-bold uppercase text-text3">Assigned Students</th>
                <th className="p-4 text-xs font-bold uppercase text-text3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tutors.map(t => (
                <tr key={t.id} className="hover:bg-bg transition-all">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-magenta text-white rounded-full flex items-center justify-center font-bold overflow-hidden border border-border">
                        {t.avatar ? <img src={t.avatar} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : t.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-sm">{t.name}</div>
                        <div className="text-xs text-text3">{t.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase",
                      t.status === 'active' ? "bg-lemon-light text-lemon" : "bg-red-100 text-red-600"
                    )}>{t.status}</span>
                  </td>
                  <td className="p-4 text-sm font-bold">12</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => { setEditingUser(t); setFormErrors({}); setIsUserModalOpen(true); }} className="p-2 text-text3 hover:text-magenta"><Edit size={18} /></button>
                      <button className="p-2 text-text3 hover:text-red-500"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderAdminCertificates = () => {
    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-display font-bold">Certificate Management</h2>
          <button className="px-6 py-3 bg-magenta text-white rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-magenta/20">
            <Plus size={20} /> Create Template
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface border border-border p-6 rounded-3xl shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2"><Award size={20} className="text-magenta" /> Total Issued</h3>
            <div className="text-3xl font-display font-bold">{stats.certificatesIssued}</div>
          </div>
          <div className="bg-surface border border-border p-6 rounded-3xl shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2"><CheckCircle size={20} className="text-lemon" /> Auto-Generated</h3>
            <div className="text-3xl font-display font-bold">8,450</div>
          </div>
          <div className="bg-surface border border-border p-6 rounded-3xl shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2"><ShieldCheck size={20} className="text-gold" /> Pending Approval</h3>
            <div className="text-3xl font-display font-bold">45</div>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-border">
            <h3 className="font-display font-bold text-xl">Recent Issuances</h3>
          </div>
          <div className="divide-y divide-border">
            {[
              { student: "Sarah Johnson", course: "Identity & Purpose", date: "Oct 1, 2024" },
              { student: "Mary Ade", course: "Financial Literacy", date: "Sep 28, 2024" },
              { student: "Grace Obi", course: "Leadership Hub", date: "Sep 25, 2024" }
            ].map((c, i) => (
              <div key={i} className="p-4 flex items-center justify-between hover:bg-bg transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gold-light text-gold rounded-full flex items-center justify-center font-bold overflow-hidden"><Award size={20} /></div>
                  <div>
                    <div className="font-bold text-sm">{c.student}</div>
                    <div className="text-xs text-text3">{c.course}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-text3">{c.date}</span>
                  <button className="p-2 text-magenta hover:bg-magenta-light rounded-lg transition-all"><Download size={18} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderAdminSupport = () => {
    return (
      <div className="space-y-8">
        <h2 className="text-3xl font-display font-bold">Helpline & Support</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface border border-border p-6 rounded-3xl shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2"><HelpCircle size={20} className="text-magenta" /> Pending</h3>
            <div className="text-3xl font-display font-bold">{supportTickets.filter(t => t.status === 'pending').length}</div>
          </div>
          <div className="bg-surface border border-border p-6 rounded-3xl shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2"><TrendingUp size={20} className="text-gold" /> In Progress</h3>
            <div className="text-3xl font-display font-bold">{supportTickets.filter(t => t.status === 'in-progress').length}</div>
          </div>
          <div className="bg-surface border border-border p-6 rounded-3xl shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2"><CheckCircle size={20} className="text-lemon" /> Resolved</h3>
            <div className="text-3xl font-display font-bold">{supportTickets.filter(t => t.status === 'resolved').length}</div>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-3xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg border-b border-border">
                <th className="p-4 text-xs font-bold uppercase text-text3">Student</th>
                <th className="p-4 text-xs font-bold uppercase text-text3">Subject</th>
                <th className="p-4 text-xs font-bold uppercase text-text3">Status</th>
                <th className="p-4 text-xs font-bold uppercase text-text3">Date</th>
                <th className="p-4 text-xs font-bold uppercase text-text3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {supportTickets.map(t => (
                <tr key={t.id} className="hover:bg-bg transition-all">
                  <td className="p-4 font-bold text-sm">{t.userName}</td>
                  <td className="p-4 text-sm">{t.subject}</td>
                  <td className="p-4">
                    <select 
                      value={t.status}
                      onChange={async (e) => {
                        try {
                          await updateDoc(doc(db, 'support_tickets', t.id), { status: e.target.value });
                        } catch (error) {
                          handleFirestoreError(error, OperationType.WRITE, 'support_tickets');
                        }
                      }}
                      className={cn(
                        "text-[10px] font-bold px-3 py-1 rounded-full uppercase outline-none",
                        t.status === 'pending' ? "bg-red-100 text-red-600" : 
                        t.status === 'in-progress' ? "bg-blue-100 text-blue-600" : "bg-green-100 text-green-600"
                      )}
                    >
                      <option value="pending">Pending</option>
                      <option value="in-progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </td>
                  <td className="p-4 text-xs text-text3">{new Date(t.createdAt).toLocaleDateString()}</td>
                  <td className="p-4">
                    <button className="p-2 text-magenta hover:bg-magenta-light rounded-lg transition-all font-bold text-xs">View Details</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderAdminSettings = () => {
    return (
      <div className="space-y-8 max-w-4xl">
        <h2 className="text-3xl font-display font-bold">App Configuration</h2>
        
        <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm space-y-8">
          <section className="space-y-4">
            <h3 className="font-bold text-lg flex items-center gap-2"><Settings size={20} className="text-magenta" /> Brand Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase text-text3 mb-1">Institute Name</label>
                <input type="text" defaultValue="WODDI Institute" className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-text3 mb-1">Primary Color</label>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-magenta rounded-xl" />
                  <input type="text" defaultValue="#D4006A" className="flex-1 p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta" />
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="font-bold text-lg flex items-center gap-2"><Globe size={20} className="text-lemon" /> Localization</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase text-text3 mb-1">Default Language</label>
                <select className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta">
                  <option>English</option>
                  <option>French</option>
                  <option>Swahili</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-text3 mb-1">Timezone</label>
                <select className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta">
                  <option>GMT+1 (Lagos)</option>
                  <option>GMT+0 (Accra)</option>
                  <option>GMT+3 (Nairobi)</option>
                </select>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="font-bold text-lg flex items-center gap-2"><ShieldCheck size={20} className="text-gold" /> Security & Access</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-bg rounded-2xl border border-border">
                <div>
                  <div className="font-bold text-sm">Self-Registration</div>
                  <div className="text-xs text-text3">Allow new students to sign up without approval</div>
                </div>
                <div className="w-12 h-6 bg-magenta rounded-full relative cursor-pointer">
                  <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-bg rounded-2xl border border-border">
                <div>
                  <div className="font-bold text-sm">Tutor Moderation</div>
                  <div className="text-xs text-text3">All tutor uploads must be approved by an admin</div>
                </div>
                <div className="w-12 h-6 bg-border rounded-full relative cursor-pointer">
                  <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full" />
                </div>
              </div>
            </div>
          </section>

          <div className="pt-4">
            <button className="px-8 py-4 bg-magenta text-white rounded-2xl font-bold shadow-lg shadow-magenta/20 hover:bg-magenta-dark transition-all">Save Configuration</button>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminUsers = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-display font-bold">User Management</h2>
        <button 
          onClick={() => { setEditingUser(null); setFormErrors({}); setIsUserModalOpen(true); }}
          className="px-6 py-3 bg-magenta text-white rounded-2xl font-bold flex items-center gap-2"
        >
          <UserPlus size={20} /> Add New User
        </button>
      </div>

      <div className="bg-surface border border-border rounded-3xl overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-bg border-b border-border">
            <tr>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">User</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Role</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Pathway</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Status</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {allUsers.map(u => (
              <tr key={u.id} className="hover:bg-bg transition-all">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-magenta-light text-magenta rounded-full flex items-center justify-center font-bold overflow-hidden border border-border">
                      {u.avatar ? (
                        <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        u.name.charAt(0)
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-sm">{u.name}</div>
                      <div className="text-xs text-text3">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <span className={cn(
                    "px-2 py-1 rounded text-[10px] font-bold uppercase",
                    u.role === 'admin' ? 'bg-purple-100 text-purple-600' :
                    u.role === 'tutor' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'
                  )}>{u.role}</span>
                </td>
                <td className="p-4">
                  <span className="text-xs font-semibold uppercase text-text2">{u.pathway || 'N/A'}</span>
                </td>
                <td className="p-4">
                  <span className={cn(
                    "px-2 py-1 rounded text-[10px] font-bold uppercase",
                    u.status === 'inactive' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                  )}>{u.status || 'active'}</span>
                </td>
                <td className="p-4">
                  <div className="flex gap-2">
                    <button 
                      onClick={() => { setEditingUser(u); setFormErrors({}); setIsUserModalOpen(true); }}
                      className="p-2 text-text3 hover:text-magenta transition-colors"
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={async () => {
                        const newStatus = u.status === 'inactive' ? 'active' : 'inactive';
                        await updateDoc(doc(db, 'users', u.id), { status: newStatus });
                      }}
                      className={cn(
                        "p-2 transition-colors",
                        u.status === 'inactive' ? "text-green-500 hover:text-green-700" : "text-red-500 hover:text-red-700"
                      )}
                      title={u.status === 'inactive' ? "Activate" : "Deactivate"}
                    >
                      {u.status === 'inactive' ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
                    </button>
                    <button 
                      onClick={async () => {
                        if (confirm(`Are you sure you want to delete ${u.name}?`)) {
                          await deleteDoc(doc(db, 'users', u.id));
                        }
                      }}
                      className="p-2 text-text3 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* User Modal */}
      <AnimatePresence>
        {isUserModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-surface w-full max-w-md rounded-3xl p-8 shadow-2xl border border-border"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-display font-bold">
                  {editingUser ? 'Edit User' : 'Add New User'}
                </h3>
                <button onClick={() => setIsUserModalOpen(false)} className="text-text3 hover:text-magenta">
                  <X size={24} />
                </button>
              </div>

              <form 
                key={editingUser?.id || 'new'}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const name = formData.get('name') as string;
                  const email = formData.get('email') as string;
                  const role = formData.get('role') as Role;
                  const pathway = formData.get('pathway') as 'gmn' | 'nnn';
                  const status = formData.get('status') as 'active' | 'inactive';

                  const errors: Record<string, string> = {};
                  if (!name.trim()) errors.name = "Full name is required";
                  if (!email.trim()) errors.email = "Email is required";
                  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Invalid email format";
                  if (!role) errors.role = "Role is required";
                  if (!status) errors.status = "Status is required";
                  if (role === 'student' && !pathway) errors.pathway = "Pathway is required for students";

                  if (Object.keys(errors).length > 0) {
                    setFormErrors(errors);
                    return;
                  }

                  const userData = { name, email, role, pathway, status };

                  try {
                    if (editingUser) {
                      await updateDoc(doc(db, 'users', editingUser.id), userData);
                    } else {
                      const newId = Math.random().toString(36).substring(7);
                      await setDoc(doc(db, 'users', newId), {
                        ...userData,
                        createdAt: new Date().toISOString()
                      });
                    }
                    setIsUserModalOpen(false);
                  } catch (error) {
                    handleFirestoreError(error, OperationType.WRITE, 'users');
                  }
                }} 
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-bold uppercase text-text3 mb-1">Full Name</label>
                  <input 
                    name="name"
                    type="text" 
                    defaultValue={editingUser?.name} 
                    className={cn(
                      "w-full p-3 bg-bg border rounded-xl outline-none focus:border-magenta",
                      formErrors.name ? "border-red-500" : "border-border"
                    )}
                  />
                  {formErrors.name && <p className="text-red-500 text-[10px] mt-1 font-bold">{formErrors.name}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-text3 mb-1">Email</label>
                  <input 
                    name="email"
                    type="email" 
                    defaultValue={editingUser?.email} 
                    className={cn(
                      "w-full p-3 bg-bg border rounded-xl outline-none focus:border-magenta",
                      formErrors.email ? "border-red-500" : "border-border"
                    )}
                  />
                  {formErrors.email && <p className="text-red-500 text-[10px] mt-1 font-bold">{formErrors.email}</p>}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-text3 mb-1">Role</label>
                    <select 
                      name="role"
                      defaultValue={editingUser?.role || 'student'}
                      className={cn(
                        "w-full p-3 bg-bg border rounded-xl outline-none focus:border-magenta",
                        formErrors.role ? "border-red-500" : "border-border"
                      )}
                    >
                      <option value="student">Student</option>
                      <option value="tutor">Tutor</option>
                      <option value="admin">Admin</option>
                    </select>
                    {formErrors.role && <p className="text-red-500 text-[10px] mt-1 font-bold">{formErrors.role}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-text3 mb-1">Pathway</label>
                    <select 
                      name="pathway"
                      defaultValue={editingUser?.pathway || 'gmn'}
                      className={cn(
                        "w-full p-3 bg-bg border rounded-xl outline-none focus:border-magenta",
                        formErrors.pathway ? "border-red-500" : "border-border"
                      )}
                    >
                      <option value="gmn">GMN</option>
                      <option value="nnn">NNN</option>
                    </select>
                    {formErrors.pathway && <p className="text-red-500 text-[10px] mt-1 font-bold">{formErrors.pathway}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-text3 mb-1">Status</label>
                  <select 
                    name="status"
                    defaultValue={editingUser?.status || 'active'}
                    className={cn(
                      "w-full p-3 bg-bg border rounded-xl outline-none focus:border-magenta",
                      formErrors.status ? "border-red-500" : "border-border"
                    )}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                  {formErrors.status && <p className="text-red-500 text-[10px] mt-1 font-bold">{formErrors.status}</p>}
                </div>
                <button 
                  type="submit"
                  className="w-full py-4 bg-magenta text-white rounded-2xl font-bold shadow-lg shadow-magenta/20 hover:bg-magenta-dark transition-all mt-4"
                >
                  {editingUser ? 'Update User' : 'Create User'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderAdminCourses = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-display font-bold">Course Management</h2>
        <button 
          onClick={() => { 
            setEditingCourse(null); 
            setCourseDescription('');
            setCurrentLessons([]);
            setCourseFormErrors({}); 
            setIsCourseModalOpen(true); 
          }}
          className="px-6 py-3 bg-magenta text-white rounded-2xl font-bold flex items-center gap-2"
        >
          <Plus size={20} /> Add New Course
        </button>
      </div>

      <div className="bg-surface border border-border rounded-3xl overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-bg border-b border-border">
            <tr>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Course Title</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Phase</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Track</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Level</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {courses.map(c => (
              <tr key={c.id} className="hover:bg-bg transition-all">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    {c.thumbnail && (
                      <img src={c.thumbnail} alt="" className="w-10 h-10 rounded-lg object-cover border border-border" referrerPolicy="no-referrer" />
                    )}
                    <div>
                      <div className="font-bold text-sm">{c.title}</div>
                      <div className="text-[10px] text-text3 line-clamp-1 max-w-[200px]" dangerouslySetInnerHTML={{ __html: c.description }} />
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <span className="px-2 py-1 bg-surface2 border border-border rounded text-[10px] font-bold uppercase">{c.phase}</span>
                </td>
                <td className="p-4">
                  <span className="px-2 py-1 bg-surface2 border border-border rounded text-[10px] font-bold uppercase">{c.track}</span>
                </td>
                <td className="p-4 text-sm font-semibold">{c.level}</td>
                <td className="p-4">
                  <div className="flex gap-2">
                    <button 
                      onClick={() => { 
                        setEditingCourse(c); 
                        setCourseDescription(c.description);
                        setCurrentLessons(c.lessons || []);
                        setCourseFormErrors({}); 
                        setIsCourseModalOpen(true); 
                      }}
                      className="p-2 text-text3 hover:text-magenta transition-colors"
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={async () => {
                        if (confirm(`Are you sure you want to delete ${c.title}?`)) {
                          await deleteDoc(doc(db, 'courses', c.id));
                        }
                      }}
                      className="p-2 text-text3 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Course Modal */}
      <AnimatePresence>
        {isCourseModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-surface w-full max-w-2xl rounded-3xl p-8 shadow-2xl border border-border my-8"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-display font-bold">
                  {editingCourse ? 'Edit Course' : 'Add New Course'}
                </h3>
                <button onClick={() => setIsCourseModalOpen(false)} className="text-text3 hover:text-magenta">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const title = formData.get('title') as string;
                const phase = formData.get('phase') as any;
                const track = formData.get('track') as any;
                const level = formData.get('level') as any;
                const thumbnail = formData.get('thumbnail') as string;

                const errors: Record<string, string> = {};
                if (!title.trim()) errors.title = "Title is required";
                if (!courseDescription.trim() || courseDescription === '<p><br></p>') errors.description = "Description is required";
                if (!phase) errors.phase = "Phase is required";
                if (!track) errors.track = "Track is required";
                if (!level) errors.level = "Level is required";

                if (Object.keys(errors).length > 0) {
                  setCourseFormErrors(errors);
                  return;
                }

                const courseData = { 
                  title, 
                  description: courseDescription, 
                  phase, 
                  track, 
                  level, 
                  thumbnail,
                  lessons: currentLessons
                };

                try {
                  if (editingCourse) {
                    await updateDoc(doc(db, 'courses', editingCourse.id), courseData);
                  } else {
                    await addDoc(collection(db, 'courses'), courseData);
                  }
                  setIsCourseModalOpen(false);
                } catch (error) {
                  handleFirestoreError(error, OperationType.WRITE, 'courses');
                }
              }} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase text-text3 mb-1">Course Title</label>
                  <input 
                    name="title"
                    type="text" 
                    defaultValue={editingCourse?.title} 
                    className={cn(
                      "w-full p-3 bg-bg border rounded-xl outline-none focus:border-magenta",
                      courseFormErrors.title ? "border-red-500" : "border-border"
                    )}
                  />
                  {courseFormErrors.title && <p className="text-red-500 text-[10px] mt-1 font-bold">{courseFormErrors.title}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-text3 mb-1">Description</label>
                  <div className={cn(
                    "rounded-xl overflow-hidden border bg-bg",
                    courseFormErrors.description ? "border-red-500" : "border-border"
                  )}>
                    <ReactQuill 
                      theme="snow" 
                      value={courseDescription} 
                      onChange={setCourseDescription}
                      className="bg-bg"
                    />
                  </div>
                  {courseFormErrors.description && <p className="text-red-500 text-[10px] mt-1 font-bold">{courseFormErrors.description}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-text3 mb-1">Phase</label>
                    <select 
                      name="phase"
                      defaultValue={editingCourse?.phase || 'rooting'}
                      className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta"
                    >
                      <option value="rooting">Rooting</option>
                      <option value="blueprint">Blueprint</option>
                      <option value="skills">Skills</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-text3 mb-1">Track</label>
                    <select 
                      name="track"
                      defaultValue={editingCourse?.track || 'digital'}
                      className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta"
                    >
                      <option value="digital">Digital</option>
                      <option value="handson">Hands-on</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-text3 mb-1">Level</label>
                    <select 
                      name="level"
                      defaultValue={editingCourse?.level || 'Beginner'}
                      className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-text3 mb-1">Thumbnail URL</label>
                  <input 
                    name="thumbnail"
                    type="url" 
                    defaultValue={editingCourse?.thumbnail} 
                    placeholder="https://images.unsplash.com/..."
                    className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta"
                  />
                </div>

                {/* Lessons Management Section */}
                <div className="border-t border-border pt-8 mt-8">
                  <div className="flex justify-between items-center mb-6">
                    <h4 className="text-xl font-display font-bold">Course Lessons</h4>
                    <button 
                      type="button"
                      onClick={() => {
                        const newLesson: Lesson = {
                          id: Math.random().toString(36).substring(7),
                          title: 'New Lesson',
                          type: 'text',
                          content: ''
                        };
                        setCurrentLessons([...currentLessons, newLesson]);
                      }}
                      className="px-4 py-2 bg-bg border border-border rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-surface2 transition-all"
                    >
                      <Plus size={16} /> Add Lesson
                    </button>
                  </div>

                  <div className="space-y-4">
                    {currentLessons.map((lesson, index) => (
                      <div key={lesson.id} className="bg-bg border border-border rounded-2xl p-6 space-y-4">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col gap-1">
                              <button 
                                type="button"
                                disabled={index === 0}
                                onClick={() => {
                                  const newLessons = [...currentLessons];
                                  [newLessons[index - 1], newLessons[index]] = [newLessons[index], newLessons[index - 1]];
                                  setCurrentLessons(newLessons);
                                }}
                                className="p-1 text-text3 hover:text-magenta disabled:opacity-30"
                              >
                                <ChevronUp size={16} />
                              </button>
                              <button 
                                type="button"
                                disabled={index === currentLessons.length - 1}
                                onClick={() => {
                                  const newLessons = [...currentLessons];
                                  [newLessons[index + 1], newLessons[index]] = [newLessons[index], newLessons[index + 1]];
                                  setCurrentLessons(newLessons);
                                }}
                                className="p-1 text-text3 hover:text-magenta disabled:opacity-30"
                              >
                                <ChevronDown size={16} />
                              </button>
                            </div>
                            <div className="w-10 h-10 bg-surface2 rounded-xl flex items-center justify-center text-magenta">
                              {lesson.type === 'video' ? <Video size={20} /> : lesson.type === 'audio' ? <Music size={20} /> : <FileText size={20} />}
                            </div>
                            <input 
                              type="text"
                              value={lesson.title}
                              onChange={(e) => {
                                const newLessons = [...currentLessons];
                                newLessons[index].title = e.target.value;
                                setCurrentLessons(newLessons);
                              }}
                              placeholder="Lesson Title"
                              className="bg-transparent font-bold outline-none focus:text-magenta"
                            />
                          </div>
                          <button 
                            type="button"
                            onClick={() => {
                              setCurrentLessons(currentLessons.filter((_, i) => i !== index));
                            }}
                            className="p-2 text-text3 hover:text-red-500"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-text3 mb-1">Type</label>
                            <select 
                              value={lesson.type}
                              onChange={(e) => {
                                const newLessons = [...currentLessons];
                                newLessons[index].type = e.target.value as any;
                                setCurrentLessons(newLessons);
                              }}
                              className="w-full p-2 bg-surface2 border border-border rounded-lg text-xs outline-none"
                            >
                              <option value="text">Text Content</option>
                              <option value="video">Video Lesson</option>
                              <option value="audio">Audio Lesson</option>
                            </select>
                          </div>
                          {(lesson.type === 'video' || lesson.type === 'audio') && (
                            <div>
                              <label className="block text-[10px] font-bold uppercase text-text3 mb-1">Media Upload</label>
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                  <input 
                                    type="file"
                                    accept={lesson.type === 'video' ? 'video/*' : 'audio/*'}
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      
                                      setUploadingLessonId(lesson.id);
                                      setIsUploading(true);
                                      setUploadProgress(0);

                                      try {
                                        const storageRef = ref(storage, `lessons/${editingCourse?.id || 'new'}/${lesson.id}/${file.name}`);
                                        const uploadTask = uploadBytesResumable(storageRef, file);

                                        uploadTask.on('state_changed', 
                                          (snapshot) => {
                                            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                                            setUploadProgress(Math.round(progress));
                                          }, 
                                          (error) => {
                                            console.error("Media upload error:", error);
                                            setIsUploading(false);
                                            setUploadingLessonId(null);
                                          }, 
                                          async () => {
                                            const url = await getDownloadURL(uploadTask.snapshot.ref);
                                            const newLessons = [...currentLessons];
                                            newLessons[index].mediaUrl = url;
                                            setCurrentLessons(newLessons);
                                            setIsUploading(false);
                                            setUploadingLessonId(null);
                                          }
                                        );
                                      } catch (error) {
                                        console.error("Media upload error:", error);
                                        setIsUploading(false);
                                        setUploadingLessonId(null);
                                      }
                                    }}
                                    className="hidden"
                                    id={`lesson-media-${lesson.id}`}
                                    disabled={isUploading}
                                  />
                                  <label 
                                    htmlFor={`lesson-media-${lesson.id}`}
                                    className={cn(
                                      "flex-1 p-2 bg-surface2 border border-border rounded-lg text-[10px] font-bold text-center cursor-pointer hover:bg-border transition-all",
                                      isUploading && "opacity-50 cursor-not-allowed"
                                    )}
                                  >
                                    {uploadingLessonId === lesson.id ? `Uploading ${uploadProgress}%` : lesson.mediaUrl ? 'Change File' : 'Upload Media'}
                                  </label>
                                  {lesson.mediaUrl && !uploadingLessonId && (
                                    <div className="text-[10px] text-green-500 font-bold">Uploaded</div>
                                  )}
                                </div>
                                {uploadingLessonId === lesson.id && (
                                  <div className="w-full bg-bg h-1 rounded-full overflow-hidden">
                                    <div 
                                      className="bg-magenta h-full transition-all duration-300" 
                                      style={{ width: `${uploadProgress}%` }} 
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-text3 mb-1">Lesson Description / Content</label>
                          <textarea 
                            value={lesson.content}
                            onChange={(e) => {
                              const newLessons = [...currentLessons];
                              newLessons[index].content = e.target.value;
                              setCurrentLessons(newLessons);
                            }}
                            rows={3}
                            className="w-full p-3 bg-surface2 border border-border rounded-xl text-xs outline-none focus:border-magenta"
                            placeholder="Enter lesson details or text content..."
                          />
                        </div>

                        {lesson.type !== 'text' && (
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-text3 mb-1">Media URL (Manual Override)</label>
                            <input 
                              type="text"
                              value={lesson.mediaUrl || ''}
                              onChange={(e) => {
                                const newLessons = [...currentLessons];
                                newLessons[index].mediaUrl = e.target.value;
                                setCurrentLessons(newLessons);
                              }}
                              placeholder="https://..."
                              className="w-full p-2 bg-surface2 border border-border rounded-lg text-xs outline-none"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={isUploading}
                  className="w-full py-4 bg-magenta text-white rounded-2xl font-bold shadow-lg shadow-magenta/20 hover:bg-magenta-dark transition-all mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUploading ? (
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="animate-spin" size={20} />
                      Uploading Media...
                    </div>
                  ) : (
                    editingCourse ? 'Update Course' : 'Upload Course'
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderStudentSupport = () => (
    <div className="space-y-8">
      <h2 className="text-3xl font-display font-bold">Helpline & Support</h2>
      <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm max-w-2xl">
        <form onSubmit={async (e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          const subject = formData.get('subject') as string;
          const message = formData.get('message') as string;
          if (!user) return;
          try {
            await addDoc(collection(db, 'support_tickets'), {
              userId: user.id,
              userName: user.name,
              subject,
              message,
              status: 'pending',
              createdAt: new Date().toISOString()
            });
            alert("Support ticket submitted successfully!");
            (e.target as HTMLFormElement).reset();
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, 'support_tickets');
          }
        }} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase text-text3 mb-1">Subject</label>
            <input name="subject" type="text" required className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-text3 mb-1">Message</label>
            <textarea name="message" rows={5} required className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta" />
          </div>
          <button type="submit" className="w-full py-4 bg-magenta text-white rounded-2xl font-bold shadow-lg shadow-magenta/20 hover:bg-magenta-dark transition-all">Submit Ticket</button>
        </form>
      </div>
    </div>
  );

  const renderTutorProfile = () => renderProfile();

  const renderTutorStudents = () => (
    <div className="space-y-8">
      <h2 className="text-3xl font-display font-bold">My Students</h2>
      <div className="bg-surface border border-border rounded-3xl overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-bg border-b border-border">
            <tr>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Student</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Pathway</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Progress</th>
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-text3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {allUsers.filter(u => u.role === 'student').slice(0, 5).map(s => (
              <tr key={s.id} className="hover:bg-bg transition-all">
                <td className="p-4">
                  <div className="font-bold text-sm">{s.name}</div>
                  <div className="text-xs text-text3">{s.email}</div>
                </td>
                <td className="p-4 uppercase text-xs font-bold">{s.pathway}</td>
                <td className="p-4">
                  <div className="w-full bg-bg h-2 rounded-full overflow-hidden border border-border">
                    <div className="bg-magenta h-full" style={{ width: '45%' }} />
                  </div>
                </td>
                <td className="p-4">
                  <button className="text-magenta font-bold text-xs">View Progress</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderTutorSessions = () => (
    <div className="space-y-8">
      <h2 className="text-3xl font-display font-bold">Mentorship Sessions</h2>
      <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
        <p className="text-text3">No upcoming sessions scheduled.</p>
      </div>
    </div>
  );

  const renderTutorFeedback = () => (
    <div className="space-y-8">
      <h2 className="text-3xl font-display font-bold">Student Feedback</h2>
      <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
        <p className="text-text3">No feedback received yet.</p>
      </div>
    </div>
  );

  const renderProfile = () => {
    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !user) return;

      setIsUploading(true);
      setUploadStatus('uploading');
      setUploadMessage('Uploading your photo...');
      
      try {
        const storageRef = ref(storage, `avatars/${user.id}/${file.name}`);
        await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(storageRef);
        await updateDoc(doc(db, 'users', user.id), { avatar: downloadURL });
        setUploadStatus('success');
        setUploadMessage('Photo updated successfully!');
        setTimeout(() => {
          setUploadStatus('idle');
          setUploadMessage('');
        }, 3000);
      } catch (error) {
        console.error("Error uploading photo:", error);
        setUploadStatus('error');
        setUploadMessage('Failed to upload photo. Please try again.');
      } finally {
        setIsUploading(false);
      }
    };

    return (
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-display font-bold">My Profile</h2>
          {uploadStatus !== 'idle' && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold shadow-sm",
                uploadStatus === 'success' ? "bg-green-100 text-green-600" : 
                uploadStatus === 'error' ? "bg-red-100 text-red-600" : "bg-magenta-light text-magenta"
              )}
            >
              {uploadMessage}
            </motion.div>
          )}
        </div>
        
        <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
          <div className="flex flex-col md:flex-row items-center gap-8 mb-10">
            <div className="relative group">
              <div className="w-32 h-32 bg-magenta text-white rounded-full flex items-center justify-center text-5xl font-display font-bold overflow-hidden border-4 border-white shadow-xl">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  user?.name.charAt(0)
                )}
                {isUploading && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[2px]">
                    <Loader2 className="text-white animate-spin" size={32} />
                  </div>
                )}
              </div>
              <label className="absolute bottom-1 right-1 p-3 bg-magenta text-white rounded-full shadow-xl cursor-pointer hover:scale-110 transition-transform border-4 border-white active:scale-95">
                <Camera size={20} />
                <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} disabled={isUploading} />
              </label>
            </div>
            <div className="text-center md:text-left">
              <h3 className="text-3xl font-display font-bold mb-1">{user?.name}</h3>
              <p className="text-text3 mb-4">{user?.email}</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-2">
                <div className="px-4 py-1.5 bg-magenta-light text-magenta rounded-full text-xs font-bold uppercase tracking-wider">
                  {user?.role}
                </div>
                {user?.pathway && (
                  <div className="px-4 py-1.5 bg-lemon-light text-text1 rounded-full text-xs font-bold uppercase tracking-wider">
                    {user.pathway === 'gmn' ? 'Good Mother Network' : 'Nurture NextGen'}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-text3 mb-1">Full Name</label>
              <input 
                type="text" 
                defaultValue={user?.name} 
                className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta"
                onBlur={async (e) => {
                  if (user) {
                    await updateDoc(doc(db, 'users', user.id), { name: e.target.value });
                  }
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-text3 mb-1">Learning Pathway</label>
              <select 
                defaultValue={user?.pathway} 
                className="w-full p-3 bg-bg border border-border rounded-xl outline-none focus:border-magenta"
                onChange={async (e) => {
                  if (user) {
                    await updateDoc(doc(db, 'users', user.id), { pathway: e.target.value });
                  }
                }}
              >
                <option value="gmn">Good Mother Network (25+)</option>
                <option value="nnn">Nurture NextGen (18-24)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={cn("transition-colors duration-300", theme)}>
      {screen === 'landing' && renderLanding()}
      {screen === 'login' && renderLogin()}
      {screen === 'app' && renderApp()}
    </div>
  );
}
