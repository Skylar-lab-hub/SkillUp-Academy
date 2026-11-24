import { findCourse } from './data.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PK_MOBILE = /^(\+92|0)3\d{9}$/;

/** Returns { ok, errors, values }. Errors are user-facing and say how to fix the field. */
export function validateEnrollment(input = {}) {
  const values = {
    name: String(input.name ?? '').trim(),
    email: String(input.email ?? '').trim(),
    phone: String(input.phone ?? '').replace(/[\s-]/g, ''),
    courseId: String(input.courseId ?? '').trim(),
  };
  const errors = {};
  if (values.name.length < 2) errors.name = 'Enter your full name (at least 2 characters).';
  if (!EMAIL.test(values.email)) errors.email = 'Enter a valid email, for example ayesha@example.com.';
  if (values.phone && !PK_MOBILE.test(values.phone)) errors.phone = 'Use a Pakistani mobile number like 0300 1234567 or +92 300 1234567.';
  const course = findCourse(values.courseId);
  if (!course) errors.courseId = 'Choose a course from the list.';
  else if (course.seatsLeft === 0) errors.courseId = `${course.title} is full. Choose another course.`;
  return { ok: Object.keys(errors).length === 0, errors, values };
}
