document.addEventListener('DOMContentLoaded', () => {
    checkAuth();

    let user = null;
    try {
        user = JSON.parse(localStorage.getItem('user'));
    } catch (e) {
        console.warn('Failed to parse user from localStorage', e);
    }
    const greeting = document.getElementById('user-greeting');
    if (greeting && user) {
        greeting.textContent = `Welcome, ${user.name}!`;
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('role');
            window.location.href = 'index.html';
        });
    }

    // Role-specific Initialization
    if (user && user.role) {
        if (user.role === 'student' && window.location.pathname.includes('student-dashboard')) {
            initStudentDashboard();
        } else if (user.role === 'instructor' && window.location.pathname.includes('instructor-dashboard')) {
            initInstructorDashboard();
        } else if (user.role === 'admin' && window.location.pathname.includes('admin-dashboard')) {
            initAdminDashboard();
        }
    }
});

/* ===========================
   STUDENT DASHBOARD LOGIC
   =========================== */
async function initStudentDashboard() {
    const allCoursesGrid = document.getElementById('all-courses-grid');
    const myCoursesGrid = document.getElementById('my-courses-grid');
    const browseSection = document.getElementById('browse-section');
    const myLearningSection = document.getElementById('my-learning-section');
    const feedbackModal = document.getElementById('give-feedback-modal');
    const feedbackForm = document.getElementById('give-feedback-form');
    const feedbackText = document.getElementById('feedback-text');
    const wordCountDisplay = document.getElementById('word-count');

    document.getElementById('view-all-courses').addEventListener('click', (e) => {
        e.target.classList.add('active');
        document.getElementById('view-my-courses').classList.remove('active');
        browseSection.style.display = 'block';
        myLearningSection.style.display = 'none';
        loadAllCourses();
    });

    document.getElementById('view-my-courses').addEventListener('click', (e) => {
        e.target.classList.add('active');
        document.getElementById('view-all-courses').classList.remove('active');
        browseSection.style.display = 'none';
        myLearningSection.style.display = 'block';
        loadMyCourses();
    });

    document.getElementById('close-give-feedback-modal').addEventListener('click', () => {
        feedbackModal.classList.remove('active');
        feedbackForm.reset();
        wordCountDisplay.textContent = '0 / 50 words';
        wordCountDisplay.style.color = 'var(--text-muted)';
    });

    feedbackText.addEventListener('input', (e) => {
        const text = e.target.value.trim();
        const words = text ? text.split(/\s+/) : [];
        wordCountDisplay.textContent = `${words.length} / 50 words`;

        if (words.length > 50) {
            wordCountDisplay.style.color = 'var(--error)';
            e.target.style.borderColor = 'var(--error)';
        } else {
            wordCountDisplay.style.color = 'var(--text-muted)';
            e.target.style.borderColor = 'var(--glass-border)';
        }
    });

    feedbackForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        const courseId = document.getElementById('feedback-course-id').value;
        const text = feedbackText.value.trim();
        const words = text ? text.split(/\s+/) : [];

        if (words.length > 50) {
            alert('Feedback must be 50 words or less.');
            return;
        }

        try {
            btn.textContent = 'Submitting...';
            btn.disabled = true;
            await API.addCourseFeedback(courseId, text);
            feedbackModal.classList.remove('active');
            feedbackForm.reset();
            wordCountDisplay.textContent = '0 / 50 words';
            alert('Feedback submitted successfully!');
        } catch (error) {
            alert(error.message);
        } finally {
            btn.textContent = 'Submit Feedback';
            btn.disabled = false;
        }
    });

    async function loadAllCourses() {
        try {
            const [courses, enrolledCourses] = await Promise.all([
                API.getCourses(),
                API.getEnrolledCourses()
            ]);

            const enrolledIds = new Set(enrolledCourses.map(c => c.id));

            allCoursesGrid.innerHTML = courses.map(course => {
                const isEnrolled = enrolledIds.has(course.id);
                return `
                <div class="course-card">
                    <h3>${course.title}</h3>
                    <p style="color:var(--text-muted); font-size:0.9rem;">Instructor: ${course.instructor_name}</p>
                    <p class="course-price">Free</p>
                    <p style="margin-bottom:15px; font-size:0.95rem;">${course.description}</p>
                    ${isEnrolled
                        ? `<button class="primary-btn" disabled style="background:var(--secondary); border:none; color:white; cursor:not-allowed;">Course is Enrolled ✓</button>`
                        : `<button class="primary-btn global-enroll-btn" data-id="${course.id}">Enroll Now</button>`
                    }
                </div>
            `}).join('');
            if (courses.length === 0) allCoursesGrid.innerHTML = '<p>No courses available at the moment.</p>';
        } catch (error) {
            console.error('Error fetching courses:', error);
            allCoursesGrid.innerHTML = '<p style="color:var(--error)">Failed to load courses.</p>';
        }
    }

    async function loadMyCourses() {
        try {
            const courses = await API.getEnrolledCourses();
            myCoursesGrid.innerHTML = courses.map(course => {
                const videoHtml = course.video_link
                    ? `
                    <div style="margin-top:15px; background:rgba(255,255,255,0.05); padding:10px; border-radius:8px; border:1px solid var(--glass-border);">
                        <p style="font-size:0.85rem; margin-bottom:8px; color:var(--primary);">Ready to learn?</p>
                        <a href="${course.video_link}" target="_blank" class="primary-btn" style="padding: 8px 15px; font-size: 0.85rem; text-decoration:none; display:inline-block;">▶ Play Video Content</a>
                    </div>`
                    : `<p style="color:var(--text-muted); font-size:0.8rem; margin-top:15px; font-style:italic;">Instructor hasn't added video content yet.</p>`;

                return `
                <div class="course-card">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <h3>${course.title}</h3>
                        <span class="course-status" style="font-size:0.7rem;">Enrolled</span>
                    </div>
                    <p style="color:var(--text-muted); font-size:0.85rem;">By ${course.instructor_name}</p>
                    <p style="margin-top:10px; font-size:0.9rem; line-height:1.4;">${course.description}</p>
                    
                    ${videoHtml}

                    <div style="margin-top:20px; display:flex; gap:10px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 15px;">
                        <button class="action-btn global-leave-feedback-btn" data-id="${course.id}" style="flex:1;">Leave Feedback</button>
                        <button class="action-btn delete global-unenroll-btn" data-id="${course.id}" style="opacity:0.7;">Unenroll</button>
                    </div>
                </div>
                `;
            }).join('');
            if (courses.length === 0) myCoursesGrid.innerHTML = '<p>You have not enrolled in any courses yet.</p>';
        } catch (error) {
            console.error('Error fetching enrolled courses:', error);
            myCoursesGrid.innerHTML = '<p style="color:var(--error)">Failed to load your courses.</p>';
        }
    }

    // ==========================================
    // BULLETPROOF GLOBAL EVENT DELEGATION FOR STUDENTS
    // ==========================================
    document.body.addEventListener('click', (e) => {
        const leaveFeedbackBtn = e.target.closest('.global-leave-feedback-btn');
        if (leaveFeedbackBtn) {
            document.getElementById('feedback-course-id').value = leaveFeedbackBtn.dataset.id;
            feedbackModal.classList.add('active');
            return;
        }

        const enrollBtn = e.target.closest('.global-enroll-btn');
        if (enrollBtn) {
            window.enrollCourse(enrollBtn.dataset.id, enrollBtn);
            return;
        }

        const unenrollBtn = e.target.closest('.global-unenroll-btn');
        if (unenrollBtn) {
            window.unenrollCourse(unenrollBtn.dataset.id, unenrollBtn);
            return;
        }
    });

    window.enrollCourse = async (courseId, btnElement) => {
        try {
            if (btnElement) {
                btnElement.textContent = 'Enrolling...';
                btnElement.disabled = true;
            }

            await API.enrollCourse(courseId);

            if (btnElement) {
                btnElement.textContent = 'Course is Enrolled ✓';
                btnElement.style.background = 'var(--secondary)';
            }
            alert('Successfully enrolled! The course has been added to My Learning.');

            // Reload both views in the background to sync the entire dashboard state
            await Promise.all([
                loadMyCourses(),
                loadAllCourses()
            ]);
        } catch (error) {
            if (btnElement) {
                btnElement.textContent = 'Enroll Now';
                btnElement.disabled = false;
            }
            alert(error.message);
        }
    };

    window.unenrollCourse = async (courseId, btnElement) => {
        if (!confirm('Are you sure you want to unenroll from this course? This will remove it from your My Learning tab.')) {
            return;
        }

        try {
            if (btnElement) {
                btnElement.textContent = 'Unenrolling...';
                btnElement.disabled = true;
            }

            await API.unenrollCourse(courseId);

            alert('Successfully unenrolled from the course.');

            // Reload both views in the background to sync the entire dashboard state
            await Promise.all([
                loadMyCourses(),
                loadAllCourses()
            ]);
        } catch (error) {
            if (btnElement) {
                btnElement.textContent = 'Unenroll';
                btnElement.disabled = false;
            }
            alert(error.message);
        }
    };

    // Initial load
    loadAllCourses();
}

