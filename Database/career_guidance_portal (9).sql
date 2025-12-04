-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 04, 2025 at 06:28 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `career_guidance_portal`
--

-- --------------------------------------------------------

--
-- Table structure for table `admissions`
--

CREATE TABLE `admissions` (
  `id` int(11) NOT NULL,
  `application_id` int(11) NOT NULL,
  `decision` enum('accepted','rejected','waitlisted') NOT NULL,
  `decision_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `decision_notes` text DEFAULT NULL,
  `published_by` int(11) NOT NULL,
  `published_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `acceptance_deadline` date DEFAULT NULL,
  `is_accepted_by_student` tinyint(1) DEFAULT 0,
  `student_acceptance_date` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `admission_decisions`
--

CREATE TABLE `admission_decisions` (
  `id` int(11) NOT NULL,
  `application_id` int(11) NOT NULL,
  `decision` enum('accepted','rejected','waitlisted') NOT NULL,
  `decision_notes` text DEFAULT NULL,
  `is_published` tinyint(1) DEFAULT 0,
  `published_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `admission_decisions`
--

INSERT INTO `admission_decisions` (`id`, `application_id`, `decision`, `decision_notes`, `is_published`, `published_at`, `created_at`, `updated_at`) VALUES
(2, 4, 'accepted', 'Congratulations! You have been accepted.', 0, NULL, '2025-12-04 03:37:43', '2025-12-04 04:39:54');

-- --------------------------------------------------------

--
-- Table structure for table `applications`
--

CREATE TABLE `applications` (
  `id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `institute_id` int(11) NOT NULL,
  `application_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `status` enum('draft','submitted','under_review','accepted','rejected','withdrawn') DEFAULT 'draft',
  `documents` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`documents`)),
  `application_fee_paid` tinyint(1) DEFAULT 0,
  `application_fee_amount` decimal(8,2) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `submitted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `applications`
--

INSERT INTO `applications` (`id`, `student_id`, `course_id`, `institute_id`, `application_date`, `status`, `documents`, `application_fee_paid`, `application_fee_amount`, `notes`, `submitted_at`, `created_at`, `updated_at`) VALUES
(4, 13, 18, 6, '2025-12-03 02:32:51', 'accepted', '{\"transcript\":{},\"id_copy\":{},\"birth_certificate\":null}', 0, NULL, NULL, '2025-12-03 02:32:51', '2025-12-03 02:32:51', '2025-12-04 04:39:54'),
(5, 13, 16, 3, '2025-12-04 04:35:50', 'submitted', '{\"transcript\":{},\"id_copy\":{},\"birth_certificate\":null}', 0, NULL, NULL, '2025-12-04 04:35:50', '2025-12-04 04:35:50', '2025-12-04 04:35:50'),
(6, 13, 15, 3, '2025-12-04 04:36:57', 'submitted', '{\"transcript\":{},\"id_copy\":{},\"birth_certificate\":null}', 0, NULL, NULL, '2025-12-04 04:36:57', '2025-12-04 04:36:57', '2025-12-04 04:36:57');

-- --------------------------------------------------------

--
-- Table structure for table `application_documents`
--

CREATE TABLE `application_documents` (
  `id` int(11) NOT NULL,
  `application_id` int(11) NOT NULL,
  `document_type` enum('transcript','id_copy') NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_size` int(11) DEFAULT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `application_subjects`
--

CREATE TABLE `application_subjects` (
  `id` int(11) NOT NULL,
  `application_id` int(11) NOT NULL,
  `subject_name` varchar(100) NOT NULL,
  `grade` varchar(10) NOT NULL,
  `score` decimal(4,2) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `application_subjects`
--

INSERT INTO `application_subjects` (`id`, `application_id`, `subject_name`, `grade`, `score`, `created_at`) VALUES
(12, 4, 'Maths', 'B', NULL, '2025-12-03 02:32:51'),
(13, 4, 'English', 'A', NULL, '2025-12-03 02:32:51'),
(14, 4, 'Science', 'B', NULL, '2025-12-03 02:32:51'),
(15, 5, 'Maths', 'D', NULL, '2025-12-04 04:35:50'),
(16, 6, 'English', 'C', NULL, '2025-12-04 04:36:57');

-- --------------------------------------------------------

--
-- Table structure for table `countries`
--

CREATE TABLE `countries` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `currency_code` varchar(10) NOT NULL,
  `currency_symbol` varchar(10) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `countries`
--

INSERT INTO `countries` (`id`, `name`, `currency_code`, `currency_symbol`, `is_active`, `created_at`) VALUES
(1, 'Lesotho', 'LSL', 'M', 1, '2025-11-08 09:34:21'),
(2, 'South Africa', 'ZAR', 'R', 1, '2025-11-08 09:34:21'),
(3, 'Botswana', 'BWP', 'P', 1, '2025-11-08 09:34:21'),
(4, 'Eswatini', 'SZL', 'L', 1, '2025-11-08 09:34:21'),
(5, 'Namibia', 'NAD', 'N$', 1, '2025-11-08 09:34:21');

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

CREATE TABLE `courses` (
  `id` int(11) NOT NULL,
  `faculty_id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `course_code` varchar(50) DEFAULT NULL,
  `duration_years` int(11) DEFAULT 3,
  `requirements` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`requirements`)),
  `fee_amount` decimal(10,2) DEFAULT NULL,
  `fee_currency` varchar(10) DEFAULT 'M',
  `seats_available` int(11) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `featured_image` varchar(500) DEFAULT NULL,
  `is_featured` tinyint(1) DEFAULT 0,
  `featured_order` int(11) DEFAULT 0,
  `application_deadline` date DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `study_mode` enum('full_time','part_time','online','hybrid') DEFAULT 'full_time',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`id`, `faculty_id`, `name`, `description`, `course_code`, `duration_years`, `requirements`, `fee_amount`, `fee_currency`, `seats_available`, `is_active`, `featured_image`, `is_featured`, `featured_order`, `application_deadline`, `start_date`, `study_mode`, `created_at`, `updated_at`) VALUES
