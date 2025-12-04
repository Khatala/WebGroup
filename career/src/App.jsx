// src/App.jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import StudentDashboard from './pages/student/StudentDashboard';
import ApplicationsPage from './pages/student/ApplicationsPage';
import InstitutionsPage from './pages/student/InstitutionsPage';
import CoursesPage from './pages/student/CoursesPage';
import InstitutionCoursesPage from './pages/student/InstitutionCoursesPage';
import ApplyCourse from './pages/student/ApplyCourse';
import ViewAdmissions from './pages/student/ViewAdmissions';
import InstituteDashboard from './pages/institute/InstituteDashboard';
import AddFaculty from './pages/institute/AddFaculty';
import AddCourse from './pages/institute/AddCourse';
import ViewApplications from './pages/institute/ViewApplications';
import FacultyCourses from './pages/institute/FacultyCourses';
import ApplicationDetails from './pages/institute/ApplicationDetails';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminApplications from './pages/admin/AdminApplications';
import AdminUsers from './pages/admin/AdminUsers';
import AdminInstitutes from './pages/admin/AdminInstitutes';
import ProtectedRoute from './components/ProtectedRoute';
import AdminInstituteDetails from './pages/admin/AdminInstituteDetails';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        
        {/* Student Dashboard - Mixed Public/Private with nested routes */}
        <Route path="/student/dashboard/*" element={<StudentDashboard />}>
          <Route index element={<ApplicationsPage />} />
          <Route path="applications" element={
            <ProtectedRoute allowedRoles={['student']}>
              <ApplicationsPage />
            </ProtectedRoute>
          } />
          <Route path="institutions" element={<InstitutionsPage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="institutions/:institutionId/courses" element={<InstitutionCoursesPage />} />
        </Route>
        
        {/* Protected Apply Route */}
        <Route 
          path="/student/apply/:courseId" 
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <ApplyCourse />
            </ProtectedRoute>
          } 
        />
        
        <Route path="/student/admissions" element={
          <ProtectedRoute allowedRoles={['student']}>
            <ViewAdmissions />
          </ProtectedRoute>
        } />
        
        {/* Institute Routes */}
        <Route path="/institute/dashboard" element={
          <ProtectedRoute allowedRoles={['institute']}>
            <InstituteDashboard />
          </ProtectedRoute>
        } />
        <Route path="/institute/add-faculty" element={
          <ProtectedRoute allowedRoles={['institute']}>
            <AddFaculty />
          </ProtectedRoute>
        } />
        <Route path="/institute/add-course" element={
          <ProtectedRoute allowedRoles={['institute']}>
            <AddCourse />
          </ProtectedRoute>
        } />
        <Route path="/institute/applications" element={
          <ProtectedRoute allowedRoles={['institute']}>
            <ViewApplications />
          </ProtectedRoute>
        } />
        <Route path="/institute/application-details/:applicationId" element={
          <ProtectedRoute allowedRoles={['institute']}>
          <ApplicationDetails />
          </ProtectedRoute>
          } />


        <Route path="/institute/faculty/:facultyId/courses" element={
          <ProtectedRoute allowedRoles={['institute']}>
            <FacultyCourses />
          </ProtectedRoute>
        } />
        
         {/* Admin Routes */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminUsers />
          </ProtectedRoute>
        } />
        <Route path="/admin/institutes" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminInstitutes />
          </ProtectedRoute>
        } />
        <Route path="/admin/applications" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminApplications />
          </ProtectedRoute>
        } />
        <Route path="/admin/institutes/:id" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminInstituteDetails />
          </ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;