/* ===========================
   INSTRUCTOR DASHBOARD LOGIC
   =========================== */
async function initInstructorDashboard() {
    const grid = document.getElementById('instructor-courses-grid');
    const addModal = document.getElementById('add-course-modal');
    const form = document.getElementById('add-course-form');
    const editModal = document.getElementById('edit-course-modal');
    const editForm = document.getElementById('edit-course-form');
    const feedbackModal = document.getElementById('view-feedback-modal');

    document.getElementById('add-course-btn').addEventListener('click', () => {
        addModal.classList.add('active');
    });

    document.getElementById('close-add-modal').addEventListener('click', () => {
        addModal.classList.remove('active');
        form.reset();
    });

    document.getElementById('close-edit-modal').addEventListener('click', () => {
        editModal.classList.remove('active');
        editForm.reset();
    });

    document.getElementById('close-feedback-modal').addEventListener('click', () => {
        feedbackModal.classList.remove('active');
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        const title = document.getElementById('course-title').value;
        const description = document.getElementById('course-desc').value;
        const video_link = document.getElementById('course-video').value;

        try {
            btn.textContent = 'Publishing...';
            btn.disabled = true;
            await API.createCourse({ title, description, video_link });
            addModal.classList.remove('active');
            form.reset();
            loadInstructorCourses();
        } catch (error) {
            alert(error.message);
        } finally {
            btn.textContent = 'Publish Free Course';
            btn.disabled = false;
        }
    });

    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        const courseId = document.getElementById('edit-course-id').value;
        const title = document.getElementById('edit-course-title').value;
        const description = document.getElementById('edit-course-desc').value;
        const video_link = document.getElementById('edit-course-video').value;

        try {
            btn.textContent = 'Saving...';
            btn.disabled = true;
            await API.updateCourse(courseId, { title, description, video_link });
            editModal.classList.remove('active');
            loadInstructorCourses();
        } catch (error) {
            alert(error.message);
        } finally {
            btn.textContent = 'Save Changes';
            btn.disabled = false;
        }
    });

    // Utilty for safe DOM injection
    function escapeHtml(text) {
        if (!text) return '';
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    async function loadInstructorCourses() {
        try {
            const courses = await API.getCourses();
            const user = JSON.parse(localStorage.getItem('user'));
            const myCourses = courses.filter(c => c.instructor_id === user.id);

            grid.innerHTML = myCourses.map(course => {
                const safeTitle = escapeHtml(course.title);
                const safeDesc = escapeHtml(course.description);
                const safeLink = escapeHtml(course.video_link);

                return `
                <div class="course-card">
                    <h3>${safeTitle}</h3>
                    <p class="course-price">Free</p>
                    <p style="margin-bottom:15px; font-size:0.95rem;">${safeDesc}</p>
                    ${course.video_link ? `<a href="${safeLink}" target="_blank" style="color:var(--primary); font-size:0.9rem;">Course Content Link</a>` : ''}
                    <div style="margin-top:15px; display:flex; gap:10px;">
                        <button class="action-btn global-edit-btn" 
                            data-id="${course.id}"
                            data-title="${safeTitle}"
                            data-desc="${safeDesc}"
                            data-video="${safeLink}">Edit</button>
                        <button class="action-btn delete global-delete-btn" data-id="${course.id}">Delete</button>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-top:15px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 10px;">
                        <button class="action-btn global-feedback-btn" style="border:none; padding:0; text-decoration:underline;" data-id="${course.id}">View Student Feedback</button>
                        <span style="color:var(--text-muted); font-size:0.8rem;">ID: ${course.id}</span>
                    </div>
                </div>
                `;
            }).join('');
            if (myCourses.length === 0) grid.innerHTML = '<p>You have not published any courses yet.</p>';
        } catch (error) {
            console.error('Error fetching courses:', error);
            grid.innerHTML = '<p style="color:var(--error)">Failed to load your courses.</p>';
        }
    }

    // ==========================================
    // BULLETPROOF GLOBAL EVENT DELEGATION
    // Attaching directly to document.body ensures dynamically injected buttons NEVER lose their listeners.
    // ==========================================
    document.body.addEventListener('click', async (e) => {
        // Handle Edit Button Click
        const editBtn = e.target.closest('.global-edit-btn');
        if (editBtn) {
            // Because we used escapeHtml, we must decode HTML entities back to raw text for the input boxes
            const decodeHtml = (html) => {
                var txt = document.createElement("textarea");
                txt.innerHTML = html;
                return txt.value;
            };

            document.getElementById('edit-course-id').value = editBtn.dataset.id;
            document.getElementById('edit-course-title').value = decodeHtml(editBtn.dataset.title || '');
            document.getElementById('edit-course-desc').value = decodeHtml(editBtn.dataset.desc || '');
            document.getElementById('edit-course-video').value = decodeHtml(editBtn.dataset.video || '');
            editModal.classList.add('active');
            return;
        }

        // Handle Delete Button Click
        const delBtn = e.target.closest('.global-delete-btn');
        if (delBtn) {
            const courseId = delBtn.dataset.id;
            if (confirm('Are you certain you want to delete this course? This action cannot be undone.')) {
                try {
                    await API.deleteCourse(courseId);
                    loadInstructorCourses();
                } catch (err) {
                    alert('Error deleting course: ' + err.message);
                }
            }
            return;
        }

        // Handle View Feedback Click
        const feedBtn = e.target.closest('.global-feedback-btn');
        if (feedBtn) {
            const courseId = feedBtn.dataset.id;
            try {
                const feedbacks = await API.getCourseFeedback(courseId);
                const list = document.getElementById('feedback-list');
                if (feedbacks.length === 0) {
                    list.innerHTML = '<p>No feedback received yet.</p>';
                } else {
                    list.innerHTML = feedbacks.map(f => `
                        <div style="background:rgba(0,0,0,0.2); padding:10px; border-radius:8px; margin-bottom:10px;">
                            <p style="font-size:0.9rem; margin-bottom:5px;"><strong>${escapeHtml(f.student_name)}</strong> - <span style="font-size:0.8rem; color:var(--text-muted);">${new Date(f.created_at).toLocaleDateString()}</span></p>
                            <p style="font-size:0.95rem; line-height:1.4;">"${escapeHtml(f.feedback_text)}"</p>
                        </div>
                    `).join('');
                }
                feedbackModal.classList.add('active');
            } catch (err) {
                alert('Could not load feedback: ' + err.message);
            }
            return;
        }
    });

    // Initial load
    loadInstructorCourses();
}