(8, 6, 'moringa', 'just a course', NULL, 3, NULL, 5000.00, 'M', 25, 1, '/courses/course-1764081707392-415245426.jpg', 0, 0, NULL, NULL, 'full_time', '2025-11-20 15:36:59', '2025-11-25 14:41:47'),
(9, 6, 'Innovation', 'Be creative', NULL, 3, NULL, 20000.00, 'M', 45, 1, '/courses/course-1764071785822-499666084.jpg', 0, 0, NULL, NULL, 'full_time', '2025-11-25 11:56:25', '2025-11-25 14:40:04'),
(11, 6, 'Graphic Design', 'Graphic Design,,,, innovation', NULL, 3, NULL, 25000.00, 'M', 30, 1, '/courses/course-1764091365909-197731443.jpg', 1, 0, NULL, NULL, 'full_time', '2025-11-25 17:22:45', '2025-11-25 17:25:33'),
(12, 6, 'Multimedia', 'Annime design', NULL, 3, NULL, 35000.00, 'M', 35, 1, '/courses/course-1764091441053-46865345.jpg', 1, 0, NULL, NULL, 'full_time', '2025-11-25 17:24:01', '2025-11-25 17:25:24'),
(13, 9, 'bachelor of nursing science', 'nursing science', NULL, 3, NULL, 25000.00, 'M', 25, 1, '/courses/course-1764102568617-327449933.jpg', 0, 0, NULL, NULL, 'full_time', '2025-11-25 20:29:28', '2025-11-25 20:29:28'),
(14, 9, 'Assistance Nursing ', 'Nurse', NULL, 3, NULL, 35000.00, 'M', 10, 1, '/courses/course-1764097242698-501270221.jpg', 0, 0, NULL, NULL, 'full_time', '2025-11-25 19:00:45', '2025-11-25 19:00:45'),
(15, 10, 'nurse', 'ddd', NULL, 3, NULL, 12000.00, 'M', 14, 1, '/courses/course-1764097385552-444070325.jpg', 0, 0, NULL, NULL, 'full_time', '2025-11-25 19:03:05', '2025-11-25 19:03:05'),
(16, 6, 'Innovation', 'this is be...', NULL, 3, NULL, 50000.00, 'M', 20, 1, '/courses/course-1764717601748-948443453.jpg', 0, 0, NULL, NULL, 'full_time', '2025-12-02 23:20:01', '2025-12-02 23:20:01'),
(18, 15, 'Doctor ', 'dooo', NULL, 3, '[{\"type\":\"subject\",\"text\":\"Maths: Minimum B\",\"required\":true},{\"type\":\"subject\",\"text\":\"English: Minimum B\",\"required\":true},{\"type\":\"subject\",\"text\":\"Science: Minimum B\",\"required\":true}]', 5000.00, 'M', 29, 1, '/courses/course-1764727593167-514611350.jpg', 0, 0, NULL, NULL, 'full_time', '2025-12-03 02:06:33', '2025-12-03 02:07:34'),
(19, 16, 'Civil Engineering', 'this ....', NULL, 3, NULL, 50000.00, 'M', 32, 1, '/courses/course-1764824533941-581070335.jpg', 0, 0, NULL, NULL, 'full_time', '2025-12-04 05:02:13', '2025-12-04 05:02:13');

