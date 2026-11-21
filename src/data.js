// Sample data modelled on a real online academy. Prices in PKR.
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const courses = [
  { id: 'js-101', title: 'Modern JavaScript Foundations', level: 'Beginner', weeks: 6, lessons: 28, price: 12500, seatsLeft: 14, instructor: 'Sana Iqbal',
    summary: 'Variables to async code, taught through a small quiz app you build in week 3.' },
  { id: 'react-201', title: 'React for Production', level: 'Intermediate', weeks: 8, lessons: 36, price: 18000, seatsLeft: 6, instructor: 'Bilal Ahmed',
    summary: 'Routing, state, testing and performance on a course-dashboard project.' },
  { id: 'py-data-110', title: 'Python for Data Analysis', level: 'Beginner', weeks: 7, lessons: 31, price: 15000, seatsLeft: 22, instructor: 'Dr. Hira Malik',
    summary: 'Clean, explore and chart real enrolment data with pandas and matplotlib.' },
  { id: 'uiux-120', title: 'UI/UX Design Basics', level: 'Beginner', weeks: 5, lessons: 22, price: 9500, seatsLeft: 0, instructor: 'Areeba Khan',
    summary: 'User research, wireframes and a clickable prototype in Figma.' },
  { id: 'pwa-310', title: 'Progressive Web Apps in Depth', level: 'Advanced', weeks: 6, lessons: 24, price: 21000, seatsLeft: 9, instructor: 'Usman Tariq',
    summary: 'Service workers, caching strategies, installability and background sync.' },
  { id: 'sec-250', title: 'Web Security Fundamentals', level: 'Intermediate', weeks: 6, lessons: 26, price: 16500, seatsLeft: 11, instructor: 'Faisal Rehman',
    summary: 'OWASP Top 10 explained with hands-on labs on a deliberately weak app.' },
];

// Demo learner progress for "My learning" (real data arrives with accounts later).
export const progress = [
  { courseId: 'js-101', completed: 19, next: 'Lesson 20: Promises and fetch' },
  { courseId: 'react-201', completed: 4, next: 'Lesson 5: Component state' },
];

export const findCourse = (id) => courses.find((c) => c.id === id);