/* ===========================
   ADMIN DASHBOARD LOGIC
   =========================== */
async function initAdminDashboard() {
    const tableBody = document.getElementById('users-table-body');
    const roleModal = document.getElementById('role-modal');
    const roleForm = document.getElementById('role-form');

    document.getElementById('close-role-modal').addEventListener('click', () => {
        roleModal.classList.remove('active');
    });

    roleForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userId = document.getElementById('edit-user-id').value;
        const newRole = document.getElementById('new-role').value;
        const btn = e.target.querySelector('button');

        try {
            btn.textContent = 'Updating...';
            btn.disabled = true;
            await API.updateUserRole(userId, newRole);
            roleModal.classList.remove('active');
            loadUsers();
        } catch (error) {
            alert(error.message);
        } finally {
            btn.textContent = 'Update Role';
            btn.disabled = false;
        }
    });

    async function loadUsers() {
        try {
            const users = await API.getAllUsers();
            tableBody.innerHTML = users.map(u => `
                <tr>
                    <td>${u.id}</td>
                    <td>${u.name}</td>
                    <td>${u.email}</td>
                    <td><span class="course-status" style="background:rgba(236, 72, 153, 0.2); color:#f472b6;">${u.role}</span></td>
                    <td>
                        <button class="action-btn" onclick="openRoleModal(${u.id}, '${u.role}')">Edit Role</button>
                        <button class="action-btn delete" onclick="deleteUser(${u.id})">Delete</button>
                    </td>
                </tr>
            `).join('');
            if (users.length === 0) tableBody.innerHTML = '<tr><td colspan="5">No users found.</td></tr>';
        } catch (error) {
            console.error('Error fetching users:', error);
            tableBody.innerHTML = '<tr><td colspan="5" style="color:var(--error)">Failed to load users.</td></tr>';
        }
    }

    // Expose admin actions globally
    window.openRoleModal = (userId, currentRole) => {
        document.getElementById('edit-user-id').value = userId;
        document.getElementById('new-role').value = currentRole;
        roleModal.classList.add('active');
    };

    window.deleteUser = async (userId) => {
        if (confirm('Are you sure you want to delete this user?')) {
            try {
                await API.deleteUser(userId);
                loadUsers();
            } catch (error) {
                alert(error.message);
            }
        }
    };

    // Initial load
    loadUsers();
}