-- --------------------------------------------------------

--
-- Table structure for table `faculties`
--

CREATE TABLE `faculties` (
  `id` int(11) NOT NULL,
  `institute_id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `dean_name` varchar(255) DEFAULT NULL,
  `contact_email` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `faculties`
--

INSERT INTO `faculties` (`id`, `institute_id`, `name`, `description`, `dean_name`, `contact_email`, `is_active`, `created_at`, `updated_at`) VALUES
(6, 3, 'Faculty Of Design', 'Design Like a proo', NULL, NULL, 1, '2025-11-20 08:47:37', '2025-12-02 23:17:14'),
(9, 3, 'Health and Information ', 'We care about your health', NULL, NULL, 1, '2025-11-25 20:26:55', '2025-11-25 20:26:55'),
(10, 3, 'Health', 'my health', NULL, NULL, 1, '2025-11-25 18:59:08', '2025-11-25 18:59:08'),
(15, 6, 'Science and Social', 'This is ', NULL, NULL, 1, '2025-12-03 02:03:50', '2025-12-03 02:03:50'),
(16, 6, 'Faculty of Construction ', 'built with us', NULL, NULL, 1, '2025-12-04 05:01:03', '2025-12-04 05:01:03');

-- --------------------------------------------------------

--
-- Stand-in structure for view `featured_courses_homepage`
-- (See below for the actual view)
--
CREATE TABLE `featured_courses_homepage` (
`id` int(11)
,`course_name` varchar(255)
,`description` text
,`featured_image` varchar(500)
,`fee_amount` decimal(10,2)
,`fee_currency` varchar(10)
,`application_deadline` date
,`study_mode` enum('full_time','part_time','online','hybrid')
,`faculty_name` varchar(255)
,`institute_name` varchar(255)
,`city` varchar(100)
,`institute_logo` varchar(500)
,`country_name` varchar(100)
,`currency_symbol` varchar(10)
);

-- --------------------------------------------------------

--
-- Table structure for table `institutes`
--

CREATE TABLE `institutes` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `country_id` int(11) DEFAULT 1,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `logo_url` varchar(500) DEFAULT NULL,
  `established_year` year(4) DEFAULT NULL,
  `institution_type` enum('university','college','polytechnic','vocational') DEFAULT NULL,
  `is_verified` tinyint(1) DEFAULT 0,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `status` enum('pending','approved','rejected') DEFAULT 'pending',
  `approved_by` int(11) DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `admin_notes` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `institutes`
--

INSERT INTO `institutes` (`id`, `user_id`, `name`, `description`, `address`, `city`, `country_id`, `phone`, `email`, `website`, `logo_url`, `established_year`, `institution_type`, `is_verified`, `latitude`, `longitude`, `created_at`, `updated_at`, `status`, `approved_by`, `approved_at`, `admin_notes`) VALUES
(3, 21, 'Botho University', '', '', '', 1, '57000000', '', '', '/logos/institute-3-1764024871189-273179599.png', '0000', 'university', 0, NULL, NULL, '2025-11-20 00:08:40', '2025-12-02 21:04:46', 'approved', NULL, '2025-12-02 21:04:46', 'Status changed to approved by admin'),
(6, 30, 'Lerotholi Poly Technic', '', 'Thetsane 200', 'Maseru', 1, '57990805', 'napoli65605@gmail.com', 'https://lerotholi.com', '/logos/institute-6-1764729479420-94463056.jfif', '1995', 'polytechnic', 0, NULL, NULL, '2025-12-02 18:53:35', '2025-12-03 02:37:59', 'approved', NULL, '2025-12-02 18:53:35', NULL);

-- --------------------------------------------------------

--
-- Stand-in structure for view `institute_application_stats`
-- (See below for the actual view)
--
CREATE TABLE `institute_application_stats` (
`institute_id` int(11)
,`institute_name` varchar(255)
,`total_applications` bigint(21)
,`new_applications` bigint(21)
,`under_review` bigint(21)
,`accepted` bigint(21)
,`rejected` bigint(21)
);

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `type` enum('application_update','admission_decision','system','deadline') NOT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `related_entity_type` enum('application','admission','course') DEFAULT NULL,
  `related_entity_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `qualification_subjects`
--

CREATE TABLE `qualification_subjects` (
  `id` int(11) NOT NULL,
  `student_qualification_id` int(11) NOT NULL,
  `subject_name` varchar(100) NOT NULL,
  `grade` varchar(10) NOT NULL,
  `score` decimal(4,2) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

CREATE TABLE `students` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `national_id` varchar(20) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `country_id` int(11) DEFAULT 1,
  `high_school_name` varchar(255) DEFAULT NULL,
  `graduation_year` year(4) DEFAULT NULL,
  `gpa` decimal(3,2) DEFAULT NULL,
  `profile_picture` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`id`, `user_id`, `first_name`, `last_name`, `national_id`, `date_of_birth`, `phone`, `address`, `city`, `country_id`, `high_school_name`, `graduation_year`, `gpa`, `profile_picture`, `created_at`, `updated_at`) VALUES
(5, 8, 'Thabiso', 'Phenethi', NULL, NULL, NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2025-11-08 14:08:02', '2025-11-08 14:08:02'),
(7, 10, 'Nthabiseng', 'Ratalane ', NULL, NULL, NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2025-11-08 14:09:37', '2025-11-08 14:09:37'),
(9, 12, 'Makara', 'Makara', NULL, NULL, NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2025-11-08 14:11:13', '2025-11-08 14:11:13'),
(10, 13, 'tumisang', 'malataliana', NULL, NULL, NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2025-11-10 22:55:25', '2025-11-10 22:55:25'),
(13, 31, 'Rannoko', 'Rannoko', '011515641616', '2000-10-02', '57000000', 'Thetsane 200', 'Maseru', 1, 'Thetsane High School', '2020', NULL, NULL, '2025-12-03 01:14:19', '2025-12-04 04:38:09');

-- --------------------------------------------------------

--
-- Stand-in structure for view `student_application_summary`
-- (See below for the actual view)
--
CREATE TABLE `student_application_summary` (
`student_id` int(11)
,`first_name` varchar(100)
,`last_name` varchar(100)
,`institute_id` int(11)
,`institute_name` varchar(255)
,`courses_applied` bigint(21)
,`accepted_count` bigint(21)
,`submitted_count` bigint(21)
,`under_review_count` bigint(21)
);

-- --------------------------------------------------------

--
-- Table structure for table `student_qualifications`
--

CREATE TABLE `student_qualifications` (
  `id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `qualification_type` enum('high_school','diploma','certificate') DEFAULT 'high_school',
  `institution_name` varchar(255) DEFAULT NULL,
  `completion_year` year(4) DEFAULT NULL,
  `gpa` decimal(3,2) DEFAULT NULL,
  `document_url` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('student','institute','admin') NOT NULL,
  `is_verified` tinyint(1) DEFAULT 0,
  `verification_token` varchar(255) DEFAULT NULL,
  `reset_token` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `password`, `role`, `is_verified`, `verification_token`, `reset_token`, `created_at`, `updated_at`) VALUES
(8, 'thabisophenethi47@gmail.com', '$2a$10$FjmtxjABfi8ucWFkIOwvreyvZVC9EGDjNkzRhm/SxlrSyzvPypwrC', 'student', 0, 'at08o5589a9mhqd0d1y', NULL, '2025-11-08 14:08:02', '2025-11-08 14:08:02'),
(10, 'ratalanebernicenthabiseng@gmail.com', '$2a$10$E3fKdEK.1eJ6bfjporTB3.UwNrDV8mNCc2pDedVKDTYbrm5Cr.LQW', 'student', 0, 'zbk1f4wmtdmhqd2e5k', NULL, '2025-11-08 14:09:37', '2025-11-08 14:09:37'),
(12, 'makara@gmail.com', '$2a$10$cGdv89vOO93fkEYE5GXgJOp62yjZeEQ.RQB1RMptmQkZfYoH/RoES', 'student', 0, 'kawpk85buzdmhqd4gae', NULL, '2025-11-08 14:11:13', '2025-11-08 14:11:13'),
(13, 'malatalianatumisang99@gmail.com', '$2a$10$GUbl1ocibktS5ASvG24TYeqhW1RRlkMIeJcX0WhaC1Y2v1Hzj9uRO', 'student', 0, 'htegx3afckgmhtqqaka', NULL, '2025-11-10 22:55:25', '2025-11-10 22:55:25'),
(21, 'thabisophenethi4700@gmail.com', '$2b$10$lElOj7Q1F8/GuC5I1OdQsuYX1xOhMItrQOEG21YX2CUnj2Hj4dXJq', 'institute', 1, NULL, NULL, '2025-11-20 00:08:40', '2025-12-02 00:25:48'),
(23, 'tseporatalane671@gmail.com', '$2b$10$5TokUuGuQPocXZaVQjEme.r4oBm6YMhaHDVYkoRWqS5UZa24mvuDu', 'institute', 0, 'tlscg1g1zngmidri3uq', NULL, '2025-11-24 23:12:26', '2025-12-02 00:58:29'),
(28, 'khatalakhang@gmail.com', '$2b$10$zLfVO7pWoaHZgj6DhyyPau4NgoPPNwCLFEheDIcLsUuEJ0w9ILnf.', 'admin', 1, NULL, NULL, '2025-11-25 23:22:10', '2025-12-02 00:25:37'),
(30, 'napoli65605@gmail.com', '$2b$10$SP7o9haXNth5JfttPNLC8OrHbwVMmJ/no1Y2Mpg1E6c/tOAPmSRGe', 'institute', 1, NULL, NULL, '2025-12-02 18:53:35', '2025-12-02 18:53:35'),
(31, 'rannoko33@gmail.com', '$2b$10$zuUNYfps7IB0Axs3RlvRpOq9jttki54j/VH6lmgdRK06/KpIBM7m.', 'student', 1, '0b2s8gk31yjqmipbdnac', NULL, '2025-12-03 01:14:19', '2025-12-03 01:14:49');

-- --------------------------------------------------------

--
-- Structure for view `featured_courses_homepage`
--
DROP TABLE IF EXISTS `featured_courses_homepage`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `featured_courses_homepage`  AS SELECT `c`.`id` AS `id`, `c`.`name` AS `course_name`, `c`.`description` AS `description`, `c`.`featured_image` AS `featured_image`, `c`.`fee_amount` AS `fee_amount`, `c`.`fee_currency` AS `fee_currency`, `c`.`application_deadline` AS `application_deadline`, `c`.`study_mode` AS `study_mode`, `f`.`name` AS `faculty_name`, `i`.`name` AS `institute_name`, `i`.`city` AS `city`, `i`.`logo_url` AS `institute_logo`, `co`.`name` AS `country_name`, `co`.`currency_symbol` AS `currency_symbol` FROM (((`courses` `c` join `faculties` `f` on(`c`.`faculty_id` = `f`.`id`)) join `institutes` `i` on(`f`.`institute_id` = `i`.`id`)) join `countries` `co` on(`i`.`country_id` = `co`.`id`)) WHERE `c`.`is_featured` = 1 AND `c`.`is_active` = 1 AND `c`.`application_deadline` > curdate() ORDER BY `c`.`featured_order` ASC, `c`.`created_at` DESC ;

-- --------------------------------------------------------

--
-- Structure for view `institute_application_stats`
--
DROP TABLE IF EXISTS `institute_application_stats`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `institute_application_stats`  AS SELECT `i`.`id` AS `institute_id`, `i`.`name` AS `institute_name`, count(`a`.`id`) AS `total_applications`, count(case when `a`.`status` = 'submitted' then 1 end) AS `new_applications`, count(case when `a`.`status` = 'under_review' then 1 end) AS `under_review`, count(case when `a`.`status` = 'accepted' then 1 end) AS `accepted`, count(case when `a`.`status` = 'rejected' then 1 end) AS `rejected` FROM (`institutes` `i` left join `applications` `a` on(`i`.`id` = `a`.`institute_id`)) GROUP BY `i`.`id`, `i`.`name` ;

-- --------------------------------------------------------

--
-- Structure for view `student_application_summary`
--
DROP TABLE IF EXISTS `student_application_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `student_application_summary`  AS SELECT `a`.`student_id` AS `student_id`, `s`.`first_name` AS `first_name`, `s`.`last_name` AS `last_name`, `a`.`institute_id` AS `institute_id`, `i`.`name` AS `institute_name`, count(distinct `a`.`course_id`) AS `courses_applied`, count(case when `a`.`status` = 'accepted' then 1 end) AS `accepted_count`, count(case when `a`.`status` = 'submitted' then 1 end) AS `submitted_count`, count(case when `a`.`status` = 'under_review' then 1 end) AS `under_review_count` FROM ((`applications` `a` join `students` `s` on(`a`.`student_id` = `s`.`id`)) join `institutes` `i` on(`a`.`institute_id` = `i`.`id`)) GROUP BY `a`.`student_id`, `a`.`institute_id`, `s`.`first_name`, `s`.`last_name`, `i`.`name` ;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admissions`
--
ALTER TABLE `admissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `application_id` (`application_id`),
  ADD KEY `published_by` (`published_by`),
  ADD KEY `idx_admissions_application_id` (`application_id`),
  ADD KEY `idx_admissions_decision` (`decision`);

--
-- Indexes for table `admission_decisions`
--
ALTER TABLE `admission_decisions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_application_decision` (`application_id`);

--
-- Indexes for table `applications`
--
ALTER TABLE `applications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_student_course` (`student_id`,`course_id`),
  ADD KEY `idx_applications_student_id` (`student_id`),
  ADD KEY `idx_applications_course_id` (`course_id`),
  ADD KEY `idx_applications_institute_id` (`institute_id`),
  ADD KEY `idx_applications_status` (`status`);

--
-- Indexes for table `application_documents`
--
ALTER TABLE `application_documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `application_id` (`application_id`);

--
-- Indexes for table `application_subjects`
--
ALTER TABLE `application_subjects`
  ADD PRIMARY KEY (`id`),
  ADD KEY `application_id` (`application_id`);

--
-- Indexes for table `countries`
--
ALTER TABLE `countries`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_courses_faculty_id` (`faculty_id`),
  ADD KEY `idx_courses_is_featured` (`is_featured`),
  ADD KEY `idx_courses_is_active` (`is_active`),
  ADD KEY `idx_courses_application_deadline` (`application_deadline`);

--
-- Indexes for table `faculties`
--
ALTER TABLE `faculties`
  ADD PRIMARY KEY (`id`),
  ADD KEY `institute_id` (`institute_id`);

--
-- Indexes for table `institutes`
--
ALTER TABLE `institutes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD KEY `idx_institutes_user_id` (`user_id`),
  ADD KEY `idx_institutes_country_id` (`country_id`),
  ADD KEY `idx_institutes_city` (`city`),
  ADD KEY `approved_by` (`approved_by`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_notifications_user_id` (`user_id`),
  ADD KEY `idx_notifications_is_read` (`is_read`);

--
-- Indexes for table `qualification_subjects`
--
ALTER TABLE `qualification_subjects`
  ADD PRIMARY KEY (`id`),
  ADD KEY `student_qualification_id` (`student_qualification_id`);

--
-- Indexes for table `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD UNIQUE KEY `national_id` (`national_id`),
  ADD KEY `idx_students_user_id` (`user_id`),
  ADD KEY `idx_students_country_id` (`country_id`);

--
-- Indexes for table `student_qualifications`
--
ALTER TABLE `student_qualifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `student_id` (`student_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_users_email` (`email`),
  ADD KEY `idx_users_role` (`role`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admissions`
--
ALTER TABLE `admissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `admission_decisions`
--
ALTER TABLE `admission_decisions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `applications`
--
ALTER TABLE `applications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `application_documents`
--
ALTER TABLE `application_documents`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `application_subjects`
--
ALTER TABLE `application_subjects`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `countries`
--
ALTER TABLE `countries`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `courses`
--
ALTER TABLE `courses`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT for table `faculties`
--
ALTER TABLE `faculties`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT for table `institutes`
--
ALTER TABLE `institutes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `qualification_subjects`
--
ALTER TABLE `qualification_subjects`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `students`
--
ALTER TABLE `students`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `student_qualifications`
--
ALTER TABLE `student_qualifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `admissions`
--
ALTER TABLE `admissions`
  ADD CONSTRAINT `admissions_ibfk_1` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `admissions_ibfk_2` FOREIGN KEY (`published_by`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `admission_decisions`
--
ALTER TABLE `admission_decisions`
  ADD CONSTRAINT `admission_decisions_ibfk_1` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `applications`
--
ALTER TABLE `applications`
  ADD CONSTRAINT `applications_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `applications_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `applications_ibfk_3` FOREIGN KEY (`institute_id`) REFERENCES `institutes` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `application_documents`
--
ALTER TABLE `application_documents`
  ADD CONSTRAINT `application_documents_ibfk_1` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `application_subjects`
--
ALTER TABLE `application_subjects`
  ADD CONSTRAINT `application_subjects_ibfk_1` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `courses`
--
ALTER TABLE `courses`
  ADD CONSTRAINT `courses_ibfk_1` FOREIGN KEY (`faculty_id`) REFERENCES `faculties` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `faculties`
--
ALTER TABLE `faculties`
  ADD CONSTRAINT `faculties_ibfk_1` FOREIGN KEY (`institute_id`) REFERENCES `institutes` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `institutes`
--
ALTER TABLE `institutes`
  ADD CONSTRAINT `institutes_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `institutes_ibfk_2` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`),
  ADD CONSTRAINT `institutes_ibfk_3` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `qualification_subjects`
--
ALTER TABLE `qualification_subjects`
  ADD CONSTRAINT `qualification_subjects_ibfk_1` FOREIGN KEY (`student_qualification_id`) REFERENCES `student_qualifications` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `students`
--
ALTER TABLE `students`
  ADD CONSTRAINT `students_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `students_ibfk_2` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`);

--
-- Constraints for table `student_qualifications`
--
ALTER TABLE `student_qualifications`
  ADD CONSTRAINT `student_qualifications_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
