const API_URL = 'http://localhost:3001/api/v1';

// Unified fetch wrapper
async function fetchAPI(endpoint, options = {}) {
    const token = localStorage.getItem('token');

    const defaultHeaders = {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
    };

    if (token) {
        defaultHeaders['Authorization'] = `Bearer ${token}`;
    }

    const config = {
        cache: 'no-store',
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
    };

    try {
        const response = await fetch(`${API_URL}${endpoint}`, config);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Something went wrong');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Auth API Calls
const API = {
    login: async (email, password) => {
        return fetchAPI('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    },
    register: async (name, email, password, role) => {
        return fetchAPI('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password, role })
        });
    },

    // Course API Calls
    getCourses: async () => fetchAPI('/courses'),
    getEnrolledCourses: async () => fetchAPI('/courses/enrolled/my'),
    createCourse: async (courseData) => fetchAPI('/courses', {
        method: 'POST',
        body: JSON.stringify(courseData)
    }),
    updateCourse: async (courseId, courseData) => fetchAPI(`/courses/${courseId}`, {
        method: 'PUT',
        body: JSON.stringify(courseData)
    }),
    deleteCourse: async (courseId) => fetchAPI(`/courses/${courseId}`, {
        method: 'DELETE'
    }),
    enrollCourse: async (courseId) => fetchAPI(`/courses/${courseId}/enroll`, {
        method: 'POST'
    }),
    unenrollCourse: async (courseId) => fetchAPI(`/courses/${courseId}/enroll`, {
        method: 'DELETE'
    }),
    addCourseFeedback: async (courseId, feedback) => fetchAPI(`/courses/${courseId}/feedback`, {
        method: 'POST',
        body: JSON.stringify({ feedback })
    }),
    getCourseFeedback: async (courseId) => fetchAPI(`/courses/${courseId}/feedback`),

    // Admin API Calls
    getAllUsers: async () => fetchAPI('/admin/users'),
    updateUserRole: async (userId, role) => fetchAPI(`/admin/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role })
    }),
    deleteUser: async (userId) => fetchAPI(`/admin/users/${userId}`, {
        method: 'DELETE'
    })
};

// Utils
const checkAuth = () => {
    const token = localStorage.getItem('token');
    if (!token && !window.location.pathname.includes('index') && window.location.pathname !== '/' && !window.location.pathname.endsWith('/frontend/')) {
        window.location.href = 'index.html';
    }
};

const routeBasedOnRole = (role) => {
    switch (role) {
        case 'student':
            window.location.href = 'student-dashboard.html';
            break;
        case 'instructor':
            window.location.href = 'instructor-dashboard.html';
            break;
        case 'admin':
            window.location.href = 'admin-dashboard.html';
            break;
        default:
            window.location.href = 'index.html';
    }
};
