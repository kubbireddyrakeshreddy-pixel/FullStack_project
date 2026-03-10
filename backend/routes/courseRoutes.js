const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/courseController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public routes
router.route('/')
    .get(getCourses)
    .post(protect, authorize('admin', 'instructor'), createCourse);

router.route('/enrolled/my')
    .get(protect, authorize('student'), getEnrolledCourses);

router.route('/:id')
    .get(getCourseById)
    .put(protect, authorize('admin', 'instructor'), updateCourse)
    .delete(protect, authorize('admin', 'instructor'), deleteCourse);

router.route('/:id/enroll')
    .post(protect, authorize('student'), enrollCourse)
    .delete(protect, authorize('student'), unenrollCourse);

router.route('/:id/feedback')
    .post(protect, authorize('student'), addCourseFeedback)
    .get(protect, getCourseFeedback);

module.exports = router;
