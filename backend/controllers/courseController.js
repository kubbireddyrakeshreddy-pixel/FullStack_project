const pool = require('../config/db');

// @desc    Get all courses
// @route   GET /api/v1/courses
// @access  Public
const getCourses = async (req, res) => {
    try {
        const [courses] = await pool.query(`
            SELECT c.*, u.name as instructor_name 
            FROM courses c
            JOIN users u ON c.instructor_id = u.id
            ORDER BY c.created_at DESC
        `);
        res.json(courses);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error fetching courses' });
    }
};

// @desc    Get single course
// @route   GET /api/v1/courses/:id
// @access  Public
const getCourseById = async (req, res) => {
    try {
        const [course] = await pool.query(`
            SELECT c.*, u.name as instructor_name 
            FROM courses c
            JOIN users u ON c.instructor_id = u.id
            WHERE c.id = ?
        `, [req.params.id]);

        if (course.length === 0) {
            return res.status(404).json({ message: 'Course not found' });
        }
        res.json(course[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error fetching course' });
    }
};

// @desc    Create new course (Instructor only)
// @route   POST /api/v1/courses
// @access  Private/Instructor
const createCourse = async (req, res) => {
    try {
        const { title, description, video_link } = req.body;
        const instructorId = req.user.id;
        const price = 0.00; // All courses are now free

        if (!title || !description) {
            return res.status(400).json({ message: 'Please add all required fields' });
        }

        const [result] = await pool.query(
            'INSERT INTO courses (title, description, video_link, price, instructor_id) VALUES (?, ?, ?, ?, ?)',
            [title, description, video_link || null, price, instructorId]
        );

        res.status(201).json({
            id: result.insertId,
            title,
            description,
            video_link,
            price,
            instructor_id: instructorId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error creating course' });
    }
};

// @desc    Update course (Instructor only)
// @route   PUT /api/v1/courses/:id
// @access  Private/Instructor
const updateCourse = async (req, res) => {
    try {
        const courseId = req.params.id;
        const { title, description, video_link } = req.body;
        const instructorId = req.user.id;

        // Check course ownership
        const [course] = await pool.query('SELECT * FROM courses WHERE id = ?', [courseId]);
        if (course.length === 0) {
            return res.status(404).json({ message: 'Course not found' });
        }

        if (course[0].instructor_id !== instructorId && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to update this course' });
        }

        await pool.query(
            'UPDATE courses SET title = ?, description = ?, video_link = ? WHERE id = ?',
            [title || course[0].title, description || course[0].description, video_link !== undefined ? video_link : course[0].video_link, courseId]
        );

        res.json({ message: 'Course updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error updating course' });
    }
};

// @desc    Delete course (Instructor only)
// @route   DELETE /api/v1/courses/:id
// @access  Private/Instructor
const deleteCourse = async (req, res) => {
    try {
        const courseId = req.params.id;
        const instructorId = req.user.id;

        // Check course ownership
        const [course] = await pool.query('SELECT * FROM courses WHERE id = ?', [courseId]);
        if (course.length === 0) {
            return res.status(404).json({ message: 'Course not found' });
        }

        if (course[0].instructor_id !== instructorId && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to delete this course' });
        }

        await pool.query('DELETE FROM courses WHERE id = ?', [courseId]);

        res.json({ message: 'Course removed' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error deleting course' });
    }
};

// @desc    Enroll in course (Student only)
// @route   POST /api/v1/courses/:id/enroll
// @access  Private/Student
const enrollCourse = async (req, res) => {
    try {
        const courseId = req.params.id;
        const studentId = req.user.id;

        // Check if course exists
        const [course] = await pool.query('SELECT * FROM courses WHERE id = ?', [courseId]);
        if (course.length === 0) {
            return res.status(404).json({ message: 'Course not found' });
        }

        // Check if already enrolled
        const [existing] = await pool.query('SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);
        if (existing.length > 0) {
            return res.status(400).json({ message: 'Already enrolled in this course' });
        }

        await pool.query('INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)', [studentId, courseId]);

        res.status(201).json({ message: 'Successfully enrolled in course' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error enrolling in course' });
    }
};

// @desc    Get enrolled courses (Student only)
// @route   GET /api/v1/courses/enrolled/my
// @access  Private/Student
const getEnrolledCourses = async (req, res) => {
    try {
        const studentId = req.user.id;

        const [courses] = await pool.query(`
            SELECT c.*, e.enrolled_at, u.name as instructor_name
            FROM courses c
            JOIN enrollments e ON c.id = e.course_id
            JOIN users u ON c.instructor_id = u.id
            WHERE e.student_id = ?
        `, [studentId]);

        res.json(courses);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error fetching enrolled courses' });
    }
};

// @desc    Add feedback to a course (Student only)
// @route   POST /api/v1/courses/:id/feedback
// @access  Private/Student
const addCourseFeedback = async (req, res) => {
    try {
        const courseId = req.params.id;
        const studentId = req.user.id;
        const { feedback } = req.body;

        if (!feedback) {
            return res.status(400).json({ message: 'Feedback text is required' });
        }

        // Validate max 50 words
        const wordCount = feedback.trim().split(/\s+/).length;
        if (wordCount > 50) {
            return res.status(400).json({ message: 'Feedback must be 50 words or less' });
        }

        // Check enrollment
        const [enrolled] = await pool.query('SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);
        if (enrolled.length === 0) {
            return res.status(403).json({ message: 'You must be enrolled to leave feedback' });
        }

        await pool.query('INSERT INTO course_feedback (course_id, student_id, feedback_text) VALUES (?, ?, ?)', [courseId, studentId, feedback]);

        res.status(201).json({ message: 'Feedback submitted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error adding feedback' });
    }
};

// @desc    Get feedback for a course
// @route   GET /api/v1/courses/:id/feedback
// @access  Private
const getCourseFeedback = async (req, res) => {
    try {
        const courseId = req.params.id;

        const [feedbackList] = await pool.query(`
            SELECT f.id, f.feedback_text, f.created_at, u.name as student_name
            FROM course_feedback f
            JOIN users u ON f.student_id = u.id
            WHERE f.course_id = ?
            ORDER BY f.created_at DESC
        `, [courseId]);

        res.json(feedbackList);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error fetching feedback' });
    }
};

// @desc    Unenroll from course (Student only)
// @route   DELETE /api/v1/courses/:id/enroll
// @access  Private/Student
const unenrollCourse = async (req, res) => {
    try {
        const courseId = req.params.id;
        const studentId = req.user.id;

        // Check if course exists
        const [course] = await pool.query('SELECT * FROM courses WHERE id = ?', [courseId]);
        if (course.length === 0) {
            return res.status(404).json({ message: 'Course not found' });
        }

        // Check if enrolled
        const [existing] = await pool.query('SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);
        if (existing.length === 0) {
            return res.status(400).json({ message: 'Not enrolled in this course' });
        }

        await pool.query('DELETE FROM enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);

        res.json({ message: 'Successfully unenrolled from course' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error unenrolling from course' });
    }
};

module.exports = {
    getCourses,
    getCourseById,
    createCourse,
    updateCourse,
    deleteCourse,
    enrollCourse,
    unenrollCourse,
    getEnrolledCourses,
    addCourseFeedback,
    getCourseFeedback
};
